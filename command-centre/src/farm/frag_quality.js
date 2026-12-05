// Adapt again after resizing and during later scene changes, not just the first 150 frames.
let LOWQ = false, interactionUntil = 0, wasInteracting = false;
const quality = createRenderQuality({ locked: FORCE_HQ, initialLevel: RENDER_BUDGET.initialLevel, onChange: applyQuality });
function applyQuality() {
  const profile = QUALITY_LEVELS[quality.level];
  LOWQ = !FORCE_HQ && quality.level > 0;
  const ratio = FORCE_HQ ? Math.min(devicePixelRatio, 1.75)
    : fitPixelRatio(innerWidth, innerHeight, devicePixelRatio, profile.scale, RENDER_BUDGET);
  if (Math.abs(PR - ratio) > .01) {
    PR = ratio; renderer.setPixelRatio(PR); composer.setPixelRatio(PR); sizeTilt();
  }
  const shadowSize = FORCE_HQ ? 4096 : quality.level === 0 ? RENDER_BUDGET.shadow : profile.shadow;
  if (sun.shadow.mapSize.x !== shadowSize) {
    sun.shadow.mapSize.set(shadowSize, shadowSize);
    if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
    sun.shadow.needsUpdate = true;
  }
  if (GRASS) GRASS.count = Math.min(profile.grass, GRASS.instanceMatrix.count);
  gtao.enabled = (FORCE_HQ || profile.ao) && performance.now() >= interactionUntil;
}
controls.addEventListener('start', () => { interactionUntil = Infinity; gtao.enabled = false; });
controls.addEventListener('end', () => { interactionUntil = performance.now() + 350; });
// A story's capture-phase click handler can consume pointerup before OrbitControls sees it.
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => {
  interactionUntil = performance.now() + 350; hoverPicker.end();
}, true);
function adaptQuality(rdt) {
  quality.sample(rdt);
  const interacting = performance.now() < interactionUntil;
  if (interacting !== wasInteracting) { wasInteracting = interacting; applyQuality(); }
}
applyQuality();
