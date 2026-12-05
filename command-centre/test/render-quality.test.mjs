import { test } from 'node:test';
import assert from 'node:assert/strict';
import { QUALITY_LEVELS, createRenderQuality, fitPixelRatio, createHoverPicker, renderBudget } from '../src/farm/renderQuality.js';

test('pixel budget bounds large and HiDPI buffers without enlarging a low-DPI viewport', () => {
  for (const [w, h, dpr] of [[3840, 2160, 2], [1920, 1080, 2], [770, 724, 1.25]]) {
    const ratio = fitPixelRatio(w, h, dpr);
    assert.ok(w * h * ratio * ratio <= 1500001); assert.ok(ratio <= dpr);
  }
  assert.equal(fitPixelRatio(800, 600, 1), 1);
});
test('sustained slow frames reduce quality again after startup; recovery is slower and bounded', () => {
  const changes = [], q = createRenderQuality({ onChange: (_, level) => changes.push(level) });
  for (let i = 0; i < 100; i++) q.sample(.1);
  assert.equal(q.level, 3); assert.deepEqual(changes, [1, 2, 3]);
  for (let i = 0; i < 600; i++) q.sample(1 / 60);
  assert.equal(q.level, 2);
  const locked = createRenderQuality({ locked: true });
  for (let i = 0; i < 100; i++) locked.sample(.1);
  assert.equal(locked.level, 0);
});
test('NVIDIA receives a sharper rendering budget while integrated GPUs retain a bounded fallback', () => {
  const high = renderBudget('ANGLE (NVIDIA, NVIDIA GeForce GTX 1650, D3D11)');
  assert.equal(fitPixelRatio(1698, 776, 1.125, 1, high), 1.5);
  assert.ok(Math.abs(fitPixelRatio(1698, 776, 1.125, .6, high) - 1.2) < .0001);
  assert.equal(high.shadow, 4096);
  const fallback = renderBudget('AMD Radeon(TM) Graphics');
  assert.ok(fitPixelRatio(1698, 776, 1.125, 1, fallback) < 1.125);
  const ratio = fitPixelRatio(3840, 2160, 2, 1, high);
  assert.ok(3840 * 2160 * ratio * ratio <= 4000001);
});
test('the first farm frame starts lighter on an ordinary GPU and preserves full-detail mode', () => {
  const initialLevel = renderBudget('Intel UHD Graphics').initialLevel;
  const quality = createRenderQuality({ initialLevel });
  assert.equal(QUALITY_LEVELS[quality.level].ao, false);
  assert.equal(QUALITY_LEVELS[quality.level].grass, 20000);
  assert.equal(createRenderQuality({initialLevel, locked:true}).level, 0);
  assert.equal(renderBudget('NVIDIA GeForce').initialLevel, 0);
});
test('initial shader compilation does not immediately discard high-resolution quality', () => {
  const q = createRenderQuality();
  for (let i = 0; i < 30; i++) q.sample(.1);
  assert.equal(q.level, 0);
  for (let i = 0; i < 90; i++) q.sample(1 / 60);
  assert.equal(q.level, 0);
});
test('hidden-tab gaps do not lower quality and isolated slow frames do not cause oscillation', () => {
  const q = createRenderQuality();
  for (let i = 0; i < 100; i++) { q.sample(2); q.sample(1 / 60); }
  assert.equal(q.level, 0);
});
test('hundreds of pointer events coalesce; dragging cancels pending picks and stationary hover still works', () => {
  let time = 0, next = 0; const frames = new Map(), picks = [], shown = [];
  const p = createHoverPicker({ pick: e => { picks.push(e); return 'panel'; }, show: hit => shown.push(hit), hide: () => {},
    requestFrame: fn => { frames.set(++next, fn); return next; }, cancelFrame: id => frames.delete(id), now: () => time });
  const step = () => { const callbacks = [...frames.values()]; frames.clear(); callbacks.forEach(fn => fn()); };
  for (let i = 0; i < 200; i++) p.move({ clientX: i, clientY: 3, buttons: 0 });
  step(); assert.equal(picks.length, 1); assert.equal(picks[0].clientX, 199);
  p.move({ clientX: 2, buttons: 0 }); p.start(); step(); assert.equal(picks.length, 1);
  p.move({ clientX: 3, buttons: 1 }); step(); assert.equal(picks.length, 1);
  p.end(); time = 60; p.move({ clientX: 4, buttons: 0 }); step();
  assert.equal(picks.length, 2); assert.deepEqual(shown, ['panel', 'panel']);
});
