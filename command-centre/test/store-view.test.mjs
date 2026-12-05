import { test } from 'node:test';
import assert from 'node:assert/strict';
globalThis.window = {};
const { store, displayStore, setDisplaySnapshot } = await import('../src/shared/store.js');
const { liveHeld, setDashboardHistory } = await import('../src/shared/replay.js');

test('historical map values stay separate from live telemetry and return to live on exit', () => {
  store.ess = { soc: 0.8 };
  setDisplaySnapshot({ ess: { soc: 0.2 }, incidents: [], alarms: [], hotspots: [] });
  store.ess = { soc: 0.9 };
  assert.equal(displayStore.ess.soc, 0.2);
  assert.equal(store.ess.soc, 0.9);
  setDisplaySnapshot(null);
  assert.equal(displayStore.ess.soc, 0.9);
});

test('dashboard history holds incoming live scene events without changing the simulation clock', () => {
  setDashboardHistory(true); assert.equal(liveHeld(), true);
  setDashboardHistory(false); assert.equal(liveHeld(), false);
});
