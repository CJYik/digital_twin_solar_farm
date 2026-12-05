// The dashboard's "Live 3D plant" is the realistic farm (index.html?view=dash) with the dashboard's chips on it.
// Needs a built dist (npm run build).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from './browser.mjs';
import { createGateway } from '../gateway.mjs';

const DIST = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const DEV = {
  'EMI-01': { device_id: 'EMI-01', irradiance_w_m2: 639, ambient_temp_c: 32.3, wind_speed_m_s: 2.6 },
  'ESS-01': { device_id: 'ESS-01', soc: 0.98, power_kw: 0, soh: 0.99 },
  'METER-01': { device_id: 'METER-01', active_power_kw: 1356.1 },
};
const INV = Array.from({ length: 12 }, (_, i) => ({ device_id: `INV-${String(i + 1).padStart(2, '0')}`, ac_power_kw: 110 + i, status: 'grid_connected' }));
let platform, gateway, base, browser;
before(async () => {
  platform = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x'), json = (d) => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify({ ok: true, data: d })); };
    if (u.pathname === '/health') return json(undefined) || undefined;
    if (u.pathname === '/api/v1/events') { res.writeHead(200, { 'content-type': 'text/event-stream' }); return res.write(': hb\n\n'); }
    const dev = /^\/api\/v1\/devices\/([A-Z0-9-]+)\/realtime$/.exec(u.pathname);
    if (dev && DEV[dev[1]]) return json(DEV[dev[1]]);
    if (/\/devices\/realtime$/.test(u.pathname)) return json({ items: INV });
    if (/\/admin\/clock$|\/clock$/.test(u.pathname)) return json({ time: '2026-12-05T14:25:00+08:00', paused: true, speed: 1 });
    json({ items: [] });
  });
  await new Promise((r) => platform.listen(0, '127.0.0.1', r));
  gateway = createGateway({ backend: `http://127.0.0.1:${platform.address().port}`, agents: 'http://127.0.0.1:9', token: 't', dist: DIST });
  await new Promise((r) => gateway.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${gateway.address().port}`;
  browser = await launch();
});
after(async () => { await browser?.close(); gateway?.closeAllConnections?.(); gateway?.close(); platform?.closeAllConnections?.(); platform?.close(); });

async function assertLabelsClear(frame, selector) {
  const overlapping = await frame.locator(selector).evaluateAll(labels => {
    const tags = [...document.querySelectorAll('.tag')].filter(tag => getComputedStyle(tag).visibility === 'visible');
    const boxes = [...tags, ...labels].map(el => el.getBoundingClientRect());
    return boxes.some((a,i) => i >= tags.length && boxes.slice(0,i).some(b =>
      a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top));
  });
  assert.equal(overlapping, false, 'equipment labels must leave the agents and one another clear');
}

test('Helio keeps the selected anomaly through Dashboard, Overview, and agent reply links', async () => {
  const page = await browser.newPage({viewport:{width:1440,height:900}, timezoneId:'America/Los_Angeles'});
  await page.clock.setFixedTime(new Date('2026-12-05T16:05:00Z'));
  const targets = [7,8,9,10,11,12].map(n => 'INV-09.PV' + String(n).padStart(2,'0'));
  const incident = {incident_id:'INC-0001', title:'Low output', targets, status:'investigating', assignee:'platform_engineer',
    opened_at:'2026-12-05T09:45:00+08:00'};
  const time = '2026-12-05T10:25:00+08:00';
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  try {
    page.setDefaultTimeout(60000);
    await page.route('**/health', r => r.fulfill({json:{ok:true, playback:{time,paused:true,speed:1}}}));
    await page.route('**/api/v1/incidents?*', r => r.fulfill({json:{ok:true,data:{items:
      new URL(r.request().url()).searchParams.has('status') ? [incident] : [incident,
        {incident_id:'INC-0002', title:'Completed cleaning', status:'resolved', loss_kwh:42, cost:0,
          opened_at:'2026-12-04T09:00:00+08:00', closed_at:'2026-12-05T09:00:00+08:00'}], next_cursor:null,
    }}}));
    await page.route('**/api/v1/incidents/INC-0001', r => r.fulfill({json:{ok:true,data:{...incident,timeline:[]}}}));
    await page.route('**/api/v1/analytics/anomalies?*', r => r.fulfill({json:{ok:true,data:{items:[
      {anomaly_id:'ANO-0001',incident_id:incident.incident_id,rule:'Below baseline',targets,detected_at:time}
    ]}}}));
    await page.route('**/agent/**', r => r.fulfill({json:r.request().url().includes('/chat/pe/messages')
      ? {turns:[{request:{id:'q',text:'Which case?',farm_time:time},reply:{text:'INC-0001 includes INV-09.PV10.',farm_time:time}}]}
      : {items:[],turns:[]}}));
    let farmLoads = 0;
    page.on('request', r => {if(new URL(r.url()).pathname === '/assets/farm.js') farmLoads++;});
    await page.goto(base + '/helio.html', {waitUntil:'domcontentloaded'});
    await page.locator('body.live').waitFor({state:'attached'});
    const tab = async name => {
      await page.getByRole('button', {name:'Open quick menu'}).click();
      await page.getByRole('button', {name, exact:true}).locator('text').first().click();
      await page.locator(`body[data-tab="${name.toLowerCase()}"]`).waitFor({state:'attached'});
    };
    const overview = page.frameLocator('#tfarm'), dash = page.frameLocator('#tdash');
    await overview.locator('.tag .name').filter({hasText:'Platform Engineer'}).waitFor();
    await overview.locator('.site').filter({hasText:'Battery storage'}).waitFor({state:'attached'});
    assert.equal(await overview.locator('#malaysiaTime').innerText(), 'Sun 6 Dec · 00:05 MYT');
    await assertLabelsClear(overview, '.site:not(.crew):visible');
    await tab('Dashboard');
    await dash.locator('#cases summary').filter({hasText:/INC-0001 · in progress/}).waitFor({state:'attached'});
    await dash.locator('#cases summary').filter({hasText:/INC-0002 · loss 42 kWh/}).waitFor({state:'attached'});
    await dash.locator('#evl li').filter({hasText:'ANO-0001'}).evaluate(el => el.click(), undefined, {timeout:90000});
    await dash.locator('#iName').filter({hasText:targets[0]}).waitFor({state:'attached'});
    await dash.locator('#info.open').waitFor();
    assert.equal(await dash.locator('.site-plan').count(),0);
    await dash.frameLocator('#mapFrame').locator('canvas').first().waitFor();
    await dash.locator('#closeDash').click();
    await overview.locator('#clock').filter({hasText:/10:25.*INC-0001.*investigating/}).waitFor({state:'attached'});
    await overview.locator('#cName').filter({hasText:targets[0]}).waitFor({state:'attached'});
    await page.getByRole('button', {name:'Open quick menu'}).click();
    await page.getByRole('button', {name:'Story 1', exact:true}).locator('text').first().click();
    await page.getByRole('button', {name:/Play the story/}).click();
    await page.locator('#stCaption').waitFor();
    await overview.locator('#brand').waitFor({state:'hidden'});
    await tab('Overview');
    await overview.locator('#brand').waitFor({state:'visible'});
    await overview.locator('#card.open #cName').filter({hasText:targets[0]}).waitFor({state:'attached'});
    await overview.locator('body').evaluate(() => window.__vsf.openInfo({kind:'string',id:'INV-09.PV09'}));
    await tab('Dashboard');
    await dash.locator('#iName').filter({hasText:targets[2]}).waitFor({state:'attached'});
    await dash.locator('#iAsk').evaluate(b => b.click());
    await page.locator('#agHead').getByText('Platform Engineer').waitFor();
    assert.match(await page.locator('#agInput').inputValue(), /INC-0001.*INV-09.PV07–PV12/);
    assert.match(await page.locator('#agCaseContext').textContent(), /10:25.*INC-0001.*investigating/);
    await page.locator('[data-case-ref="INV-09.PV10"]').click();
    await overview.locator('#cName').filter({hasText:targets[3]}).waitFor({state:'attached'});
    await overview.getByRole('button', {name:'Ask about this'}).evaluate(b => b.click());
    await page.locator('#agHead').getByText('Platform Engineer').waitFor();
    await page.locator('[data-case-ref="INC-0001"]').click();
    await dash.locator('#hInc').filter({hasText:/INC-0001.*investigating/}).waitFor();
    incident.status = 'resolved';
    await dash.locator('#hInc').filter({hasText:/INC-0001.*resolved/}).waitFor();
    await tab('Overview');
    await overview.locator('#clock').filter({hasText:/10:25.*INC-0001.*resolved/}).waitFor();
    await tab('Agents');
    assert.match(await page.locator('#agCaseContext').textContent(), /10:25.*INC-0001.*resolved/);
    assert.equal(farmLoads,2, 'one farm for Overview and one for Dashboard across tab switches');
    assert.deepEqual(errors, []);
  } catch (error) {
    const view = await Promise.all(page.frames().map(f => f.evaluate(() =>
      [...document.querySelectorAll('#clock,#hClock,#cName,#iName,#hInc,#agCaseContext')].map(el => el.id + '=' + el.textContent).join(' '))));
    throw new Error(`${error.message}\nPage errors: ${errors.join(', ')}\n${view.join('\n')}`, {cause:error});
  } finally { await page.close(); }
});

test('the Live 3D plant is the realistic farm in dashboard mode, with chips, and a click opens the dashboard details', async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}/dashboard.html`);
  const map = page.locator('#map iframe#mapFrame');
  await map.waitFor({ state: 'attached', timeout: 60000 });
  assert.equal(await map.getAttribute('src'), 'index.html?view=dash');
  assert.equal(await page.locator('#map > canvas').count(), 0, 'no second 3D model');
  for (const sel of ['.card.agents', '.card.chat']) assert.equal(await page.locator(sel).count(), 0, sel);
  // inside the farm: dashboard mode, its own chrome hidden, the chips filled from the live devices
  await page.waitForFunction(() => {
    const d = document.querySelector('#mapFrame').contentDocument;
    const t = d && [...d.querySelectorAll('.chip')].map((c) => c.textContent).join('|');
    return t && /EMI-01 · 639 W\/m²/.test(t) && /ESS 98% · 0 kW/.test(t) && /GRID 1,356 kW/.test(t) && /INV-12 · 121 kW/.test(t);
  }, null, { timeout: 90000 });
  const inside = await page.evaluate(() => {
    const d = document.querySelector('#mapFrame').contentDocument;
    return { dash: d.body.classList.contains('dash'), brand: getComputedStyle(d.querySelector('#brand')).display, ctrl: getComputedStyle(d.querySelector('#ctrl')).display, invChips: d.querySelectorAll('.chip.inv').length };
  });
  assert.deepEqual(inside, { dash: true, brand: 'none', ctrl: 'none', invChips: 12 });
  const farm = page.frameLocator('#mapFrame');
  assert.equal(await farm.locator('.chip.inv:visible').count(), 0);
  await farm.locator('.chip.ess').waitFor();
  await assertLabelsClear(farm, '.chip:visible');
  // the ESS chip is a button: it opens the dashboard's own details panel
  await page.evaluate(() => document.querySelector('#mapFrame').contentDocument.querySelector('.chip.ess').click());
  await page.waitForFunction(() => document.querySelector('#info').classList.contains('open'), null, { timeout: 30000 });
  assert.match(await page.locator('#iName').textContent(), /ESS-01|Battery/i);
  // the dashboard's "EMI-01 ↗" button selects the weather station on the farm, which reports it back
  await page.evaluate(() => document.querySelector('#emiBtn').click());
  await page.waitForFunction(() => /EMI-01/.test(document.querySelector('#iName').textContent), null, { timeout: 30000 });
  await page.evaluate(() => document.querySelector('#mapFrame').contentWindow.postMessage(
    {type:'vsf:map', select:{type:'inverter',b:8}, silent:true}, location.origin));
  await farm.locator('.chip.inv:visible').first().waitFor();
  await assertLabelsClear(farm, '.chip:visible');
  assert.deepEqual(errors, []);
  await page.close();
});

test('a completed inspection opens with a moving virtual RGB pass and a thermal still', async () => {
  const page = await browser.newPage({viewport:{width:1280,height:800}});
  const started = '2026-12-05T11:00:00+08:00';
  const incident = {incident_id:'INC-1', created_at:started, status:'in_progress', title:'Hotspot', targets:['INV-12.PV03']};
  const task = {task_id:'T-1', asset_id:'D-01', type:'drone_inspection', started_at:started,
    completed_at:'2026-12-05T11:06:00+08:00', status:'completed', targets:incident.targets, result:{finding:'hotspot',hotspots:1}};
  const reply = (route,data) => route.fulfill({json:{ok:true,data}});
  try {
    await page.route('**/health', route => route.fulfill({json:{ok:true,playback:{time:'2026-12-05T11:20:00+08:00',paused:true,speed:1}}}));
    await page.route('**/api/v1/incidents?**', route => reply(route,{items:[incident]}));
    await page.route('**/api/v1/incidents/INC-1', route => reply(route,{...incident,linked:{tasks:['T-1']}}));
    await page.route('**/api/v1/tasks/T-1', route => reply(route,task));
    await page.goto(base + '/dashboard.html', {waitUntil:'domcontentloaded'});
    await page.locator('#vPlayback').getByText('Virtual flight replay', {exact:true}).waitFor({timeout:90000});
    await page.waitForFunction(() => {
      const img = document.querySelector('#vimg');
      if (!img.naturalWidth || img.hidden) return false;
      const frames = window.seenDroneFrames ??= new Set();
      frames.add(img.src);
      return frames.size >= 3;
    });
    await page.locator('#vIr').click();
    await page.locator('#vPlayback').waitFor({state:'hidden'});
    assert.equal(await page.locator('#vimg').isVisible(),true);
    assert.match(await page.locator('#vFind').textContent(),/hotspot/);
  } finally { await page.close(); }
});
