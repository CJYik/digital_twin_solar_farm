# Five-minute charts and frontend workload

Verified on Windows with Chrome, against the published out-v3 data. Base: `1034671`.

Daily charts previously consumed the MCP history preview's 48-point total budget. Twelve inverters shared that budget and produced four observations each. The operator-only chart route now returns all published samples within a maximum one-day window. The dashboard ends its day at 23:59:59; a complete day has 288 five-minute observations. Future observations remain unavailable, missing inverter readings remain gaps, and agent/MCP queries retain their original preview limit.

`npm run vsf:setup` applies `scripts/patches/platform-chart-history.patch` to the pinned platform. Both initial application and repeated installation were verified. Restart the platform after setup.

## Performance measurements

| Measurement | Before | After |
| --- | ---: | ---: |
| Requests for 18 string histories on one day | 18 | 1 |
| Observations per string on a complete day | preview, up to 48 | 288 |
| Concurrent identical GETs in regression fixture | 20 requests | 1 request |
| Farm script transfer, identity / gzip | 952,838 bytes | 257,967 bytes (73% less) |
| Dashboard script transfer, identity / gzip | 60,461 bytes | 22,740 bytes (62% less) |
| Helio document transfer, identity / gzip | 205,843 bytes | 58,726 bytes (71% less) |

These byte measurements compare uncompressed and gzip responses for the same built assets; they are transfer savings, not reductions in JavaScript parsing or total memory. Static assets revalidate with ETags and return 304 when unchanged. No completed telemetry responses are cached: only simultaneous identical reads share a promise, including retry after errors. Batches respect both the platform's 20-device and 48-series limits.

Hidden farm frames now return before animation, scene traversal and DOM label placement, checking visibility four times per second. The live browser check observed zero render calls over one second while paused; rendering resumed when shown again. Unit checks also cover CSS-hidden ancestor iframes. Live streams and incident state continue updating.

## Checks

- Command Centre: 64 unit/regression tests passed, including batching, full-day data, missing readings, mutation boundaries, HTTP compression, HEAD and cache revalidation.
- Helio: 24 unit tests and 33 browser tests passed, including story playback, navigation and group chat.
- Pinned platform with patch: 120 tests passed, including chart authorization, future bounds, null values and unchanged MCP budgets.
- Platform patch installs on a clean checkout and reapplies without changes. Demo supervisor: six tests passed.
- Root lint and Python typecheck passed.
- Live dashboard: 2026-11-21 and 2026-12-01 each returned 288 observations for every inverter. Eighteen string curves each plotted 288 points through one request. No browser JavaScript errors were recorded.

The full agents suite initially reported eight failures, 258 passes and one skip. Three Windows path failures were fixed and passed on rerun. Five existing failures remain reproducible in an untouched `1034671` checkout on this machine: four MCP/Supabase credential-storage cases call the Unix-only `os.fchmod`, and one consultation deadline test exceeds its short timing window. This branch does not modify either backend subsystem. Full-suite green status is therefore not claimed. Real model execution was not tested; model authorization remains unconfigured.

## Reproduce

Run `npm run vsf:setup`, restart the platform, build the Command Centre, and start its gateway against out-v3. With Chrome installed:

```sh
npm --prefix command-centre run test:performance
```

Set `VSF_URL` to use another gateway origin (the verification used port 8082); `PLAYWRIGHT_CHANNEL` defaults to `chrome`. The script performs read-only API requests, temporarily pauses the browser's own animation, and writes its report and chart capture to git-ignored `test-results/`. It does not change the farm clock or send agent messages.
