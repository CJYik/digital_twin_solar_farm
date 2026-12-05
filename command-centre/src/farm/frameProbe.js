// Opt-in local diagnostics, enabled only with ?perf=1. No network or farm state changes.
export function createFrameProbe(enabled, details) {
  let previous = null, elapsed = 0, intervals = [], picks = 0, pickMs = 0;
  return {
    enabled,
    pick(ms) { if (enabled) { picks++; pickMs += ms; } },
    frame(at) {
      if (!enabled) return;
      if (previous !== null) { const dt = at - previous; if (dt < 500) { intervals.push(dt); elapsed += dt; } }
      previous = at;
      if (elapsed < 2000) return;
      const sorted = intervals.slice().sort((a, b) => a - b);
      console.info('[farm-perf]', JSON.stringify({ fps: Math.round(intervals.length * 10000 / elapsed) / 10,
        p90ms: Math.round(sorted[Math.floor(sorted.length * .9)] * 10) / 10,
        hoverPicks: picks, hoverMs: Math.round(pickMs * 10) / 10, ...details() }));
      elapsed = 0; intervals = []; picks = 0; pickMs = 0;
    },
  };
}
