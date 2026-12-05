import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

globalThis.window = {};
const { api } = await import('../src/shared/api.js');
const start = '2026-11-21T00:00:00+08:00', end = '2026-11-21T23:59:59+08:00';
let calls;
beforeEach(() => { calls = []; });

test('day charts use the complete operator history endpoint and preserve all 288 samples', async () => {
  const points = Array.from({ length: 288 }, (_, i) => [new Date(Date.parse(start) + i * 300000).toISOString(), i]);
  globalThis.fetch = async url => {
    const u = new URL(url, 'http://localhost'); calls.push(u);
    const series = [{ id: 'EMI-01', metric: 'irradiance_w_m2', points }];
    return { ok: true, json: async () => ({ ok: true, data: { series, sampling: 'complete', truncated: false } }) };
  };
  const result = await api.history('EMI-01', 'irradiance_w_m2', start, end);
  assert.equal(calls[0].pathname, '/api/v1/history/chart');
  assert.equal(calls[0].searchParams.get('interval'), '5m');
  assert.deepEqual(result.series[0].points, points);
});

test('plant power sums twelve aligned samples and keeps a missing inverter reading unknown', async () => {
  const time = '2026-11-21T12:05:00+08:00';
  globalThis.fetch = async url => {
    calls.push(new URL(url, 'http://localhost'));
    const series = Array.from({ length: 12 }, (_, i) => ({
      id: `INV-${String(i + 1).padStart(2, '0')}`, metric: 'ac_power_kw',
      points: [[start, i + 1], [time, i === 4 ? null : i + 1]],
    }));
    return { ok: true, json: async () => ({ ok: true, data: { series, truncated: false } }) };
  };
  const result = await api.history('plant-a', 'ac_power_kw', start, end);
  assert.equal(calls[0].pathname, '/api/v1/history/chart');
  assert.deepEqual(result.series[0].points, [[start, 78], [time, null]]);
});

test('a partial history response is reported instead of plotted as a full curve', async () => {
  globalThis.fetch = async () => ({ ok: true, json: async () => ({ ok: true, data: { series: [], truncated: true } }) });
  await assert.rejects(api.history('EMI-01', 'irradiance_w_m2', start, end), /incomplete/i);
});
