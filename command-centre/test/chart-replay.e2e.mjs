import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { chromium } from 'playwright';
import { createGateway } from '../gateway.mjs';

const now = Date.parse('2026-12-05T09:47:15+08:00');
let platform, gateway, browser, base;
const requests = [];
before(async () => {
  platform = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://local'); requests.push({ path: url.pathname, method: req.method });
    res.setHeader('Content-Type', 'application/json');
    if (url.pathname === '/health') return res.end(JSON.stringify({ ok: true, status: 'ready',
      playback: { time: new Date(now).toISOString(), paused: true, speed: 1 } }));
    if (url.pathname === '/api/v1/events') { res.setHeader('Content-Type', 'text/event-stream'); return res.write(': ready\n\n'); }
    let data = { items: [] };
    if (url.pathname === '/api/v1/history/chart') {
      const start = Date.parse(url.searchParams.get('start_time'));
      const end = Math.min(now, Date.parse(url.searchParams.get('end_time')));
      const count = Math.max(0, Math.floor((end - start) / 300000) + 1);
      data = { truncated: false, series: url.searchParams.get('ids').split(',').flatMap(id =>
        url.searchParams.get('metrics').split(',').map(metric => ({ id, metric,
          points: Array.from({ length: count }, (_, i) => [new Date(start + i * 300000).toISOString(),
            i === 140 ? null : Math.max(0, Math.sin((i - 72) / 144 * Math.PI)) * (metric === 'irradiance_w_m2' ? 900 : 100)]),
        }))) };
    }
    res.end(JSON.stringify({ ok: true, data }));
  });
  await new Promise(resolve => platform.listen(0, '127.0.0.1', resolve));
  gateway = createGateway({ backend: `http://127.0.0.1:${platform.address().port}`, agents: 'http://127.0.0.1:9', token: 'test' });
  await new Promise(resolve => gateway.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${gateway.address().port}`;
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
  for (const server of [gateway, platform]) { server?.closeAllConnections(); server?.close(); }
});
async function open() {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  page.errors = []; page.on('pageerror', error => page.errors.push(error.message));
  await page.route('**/index.html?view=dash', route => route.fulfill({ contentType: 'text/html', body: '<title>Map fixture</title>' }));
  await page.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//, route => route.abort());
  await page.goto(`${base}/dashboard.html`);
  await page.waitForFunction(() => !document.querySelector('#cReplay').disabled);
  return page;
}
const width = page => page.locator('#csvg clipPath rect').getAttribute('width').then(Number);

test('daily curves reveal in ten seconds, pause/resume/restart locally, without more history requests or clock writes', async () => {
  const page = await open();
  try {
    await page.locator('#cDay').selectOption(String(Date.parse('2026-11-21T00:00:00+08:00')));
    await page.waitForFunction(() => !document.querySelector('#cReplay').disabled);
    const full = await width(page), button = page.locator('#cReplay');
    // The operator explicitly kept the existing technical data-source disclosure.
    await page.locator('#srcBtn').click();
    assert.match(await page.locator('#csrc').innerText(), /GET \/history\/chart/);
    assert.equal(await page.locator('#csrc').isVisible(), true);
    await page.locator('#srcBtn').click();
    const loaded = requests.filter(r => r.path === '/api/v1/history/chart').length;
    await button.click(); assert.ok((await width(page)) < full * 0.05);
    await page.waitForTimeout(2500);
    const partial = await width(page); assert.ok(partial > full * 0.2 && partial < full * 0.4);
    await button.click(); assert.equal(await button.textContent(), 'Resume');
    assert.equal(Number((await page.locator('#cReplayTime').textContent()).split(':')[1]) % 5, 0);
    const paused = await width(page); await page.waitForTimeout(500); assert.equal(await width(page), paused);
    await page.mouse.move(0, 0);
    await button.click(); assert.equal(await button.textContent(), 'Pause');
    await page.locator('#cRestart').click(); assert.ok((await width(page)) < full * 0.05);
    const started = Date.now();
    await page.waitForFunction(() => document.querySelector('#cReplay').textContent === 'Replay', null, { timeout: 12500 });
    assert.ok(Date.now() - started >= 9500 && Date.now() - started < 12500);
    assert.equal(await page.locator('#cReplayTime').textContent(), '23:55');
    assert.ok((await width(page)) > full * 0.99);
    assert.equal(requests.filter(r => r.path === '/api/v1/history/chart').length, loaded);
    assert.equal(requests.filter(r => r.method !== 'GET').length, 0);
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
});

test('today ends at the latest observation; changing date/view resets and empty data disables replay', async () => {
  const page = await open();
  try {
    const button = page.locator('#cReplay');
    await button.click();
    await page.waitForFunction(() => document.querySelector('#cReplay').textContent === 'Replay', null, { timeout: 12500 });
    assert.equal(await page.locator('#cReplayTime').textContent(), '09:45');
    await button.click();
    await page.locator('[data-v="inv"]').click();
    await page.waitForFunction(() => !document.querySelector('#cReplay').disabled);
    assert.equal(await button.textContent(), 'Replay');
    assert.equal(await page.locator('#csvg [data-chart-curves] path').count(), 18);
    await button.click(); await page.locator('[data-v="days"]').click();
    assert.equal(await button.isVisible(), false);
    await page.route('**/api/v1/history/chart?**', route => route.fulfill({ json: { ok: true, data: { series: [] } } }));
    await page.locator('[data-v="plant"]').click();
    await page.waitForFunction(() => !!document.querySelector('#csvg clipPath'));
    assert.equal(await button.isDisabled(), true);
    assert.equal(await page.locator('#cRestart').isVisible(), false);
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
});
