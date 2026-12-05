import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DAY, SAMPLE, normalizeSeries, replayWindow, telemetryAt, recordsAt } from '../src/dash/dayData.js';
import { createChartReplay } from '../src/dash/chartReplay.js';

const day = Date.parse('2026-12-05T00:00:00+08:00');
const series = end => [{ points: Array.from({ length: end / SAMPLE + 1 }, (_, i) => ({ t: day + i * SAMPLE, v: i })) }];

test('24 hours take 5 seconds, half a day 2.5 seconds, and six hours 1.25 seconds', () => {
  assert.equal(replayWindow(day, series(DAY - SAMPLE), day + DAY).duration, 5000);
  assert.equal(replayWindow(day, series(DAY / 2), day + DAY / 2).duration, 2500);
  assert.equal(replayWindow(day, series(DAY / 4), day + DAY / 4).duration, 1250);
  assert.equal(replayWindow(day, [{ points: [{ t: day + DAY, v: 1 }, { t: day, v: null }] }], day + DAY).available, false);
});

test('two replay controllers progress independently with different available windows', () => {
  let time = 0;
  const settings = { now: () => time, requestFrame: () => 1, cancelFrame: () => {} };
  const full = createChartReplay(settings), half = createChartReplay(settings);
  full.load(true, 5000); half.load(true, 2500); full.play();
  time = 1000; half.play(); full.pause();
  time = 3500; half.pause();
  assert.equal(full.state, 'paused'); assert.equal(half.state, 'finished');
});

test('snapshots preserve missing readings and use the selected date for plant totals', () => {
  const data = normalizeSeries({ series: Array.from({ length: 12 }, (_, i) => ({ id: `INV-${String(i + 1).padStart(2, '0')}`,
    metric: 'ac_power_kw', points: [[new Date(day).toISOString(), 10], [new Date(day + SAMPLE).toISOString(), i === 0 ? null : 20]] })) });
  assert.equal(telemetryAt(data, day).realtime.ac_power_kw, 120);
  assert.equal(telemetryAt(data, day + SAMPLE).realtime.ac_power_kw, null);
  assert.equal(telemetryAt(data, day + 2 * SAMPLE).realtime.ac_power_kw, null);
});

test('historical records exclude future openings and mask future resolution and ticket replies', () => {
  const rows = [{ opened_at: new Date(day).toISOString(), closed_at: new Date(day + DAY).toISOString(),
    status: 'closed', diagnosis: 'Broken module', resolution: 'Replaced', cost_rm: 400,
    replies: JSON.stringify([{ ts: new Date(day).toISOString() }, { ts: new Date(day + DAY).toISOString() }]) },
  { opened_at: new Date(day + DAY).toISOString() }];
  const [row] = recordsAt(rows, day + DAY / 2);
  assert.equal(recordsAt(rows, day + DAY / 2).length, 1);
  assert.equal(row.status, 'open'); assert.equal(row.diagnosis, null); assert.equal(row.cost_rm, null);
  assert.equal(row.replies.length, 1); assert.equal(rows[0].diagnosis, 'Broken module');
});
