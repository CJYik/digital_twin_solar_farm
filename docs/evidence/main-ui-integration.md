# Main and local UI integration — 5 December 2026

The local UI work at `7889a260b89d7f2ab84e38edc5207d988654e8c5` is retained in backup branch `backup/ui-before-main-20261205-7889a26`. The integration branch is `integrate/main-and-local-ui-20261205`. It initially merged main at `a211fca`, then integrated main's newer `bfaabeb` and `1e6079a338f91bbb9262a3fefe451d33ce285976` (5 December 2026, 14:21:58 UTC+08:00). Neither source branch is rewritten. Backup `backup/integrated-before-main-bfaabeb-20261205` retains `913b6be`, including the completed Dashboard and Windows fixes before the second merge. Backup `backup/tested-before-main-1e6079a-20261205` retains the tested second integration at `be71a47`.

Main already contains the five-minute chart, local chart replay and adaptive GPU rendering commits. The merge retains its conversation tabs and history, report rendering, live investigation controls, map selection continuity, label placement, request timeouts and stale-thread response checks. Local user-facing status/error wording, configuration labels and existing technical-audit exceptions are preserved.

## Conflict resolution

Both imports in the agent workspace are needed: report rendering from main and the display-message helper from the local branch. The chat loader retains main's active-thread guard and recovery after a missing thread while using the local display-message helper. Run and feed requests retain main's eight-second timeout and the local plain-language errors. Startup retains main's live-story discovery and the local connection wording.

New conversation, live-story start, approval and story-reset error displays also use the same helper. Their API requests and business behavior remain intact. Regression checks cover a failed conversation creation followed by a successful retry, preservation of the original transcript, and a failed story reset that leaves the current story visible.

Generated Helio HTML, lazy module chunks, assembled farm source and dashboard/farm/live bundles were rebuilt from the merged source. Compiled conflict sections were not resolved by selecting one complete side.

## Dashboard and on-demand views

The follow-up Dashboard work uses one date selector, complete paginated/history cases, five-minute wall-time refresh and independent card playback. A full day takes five seconds and incomplete days finish proportionally sooner. It preserves the agent workspace, source configuration and technical audit displays from the earlier UI work.

Main's on-demand modules remain intact. Its latest change restores the default Overview to the live 3D farm and removes the interim 2D site plan. The Dashboard does not mount a duplicate farm automatically; its equipment details appear on selection, and its standalone Explore control can open a map. That optional map receives the selected date and the map card's independent replay snapshots. Viewing or replaying history does not write the farm clock. Missing history does not erase healthy live readings for today, and failed historical reads do not substitute today's readings for the selected historical date. The battery day chart retains only state-of-charge and grid-export lines, as requested in the Dashboard follow-up.

The map continuity fixture now supplies the incident timestamps required by date filtering and uses the complete incidents query rather than the obsolete historical-only route. Replay animation progress is checked using the browser's controlled clock, including no completion before five seconds, pause/resume, missing-sample gaps and no extra history requests. Cold-load measurements run separately from GPU-intensive tests and retain main's three-second budget for Agents and Dashboard under CPU/network throttling. A separate check confirms that default Overview loads exactly one 3D farm automatically.

The GPU browser-test helper now uses Metal on macOS and D3D11 on Windows rather than applying Metal on every OS. Full Playwright Chromium was installed locally for these tests; the software-only shell blocked realistic farm rendering in the restricted execution environment. GPU integration tests pass in the normal native execution environment with isolated service fixtures.

## Passing checks

- Application checks: 27 Helio unit tests, 97 Command Centre unit/regression tests, six demo-control tests and one platform-patch test (131 total).
- All 44 Helio browser regressions pass in the full application run.
- All 14 Command Centre browser regressions pass: six chart replay/history checks, two dashboard/map continuity and six live Helio integration checks. Three cold-view checks also pass (61 browser checks total).
- The full Python suite passes: 279 passed, one explicit paid live-acceptance test skipped.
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
