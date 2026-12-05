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
    const url = new URL(req.url, 'http://local'); requests.push({ path: url.pathname, search: url.search, method: req.method });
    res.setHeader('Content-Type', 'application/json');
    if (url.pathname === '/health') return res.end(JSON.stringify({ ok: true, status: 'ready',
      playback: { time: new Date(now).toISOString(), paused: true, speed: 1 } }));
    if (url.pathname === '/api/v1/events') { res.setHeader('Content-Type', 'text/event-stream'); return res.write(': ready\n\n'); }
    let data = { items: [] };
    if (url.pathname.endsWith('/history-records')) data = { hist_incidents: [{
      incident_id: 'HI-1001', opened_at: '2026-10-01T08:00:00+08:00', closed_at: '2026-10-02T15:00:00+08:00',
      title: 'Historical soiling', symptom: 'Low current', diagnosis: 'Dust', resolution: 'Cleaned', cost_rm: 300, status: 'closed',
      targets: ['INV-09.PV07'],
    }], hist_tasks: [], hist_tickets: [] };
    if (url.pathname === '/api/v1/incidents' && !url.searchParams.get('status')) data = {
      items: Array.from({ length: url.searchParams.get('cursor') ? 1 : 50 }, (_, i) => ({
        incident_id: `INC-${url.searchParams.get('cursor') ? 51 : i + 1}`, opened_at: '2026-11-01T08:00:00+08:00', title: 'Recorded incident', status: 'open',
      })), next_cursor: url.searchParams.get('cursor') ? null : 'page2',
    };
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
async function open(mockClock = false) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  page.errors = []; page.on('pageerror', error => page.errors.push(error.message));
  await page.route('**/index.html?view=dash', route => route.fulfill({ contentType: 'text/html', body: '<title>Map fixture</title>' }));
  await page.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//, route => route.abort());
  if (mockClock) await page.clock.install();
  await page.goto(`${base}/dashboard.html`);
  await page.waitForFunction(() => !document.querySelector('#cReplay').disabled && !document.querySelector('#dashboardDate').hasAttribute('aria-busy'));
  return page;
}
const width = page => page.locator('#csvg clipPath rect').getAttribute('width').then(Number);

test('daily curves reveal in five seconds, pause/resume/restart locally, without more history requests or clock writes', async () => {
  const page = await open(true);
  try {
    await page.locator('#dashboardDate').selectOption(String(Date.parse('2026-11-21T00:00:00+08:00')));
    await page.waitForFunction(() => !document.querySelector('#cReplay').disabled);
    const full = await width(page), button = page.locator('#cReplay');
    assert.equal(await page.locator('#csvg [data-chart-curves] path:not([stroke])').count(), 2, 'missing observations leave a gap in the area fill');
    // The operator explicitly kept the existing technical data-source disclosure.
    await page.locator('#srcBtn').click();
    assert.match(await page.locator('#csrc').innerText(), /GET \/history\/chart/);
    assert.equal(await page.locator('#csrc').isVisible(), true);
    await page.locator('#srcBtn').click();
    await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
    const loaded = requests.filter(r => r.path === '/api/v1/history/chart').length;
    await button.click(); assert.ok((await width(page)) < full * 0.05);
    await page.clock.runFor(1250);
    const partial = await width(page); assert.ok(partial > full * 0.2 && partial < full * 0.4);
    await button.click(); assert.equal(await button.textContent(), 'Resume');
    assert.equal(Number((await page.locator('#cReplayTime').textContent()).split(':')[1]) % 5, 0);
    const paused = await width(page); await page.clock.runFor(500); assert.equal(await width(page), paused);
    await page.mouse.move(0, 0);
    await button.click(); assert.equal(await button.textContent(), 'Pause');
    await page.locator('#cRestart').click(); assert.ok((await width(page)) < full * 0.05);
    const started = await page.evaluate(() => performance.now());
    await page.clock.runFor(4700);
    assert.equal(await button.textContent(),'Pause', 'replay must not finish before five seconds');
    await page.clock.runFor(400);
    assert.equal(await button.textContent(),'Replay');
    const elapsed = await page.evaluate(() => performance.now()) - started;
    assert.ok(elapsed >= 5000 && elapsed < 5200);
    assert.equal(await page.locator('#cReplayTime').textContent(), '24:00');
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
    const started = Date.now();
    await button.click();
    await page.waitForFunction(() => document.querySelector('#cReplay').textContent === 'Replay', null, { timeout: 6500 });
    assert.equal(await page.locator('#cReplayTime').textContent(), '09:45');
    assert.ok(Date.now() - started < 3000, 'incomplete day must finish proportionally sooner');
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

test('unified date controls snapshots and all case pages; battery and power replay independently without clock writes', async () => {
  const page = await open();
  try {
    await page.waitForFunction(() => document.querySelectorAll('#cases>li').length === 52);
    await page.locator('#cases details').filter({ hasText: 'Historical soiling' }).locator('summary').click();
    assert.match(await page.locator('#cases').innerText(), /Cause\s+Dust/);
    assert.match(await page.locator('#cases').innerText(), /RM 300/);
    assert.equal(await page.locator('select').count(), 1, 'one date selector for the dashboard');
    const day = Date.parse('2026-11-21T00:00:00+08:00');
    await page.locator('#dashboardDate').selectOption(String(day));
    await page.waitForFunction(() => document.querySelector('#dateStatus').textContent === 'Historical data');
    assert.equal(await page.evaluate(() => window.__dash.selectedDay), day);
    await page.locator('#bReplay').click(); await page.waitForTimeout(600);
    assert.equal(await page.locator('#cReplay').textContent(), 'Replay');
    assert.equal(await page.locator('#pReplay').textContent(), 'Replay');
    await page.locator('#bReplay').click();
    const time = await page.locator('#bReplayTime').textContent();
    await page.locator('#cReplay').click(); await page.waitForTimeout(600);
    assert.equal(await page.locator('#bReplayTime').textContent(), time);
    assert.equal(await page.locator('#bReplay').textContent(), 'Resume');
    assert.equal(await page.locator('#cReplay').textContent(), 'Pause');
    await page.locator('#dashboardDate').selectOption(String(Date.parse('2026-10-01T00:00:00+08:00')));
    await page.waitForFunction(() => document.querySelector('#dateStatus').textContent === 'Historical data' && !document.querySelector('#dashboardDate').hasAttribute('aria-busy'));
    assert.equal(await page.locator('#bReplay').textContent(), 'Replay');
    assert.equal(await page.locator('#cReplay').textContent(), 'Replay');
    assert.equal(await page.locator('#cases>li').count(), 1);
    await page.locator('#cases summary').click();
    assert.doesNotMatch(await page.locator('#cases').innerText(), /Cleaned|Cause Dust/);
    for (const viewport of [{ width: 1920, height: 1080 }, { width: 390, height: 844 }]) {
      await page.setViewportSize(viewport); await page.locator('[data-bv="day"]').click();
      const bounds = await page.locator('#bDayV').evaluate(el => {
        const card = el.closest('.card').getBoundingClientRect(), chart = el.querySelector('svg').getBoundingClientRect(), legend = el.querySelector('.clegend').getBoundingClientRect();
        return { cardBottom: card.bottom, chartBottom: chart.bottom, legendBottom: legend.bottom, chartHeight: chart.height };
      });
      assert.ok(bounds.cardBottom >= bounds.chartBottom && bounds.cardBottom >= bounds.legendBottom);
      assert.ok(bounds.chartHeight >= 190);
      assert.ok((await page.locator('#dashboardDate').boundingBox()).y < (await page.locator('#batteryHeading').boundingBox()).y);
    }
    assert.equal(requests.filter(r => r.method !== 'GET').length, 0);
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
});

test('the selected historical day replays dashboard map snapshots without changing the farm clock', async () => {
  const page = await open(true);
  try {
    const day = Date.parse('2026-11-21T00:00:00+08:00');
    await page.locator('#dashboardDate').selectOption(String(day));
    await page.waitForFunction(() => !document.querySelector('#dashboardDate').hasAttribute('aria-busy'));
    assert.equal(await page.locator('#mapCard').isVisible(),true);
    assert.equal(await page.locator('#mapFrame').count(),1);
    const map = page.frameLocator('#mapFrame');
    await map.locator('title').waitFor({state:'attached'});
    await map.locator('html').evaluate(() => {
      window.snapshots = [];
      addEventListener('message', e => { if (e.data?.snapshot) window.snapshots.push(e.data); });
      parent.postMessage({type:'vsf:map-ready'}, location.origin);
    });
    await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
    await page.locator('#mapReplay').click();
    await page.clock.runFor(2500);
    const snapshot = await map.locator('html').evaluate(() => window.snapshots.at(-1));
    assert.equal(snapshot.historical,true);
    assert.ok(snapshot.farmTime >= day + 11.5 * 3600000 && snapshot.farmTime <= day + 12.5 * 3600000);
    const reading = snapshot.snapshot.inverters['INV-09'].ac_power_kw;
    assert.ok(reading > 99 && reading <= 100, 'the dashboard map receives the selected day near-noon reading');
    assert.match(await page.locator('#mapTitle').innerText(), /3D plant · historical/);
    assert.equal(await page.locator('#mapReplayTime').isVisible(),true);
    assert.equal(await page.locator('#cReplay').textContent(),'Replay');
    assert.equal(await page.locator('#mapFrame').count(),1);
    assert.equal(requests.filter(r => r.method !== 'GET').length,0);
    assert.deepEqual(page.errors,[]);
  } finally { await page.close(); }
});

test('unavailable history keeps today live readings and available case records', async () => {
  const page = await browser.newPage({viewport:{width:1440,height:1000}});
  try {
    await page.route('**/index.html?view=dash', route => route.fulfill({contentType:'text/html', body:'<title>Map fixture</title>'}));
    await page.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//, route => route.abort());
    await page.route('**/api/v1/plants/plant-a/realtime', route => route.fulfill({json:{ok:true,data:{ac_power_kw:847}}}));
    await page.route('**/api/v1/history/chart?**', route => route.fulfill({status:503,json:{ok:false}}));
    await page.goto(`${base}/dashboard.html`, {waitUntil:'domcontentloaded'});
    await page.waitForFunction(() => document.querySelector('#dateStatus').textContent.startsWith('Data unavailable'));
    assert.equal(await page.locator('#gnum').innerText(),'847');
    assert.equal(await page.locator('#cases>li').count(),52);
    assert.equal(await page.locator('#cReplay').isDisabled(),true);
    await page.locator('#mapFrame').waitFor({state:'attached'});
  } finally { await page.close(); }
});

test('five-minute wall-time refresh runs while the platform clock is paused and preserves a paused replay', async () => {
  const page = await open(true);
  try {
    await page.locator('#bReplay').click(); await page.clock.runFor(300); await page.locator('#bReplay').click();
    const cursor = await page.locator('#bReplayTime').textContent();
    const before = requests.filter(r => r.path.endsWith('/realtime')).length;
    const refreshed = page.waitForResponse(r => r.url().includes('/devices/EMI-01/realtime'));
    await page.clock.fastForward(300000);
    await refreshed;
    await page.waitForFunction(() => !document.querySelector('#dashboardDate').hasAttribute('aria-busy'));
    assert.ok(requests.filter(r => r.path.endsWith('/realtime')).length > before);
    assert.equal(await page.locator('#bReplayTime').textContent(), cursor);
    assert.equal(await page.locator('#bReplay').textContent(), 'Resume');
    assert.doesNotMatch(await page.locator('#cdt').textContent(), /paused/);
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
});

test('reopening the dashboard restores active incidents and linked drone results and tickets without events', async () => {
  const page = await browser.newPage();
  const started = '2026-12-05T09:20:00+08:00';
  const incident = {incident_id:'INC-9', status:'awaiting_field', created_at:started, targets:[], title:'Hot module'};
  const task = {task_id:'T-9', type:'drone_inspection', asset_id:'D-01', status:'completed', targets:[],
    started_at:started, completed_at:'2026-12-05T09:35:00+08:00', result:{finding:'hotspot', hotspots:1}};
  const respond = (route, data) => route.fulfill({json:{ok:true, data}});
  try {
    await page.route('**/index.html?view=dash', route => route.fulfill({contentType:'text/html', body:'<title>Map fixture</title>'}));
    await page.route('**/api/v1/incidents?**', route => respond(route, {items:new URL(route.request().url()).searchParams.has('status') ? [] : [incident]}));
    await page.route('**/api/v1/incidents/INC-9', route => respond(route, {...incident, linked:{tasks:['T-9'], vendor_tickets:['VT-9']}}));
    await page.route('**/api/v1/tasks/T-9', route => respond(route, task));
    await page.route('**/api/v1/vendor-tickets/VT-9', route => respond(route, {ticket_id:'VT-9', status:'open', target:'INV-12', created_at:started}));
    await page.goto(base + '/dashboard.html', {waitUntil:'domcontentloaded'});
    await page.locator('#cases details[data-case="INC-9"] summary').waitFor();
    await page.waitForFunction(() => document.querySelector('#fN').textContent === '1' &&
      document.querySelector('#vFind').textContent.includes('1 hotspot') &&
      document.querySelector('#tk').textContent.includes('VT-9') && !document.querySelector('#droneReplay').disabled, null, {timeout:5000});
  } finally { await page.close(); }
});
