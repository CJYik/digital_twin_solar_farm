// Limit fill rate on large/HiDPI windows, then adapt continuously to sustained frame time.
const DEFAULT_BUDGET = { initialLevel: 1, pixels: 1500000, maxDpr: 1.5, minDpr: 0, minScale: 0, shadow: 2048, samples: 2 };
export function renderBudget(gpu = '') {
  return /NVIDIA|GeForce/i.test(gpu)
    ? { initialLevel: 0, pixels: 4000000, maxDpr: 2, minDpr: 1.5, minScale: .8, shadow: 4096, samples: 2 }
    : DEFAULT_BUDGET;
}
export function fitPixelRatio(width, height, dpr, scale = 1, budget = DEFAULT_BUDGET) {
  return Math.min(Math.max(dpr, budget.minDpr), budget.maxDpr,
    Math.sqrt(budget.pixels / Math.max(1, width * height))) * Math.max(scale, budget.minScale);
}
export const QUALITY_LEVELS = [
  { scale: 1, ao: true, grass: 70000, shadow: 2048 },
  { scale: 1, ao: false, grass: 20000, shadow: 1024 },
  { scale: .8, ao: false, grass: 10000, shadow: 1024 },
  { scale: .6, ao: false, grass: 5000, shadow: 512 },
];
export function createRenderQuality({ locked = false, initialLevel = 0, onChange = () => {}, warmupFrames = 30 } = {}) {
  let level = locked ? 0 : initialLevel, elapsed = 0, frames = 0, slow = 0, fast = 0, cooldown = 0, warmup = warmupFrames;
  return {
    get level() { return level; },
    sample(seconds) {
      if (locked || seconds <= 0 || seconds >= .5) return;
      if (warmup > 0) { warmup--; return; }
      elapsed += seconds; frames++;
      if (elapsed < 1) return;
      const average = elapsed / frames;
      cooldown = Math.max(0, cooldown - elapsed);
      slow = average > 1 / 35 ? slow + elapsed : 0;
      fast = average < 1 / 55 ? fast + elapsed : 0;
      const lower = average > .055 || slow >= 2;
      const higher = fast >= 8 && cooldown === 0;
      if ((lower && level < QUALITY_LEVELS.length - 1) || (higher && level > 0)) {
        level += lower ? 1 : -1; slow = fast = 0; cooldown = 5; onChange(QUALITY_LEVELS[level], level);
      }
      elapsed = frames = 0;
    },
  };
}

// A drag needs no hover raycast. Coalesce high-frequency pointer events to one pending pick.
export function createHoverPicker({ pick, show, hide, requestFrame = fn => requestAnimationFrame(fn),
  cancelFrame = id => cancelAnimationFrame(id), now = () => performance.now(), interval = 50 }) {
  let pending = null, frame = null, dragging = false, last = -Infinity;
  function cancel() { if (frame !== null) cancelFrame(frame); frame = null; pending = null; }
  function run() {
    frame = null;
    if (!pending || dragging) return;
    if (now() - last < interval) { frame = requestFrame(run); return; }
    const event = pending; pending = null; last = now(); show(pick(event), event);
  }
  return {
    move(event) { if (dragging || event.buttons) return; pending = { clientX: event.clientX, clientY: event.clientY }; if (frame === null) frame = requestFrame(run); },
    start() { dragging = true; cancel(); hide(); },
    end() { dragging = false; },
    leave() { cancel(); hide(); },
  };
}
