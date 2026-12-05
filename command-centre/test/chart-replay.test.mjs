import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createChartReplay, observationAt } from '../src/dash/chartReplay.js';

function setup() {
  let time = 0, id = 0, visible = true;
  const frames = new Map(), changes = [];
  const replay = createChartReplay({ now: () => time,
    requestFrame: fn => { frames.set(++id, fn); return id; }, cancelFrame: key => frames.delete(key),
    isVisible: () => visible, onChange: value => changes.push(value) });
  return { replay, changes, frames,
    step(at) { time = at; const pending = [...frames.values()]; frames.clear(); pending.forEach(fn => fn(time)); },
    set visible(value) { visible = value; } };
}
test('replay reveals a chart from zero to complete in five seconds and can replay again', () => {
  const s = setup(); s.replay.load(true); s.replay.play();
  assert.deepEqual(s.changes.at(-1), { state: 'playing', progress: 0 });
  s.step(2500); assert.equal(s.changes.at(-1).progress, 0.5);
  s.step(5000); assert.deepEqual(s.changes.at(-1), { state: 'finished', progress: 1 });
  assert.equal(s.frames.size, 0);
  s.replay.play(); assert.equal(s.changes.at(-1).progress, 0);
  s.step(20000); assert.equal(s.replay.state, 'finished');
});
test('pause preserves progress; resume spends only the remaining playback time', () => {
  const s = setup(); s.replay.load(true); s.replay.play(); s.step(1250); s.replay.pause();
  assert.equal(s.frames.size, 0); s.step(100000);
  assert.deepEqual(s.changes.at(-1), { state: 'paused', progress: 0.25 });
  s.replay.play(); s.step(103750);
  assert.deepEqual(s.changes.at(-1), { state: 'finished', progress: 1 });
});
test('hidden charts pause; changing the dataset cancels old callbacks and disables empty replay', () => {
  const s = setup(); s.replay.load(true); s.replay.play(); s.step(1000);
  s.visible = false; s.step(1100); assert.equal(s.replay.state, 'paused');
  s.replay.load(false); s.step(20000); s.replay.play();
  assert.equal(s.replay.state, 'unavailable'); assert.equal(s.frames.size, 0);
  s.visible = true; s.replay.load(true); s.replay.play(); s.step(21000); s.replay.restart();
  assert.equal(s.changes.at(-1).progress, 0); assert.equal(s.frames.size, 1);
});
test('cursor reads preserve nulls and gaps and never select future observations', () => {
  const points = [{ t: 0, v: 3 }, { t: 300000, v: null }, { t: 900000, v: 7 }];
  assert.equal(observationAt(points, -1), null);
  assert.deepEqual(observationAt(points, 200000), points[0]);
  assert.deepEqual(observationAt(points, 450000), points[1]);
  assert.equal(observationAt(points, 600000), null);
  assert.deepEqual(observationAt(points, 900000), points[2]);
});
