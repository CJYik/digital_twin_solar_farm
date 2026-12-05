# Browser GPU selection and camera responsiveness

The local Edge WebGL context reported AMD Radeon(TM) Graphics, while the embedded browser reported NVIDIA GeForce GTX 1650. The windows also differed in size (1698×776 versus 770×724 CSS pixels). This established different GPU and pixel workloads, not a controlled browser benchmark.

The operator explicitly requested NVIDIA for Edge and approved restarting Edge with its tabs restored. Windows' per-app GPU preference was saved for the verified Edge executable, its previous value was backed up outside this repository, and Edge was normally closed before stopping its remaining background processes. After reopening, the farm's own WebGL context reported NVIDIA GTX 1650. The user's tabs and observed unsent Farm Manager draft were restored. This Windows preference is machine-local; cloning this repository does not configure another computer.

## Rendering changes

- Request a high-performance WebGL context. This is a browser hint, not proof of GPU selection; the actual renderer must be checked.
- On NVIDIA, allow up to four million rendered pixels and DPR 2, preferring at least 1.5 DPR before adaptation. The resolution scale has a 0.8 floor to preserve sharpness. Other GPUs use a 1.5-million-pixel budget and a wider fallback range.
- Use multisampling in the scene render target rather than also allocating an antialiased default framebuffer for fullscreen postprocessing. Default scene MSAA is 2×; the existing `#hq` override keeps 4× MSAA.
- Adapt continuously after 30 warm-up frames. Sustained slow frames reduce ambient occlusion, decorative grass and shadow resolution; recovery requires a longer fast window. Resize recalculates the rendering budget.
- Suspend expensive ambient-occlusion/depth effects while orbiting and briefly during camera damping.
- Coalesce hover picks to at most 20 per second and skip them while dragging. Click selection remains synchronous. Pointer release/cancellation also clears interaction state when a story consumes the click event.

The original 3D prototype remains unchanged; `assemble_farm.py` applies the renderer settings and includes the quality fragment when generating `main.js`.

## Verification

With the final code in Edge, the GTX 1650 rendered a 2547×1164 buffer in a 1698×776 viewport (DPR 1.5). Following warm-up and adaptive recovery, three two-second diagnostic windows reported **60.4, 55.5 and 62.3 FPS**, with AO enabled, 70,000 grass instances and a 4096 shadow map. Earlier startup windows were slower. These are observed samples for this machine and scene, not a guaranteed minimum for every view, window or GPU.

Manual checks covered orbit dragging, returning to the whole-farm camera, story stage controls, the restored conversation draft and the updated live Helio page. No farm clock changes or agent messages were sent by the diagnostics.

- 74 Command Centre unit/regression tests passed, including pixel budgets, sustained adaptation, warm-up, gradual recovery, hover coalescing and drag cancellation.
- Both chart replay browser regressions passed.
- Root lint and Python typecheck passed.

For local measurements, open `index.html?case=inv09&perf=1` and inspect `[farm-perf]` console records. The opt-in probe reports actual GPU, viewport, buffer size, FPS, p90 frame time and hover costs; it makes no network requests. Without `perf`, diagnostics do not log.
