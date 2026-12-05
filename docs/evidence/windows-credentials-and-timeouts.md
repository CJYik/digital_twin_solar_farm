# Windows connector credentials and chat timeout attribution

The five Python failures observed during main/UI integration have two causes: Unix-only credential file operations on Windows, and deadline cancellation being recorded as interruption.

## Credentials

`connector_secrets` now provides one bounded private-file reader for remote MCP tokens and Supabase token/OAuth records. POSIX systems retain mode-0600 files and no-follow opens. Windows uses native file handles, creates both the credential directory and files with a protected DACL granting access only to the current process user and SYSTEM, and validates the owner and complete ACL on the opened handle. It rejects reparse points, unexpected file types and inherited/additional grants. Exclusive creation, write flushing, credential rotation and transaction rollback are preserved. No tokens are included in database records, API responses or logs.

The implementation follows Microsoft's [file security guidance](https://learn.microsoft.com/en-us/windows/win32/fileio/file-security-and-access-rights), [security descriptor API](https://learn.microsoft.com/en-us/windows/win32/api/sddl/nf-sddl-convertstringsecuritydescriptortosecuritydescriptorw) and [CreateFile flags](https://learn.microsoft.com/en-us/windows/win32/api/fileapi/nf-fileapi-createfilew). The Supabase storage test now checks the shared permission-validating reader rather than assuming Unix mode bits represent Windows access control.

An empty inherited directory left by the old failing writer can be replaced with a private directory. Migration refuses reparse points and never removes existing contents; a non-empty directory with incompatible permissions produces a storage error instead.

## Deadlines

Root and specialist runs now retain their `asyncio.Timeout` context and consult its `expired()` state when cancellation escapes as `CancelledError`. This preserves timeout attribution when a timer callback fires within the platform clock resolution before a subsequent `monotonic()` comparison reaches the target, including cancellation propagated through SDK/MCP scopes. Cancellation before the deadline remains interruption; explicit terminal states still take precedence in the existing ledger settlement checks.

The original specialist integration test retains its deadline, no-reply, no-account and unconfirmed-cost assertions. Its root budget allows three seconds for two cold MCP/SDK sessions, with a four-second request timeout and a ten-second blocked specialist response, so the root deadline remains the reason work stops.

## Regression coverage

- Credential round trip, rotation, rollback, exclusive creation, missing references, rejection of public/inherited files and no-follow symlink reads.
- Root cancellation after expiry, user cancellation before expiry and timer expiry before the next monotonic tick.
- The original remote MCP, Supabase and root/specialist deadline integration cases.

All 16 targeted tests pass on Windows, including the symlink and legacy-directory migration checks in the native test environment. The final complete Python suite passes with **279 passed and one intentionally skipped live-model acceptance test**. Windows and Linux-targeted static type checks also pass for the platform-specific file implementation. The opt-in live test needs a fresh farm and real model credit; no live user farm or model was exercised by this regression run.
