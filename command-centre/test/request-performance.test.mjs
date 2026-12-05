import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.window = {};
const { api, get, post } = await import('../src/shared/api.js');
const reply = data => ({ ok: true, json: async () => ({ ok: true, data }) });

test('concurrent reads share one request but subsequent reads are fresh', async () => {
  let count = 0, finish;
  globalThis.fetch = () => { count++; return new Promise(resolve => { finish = resolve; }); };
  const reads = Array.from({ length: 20 }, () => get('/same'));
  assert.equal(count, 1);
  finish(reply({ value: 1 }));
  assert.deepEqual(await Promise.all(reads), Array(20).fill({ value: 1 }));
  globalThis.fetch = async () => { count++; return reply({ value: 2 }); };
  assert.deepEqual(await get('/same'), { value: 2 });
  assert.equal(count, 2);
});

test('failed reads can retry; distinct queries and mutations are never combined', async () => {
  globalThis.fetch = async () => { throw new Error('offline'); };
  await assert.rejects(get('/retry'), /Cannot reach/);
  let count = 0;
  globalThis.fetch = async () => { count++; return reply({}); };
  await Promise.all([get('/retry'), get('/retry', { id: 1 }), get('/retry', { id: 2 }), post('/change', {}), post('/change', {})]);
  assert.equal(count, 5);
});

test('18 string histories use one request and preserve 288 observations each', async () => {
  const ids = Array.from({ length: 18 }, (_, i) => `INV-12.PV${String(i + 1).padStart(2, '0')}`);
  const points = Array.from({ length: 288 }, (_, i) => [new Date(Date.UTC(2026, 10, 21, 0, i * 5)).toISOString(), i]);
  const calls = [];
  globalThis.fetch = async url => {
    const u = new URL(url, 'http://local'); calls.push(u);
    return reply({ series: u.searchParams.get('ids').split(',').map(id => ({ id, metric: 'current_a', points })) });
  };
  const data = await api.history(ids, 'current_a', '2026-11-21T00:00:00+08:00', '2026-11-21T23:59:59+08:00');
  assert.equal(calls.length, 1);
  assert.equal(data.series.length, 18);
  assert.ok(data.series.every(series => series.points.length === 288));
});

test('a mutation fences old reads without evicting a newer pending read', async () => {
  const reads = [];
  let count = 0;
  globalThis.fetch = async (_url, options) => {
    count++;
    if (options.method === 'POST') return reply({});
    return new Promise(resolve => reads.push(resolve));
  };
  const old = get('/telemetry');
  await post('/clock', { paused: true });
  const fresh = get('/telemetry');
  reads[0](reply({ value: 'old' }));
  await old;
  const shared = get('/telemetry');
  assert.equal(count, 3);
  reads[1](reply({ value: 'fresh' }));
  assert.deepEqual(await fresh, { value: 'fresh' });
  assert.deepEqual(await shared, { value: 'fresh' });
});

test('batches stay within 48 series and split incompatible device metrics', async () => {
  const calls = [];
  globalThis.fetch = async url => { calls.push(new URL(url, 'http://local')); return reply({ series: [] }); };
  await api.history(Array.from({ length: 55 }, (_, i) => `INV-12.PV${i}`), ['current_a', 'voltage_v'], 'start', 'end');
  assert.deepEqual(calls.map(u => u.searchParams.get('ids').split(',').length), [20, 20, 15]);
  calls.length = 0;
  await api.history(Array.from({ length: 18 }, (_, i) => `INV-12.PV${i}`), ['a', 'b', 'c', 'd'], 'start', 'end');
  assert.deepEqual(calls.map(u => u.searchParams.get('ids').split(',').length), [12, 6]);
  calls.length = 0;
  await api.history(['EMI-01', 'INV-01'], ['irradiance_w_m2', 'ac_power_kw'], 'start', 'end');
  assert.deepEqual(calls.map(u => u.searchParams.get('metrics')).sort(), ['ac_power_kw', 'irradiance_w_m2']);
});
