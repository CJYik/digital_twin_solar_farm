// Local chart playback only: this controller never reads or changes the farm clock.
export function createChartReplay({
  duration = 5000, now = () => performance.now(),
  requestFrame = fn => requestAnimationFrame(fn), cancelFrame = id => cancelAnimationFrame(id),
  isVisible = () => true, onChange = () => {},
} = {}) {
  let state = 'unavailable', elapsed = duration, previous = 0, frame = null, available = false;
  const emit = () => onChange({ state, progress: elapsed / duration });
  const cancel = () => { if (frame !== null) cancelFrame(frame); frame = null; };
  const advance = at => {
    elapsed = Math.min(duration, elapsed + Math.max(0, at - previous));
    previous = at;
  };
  function tick(at) {
    frame = null;
    if (state !== 'playing') return;
    if (!isVisible()) { pause(); return; }
    advance(at);
    if (elapsed >= duration) state = 'finished';
    emit();
    if (state === 'playing') frame = requestFrame(tick);
  }
  function play() {
    if (!available || state === 'playing') return;
    if (state !== 'paused') elapsed = 0;
    previous = now(); state = 'playing'; emit();
    frame = requestFrame(tick);
  }
  function pause() {
    if (state !== 'playing') return;
    advance(now()); cancel();
    state = elapsed >= duration ? 'finished' : 'paused'; emit();
  }
  return {
    get state() { return state; },
    get active() { return state === 'playing' || state === 'paused'; },
    load(ready, milliseconds = duration) { cancel(); duration = Math.max(1, milliseconds); available = ready; elapsed = duration; state = ready ? 'idle' : 'unavailable'; emit(); },
    play, pause,
    restart() { if (!available) return; cancel(); state = 'idle'; play(); },
  };
}

// Last actual observation at or before the cursor; missing samples stay missing.
export function observationAt(points, time) {
  let lo = 0, hi = points.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (points[mid].t <= time) lo = mid + 1; else hi = mid;
  }
  const point = points[lo - 1];
  return point && time - point.t < 300000 ? point : null;
}
