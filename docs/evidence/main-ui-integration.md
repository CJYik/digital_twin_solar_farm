# Main and local UI integration — 5 December 2026

The local UI work at `7889a260b89d7f2ab84e38edc5207d988654e8c5` is retained in backup branch `backup/ui-before-main-20261205-7889a26`. The integration branch is `integrate/main-and-local-ui-20261205` and merges main at `a211fca` without rewriting either source branch.

Main already contains the five-minute chart, local chart replay and adaptive GPU rendering commits. The merge retains its conversation tabs and history, report rendering, live investigation controls, map selection continuity, label placement, request timeouts and stale-thread response checks. Local user-facing status/error wording, configuration labels and existing technical-audit exceptions are preserved.

## Conflict resolution

Both imports in the agent workspace are needed: report rendering from main and the display-message helper from the local branch. The chat loader retains main's active-thread guard and recovery after a missing thread while using the local display-message helper. Run and feed requests retain main's eight-second timeout and the local plain-language errors. Startup retains main's live-story discovery and the local connection wording.

New conversation, live-story start, approval and story-reset error displays also use the same helper. Their API requests and business behavior remain intact. Regression checks cover a failed conversation creation followed by a successful retry, preservation of the original transcript, and a failed story reset that leaves the current story visible.

Generated Helio HTML, assembled farm source and dashboard/farm/live bundles were rebuilt from the merged source. Compiled conflict sections were not resolved by selecting one complete side.

The GPU browser-test helper now uses Metal on macOS and D3D11 on Windows rather than applying Metal on every OS. Full Playwright Chromium was installed locally for these tests; the software-only shell blocked realistic farm rendering in the restricted execution environment. GPU integration tests pass in the normal native execution environment with isolated service fixtures.

## Passing checks

- Application checks: 27 Helio unit tests, 89 Command Centre unit/regression tests, six demo-control tests and one platform-patch test.
- All 44 distinct Helio browser regressions pass: 43 in the application run, plus the newly added conversation-failure/retry case in a targeted run. Both newly added integration regressions also pass together.
- All ten distinct Command Centre browser regressions pass: two chart replay, two dashboard/map continuity and six live Helio integration checks.
- Both frontend builds, conflict-marker checks, root lint and Python typecheck pass.

The browser tests use stand-in services. They do not send agent messages to the user's farm, change its clock, or verify real model/connector connectivity.

## Initial Python failures and follow-up

The initial full Python suite reported **264 passed, one skipped and five failed**. The same five tests failed against an isolated archive of unmodified main at `a211fca`, using the same Python environment. Backend source and Python tests were unchanged from main at that point. The user subsequently requested fixing these failures before pushing; the [credential and deadline follow-up](windows-credentials-and-timeouts.md) describes those changes.

- `tests/test_remote_mcp.py::test_remote_mcp_setup_reviews_tools_before_any_grant`
- `tests/test_remote_mcp.py::test_agent_calls_only_approved_remote_tools_and_stops_on_change`
- `tests/test_supabase_connector.py::test_sign_in_with_supabase_grants_a_read_only_agent_query`
- `tests/test_supabase_connector.py::test_scoped_access_token_mode`
- `tests/test_peer_consultation.py::test_root_timeout_fences_child_with_the_original_deadline`

The four connector failures reached `backend/connector_secrets.py`, which called `os.fchmod`, unavailable on Windows; Supabase also had a separate Unix-only reader. The timeout test failed either before a cold specialist session started or when interruption classification differed from the expected timeout. Temporary-directory permission errors from the first run were avoided using a new workspace-local pytest base directory for the complete run. The fixes retain the functional assertions and pass the original five cases together with their new regression tests.
