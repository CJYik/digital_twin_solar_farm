// Cold navigations through the shipping gateway, with a local, read-only platform fixture.
import {test, before, after} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {chromium} from 'playwright';
import {createGateway} from '../gateway.mjs';

let browser, platform, gateway, base;
const incident = {incident_id:'INC-0023',status:'investigating',targets:['INV-09.PV07'],title:'Low output'};
const listen = server => new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
before(async () => {
  platform = http.createServer((req,res) => {
    const p = new URL(req.url,'http://local').pathname;
    const playback = {time:'2026-12-05T10:25:00+08:00',paused:true,speed:1};
    if (p.endsWith('/events')) {
      res.writeHead(200,{'content-type':'text/event-stream'}); res.write(': heartbeat\n\n'); return;
    }
    const data = p.endsWith('/devices/realtime') ? {items:[{device_id:'INV-09',ac_power_kw:76,state:'derating'}]}
      : p.endsWith('/plants/plant-a/realtime') ? {ac_power_kw:847}
      : p.endsWith('/incidents') ? {items:[incident]} : {items:[]};
    res.setHeader('content-type','application/json');
    res.end(JSON.stringify(p === '/health' ? {playback} : {ok:true,data}));
  });
  await listen(platform);
  const upstream = 'http://127.0.0.1:'+platform.address().port;
  gateway = createGateway({backend:upstream,agents:upstream,demo:upstream,token:'test'});
  await listen(gateway);
  base = 'http://127.0.0.1:'+gateway.address().port;
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
  for (const server of [gateway,platform]) {server?.closeAllConnections();server?.close();}
});

for (const view of ['agents','dashboard','overview']) {
  test('cold '+view+' is usable within the loading budget and fetches only its view', async t => {
    const context = await browser.newContext({viewport:{width:1366,height:768}});
    try {
      const page = await context.newPage(), paths = [], errors = [];
      const devtools = await context.newCDPSession(page);
      await devtools.send('Emulation.setCPUThrottlingRate',{rate:4});
      await devtools.send('Network.enable');
      await devtools.send('Network.emulateNetworkConditions',{
        offline:false, latency:50, downloadThroughput:1250000, uploadThroughput:500000,
      });
      await page.route(/^https:\/\/fonts\./, r => r.abort());
      page.on('request', r => paths.push(new URL(r.url()).pathname));
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(base+(view === 'overview' ? '/' : '/helio.html?view='+view),{waitUntil:'commit'});
      if (view === 'agents') {
        await page.locator('#agInput').fill('Check this inverter');
        assert.equal(await page.locator('#agInput').inputValue(),'Check this inverter');
      } else if (view === 'dashboard') {
        await page.frameLocator('#tdash').locator('#gnum').filter({hasText:'847'}).waitFor();
      } else {
        const equipment = page.getByRole('button',{name:/INV-09.*Derating.*Active case/});
        await equipment.click();
        await page.locator('#planView output').filter({hasText:'INC-0023'}).waitFor();
      }
      const ms = Math.round(await page.evaluate(() => performance.now()));
      t.diagnostic(view+' usable in '+ms+' ms');
      assert.ok(ms < 3000,'cold '+view+' took '+ms+' ms (budget 3000 ms)');
      assert.deepEqual(paths.filter(p => /\/index\.html$|\/farm\.js$|\.glb$|\/grass1024\.jpg$|\/stories-[^/]+\.js$/.test(p)),[]);
      assert.equal(paths.some(p => p.startsWith('/helio-assets/agents-')),view === 'agents');
      assert.equal(paths.includes('/assets/dashboard.js'),view === 'dashboard');
      assert.equal(paths.some(p => p.startsWith('/helio-assets/overview-')),view === 'overview');
      assert.deepEqual(errors,[]);
    } finally {await context.close();}
  });
}
