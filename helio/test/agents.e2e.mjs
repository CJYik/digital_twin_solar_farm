// Helio's Agents tab against a stand-in gateway: the live platform's /health, and the agent routes
// /agent/chat/<role>/messages, /agent/profile/<role> and /agent/runs/<role>. Needs a built out/index.html (npm run build).
import {test, before, after} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {serveHelio} from './serve-helio.mjs';

const HELIO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'out', 'index.html');
const turn = (id, text, reply) => ({
  request: {id, text, farm_time: '2026-12-05T06:20:00Z'},
  task: {state: reply ? 'done' : 'running'},
  reply: reply && {id: `${id}:reply`, text: reply, farm_time: '2026-12-05T06:21:00Z'},
});
const RUNS = {
  mgr: [{run_id: 'r2', reason: 'routine.startup', incident_id: null, started_at: '2026-12-05T06:25:49Z', finished_at: '2026-12-05T06:27:02Z',
    status: 'failed', error: 'repeat_limit', tool_calls: 17, cost_usd: 2.66},
  {run_id: 'r1', reason: 'approval.requested', incident_id: 'INC-0002', started_at: '2026-12-05T02:50:34Z', finished_at: '2026-12-05T02:51:10Z',
    status: 'done', error: null, tool_calls: 6, cost_usd: 0.5}],
  pe: [], ops: [],
};

let server, base, browser, posted, runsRoute, feedRoute = true, feed = [], incidents = [];
// the agents' editable settings behind /agent/settings/<key>; null = the gateway has no such route yet
let settings = null, patched = [], conflict = false;
// workspace connectors behind /agent/connectors; null = no such gateway route
let connectors = null, connectorCalls = [];
const MCP_TOOLS = [{name: 'get_forecast', description: 'Hourly forecast for a site.', input_schema: {}, read_only: true, grantable: true, review: 'Declared read-only', fingerprint: 'a'},
  {name: 'delete_site', description: 'Removes a site.', input_schema: {}, read_only: false, grantable: false, review: 'Not declared read-only', fingerprint: 'b'}];
const chats = {};
before(async () => {
  assert.ok(fs.existsSync(HELIO), 'out/index.html missing: run npm run build');
  server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x');
    const send = (status, body) => { res.writeHead(status, {'content-type': 'application/json'}); res.end(JSON.stringify(body)); };
    if (serveHelio(u.pathname, res)) return;
    if (u.pathname === '/index.html' || u.pathname === '/dashboard.html') { res.writeHead(200, {'content-type': 'text/html'}); return res.end('<!doctype html><title>stub</title>'); }
    if (u.pathname === '/health') return send(200, {ok: true, playback: {paused: true, speed: 1}});
    const cm = /^\/agent\/connectors(?:\/([^/]+)(?:\/(test))?)?$/.exec(u.pathname);
    if (cm) {
      if (!connectors) return send(404, {ok: false, error: {code: 'not_found', message: 'Not an agent route.'}});
      let body = '';
      req.on('data', (c) => { body += c; });
      return req.on('end', () => {
        const input = body ? JSON.parse(body) : null;
        connectorCalls.push({method: req.method, path: u.pathname, query: Object.fromEntries(u.searchParams), body: input});
        const [, id, action] = cm;
        const found = connectors.find((c) => c.id === id);
        if (!id && req.method === 'GET') return send(200, connectors);
        if (!id && req.method === 'POST') {
          const c = {id: `remote-${connectors.length + 1}`, kind: 'remote_mcp', name: input.name, revision: 1, configuration_revision: 1,
            config: {kind: 'remote_mcp', name: input.name, endpoint: input.endpoint, auth: input.auth}, enabled: false, health: 'untested',
            capabilities: [], resources: [], grants: [], last_test: null};
          connectors.push(c); return send(201, c);
        }
        if (!found) return send(404, {detail: {detail: 'No such connector.'}});
        if (action === 'test') {
          found.last_test = {revision: found.revision, configuration_revision: found.configuration_revision, tested_at: '2026-12-05T02:30:00Z', passed: true,
            server_name: 'Weather', server_version: '1.2', protocol: '2025-06-18', tools: MCP_TOOLS};
          found.health = 'healthy'; found.revision += 1; return send(200, found.last_test);
        }
        if (req.method === 'PATCH') {
          if (input.revision !== found.revision) return send(409, {detail: {detail: 'This connector changed. Reload it.'}});
          for (const k of ['enabled', 'grants', 'capabilities']) if (k in input) found[k] = input[k];
          found.revision += 1; return send(200, found);
        }
        if (req.method === 'DELETE') { connectors.splice(connectors.indexOf(found), 1); res.writeHead(204); return res.end(); }
        send(405, {});
      });
    }
    const sm = /^\/agent\/settings\/(pe|ops|mgr)$/.exec(u.pathname);
    if (sm) {
      const m = sm;
      if (!settings) return send(404, {ok: false, error: {code: 'not_found', message: 'Not an agent route.'}});
      const current = settings[m[1]];
      if (req.method === 'PATCH') {
        let body = '';
        req.on('data', (c) => { body += c; });
        return req.on('end', () => {
          const edit = JSON.parse(body); patched.push({role: m[1], ...edit});
          if (conflict || edit.revision !== current.revision) return send(409, {detail: 'These settings changed since you opened them.'});
          Object.assign(current, edit, {revision: current.revision + 1});
          send(200, current);
        });
      }
      return send(200, current);
    }
    if (u.pathname === '/api/v1/incidents') return send(200, {ok: true, data: {items: incidents, next_cursor: null}});
    if (u.pathname === '/agent/feed') return feedRoute ? send(200, {items: feed, next_before: null}) : send(404, {ok: false, error: {code: 'not_found', message: 'Not an agent route.'}});
    let m = /^\/agent\/chat\/(pe|ops|mgr|group)\/messages$/.exec(u.pathname);
    if (m) {
      const list = chats[m[1]] ||= [];
      if (req.method === 'POST') {
        let body = '';
        req.on('data', (c) => { body += c; });
        return req.on('end', () => {
          const sent = JSON.parse(body); posted = {role: m[1], ...sent};
          const id = `msg_${list.length + 1}`;
          const entry = turn(id, sent.text, null);
          Object.assign(entry.request, {actor_id: 'alice', mentions: sent.mentions, client_message_id: sent.client_message_id});
          list.push(entry);
          setTimeout(() => {
            entry.reply = turn(id, sent.text, 'Plant healthy. **INC-0001** stays open; waiting on VT-0001.\n- No new work\n- Recheck at 15:06').reply;
            entry.reply.actor_id = sent.mentions?.[0] || 'farm_manager';
            entry.task.state = 'done';
          }, 600);
          send(202, {message_id: id});
        });
      }
      const ids = u.searchParams.getAll('message_ids');
      return send(200, {context_epoch: 3, turns: ids.length ? list.filter((t) => ids.includes(t.request.id)) : list});
    }
    m = /^\/agent\/profile\/(pe|ops|mgr)$/.exec(u.pathname);
    if (m) return send(200, {soul: {text: '# Role\nYou coordinate the investigation.'}, playbooks: [{id: 'scenario:soiling'}], tools: ['get_incident', 'list_approvals'],
      memory: {facts: []}, limits: {root_turns: 12, root_tools: 24, root_seconds: 300}});
    m = /^\/agent\/runs\/(pe|ops|mgr)$/.exec(u.pathname);
    if (m) return runsRoute ? send(200, {runs: RUNS[m[1]]}) : send(404, {ok: false, error: {code: 'not_found', message: 'Not an agent route.'}});
    send(404, {});
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch();
});
after(async () => { await browser?.close(); server?.close(); });

async function openAgents(key = 'mgr') {
  const page = await browser.newPage({viewport: {width: 1440, height: 900}});
  page.errors = []; page.on('pageerror', (e) => page.errors.push(e.message));
  await page.goto(`${base}/helio.html`);
  await page.locator('#boot').waitFor({state: 'detached', timeout: 15000});
  await page.getByRole('button', {name:'Open quick menu'}).click();
  await page.getByRole('button', {name:'Agents', exact:true}).locator('text').first().click();
  await page.locator('#agents').waitFor({state: 'visible'});
  if (key) await page.click(`#agList button[data-agent=${key}]`);
  return page;
}

test('the Agents tab lists the three agents and shows a run that stopped', async () => {
  runsRoute = true;
  chats.mgr = [turn('msg_0', 'Why is INC-0001 still open?', 'The evidence cannot name the fault yet.')];
  const page = await openAgents();
  assert.deepEqual(await page.locator('#agList button b').allTextContents(), ['Solar Operations', 'Farm Manager', 'Platform Engineer', 'Field Ops Manager']);
  await page.locator('#agLog').getByText('The evidence cannot name the fault yet.').waitFor();
  assert.equal(await page.locator('body').getAttribute('data-tab'), 'agents');
  await page.getByText('Stopped · repeated action limit').first().waitFor();
  assert.match(await page.locator('.ag-runs').innerText(), /Startup review[\s\S]*17 tool calls[\s\S]*Approval requested · INC-0002/);
  assert.deepEqual(page.errors, []);
  await page.close();
});

test('a direct reply shows a headline and plain names once', async () => {
  runsRoute = true; chats.pe = [];
  const page = await openAgents();
  await page.click('#agList button[data-agent=pe]');
  await page.fill('#agInput', 'Anything abnormal right now?');
  await page.press('#agInput', 'Enter');
  await page.locator('#agLog').getByText('Recheck at 15:06', {exact:true}).waitFor({timeout: 10000});
  const work = page.locator('#agLog .ag-worklog').last();
  const header = work.locator('summary'), steps = work.locator('ol');
  assert.equal(await steps.isVisible(), false);
  await header.click();
  await steps.getByText('Reply delivered').waitFor();
  const top = await header.boundingBox(), below = await steps.boundingBox();
  assert.ok(below.y >= top.y + top.height - 1, 'steps expand below the header');
  await header.press('Space');
  assert.equal(await steps.isVisible(), false);
  assert.equal(posted.role, 'pe');
  assert.equal(posted.text, 'Anything abnormal right now?');
  assert.equal(posted.context_epoch, 3);
  assert.match(posted.client_message_id, /^[0-9a-f]{32}$/);
  const card = page.locator('#agLog .ag-card');
  assert.equal(await card.locator('h3').innerText(), 'Plant healthy.');
  assert.match(await card.locator('ul').innerText(), /Case 1 stays open[\s\S]*Vendor ticket 1/);
  assert.equal(await card.getByText('Their own words', {exact:true}).count(), 0);
  assert.deepEqual(page.errors, []);
  await page.close();
});

test('agent text is shown as text, never as markup', async () => {
  runsRoute = true;
  chats.ops = [turn('msg_x', 'hi', '<img src=x onerror="window.__owned=1"> <b>not bold</b>')];
  const page = await openAgents();
  await page.click('#agList button[data-agent=ops]');
  await page.locator('#agLog').getByText('<img src=x onerror="window.__owned=1"> <b>not bold</b>').waitFor();
  assert.equal(await page.locator('#agLog img').count(), 0);
  assert.equal(await page.evaluate(() => window.__owned), undefined);
  await page.close();
});

test('without the runs route the Activity panel says so instead of failing', async () => {
  runsRoute = false;
  const page = await openAgents();
  await page.getByText('Activity history is unavailable right now.').waitFor();
  assert.deepEqual(page.errors, []);
  await page.close();
});

test("the dashboard's Ask about this opens the agent with the question in the box", async () => {
  runsRoute = true;
  const page = await browser.newPage({viewport: {width: 1440, height: 900}});
  await page.goto(`${base}/helio.html`);
  await page.locator('#boot').waitFor({state: 'detached', timeout: 15000});
  await page.getByRole('button', {name:'Open quick menu'}).click();
  await page.getByRole('button', {name:'Dashboard', exact:true}).locator('text').first().click();
  const dashboard = page.frameLocator('#tdash').locator('body');
  await dashboard.evaluate(() => parent.postMessage({type: 'vsf:ask-agent', agent: 'pe', text: "What's going on with INV-09.PV07?"}, location.origin));
  await page.locator('#agents').waitFor({state: 'visible'});
  assert.equal(await page.inputValue('#agInput'), "What's going on with INV-09.PV07?");
  assert.equal(await page.locator('#agList button[aria-current=true] b').innerText(), 'Platform Engineer');
  await dashboard.evaluate(() => parent.postMessage({type: 'vsf:ask-agent', agent: 'nobody', text: 'x'}, location.origin));
  assert.equal(await page.locator('#agList button[aria-current=true] b').innerText(), 'Platform Engineer');
  await page.close();
});

test('the list, chat and profile sit side by side, left to right, in the window', async () => {
  // Live 2026-12-04: Helio's own nav rules pinned the agent list to the bottom right and pushed the chat off screen.
  runsRoute = true;
  const page = await openAgents();
  await page.waitForFunction(() => document.querySelector('.ag-rail').getBoundingClientRect().x === 0);
  const box = async (sel) => page.locator(sel).boundingBox();
  const [list, chat, side] = [await box('.ag-rail'), await box('.ag-chat'), await box('#agSide')];
  const bar = await box('.rm-bar');
  assert.equal(list.x, 0); assert.equal(list.y, bar.y + bar.height); assert.equal(list.height + list.y, 900);
  assert.equal(chat.x, list.x + list.width); assert.ok(chat.width >= 560, `chat is ${chat.width}px wide`);
  assert.equal(side.x, chat.x + chat.width); assert.equal(Math.round(side.x + side.width), 1440);
  await page.close();
});

test('the labelled top-left menu opens over Agents without shifting the list', async () => {
  const page = await openAgents();
  const menu = page.getByRole('button', {name:'Open quick menu'});
  assert.equal(await menu.innerText(),'Menu');
  assert.equal(await page.locator('#rm-location').innerText(),'Agents');
  for (const width of [390,1440]) {
    await page.setViewportSize({width,height:900});
    const box = await menu.boundingBox();
    assert.ok(box.x <= 16 && box.y <= 12 && box.height >= 44);
  }
  await page.getByRole('button', {name:'Open quick menu'}).click();
  await page.getByRole('button', {name:'Agents, current'}).waitFor();
  assert.equal((await page.locator('.ag-rail').boundingBox()).x, 0);
  await page.keyboard.press('Escape');
  await page.locator('.rm-dialog').waitFor({state:'hidden'});
  await page.close();
});
test('Settings is a grouped list whose rows open the soul, memory, tools and playbooks', async () => {
  runsRoute = true;
  const page = await openAgents();
  await page.click('.ag-tabs button[data-side=settings]');
  const set = page.locator('.ag-set');
  assert.deepEqual(await set.locator('h3').allTextContents(), ['Agent', 'Wakes up on', 'Limits', 'Soul and memory', 'Access']);
  const value = async (label) => (await set.locator(`.ag-row:has(.ag-row-l:text-is("${label}")) .ag-row-v`).innerText()).trim();
  assert.equal(await value('Chat'), 'Read-only');
  assert.equal(await value('Last run'), 'Stopped · 14:27');
  assert.equal(await value('Chat reply'), '12 turns · 24 tools');
  assert.equal(await value('Memory'), '0 notes');
  assert.equal(await value('Tools'), '2');
  assert.equal(await value('Playbooks'), '1');
  assert.ok((await set.locator('.ag-row-l').allTextContents()).includes('Approval requested'));
  // rows with more behind them open a page in the panel, with a way back
  await set.locator('button.ag-row:has-text("Soul")').click();
  assert.equal(await page.locator('.ag-sub-h').innerText(), 'Farm Manager / Soul');
  assert.match(await page.locator('.ag-sub').innerText(), /You coordinate the investigation\./);
  await page.click('.ag-back');
  await set.locator('button.ag-row:has-text("Tools")').click();
  assert.deepEqual(await page.locator('.ag-sub .ag-row-l').allTextContents(), ['get_incident', 'list_approvals']);
  await page.click('.ag-back');
  await set.locator('button.ag-row:has-text("Playbooks")').click();
  assert.deepEqual(await page.locator('.ag-sub .ag-row-l').allTextContents(), ['Soiling']);
  await page.click('.ag-back');
  assert.equal(await set.locator('h3').count(), 5);
  assert.deepEqual(page.errors, []);
  await page.close();
});

const groupTurn = (id, text, mentions, at, reply = null, consultations = []) => ({
  accepted: {message_id: id, recipient_id: mentions.length === 1 ? mentions[0] : 'farm_manager'},
  request: {id, text, actor_id: 'alice', actor_kind: 'human', mentions, farm_time: at},
  task: {state: reply ? 'done' : 'running'},
  reply: reply && {id: `${id}:reply`, actor_id: reply.by, actor_kind: 'agent', text: reply.text, farm_time: reply.at},
  consultations,
});

test('the group shows the chat and what the agents told each other, in farm-time order', async () => {
  runsRoute = true; feedRoute = true;
  chats.group = [groupTurn('g1', 'Is INV-09 back to normal?', [], '2026-12-05T03:20:00Z',
    {by: 'farm_manager', text: 'Yes. **INC-0002** can close.', at: '2026-12-05T03:21:30Z'},
    [{task: {requester_id: 'farm_manager', recipient_id: 'platform_engineer', brief: 'Has INV-09 recovered?', state: 'done'},
      assignee_account: {summary: 'Recovered to 98% of expected output.', suggested_next_step: 'Close INC-0002.'}}])];
  feed = [
    {id: 'evt-9', seq: 9, time: '2026-12-05T11:09:00+08:00', incident_id: 'INC-0002', kind: 'decision', agent: 'mgr', to: null, text: 'Approve the cleaning.', ref: null},
    {id: 'evt-6', seq: 6, time: '2026-12-05T10:06:00+08:00', incident_id: 'INC-0002', kind: 'note', agent: 'pe', to: null, text: 'Six strings near 80%.', ref: null},
    {id: 'evt-5', seq: 5, time: '2026-12-05T10:05:00+08:00', incident_id: 'INC-0002', kind: 'note', agent: 'pe', to: null, text: 'Six strings near 80%.', ref: null},
    {id: 'evt-4', seq: 4, time: '2026-12-05T10:04:00+08:00', incident_id: 'INC-0002', kind: 'handoff', agent: 'pe', to: 'ops', text: 'Please inspect INV-09.PV07–PV12.', ref: 'inspection_request'},
  ];
  const page = await openAgents(null);
  assert.equal(await page.locator('#agList button[aria-current=true] b').innerText(), 'Solar Operations');
  const log = page.locator('#agLog');
  await log.getByText('Recovered to 98% of expected output.').waitFor();
  const order = await log.locator('[data-at]').evaluateAll((els) => els.map((e) => e.dataset.who + ':' + e.dataset.kind));
  assert.deepEqual(order, ['pe:handoff', 'pe:note', 'mgr:decision', 'you:message', 'pe:consult', 'mgr:reply']);
  const handoff = log.locator('[data-kind=handoff]');
  assert.match(await handoff.innerText(), /Platform Engineer[\s\S]*Field Ops Manager[\s\S]*Please inspect Inverter 9, strings 7–12\./);
  // the same note twice in a row is shown once
  assert.equal(await log.getByText('Six strings near 80%.').count(), 1);
  assert.match(await log.locator('[data-kind=consult]').innerText(), /Farm Manager asked[\s\S]*Has Inverter 9 recovered\?[\s\S]*Recovered to 98% of expected output\./);
  assert.match(await log.locator('.ag-worklog').last().locator('summary').innerText(), /Farm Manager/);
  assert.match(await log.locator('[data-kind=reply]').innerText(), /Case 2 can close\./);
  assert.deepEqual(page.errors, []);
  await page.close();
});

test('a group message goes to whoever Replies names', async () => {
  runsRoute = true; feedRoute = true; feed = []; chats.group = [];
  const page = await openAgents(null);
  const ask = async (who, text) => {
    const expectedReplies = chats.group.length + (who === 'All agents' ? 3 : 1);
    await page.click('#agReplies');
    await page.locator('#agReplyMenu').getByRole('menuitemradio', {name: who}).click();
    assert.equal((await page.locator('#agReplies').textContent()).replace(/\s+/g, ' ').trim(), `Replies: ${who}`);
    await page.fill('#agInput', text);
    await page.press('#agInput', 'Enter');
    await page.locator('#agLog').getByText('Recheck at 15:06', {exact:true}).nth(expectedReplies - 1).waitFor({timeout: 10000});
    await page.locator('#agSend:enabled').waitFor();
    return posted;
  };
  let sent = await ask('Farm Manager', 'Status?');
  assert.equal(sent.role, 'group'); assert.deepEqual(sent.mentions, []);
  sent = await ask('Platform Engineer', 'Any anomaly?');
  assert.deepEqual(sent.mentions, ['platform_engineer']);
  await ask('All agents', 'Plan for INV-09?');
  const replies = page.locator('#agLog [data-kind=reply]');
  await replies.nth(4).waitFor();
  assert.deepEqual((await replies.evaluateAll((posts) => posts.slice(2).map((post) => post.dataset.who))).sort(), ['mgr', 'ops', 'pe']);
  const fresh = await openAgents(null);
  await fresh.locator('#agLog [data-kind=reply]').nth(4).waitFor();
  assert.equal(await fresh.locator('#agLog [data-kind=message]').filter({hasText:'Plan for INV-09?'}).count(), 1);
  assert.deepEqual(chats.group.slice(2).map((entry) => entry.request.mentions[0]).sort(),
    ['farm_manager', 'field_ops_manager', 'platform_engineer']);
  await fresh.close();
  assert.deepEqual(page.errors, []);
  await page.close();
});

test('without the feed route the group still chats and says the agent feed is coming', async () => {
  runsRoute = true; feedRoute = false; chats.group = [];
  const page = await openAgents(null);
  await page.locator('#agLog').getByText('Team activity is unavailable right now. You can still use the conversation.').waitFor();
  assert.deepEqual(page.errors, []);
  feedRoute = true;
  await page.close();
});

test('evidence ids in a reply become a small source chip, and backticks become code', async () => {
  // live 2026-12-04: a reply showed `chat_1a77633797a7445fa346d93d975c4efe:read:1` as raw text
  runsRoute = true;
  chats.ops = [turn('msg_e', 'hi', 'Output was within 1% (evidence `chat_1a77633797a7445fa346d93d975c4efe:read:1`). Call `get_plant_status` again.')];
  const page = await openAgents('ops');
  const card = page.locator('#agLog .ag-card').last();
  await card.waitFor();
  assert.doesNotMatch(await card.innerText(), /chat_1a77|`/);
  assert.equal(await card.locator('.ag-src').innerText(), 'source 1');
  assert.equal(await card.locator('.ag-src').getAttribute('title'), 'chat_1a77633797a7445fa346d93d975c4efe:read:1');
  assert.equal(await card.locator('code').innerText(), 'get_plant_status');
  await page.close();
});

test('the group panel lists what needs you, what is open and what is closed, and Members opens from the menu', async () => {
  runsRoute = true; feedRoute = true; chats.group = [];
  const ev = (seq, kind, agent, text, ref, to = null) => ({id: `evt-${seq}`, seq, time: `2026-12-05T10:${String(seq).padStart(2, '0')}:00+08:00`,
    incident_id: 'INC-0001', kind, agent, to, text, ref});
  feed = [ev(9, 'approval_requested', 'ops', 'T-0004 needs approval.', 'APR-0003', 'human'),
    ev(5, 'task_completed', 'ops', 'Drone inspection T-0002 finished: soiling.', 'T-0002')];
  incidents = [{incident_id: 'INC-0001', title: 'M14 power deficit', status: 'awaiting_field', assignee: 'ops', updated_at: '2026-12-05T10:07:00+08:00'}];
  const page = await openAgents(null);
  const side = page.locator('#agSide');
  await side.getByText('Needs your approval').waitFor();
  assert.equal(await side.locator('.ag-who p').innerText(), '1 needs you');
  assert.deepEqual(await side.locator('.ag-sec-h').allInnerTexts(), ['Needs you', 'Open', 'Closed']);
  assert.match(await side.locator('[data-sec=needs]').innerText(), /Task 4[\s\S]*Needs your approval[\s\S]*10:09/);
  assert.match(await side.locator('[data-sec=open]').innerText(), /Case 1[\s\S]*panel 14 power deficit[\s\S]*Awaiting field/);
  assert.match(await side.locator('[data-sec=closed]').innerText(), /Task 2[\s\S]*Drone inspection Task 2 finished/);
  // the explanations of routing and of what the room shows are gone
  assert.doesNotMatch(await side.innerText(), /Who answers|Also shown here|Nobody named/);
  await page.click('#agMore');
  await page.getByRole('menuitem', {name: 'Members…'}).click();
  const sheet = page.getByRole('dialog', {name: 'Members'});
  await sheet.waitFor();
  assert.deepEqual(await sheet.locator('.ag-mem b').allInnerTexts(), ['Alice (you)', 'Farm Manager', 'Platform Engineer', 'Field Ops Manager']);
  await page.keyboard.press('Escape');
  await sheet.waitFor({state: 'detached'});
  assert.deepEqual(page.errors, []);
  feed = []; incidents = [];
  await page.close();
});

const SETTINGS = () => ({mgr: {role_id: 'farm_manager', revision: 0, soul: '# Farm Manager\n\nYou coordinate the investigation.', memory: 'Crew B prefers mornings.',
  disabled_tools: [], tools: [{name: 'create_incident', description: 'Act on the Solar-Farm platform.'},
    {name: 'get_incident', description: 'Read the Solar-Farm platform.'}, {name: 'consult_peer', description: 'Delegate a scoped question to another specialist.'}]}});

async function openSettings(page, row) {
  await page.click('#agSide button[data-side=settings]');
  await page.click(`#agSide button[data-sub=${row}]`);
}

test('Soul, Memory and Tools are edited in Settings and saved together as one revision', async () => {
  runsRoute = true; settings = SETTINGS(); patched = []; conflict = false;
  const page = await openAgents('mgr');
  await openSettings(page, 'soul');
  const soul = page.getByRole('textbox', {name: 'Instructions'});
  assert.equal(await soul.inputValue(), '# Farm Manager\n\nYou coordinate the investigation.');
  assert.equal(await page.locator('#agSaveState').innerText(), 'Saved version 0');
  assert.equal(await page.locator('#agSave').isDisabled(), true);
  await soul.fill('# Farm Manager\n\nYou coordinate. Ask before cleaning.');
  assert.equal(await page.locator('#agSaveState').innerText(), 'Unsaved changes');
  // the edit survives moving to another page of Settings
  await page.click('.ag-back');
  await page.click('#agSide button[data-sub=memory]');
  await page.getByRole('textbox', {name: 'Memory notes'}).fill('Crew B prefers mornings.\nThe east gate is locked after 18:00.');
  await page.click('.ag-back');
  await page.click('#agSide button[data-sub=tools]');
  const tool = page.getByRole('switch', {name: 'Get incident'});
  assert.equal(await tool.isChecked(), true);
  await tool.uncheck();
  await page.click('#agSave');
  await page.getByRole('status').filter({hasText: 'Saved. Instructions apply to new runs.'}).waitFor();
  assert.deepEqual(patched, [{role: 'mgr', revision: 0, soul: '# Farm Manager\n\nYou coordinate. Ask before cleaning.',
    memory: 'Crew B prefers mornings.\nThe east gate is locked after 18:00.', disabled_tools: ['get_incident']}]);
  assert.equal(await page.locator('#agSaveState').innerText(), 'Saved version 1');
  await page.click('.ag-back');
  assert.match(await page.locator('#agSide button[data-sub=tools]').innerText(), /2 of 3/);
  assert.deepEqual(page.errors, []);
  settings = null;
  await page.close();
});

const MODEL_CHOICE = {model: 'gpt-6.2-sol', effort: 'high', efforts: ['low', 'medium', 'high', 'xhigh', 'max'],
  models: [{id: 'gpt-6.1-terra', label: 'Terra'}, {id: 'gpt-6-luna', label: 'Luna'}, {id: 'gpt-6.2-sol', label: 'Sol'}, {id: 'gpt-6.2-astra', label: 'Astra'}]};
test('each agent picks its model and thinking level in Settings, saved with the rest', async () => {
  runsRoute = true; settings = SETTINGS(); Object.assign(settings.mgr, MODEL_CHOICE); patched = []; conflict = false;
  const page = await openAgents('mgr');
  await page.click('#agSide button[data-side=settings]');
  assert.match(await page.locator('#agSide button[data-sub=model]').innerText(), /Sol · High/);
  await page.click('#agSide button[data-sub=model]');
  assert.deepEqual(await page.getByRole('radiogroup', {name: 'Model'}).getByRole('radio').evaluateAll((rs) => rs.map((r) => r.closest('label').innerText.split('\n')[0])),
    ['Terra', 'Luna', 'Sol', 'Astra']);
  assert.equal(await page.getByRole('radio', {name: 'Sol'}).isChecked(), true);
  assert.equal(await page.getByRole('radio', {name: 'High', exact: true}).isChecked(), true);
  assert.equal(await page.locator('#agSave').isDisabled(), true);
  await page.getByRole('radio', {name: 'Astra'}).check();
  const effort = page.getByRole('radio', {name: 'Extra high'});
  await page.locator('label').filter({has: effort}).click();
  assert.equal(await effort.isChecked(), true);
  assert.equal(await page.locator('#agSaveState').innerText(), 'Unsaved changes');
  await page.click('#agSave');
  await page.getByRole('status').filter({hasText: 'Saved. Instructions apply to new runs.'}).waitFor();
  assert.equal(patched.length, 1);
  assert.equal(patched[0].model, 'gpt-6.2-astra');
  assert.equal(patched[0].effort, 'xhigh');
  await page.click('.ag-back');
  assert.match(await page.locator('#agSide button[data-sub=model]').innerText(), /Astra · Extra high/);
  assert.deepEqual(page.errors, []);
  settings = null;
  await page.close();
});

test('saving other settings leaves the model and thinking level unchosen', async () => {
  // the agent shows the endpoint's default model (here one outside the four); a soul edit must not save it as a choice
  runsRoute = true; settings = SETTINGS(); Object.assign(settings.mgr, MODEL_CHOICE, {model: 'gpt-5.5'}); patched = []; conflict = false;
  const page = await openAgents('mgr');
  await openSettings(page, 'soul');
  await page.getByRole('textbox', {name: 'Instructions'}).fill('# Farm Manager\n\nShorter answers.');
  await page.click('#agSave');
  await page.getByRole('status').filter({hasText: 'Saved. Instructions apply to new runs.'}).waitFor();
  assert.equal(patched.length, 1);
  assert.equal('model' in patched[0], false);
  assert.equal('effort' in patched[0], false);
  await page.click('.ag-back');
  assert.match(await page.locator('#agSide button[data-sub=model]').innerText(), /gpt-5\.5 · High/);
  assert.deepEqual(page.errors, []);
  settings = null;
  await page.close();
});

test('a save over a newer revision says so and offers the saved settings back', async () => {
  runsRoute = true; settings = SETTINGS(); patched = []; conflict = true;
  const page = await openAgents('mgr');
  await openSettings(page, 'soul');
  await page.getByRole('textbox', {name: 'Instructions'}).fill('# Farm Manager\n\nChanged.');
  await page.click('#agSave');
  await page.getByRole('alert').filter({hasText: 'These settings changed since you opened them.'}).waitFor();
  conflict = false;
  await page.getByRole('button', {name: 'Reload saved settings'}).click();
  await page.waitForFunction(() => document.querySelector('#agSaveState')?.textContent === 'Saved version 0');
  assert.equal(await page.getByRole('textbox', {name: 'Instructions'}).inputValue(), '# Farm Manager\n\nYou coordinate the investigation.');
  settings = null;
  await page.close();
});

test('without the settings route Soul stays readable and says editing is coming', async () => {
  runsRoute = true; settings = null;
  const page = await openAgents('mgr');
  await openSettings(page, 'soul');
  await page.locator('#agSide').getByText('Settings editing is unavailable right now.').waitFor();
  assert.match(await page.locator('#agSide').innerText(), /You coordinate the investigation\./);
  assert.equal(await page.getByRole('textbox', {name: 'Instructions'}).count(), 0);
  await page.close();
});

test('an MCP server is added, tested, given to the agent with approved tools and switched on', async () => {
  runsRoute = true; settings = SETTINGS(); connectors = []; connectorCalls = [];
  const page = await openAgents('mgr');
  await openSettings(page, 'connectors');
  const side = page.locator('#agSide');
  await side.getByText('No sources for Farm Manager yet.').waitFor();
  assert.match(await side.locator('[data-add=supabase]').innerText(), /Supabase[\s\S]*Coming next/);
  await side.locator('button[data-add=remote_mcp]').click();
  await page.getByLabel('Connector name').fill('Weather');
  await page.getByLabel('Server URL').fill('https://weather.example/mcp');
  await page.getByLabel('Authentication').selectOption('bearer');
  await page.getByLabel('Access token').fill('tok-123');
  await page.getByRole('button', {name: 'Save and test'}).click();
  // the new server is tested straight away and opens on its own page
  await side.getByText('Passed').waitFor();
  const writes = connectorCalls.filter((c) => c.method !== 'GET');
  assert.deepEqual(writes[0], {method: 'POST', path: '/agent/connectors', query: {},
    body: {kind: 'remote_mcp', name: 'Weather', endpoint: 'https://weather.example/mcp', auth: 'bearer', secret: 'tok-123'}});
  assert.equal(writes[1].path, '/agent/connectors/remote-1/test');
  assert.deepEqual(writes[1].query, {config_revision: '1'});
  assert.match(await side.innerText(), /Weather 1\.2/);
  assert.equal(await page.getByRole('switch', {name: 'delete_site'}).isDisabled(), true);
  await page.getByRole('switch', {name: 'get_forecast'}).check();
  await page.getByRole('switch', {name: 'Farm Manager · Operator Alice'}).check();
  await page.getByRole('button', {name: 'Save access'}).click();
  await page.getByRole('switch', {name: 'Connector on'}).waitFor({state: 'attached'});
  await page.waitForFunction(() => !document.querySelector('#agSide [role=switch][aria-label="Connector on"]')?.disabled);
  await page.getByRole('switch', {name: 'Connector on'}).check();
  await page.waitForFunction(() => document.querySelector('#agSide')?.innerText.includes('On for agents'));
  const patches = connectorCalls.filter((c) => c.method === 'PATCH').map((c) => c.body);
  assert.deepEqual(patches, [{revision: 2, capabilities: ['get_forecast'], grants: [{role: 'farm_manager', identities: ['alice']}]}, {revision: 3, enabled: true}]);
  await page.click('.ag-back');
  assert.match(await side.locator('[data-src=remote-1]').innerText(), /Weather[\s\S]*MCP server · weather\.example[\s\S]*On/);
  await page.click('.ag-back');
  assert.match(await side.locator('#agSide button[data-sub=connectors], button[data-sub=connectors]').first().innerText(), /Connectors\s*1/);
  assert.deepEqual(page.errors, []);
  connectors = null; settings = null;
  await page.close();
});

test('a source another agent uses can be given to this agent, and taken away again', async () => {
  runsRoute = true; settings = SETTINGS(); connectorCalls = [];
  connectors = [{id: 'remote-9', kind: 'remote_mcp', name: 'Tariffs', revision: 4, configuration_revision: 1,
    config: {kind: 'remote_mcp', name: 'Tariffs', endpoint: 'https://tariffs.example/mcp', auth: 'none'}, enabled: true, health: 'healthy',
    capabilities: ['get_forecast'], resources: [], grants: [{role: 'platform_engineer', identities: ['alice']}],
    last_test: {revision: 3, configuration_revision: 1, tested_at: '2026-12-05T02:00:00Z', passed: true, tools: MCP_TOOLS}}];
  const page = await openAgents('mgr');
  await openSettings(page, 'connectors');
  const side = page.locator('#agSide');
  await side.getByText('No sources for Farm Manager yet.').waitFor();
  await page.getByRole('switch', {name: 'Show other workspace sources'}).check();
  await side.locator('[data-src=remote-9]').click();
  // the approved tools are shared, so only this agent's access can change here
  assert.equal(await page.getByRole('switch', {name: 'get_forecast'}).isDisabled(), true);
  await page.getByRole('switch', {name: 'Farm Manager · Operator Alice'}).check();
  await page.getByRole('button', {name: 'Save access'}).click();
  await page.waitForFunction(() => document.querySelector('#agSide')?.innerText.includes('Platform Engineer · Operator Alice, Farm Manager · Operator Alice')
    || document.querySelector('#agSide')?.innerText.includes('Farm Manager · Operator Alice'));
  assert.deepEqual(connectorCalls.filter((c) => c.method === 'PATCH')[0].body, {revision: 4, capabilities: ['get_forecast'],
    grants: [{role: 'platform_engineer', identities: ['alice']}, {role: 'farm_manager', identities: ['alice']}]});
  await page.getByRole('button', {name: 'Remove Farm Manager'}).click();
  await page.waitForFunction(() => document.querySelectorAll('#agSide [data-src]').length === 0 || document.querySelector('#agSide')?.innerText.includes('No sources for Farm Manager yet.'));
  assert.deepEqual(connectorCalls.filter((c) => c.method === 'PATCH')[1].body, {revision: 5, grants: [{role: 'platform_engineer', identities: ['alice']}]});
  connectors = null; settings = null;
  await page.close();
});

test('without the connectors route the page says connectors are coming', async () => {
  runsRoute = true; settings = SETTINGS(); connectors = null;
  const page = await openAgents('mgr');
  await openSettings(page, 'connectors');
  await page.locator('#agSide').getByText('Sources are unavailable right now.').waitFor();
  settings = null;
  await page.close();
});

test('the quick menu story picker resets the run and waits for a prompt before delegating', async () => {
  const page = await browser.newPage({viewport:{width:1440,height:900}});
  let run = {id:'r1',story:'dust',phase:'ready',prompt:null,incident:null,approvals:[]};
  const starts = [], decisions = [];
  await page.route('**/demo/state', r => r.fulfill({json:{interactive:true,status:'running',story:run.story,run:run.id}}));
  await page.route('**/demo/rewind', r => {
    assert.deepEqual(r.request().postDataJSON(),{checkpoint:'story-rain'});
    run = {...run,id:'r2',story:'rain'};
    return r.fulfill({status:202,json:{status:'rewinding'}});
  });
  await page.route('**/agent/story', r => r.fulfill({json:run}));
  await page.route('**/agent/story/start', r => {
    starts.push(r.request().postDataJSON());
    run.phase='running'; run.prompt=starts[0].prompt; run.incident='INC-0001';
    return r.fulfill({json:run});
  });
  await page.route('**/agent/story/approvals/APR-0001', r => {
    decisions.push(r.request().postDataJSON()); run.phase='done';run.approvals=[];
    return r.fulfill({json:{}});
  });
  await page.goto(base+'/helio.html');
  await page.getByText('Waiting for your request',{exact:true}).waitFor();
  if (!await page.locator('#storyButton').isVisible()) await page.click('#agPanels');
  await page.click('#storyButton');
  await page.getByRole('dialog').getByRole('button',{name:'Cancel'}).click();
  await page.getByRole('button',{name:'Open quick menu'}).click();
  await page.getByRole('button',{name:'Start a story',exact:true}).locator('text').click();
  await page.getByRole('button',{name:'Story 3 · Rain on Inverter 9'}).click();
  await page.waitForFunction(() => document.querySelector('#agLog h2')?.textContent==='Rain on Inverter 9');
  assert.deepEqual(starts,[]);
  await page.fill('#agInput','Explain our daily production in two sentences.');
  await page.press('#agInput','Enter');
  await page.waitForFunction(() => !document.querySelector('#agSend').disabled);
  assert.equal(posted.text, 'Explain our daily production in two sentences.');
  assert.deepEqual(starts, []);
  await page.fill('#agInput','Can you check what happened on the farm?');
  await page.getByRole('button',{name:'Start story investigation'}).click();
  await page.getByText('Investigation in progress',{exact:true}).waitFor();
  assert.deepEqual(starts,[{run_id:'r2',prompt:'Can you check what happened on the farm?'}]);
  run.phase='approval';run.approvals=[{approval_id:'APR-0001',summary:'Paid field work',cost:450}];
  await page.getByRole('button',{name:'Approve',exact:true}).click();
  await page.getByText('Investigation complete',{exact:true}).waitFor();
  assert.deepEqual(decisions,[{run_id:'r2',decision:'approve'}]);
  await page.close();
});

test('live case activity stays above the composer and follows work, handoffs and waits', async () => {
  const page = await browser.newPage({viewport:{width:1440,height:900}, reducedMotion:'reduce'});
  const incident = 'INC-0001';
  const run = {id:'activity',story:'rain',phase:'running',incident,approvals:[],feed:[]};
  let worker = 'mgr', connected = true;
  await page.route('**/demo/state', r => r.fulfill({json:{interactive:true,status:'running',run:run.id}}));
  await page.route('**/agent/story', r => connected ? r.fulfill({json:run}) : r.fulfill({status:503,json:{}}));
  await page.route('**/agent/chat/*/messages?*', r => r.fulfill({json:{turns:[],context_epoch:1}}));
  await page.route('**/agent/runs/*?*', r => {
    const role = new URL(r.request().url()).pathname.split('/').pop();
    const runs = [{incident_id:role === worker ? incident : 'other',status:'running'},
      {incident_id:incident,status:'running'}]; // an interrupted older run can still say running
    return r.fulfill({json:{runs}});
  });
  await page.goto(base+'/helio.html');
  const bar = page.locator('#agActivity');
  await bar.getByText('Farm Manager is working').waitFor();
  await page.fill('#agInput','My follow-up');
  worker = 'pe';
  run.feed = [{kind:'handoff',agent:'mgr',to:'pe',incident_id:incident,seq:1,
    time:'2026-12-05T10:25:00+08:00',text:'Check the six strings.'}];
  await bar.getByText('Platform Engineer is working').waitFor();
  await bar.getByText('Last handoff · Farm Manager → Platform Engineer').waitFor();
  assert.equal(await bar.locator('.ag-dots i').first().evaluate(el=>getComputedStyle(el).animationName),'none');
  worker = null;
  await bar.getByText('Waiting for the next case update').waitFor();
  assert.equal(await bar.locator('.ag-dots').count(),0);
  connected = false;
  await bar.getByText('Reconnecting to live updates').waitFor();
  connected = true; run.phase = 'approval';
  await bar.getByText('Your approval is needed to continue').waitFor();
  run.phase = 'done';
  await bar.getByText('Investigation finished').waitFor();
  assert.equal(await page.inputValue('#agInput'),'My follow-up');
  await page.click('#agList button[data-agent=ops]');
  assert.equal(await bar.isVisible(),false);
  await page.close();
});

test('opening a saved story with an autonomous agent reply gets past Waking the agents', async () => {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/demo/state', r => r.fulfill({json:{interactive:true,status:'running',story:'dust',run:'saved'}}));
  await page.route('**/agent/story', r => r.fulfill({json:{
    id:'saved',story:'dust',phase:'done',incident:'INC-0001',prompt:'Check the farm',
    approvals:[],feed:[],replies:[{agent:'pe',time:'2026-12-05T11:20:00+08:00',kind:'reply',text:'The six strings have recovered.'}]
  }}));
  try {
    await page.goto(base+'/helio.html');
    await page.locator('#boot').waitFor({state:'detached',timeout:5500});
    await page.locator('#agLog [data-kind=reply]').getByText('The six strings have recovered.',{exact:true}).waitFor();
    assert.equal(await page.locator('#tfarm').count(),0);
    await page.getByRole('button', {name:'Open quick menu'}).click();
    await page.getByRole('button', {name:'Overview', exact:true}).locator('text').first().click();
    await page.frameLocator('#tfarm').locator('body').waitFor({state:'attached'});
    assert.equal(await page.locator('#tfarm').getAttribute('src'),'index.html');
    assert.deepEqual(errors,[]);
  } finally { await page.close(); }
});

test('the story chat renders each measured finding once with the farm replay chart', async () => {
  const page = await browser.newPage(), id = 'INC-0001', time = '2026-12-05T10:25:00+08:00';
  const run = {id:'evidence', story:'dust', phase:'running', incident:id, approvals:[],
    replies:[{agent:'pe',time,kind:'reply',text:'Field Ops will inspect the six strings.'}],
    feed:[{seq:1,time,kind:'incident_opened',incident_id:id,text:'Six strings below baseline'},
      {seq:2,time,kind:'task_completed',agent:'ops',ref:'T-0001',incident_id:id,text:'Drone inspection T-0001 finished.'}]};
  await page.route('**/demo/state', r => r.fulfill({json:{interactive:true,status:'running',story:'dust',run:run.id}}));
  await page.route('**/agent/story', r => r.fulfill({json:run}));
  await page.route('**/api/v1/incidents/INC-0001', r => r.fulfill({json:{trigger:{kind:'anomaly',id:'ANO-0001'}}}));
  await page.route('**/api/v1/analytics/anomalies?*', r => r.fulfill({json:{items:[{anomaly_id:'ANO-0001',
    incident_id:id,metric:'baseline_ratio',value:0.76,started_at:'2026-12-05T10:05:00+08:00',detected_at:time}]}}));
  await page.route('**/api/v1/tasks/T-0001', r => r.fulfill({json:{task_id:'T-0001',incident_id:id,result:{finding:'soiling',coverage:0.61}}}));
  try {
    await page.goto(base+'/helio.html');
    const chat=page.locator('#agLog');
    await chat.locator('[data-kind=reply] .st-evidence').getByText('Panel output · 76%').waitFor();
    await chat.locator('[data-kind=task_completed] .st-evidence').getByText('61%',{exact:true}).waitFor();
    assert.equal(await chat.locator('svg.ev-timeline').count(),1);
    assert.equal(await chat.locator('figure.st-evidence').count(),2);
  } finally { await page.close(); }
});

test('daily reports keep table cells, totals and emphasis, and chart only comparable daily readings', async () => {
  const report = [
    'Seven full days of generation.',
    '',
    '| Date (MYT) | Generated (kWh) | Exported (kWh) | Sunlight (kWh/m²) |',
    '|---|---:|---:|---:|',
    '| Nov 30 | 10,790.3 | 10,519.8 | 5.0 |',
    '| Dec 1 | 6,440.7 | — | 2.9 |',
    '| Dec 2 | 11,082.9 | 10,809.2 | 5.1 |',
    '| **Total** | **28,313.9** | | |',
    '',
    '- **Dec 1 was the lowest-output day.** Sunlight was lower.',
    '- Literal content: <img src=x onerror=alert(1)>.',
  ].join('\n');
  chats.mgr = [turn('msg_daily', 'Daily report please', report)];
  const page = await openAgents('mgr');
  try {
    const card = page.locator('#agLog .ag-report');
    await card.getByRole('columnheader', {name:'Generated (kWh)'}).waitFor();
    assert.equal(await card.getByRole('row').count(), 5);
    assert.equal(await card.getByRole('cell', {name:'Total'}).locator('strong').count(), 1);
    assert.equal(await card.locator('li strong').innerText(), 'Dec 1 was the lowest-output day.');
    assert.equal(await card.locator('img').count(), 0);
    const chart = card.getByRole('img', {name:'Daily Generated and Exported (kWh)'});
    assert.equal(await chart.locator('circle').count(), 5);
    assert.equal((await chart.locator('path').nth(1).getAttribute('d')).match(/M/g).length, 2);
    await page.setViewportSize({width:390,height:844});
    const fits = await card.locator('.ag-table-scroll').evaluate(el =>
      el.scrollWidth >= el.clientWidth && el.getBoundingClientRect().right <= innerWidth + 1);
    assert.ok(fits, 'the table scrolls inside the mobile conversation');
  } finally { await page.close(); }
});

test('a failed new conversation keeps the transcript and allows retry without exposing internal errors', async () => {
  const page = await browser.newPage({viewport:{width:1440,height:900}});
  const suffix = 'b'.repeat(32), threads = [{id:'solar-operations',label:'Original conversation'}];
  let creates = 0;
  await page.route('**/agent/chat/group/threads', route => {
    if (route.request().method() === 'POST') {
      if (++creates === 1) return route.fulfill({status:500,json:{detail:'sqlite3.OperationalError in /agent/chat/group/threads'}});
      threads.push({id:'solar-operations--'+suffix,label:'Conversation 2'});
    }
    return route.fulfill({json:threads});
  });
  await page.route('**/agent/chat/group/messages?*', route => route.fulfill({json:{context_epoch:1,
    turns:new URL(route.request().url()).searchParams.has('thread') ? [] : [turn('kept','Keep this discussion','Previous result.')],
  }}));
  try {
    await page.goto(base + '/helio.html');
    await page.getByRole('button',{name:'Open quick menu'}).click();
    await page.getByRole('button',{name:'Agents',exact:true}).locator('text').click();
    const message = page.locator('#agLog').getByText('Keep this discussion',{exact:true});
    await message.waitFor();
    const launcher = page.getByRole('button',{name:'Open conversations and agents'});
    await launcher.click();
    await page.getByRole('button',{name:'New thread in Solar Operations'}).click();
    await page.locator('#agLog').getByText('The conversation could not be updated. Please try again.',{exact:true}).waitFor();
    assert.ok(await message.isVisible());
    assert.doesNotMatch(await page.locator('#agLog').innerText(), /sqlite3|OperationalError|\/agent\//);
    await launcher.click();
    await page.getByRole('button',{name:'New thread in Solar Operations'}).click();
    await page.locator(`#agTabs [data-thread="${suffix}"][aria-pressed=true]`).waitFor();
    assert.equal(creates,2);
    assert.equal(await message.count(),0);
    await page.locator('#agTabs [data-thread=""]').click();
    await message.waitFor();
  } finally { await page.close(); }
});

test('new conversations open empty and keep the original transcript accessible', async () => {
  const page = await browser.newPage({viewport:{width:1440,height:900}});
  const suffix = 'a'.repeat(32);
  const threads = [{id:'solar-operations',label:'Original conversation'}];
  await page.route('**/agent/chat/group/threads?thread=*', route => {
    assert.equal(route.request().method(),'DELETE');
    assert.equal(new URL(route.request().url()).searchParams.get('thread'),suffix);
    threads.pop();
    return route.fulfill({json:threads});
  });
  await page.route('**/agent/chat/group/threads', route => {
    if (route.request().method() === 'POST') threads.push({id:'solar-operations--'+suffix,label:'Conversation 2'});
    return route.fulfill({json:threads});
  });
  await page.route('**/agent/chat/group/messages?*', route => route.fulfill({json:{
    context_epoch:1, turns:new URL(route.request().url()).searchParams.get('thread') === suffix
      ? [] : [turn('original','Previous discussion','Finished reading.')],
  }}));
  await page.goto(base + '/helio.html');
  await page.getByRole('button',{name:'Open quick menu'}).click();
  await page.getByRole('button',{name:'Agents',exact:true}).locator('text').click();
  const message = page.locator('#agLog').getByText('Previous discussion',{exact:true});
  await message.waitFor();
  const launcher = page.getByRole('button',{name:'Open conversations and agents'});
  assert.ok(await page.locator('.ag-rail').isVisible());
  assert.ok(await page.locator('#agSide').isVisible());
  await page.getByRole('button',{name:'Hide panels'}).click();
  assert.equal(await page.locator('.ag-rail').isVisible(), false);
  assert.equal(await page.locator('#agSide').isVisible(), false);
  await launcher.click();
  await page.getByRole('button',{name:'New thread in Solar Operations'}).click();
  const original = page.locator('#agTabs [data-thread=""]');
  const second = page.locator('#agTabs [data-thread="' + suffix + '"]');
  await second.waitFor();
  assert.equal(await second.getAttribute('aria-pressed'), 'true');
  assert.equal(await message.count(), 0);
  await page.fill('#agInput','Unsent follow-up');
  await original.click();
  await message.waitFor();
  assert.equal(await page.inputValue('#agInput'), '');
  await second.click();
  assert.equal(await page.inputValue('#agInput'), 'Unsent follow-up');
  await page.getByRole('button',{name:'Close Conversation 2 tab'}).click();
  await message.waitFor();
  await page.setViewportSize({width:390,height:844});
  await launcher.click();
  await page.fill('#agSearch','Conversation 2');
  const menu = await page.locator('#agPicker').boundingBox();
  assert.ok(menu.x >= 0 && menu.x + menu.width <= 390);
  await page.locator('#agMatches').getByRole('button',{name:'Conversation 2',exact:true}).click();
  await second.waitFor();
  assert.equal(await message.count(), 0);
  await launcher.click();
  await page.keyboard.press('Escape');
  assert.ok(await launcher.evaluate(el => el === document.activeElement));
  await launcher.click();
  await page.locator('#agMatches').getByRole('button',{name:'Farm Manager'}).click();
  await page.locator('#agTabs [data-owner="mgr"][aria-pressed=true]').waitFor();
  await second.click();
  assert.equal(await page.inputValue('#agInput'), 'Unsent follow-up');
  await launcher.click();
  const trash = page.getByRole('button',{name:'Delete Conversation 2'});
  page.once('dialog', dialog => dialog.dismiss());
  await trash.click();
  assert.equal(threads.length,2);
  page.once('dialog', dialog => dialog.accept());
  await trash.click();
  await message.waitFor();
  assert.equal(await second.count(), 0);
  await launcher.click();
  assert.equal(await trash.count(), 0);
  await page.close();
});

test('selecting a story on the shared farm opens its live chat actions', async () => {
  const page = await openAgents('group');
  await page.route('**/demo/state', route => route.fulfill({json:{status:'running'}}));
  if (!await page.locator('#storyButton').isVisible()) await page.click('#agPanels');
  await page.click('#storyButton');
  await page.locator('[data-reset-story="dust"]').click();
  await page.getByRole('button', {name:'Start team investigation', exact:true}).waitFor();
  assert.match(await page.locator('#storyButton').textContent(), /Dust on six strings/);
  assert.equal(await page.locator('#storyNotice').isVisible(), false);
  await page.getByRole('button', {name:'View recorded story'}).click();
  await page.waitForFunction(() => document.body.dataset.tab === 'story');
  await page.reload();
  let started;
  const run = {id:'demo-test', story:'dust', phase:'ready', incident:null, approvals:[], feed:[], replies:[]};
  await page.route('**/agent/investigation/demo/state', r => r.fulfill({json:{interactive:true,status:'running',story:'dust',run:run.id}}));
  await page.route('**/agent/investigation/agent/story', r => r.fulfill({json:run}));
  await page.route('**/agent/investigation/agent/story/start', r => {
    started = r.request().postDataJSON(); run.phase='running'; run.incident='INC-0002'; return r.fulfill({json:run});
  });
  const request = 'Hi what happen to my solar panel and can u find the root cause to fix it';
  await page.fill('#agInput', request);
  await page.press('#agInput', 'Enter');
  await page.waitForURL('**/*investigation=1*', {timeout:5000});
  await page.getByText('Investigation in progress',{exact:true}).waitFor();
  assert.equal(started.run_id, run.id);
  assert.equal(started.prompt, request);
  await page.close();
});
