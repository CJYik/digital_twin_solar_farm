"""Private credential file handles on Windows, without inherited access or reparse traversal."""

import ctypes
import os
import sys
from ctypes import wintypes as w
from pathlib import Path

if sys.platform == 'win32':
    from ctypes import WinDLL, WinError, get_last_error
    from msvcrt import open_osfhandle
    from os import O_BINARY
else:
    raise ImportError('Windows private files require Windows.')


class SecurityAttributes(ctypes.Structure):
    _fields_ = [("length", w.DWORD), ("descriptor", w.LPVOID), ("inherit", w.BOOL)]


class AttributeTag(ctypes.Structure):
    _fields_ = [("attributes", w.DWORD), ("tag", w.DWORD)]


kernel = WinDLL("kernel32", use_last_error=True)
security = WinDLL("advapi32", use_last_error=True)
pointer = ctypes.POINTER


def signature(library, name, result, *arguments):
    function = getattr(library, name)
    function.restype, function.argtypes = result, arguments
    return function


current_process = signature(kernel, "GetCurrentProcess", w.HANDLE)
close_handle = signature(kernel, "CloseHandle", w.BOOL, w.HANDLE)
local_free = signature(kernel, "LocalFree", w.LPVOID, w.LPVOID)
open_token = signature(security, "OpenProcessToken", w.BOOL, w.HANDLE, w.DWORD, pointer(w.HANDLE))
token_info = signature(security, "GetTokenInformation", w.BOOL, w.HANDLE, ctypes.c_int,
                       w.LPVOID, w.DWORD, pointer(w.DWORD))
sid_text = signature(security, "ConvertSidToStringSidW", w.BOOL, w.LPVOID, pointer(w.LPWSTR))
parse_descriptor = signature(security, "ConvertStringSecurityDescriptorToSecurityDescriptorW", w.BOOL,
                             w.LPCWSTR, w.DWORD, pointer(w.LPVOID), pointer(w.DWORD))
descriptor_text = signature(security, "ConvertSecurityDescriptorToStringSecurityDescriptorW", w.BOOL,
                            w.LPVOID, w.DWORD, w.DWORD, pointer(w.LPWSTR), pointer(w.DWORD))
get_security = signature(security, "GetSecurityInfo", w.DWORD, w.HANDLE, ctypes.c_int, w.DWORD,
                         pointer(w.LPVOID), pointer(w.LPVOID), pointer(w.LPVOID), pointer(w.LPVOID), pointer(w.LPVOID))
create_file = signature(kernel, "CreateFileW", w.HANDLE, w.LPCWSTR, w.DWORD, w.DWORD,
                        pointer(SecurityAttributes), w.DWORD, w.DWORD, w.HANDLE)
create_directory = signature(kernel, "CreateDirectoryW", w.BOOL, w.LPCWSTR, pointer(SecurityAttributes))
file_info = signature(kernel, "GetFileInformationByHandleEx", w.BOOL,
                      w.HANDLE, ctypes.c_int, w.LPVOID, w.DWORD)


def check(result):
    if not result:
        raise WinError(get_last_error())


def current_sid():
    token, needed = w.HANDLE(), w.DWORD()
    check(open_token(current_process(), 0x0008, ctypes.byref(token)))  # TOKEN_QUERY
    try:
        token_info(token, 1, None, 0, ctypes.byref(needed))  # TokenUser
        if not needed.value:
            raise WinError(get_last_error())
        buffer = ctypes.create_string_buffer(needed.value)
        check(token_info(token, 1, buffer, needed, ctypes.byref(needed)))
        sid = ctypes.cast(buffer, pointer(w.LPVOID)).contents
        text = w.LPWSTR()
        check(sid_text(sid, ctypes.byref(text)))
        try:
            value = text.value
            if value is None:
                raise PermissionError("The credential owner could not be identified.")
            return value
        finally:
            local_free(ctypes.cast(text, w.LPVOID))
    finally:
        close_handle(token)


def verify_private(handle, sid, *, directory=False):
    attributes = AttributeTag()
    check(file_info(handle, 9, ctypes.byref(attributes), ctypes.sizeof(attributes)))  # FileAttributeTagInfo
    if attributes.attributes & 0x400 or bool(attributes.attributes & 0x10) != directory:
        raise PermissionError("Credential storage must not use reparse points or unexpected file types.")
    descriptor, text = w.LPVOID(), w.LPWSTR()
    status = get_security(handle, 1, 0x00000005, None, None, None, None, ctypes.byref(descriptor))
    if status:
        raise WinError(status)
    try:
        check(descriptor_text(descriptor, 1, 0x00000005, ctypes.byref(text), None))  # owner and DACL
        value = text.value
        if value is None:
            raise PermissionError("Credential file permissions could not be read.")
        owner, _, dacl = value.partition("D:")
        # Compare the complete protected ACL, allowing either ACE order. No inherited or additional grants.
        allowed = [f"(A;;FA;;;{sid})", "(A;;FA;;;SY)"]
        if owner != f"O:{sid}" or dacl not in ("P" + "".join(allowed), "P" + "".join(reversed(allowed))):
            raise PermissionError("Credential file permissions are not private.")
    finally:
        if text:
            local_free(ctypes.cast(text, w.LPVOID))
        local_free(descriptor)


def private_descriptor(sid):
    descriptor = w.LPVOID()
    check(parse_descriptor(f"O:{sid}D:P(A;;FA;;;{sid})(A;;FA;;;SY)", 1, ctypes.byref(descriptor), None))
    return descriptor


def ensure_private_directory(path, *, migrate_empty=True):
    sid = current_sid()
    descriptor, handle = private_descriptor(sid), None
    try:
        attributes = SecurityAttributes(ctypes.sizeof(SecurityAttributes), descriptor, False)
        created = bool(create_directory(str(path), ctypes.byref(attributes)))
        if not created and get_last_error() != 183:
            raise WinError(get_last_error())
        handle = create_file(str(path), 0x00020000, 7, None, 3, 0x02200000, None)
        if handle == ctypes.c_void_p(-1).value:
            handle = None
            raise WinError(get_last_error())
        try:
            verify_private(handle, sid, directory=True)
        except PermissionError:
            # The old Unix-only writer could leave an empty inherited directory after failing.
            # Only that empty, ordinary directory can be replaced; never remove contents or links.
            if created or not migrate_empty or Path(path).lstat().st_file_attributes & 0x400:
                raise
            close_handle(handle)
            handle = None
            Path(path).rmdir()
            ensure_private_directory(path, migrate_empty=False)
    finally:
        if handle is not None:
            close_handle(handle)
        local_free(descriptor)


def open_private(path, *, writing=False):
    """Return a CRT fd owning the verified Win32 handle; creation is exclusive and private from the start."""
    sid = current_sid()
    descriptor = w.LPVOID()
    handle = None
    created, failed = False, True
    try:
        attributes = None
        if writing:
            descriptor = private_descriptor(sid)
            attributes = SecurityAttributes(ctypes.sizeof(SecurityAttributes), descriptor, False)
        handle = create_file(str(path), 0x40020000 if writing else 0x80000000, 0,
                             ctypes.byref(attributes) if attributes else None,
                             1 if writing else 3, 0x00200080, None)  # CREATE_NEW/OPEN_EXISTING; no reparse traversal
        if handle == ctypes.c_void_p(-1).value:
            handle = None
            raise WinError(get_last_error())
        created = writing
        verify_private(handle, sid)
        fd = open_osfhandle(handle, (os.O_WRONLY if writing else os.O_RDONLY) | O_BINARY)
        handle = None  # ownership transferred to the fd
        failed = False
        return fd
    finally:
        if handle is not None:
            close_handle(handle)
        if descriptor:
            local_free(descriptor)
        if created and failed:
            Path(path).unlink(missing_ok=True)
