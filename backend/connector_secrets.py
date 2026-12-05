"""Write-only connector credentials in private files beside the workspace database."""

import os
import re
import stat
from contextlib import contextmanager
from pathlib import Path
from uuid import uuid4

from .connector_contracts import ConnectorError


def secret_path(path, ref):
    return Path(path).parent / ".connector-secrets" / ref


def open_private(location, *, writing=False):
    if os.name == "nt":
        from .windows_private_files import open_private as windows_open
        return windows_open(location, writing=writing)
    flags = os.O_WRONLY | os.O_CREAT | os.O_EXCL if writing else os.O_RDONLY | os.O_NOFOLLOW
    fd = os.open(location, flags, 0o600)
    try:
        if writing:
            os.fchmod(fd, 0o600)
        if not stat.S_ISREG(os.fstat(fd).st_mode) or stat.S_IMODE(os.fstat(fd).st_mode) != 0o600:
            raise PermissionError("Credential file permissions are not private.")
        return fd
    except BaseException:
        os.close(fd)
        if writing:
            Path(location).unlink(missing_ok=True)
        raise


def read_private_secret(path, ref, limit):
    if not ref or not re.fullmatch(r"[a-f0-9]{32}", ref):
        return None
    try:
        with os.fdopen(open_private(secret_path(path, ref)), encoding="ascii") as file:
            value = file.read(limit + 1)
            return value if 0 < len(value) <= limit else None
    except (OSError, UnicodeError):
        return None


def load_secret(path, ref):
    value = read_private_secret(path, ref, 512)
    return value if valid_secret(value) else None


def valid_secret(value):
    return bool(value and len(value) <= 512 and all("!" <= char <= "~" for char in value))


class SecretChanges:
    def __init__(self, path):
        self.path = path
        self.created = []
        self.retired = []

    def replace(self, old, value):
        if old:
            self.retired.append(old)
        if value is None:
            return None
        ref = uuid4().hex
        location = secret_path(self.path, ref)
        try:
            if os.name == "nt":
                from .windows_private_files import ensure_private_directory
                ensure_private_directory(location.parent)
            else:
                location.parent.mkdir(mode=0o700, exist_ok=True)
            with os.fdopen(open_private(location, writing=True), "w", encoding="ascii") as file:
                self.created.append(ref)
                file.write(value)
                file.flush()
                os.fsync(file.fileno())
        except OSError:
            raise ConnectorError(503, "secret_storage", "The backend could not save the source credential.") from None
        return ref


@contextmanager
def secret_changes(path):
    changes = SecretChanges(path)
    try:
        yield changes
    except BaseException:
        for ref in changes.created:
            secret_path(path, ref).unlink(missing_ok=True)
        raise
    else:
        for ref in changes.retired:
            secret_path(path, ref).unlink(missing_ok=True)
