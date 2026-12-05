# Frontend copy review

Reviewed the maintained Helio screens, Command Centre dashboard, live view, 3D farm and the legacy self-contained 3D page for implementation details in visible UI copy.

Ordinary status, loading, offline and error messages now explain the affected action without deployment commands, internal routes, filenames, runtime identifiers or stack errors. The live-farm restart note says that restart is unavailable while Play and Pause remain available. Missing saved starting points and failed restarts have separate messages. Settings labels use Instructions and Memory notes; configuration field names and save requests remain unchanged.

A shared display helper translates known configuration errors and filters implementation details from ordinary error messages. Business guidance, such as a cleaning approval threshold, remains readable. This helper changes presentation only; it does not modify API responses, stored data or logs.

## Explicitly retained

- Dashboard Data sources, including endpoint paths and field names.
- Existing 3D character and old Dashboard tool traces, arguments and technical audit details.
- Required MCP server, Server URL, authentication and model-selection fields, tool names and source configuration values.
- Agent-authored replies and user-authored instructions, memory and conversation content.

No controls, configuration capabilities, API routes, restart checks or simulation clock behavior were removed. The legacy inspection frame still identifies itself as illustrative.

## Verification

- 76 Command Centre unit/regression tests and 24 Helio unit tests pass.
- All 35 Helio browser regressions pass, covering conversation delivery, settings/model saves, stale-save recovery, connector configuration, missing-service messages, story controls, restart failures and offline retry.
- Both chart replay browser regressions pass, including a check that Data sources still exposes the original endpoint details.
- A fresh local browser page displays the plain restart-unavailable message with Restart disabled and Pause available. The manual check did not send agent messages or change the live clock.
- Root lint and Python typecheck pass.

The browser regressions use isolated service fixtures; this copy review does not claim to verify model capability or production connector connectivity.
