import { userMessage } from '../shared/uiText.js';
/* ---------------- animation helpers (real time; the platform owns sim time) ---------------- */
let realT = 0;
let tweens = [];
function tween(dur, fn) { return new Promise((res) => tweens.push({ t: 0, dur, fn, res })); }
function walkTo(a, pts) {
  a.path = pts.map((p) => new V3(p[0], 0, p[1]));
  a.lookAt = null;
  return new Promise((res) => { a.arrive = { res }; });
}
function face(a, b) { a.lookAt = b; }
const sleep = (s) => new Promise((r) => setTimeout(r, s * 1000));

/* ---------------- UI ---------------- */
const KIND = {
  idle: ['Idle', '#8a94a3'], watch: ['Watching', '#2fb36b'], think: ['Thinking', '#1aa3c4'], walk: ['Walking', '#2fb36b'],
  wait: ['Waiting', '#e09a1a'], busy: ['Working', '#3f7fe0'], talk: ['Talking', '#7c5ce0'], done: ['Done', '#2fb36b'],
};
const STATUS_KIND = { idle: 'idle', watching: 'watch', thinking: 'think', walking: 'walk', waiting: 'wait', working: 'busy', busy: 'busy', talking: 'talk', done: 'done' };
const overlay = $('overlay');
for (const a of agents) {
  const el = document.createElement('div'); el.className = 'tag';
  el.innerHTML = `<div class="bubble" hidden></div><button type="button" class="name" aria-label="Open ${a.name}, ${a.role}"><span class="dot"></span><span class="nm">${a.name}</span><span class="rl">${a.role}</span></button>`;
  overlay.appendChild(el);
  el.querySelector('.name').addEventListener('click', () => openCard(a));
  a.tagEl = el; a.bubbleEl = el.querySelector('.bubble'); a.dotEl = el.querySelector('.dot');
}
const siteLabels = [
  ['Control room', new V3(-42, 6.2, 23)], ['Battery storage', new V3(-16.5, 4, 23)],
  ['Block A · INV-01 to 06', new V3(-30, 4, -44)], ['Block B · INV-07 to 12', new V3(30, 4, -44)],
].map(([t, p]) => { const el = document.createElement('div'); el.className = 'site'; el.textContent = t; overlay.appendChild(el); return { el, p }; });
// inverter labels (only shown when something is wrong)
const invLabels = INVERTERS.map((iv) => {
  const el = document.createElement('div'); el.className = 'site invl'; el.hidden = true; overlay.appendChild(el);
  return { el, iv, p: new V3(iv.position.x, 3.2, iv.position.z) };
});
const zoneEl = document.createElement('div'); zoneEl.className = 'zone'; zoneEl.hidden = true;
zoneEl.innerHTML = '<b></b><span></span>'; overlay.appendChild(zoneEl);
let zoneAnchor = new V3();
function setZone(title, text, tone) { zoneEl.hidden = false; zoneEl.querySelector('b').textContent = title; zoneEl.querySelector('span').textContent = text; zoneEl.dataset.tone = tone; }
const hotEl = document.createElement('button'); hotEl.type = 'button'; hotEl.className = 'zone hot'; hotEl.hidden = true; overlay.appendChild(hotEl);
hotEl.addEventListener('click', () => { if (hotspot.userData.id) openInfo({ kind: 'string', id: hotspot.userData.string, module: hotspot.userData.module }); });
const crewEl = document.createElement('div'); crewEl.className = 'site crew'; crewEl.hidden = true; overlay.appendChild(crewEl);

function setStatus(a, kind, task) {
  a.kind = kind; a.task = task || a.task;
  a.dotEl.style.background = KIND[kind][1];
  if (kind === 'think') a.bubble = { type: 'think' };
  else if (a.bubble && a.bubble.type === 'think') a.bubble = null;
  renderBubble(a);
  if (cardAgent === a) renderCard();
}
function say(a, text, dur = 3.5) {
  a.bubble = { type: 'say', text, until: realT + dur }; renderBubble(a);
  if (a.model) { a.model.agree.reset(); a.model.agree.play(); }
}
function renderBubble(a) {
  const b = a.bubble, el = a.bubbleEl;
  if (!b) { el.hidden = true; return; }
  el.hidden = false;
  el.className = 'bubble ' + b.type;
  if (b.type === 'think') el.innerHTML = '<i></i><i></i><i></i>';
  else el.textContent = b.text;
  el.style.setProperty('--c', a.color);
}
const STEP_KIND = { trigger: 'TRIGGER', thought: 'THOUGHT', action: 'ACTION', observation: 'OBSERVATION', decision: 'DECISION', result: 'RESULT', handoff: 'HANDOFF' };
function log(ids, kind, text, code = '', from = ids[0], to = null, t = null, key = null) {
  const e = { t: t || hhmm(clock.nowMs() || Date.now()), kind, text, code, from, to };
  for (const id of ids) {
    const A = AGENTS[id]; if (!A) continue;
    const ck = `${e.t}|${kind}|${String(text).slice(0, 40)}`;
    if (A.trace.some((x) => x.ck === ck)) continue;
    A.trace.push({ ...e, key, ck }); if (A.trace.length > 120) A.trace.shift();
  }
  if (cardAgent && ids.includes(cardAgent.id)) renderCard();
  for (const id of ids) { const A = AGENTS[id]; if (!A) continue; const n = A.tagEl.querySelector('.name'); n.classList.remove('ping'); void n.offsetWidth; n.classList.add('ping'); }
}
function toast(text, tone = 'info') {
  const el = document.createElement('div'); el.className = 'toast'; el.dataset.tone = tone; el.textContent = text;
  $('toasts').appendChild(el);
  while ($('toasts').children.length > 4) $('toasts').firstChild.remove();
  setTimeout(() => el.classList.add('out'), 5200);
  setTimeout(() => el.remove(), 5700);
}
bus.on('toast', (t) => toast(t.text, t.tone));

/* ---------------- side card: agents and equipment ---------------- */
let cardAgent = null, cardInfo = null;
const card = $('card');
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function openCard(a) {
  cardAgent = a; cardInfo = null; focus = { agent: a, t: 0 }; homeAnim = null;
  card.classList.add('open'); card.classList.remove('info'); card.setAttribute('aria-hidden', 'false');
  renderCard();
  api.agentProfile(a.id).then((p) => {
    const soul = String((p.soul && p.soul.text) || '').split(/\n\s*\n/).map((x) => x.trim()).filter((x) => x && !/^#\s/.test(x));
    a.blurb = soul[0] || ''; a.tools = p.tools || [];
  }).catch((e) => { a.blurb = `Profile unavailable: ${userMessage(e)}`; a.tools = []; })
    .finally(() => { if (cardAgent === a) renderCard(); });
  $('cClose').focus({ preventScroll: true });
  $('hint').classList.add('gone');
}
function openInfo(target, notify = true) {
  if (notify && !DASH && parent !== window) {
    const info = pickToInfo({ [target.kind]: target.id });
    if (info && target.module) info.module = target.module;
    parent.postMessage({ type: 'vsf:map-select', info }, location.origin);
  }
  cardAgent = null; cardInfo = target; homeAnim = null;
  const p = target.kind === 'emi' ? EMI_POS.clone().setY(5) : target.kind === 'inverter' ? inv(target.id).position.clone().add(new V3(0, 1, 0)) : stringsBox(target.scope?.length ? target.scope : [target.id]).getCenter(new V3());
  const extent = target.scope?.length > 1 ? stringsBox(target.scope).getSize(new V3()).length() : 0;
  focus = { point: p, t: 0, dist: target.kind === 'emi' ? 16 : Math.max(22, extent * 1.4) };
  card.classList.add('open', 'info'); card.setAttribute('aria-hidden', 'false');
  renderInfo();
  $('hint').classList.add('gone');
}
function closeCard(notify = true) {
  if (!cardAgent && !cardInfo) return;
  if (notify && cardInfo && parent !== window) parent.postMessage({type:'vsf:map-select', info:null}, location.origin);
  cardAgent = null; cardInfo = null; focus = null; homeAnim = { t: 0 };
  card.classList.remove('open', 'info'); card.setAttribute('aria-hidden', 'true');
  selBox.visible = false;
}
$('cClose').addEventListener('click', closeCard);
window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeCard(); });
function renderCard() {
  const a = cardAgent; if (!a) return;
  card.style.setProperty('--c', a.color);
  $('cAvatar').style.background = `radial-gradient(circle at 50% 35%, #2c3646, #11151d)`;
  $('cAvatar').style.border = `2px solid ${a.color}`;
  $('cAvatar').innerHTML = clay(a.id);
  $('cName').textContent = a.name;
  $('cRole').textContent = a.role;
  // who the agent is and its tools come from solar-agents (SOUL.md, agent.json), read when the card opens
  $('cBlurb').textContent = a.blurb || 'Loading this agent\'s profile…';
  const k = KIND[a.kind] || KIND.idle;
  $('cStatus').innerHTML = `<span class="pill" style="--p:${k[1]}"><span></span>${k[0]}</span><span class="task">${esc(a.task)}</span>`;
  $('cTools').innerHTML = a.tools.map((t) => `<code>${esc(t)}</code>`).join('');
  const list = $('cTrace');
  if (!a.trace.length) {
    list.innerHTML = '<p class="empty">No steps yet. My steps appear here as I work.</p>';
  } else {
    list.innerHTML = a.trace.map((e) => {
      const who = e.from && e.from !== a.id ? `<span class="from">from ${esc(AGENTS[e.from] ? AGENTS[e.from].name : e.from)}</span>` : (e.to ? `<span class="from">to ${esc(AGENTS[e.to] ? AGENTS[e.to].name : e.to)}</span>` : '');
      return `<li data-k="${e.kind}"><div class="meta"><time>${e.t}</time><b>${e.kind}</b>${who}</div><p>${esc(e.text)}</p>${e.code ? `<pre>${esc(e.code)}</pre>` : ''}</li>`;
    }).join('') + (a.kind === 'think' ? '<li class="live"><i></i><i></i><i></i> reasoning</li>' : '');
  }
  const sc = $('cScroll'); sc.scrollTop = sc.scrollHeight;
}

const ST_TONE = { normal: ['Normal', '#2fb36b'], low: ['Below baseline', '#e09a1a'], zero: ['No current', '#e0524a'], no_data: ['No data', '#8a94a3'] };
const pct = (v) => (v == null ? '—' : Math.round(v * 100) + '%');
let infoSeq = 0;
async function renderInfo() {
  const t = cardInfo; if (!t) return;
  const my = ++infoSeq;
  card.style.setProperty('--c', '#f5a623');
  $('cAvatar').style.background = '#3a4556'; $('cAvatar').style.border = '0';
  if (t.kind === 'emi') {
    const e = store.emi || {}, w = store.weather || {};
    const cond = String(w.condition || '—').replace('_', ' ');
    $('cAvatar').textContent = '☀'; $('cName').textContent = 'EMI-01'; $('cRole').textContent = 'Environmental monitor · weather station';
    $('cBlurb').textContent = 'The plant’s reference for sunlight. Every string and inverter is judged against what this station measures.';
    $('cStatus').innerHTML = `<span class="pill" style="--p:${e.online === false ? '#8a94a3' : '#2fb36b'}"><span></span>${e.online === false ? 'No data' : 'Online'}</span><span class="task">${esc(cond)}${w.cloud_pct != null ? ` · ${w.cloud_pct}% cloud` : ''}${w.rain_mm ? ` · ${w.rain_mm} mm rain` : ''}</span>`;
    const dirTxt = e.wind_direction_deg == null ? '' : ' ' + ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(e.wind_direction_deg / 45) % 8];
    $('cInfo').innerHTML = `<dl class="kv2">
      <div><dt>Irradiance (POA)</dt><dd>${fmt(e.irradiance_w_m2, 0)} W/m²</dd></div><div><dt>Irradiation today</dt><dd>${fmt(e.irradiation_today_kwh_m2, 2)} kWh/m²</dd></div>
      <div><dt>Module temp</dt><dd>${fmt(e.module_temp_c, 1)} °C</dd></div><div><dt>Ambient temp</dt><dd>${fmt(e.ambient_temp_c, 1)} °C</dd></div>
      <div><dt>Wind</dt><dd>${fmt(e.wind_speed_m_s, 1)} m/s${dirTxt}</dd></div><div><dt>Humidity</dt><dd>${w.humidity_pct == null ? '—' : w.humidity_pct + '%'}</dd></div>
      <div><dt>Visibility</dt><dd>${fmt(w.visibility_km, 0)} km</dd></div><div><dt>Data as of</dt><dd>${esc(tsHHMM(e.as_of))}</dd></div></dl>
      <h4>Irradiance today</h4><div id="emiSpark" class="spark"><p class="empty">Loading…</p></div>
      <p class="empty" style="margin-top:6px">Rain and cloud come from the met service feed; the station measures sunlight, temperature and wind.</p>`;
    selectStrings([]);
    const now = clock.nowMs(); if (now == null) return;
    let pts = [];
    try { const d = await api.history('EMI-01', 'irradiance_w_m2', isoLocal(dayStartMs(now)), isoLocal(now), '5m'); pts = ((d && d.series && d.series[0]) || {}).points || []; } catch (er) { /* keep the empty note */ }
    if (my !== infoSeq || !$('emiSpark')) return;
    const xs = pts.filter((q) => q[1] != null); if (!xs.length) { $('emiSpark').innerHTML = '<p class="empty">No readings yet today.</p>'; return; }
    const d0 = dayStartMs(now), X = (ts) => ((Date.parse(ts) - d0) / 86400000) * 340, Y = (v) => 70 - Math.min(1, v / 1000) * 64;
    const line = xs.map((q, i) => `${i ? 'L' : 'M'}${X(q[0]).toFixed(1)} ${Y(q[1]).toFixed(1)}`).join('');
    $('emiSpark').innerHTML = `<svg viewBox="0 0 340 82" width="100%" height="82" aria-label="Irradiance since midnight"><path d="${line}L${X(xs[xs.length - 1][0]).toFixed(1)} 70L${X(xs[0][0]).toFixed(1)} 70Z" fill="rgba(245,166,35,.18)"/><path d="${line}" fill="none" stroke="#f5a623" stroke-width="1.8"/><line x1="0" x2="340" y1="70" y2="70" stroke="rgba(255,255,255,.15)"/>${[6, 12, 18].map((h) => `<text x="${(h / 24) * 340}" y="80" font-size="9" fill="#8a94a3" text-anchor="middle">${h}:00</text>`).join('')}<text x="2" y="10" font-size="9" fill="#8a94a3">1000 W/m²</text></svg>`;
    return;
  }
  if (t.kind === 'inverter') {
    const id = invId(t.id), d = store.inverters[id] || {}, st = invState(d);
    const list = store.strings[id] || [];
    const low = list.filter((s) => s.status === 'low' || s.status === 'zero');
    $('cAvatar').textContent = '⚡'; $('cName').textContent = id; $('cRole').textContent = 'Inverter · 185 kW · 18 strings';
    $('cBlurb').textContent = '';
    const alarm = store.alarms.find((x) => x.device_id === id);
    $('cStatus').innerHTML = `<span class="pill" style="--p:${st === 'grid_connected' ? '#2fb36b' : st === 'comm_lost' ? '#8a94a3' : '#e09a1a'}"><span></span>${esc(STATE_LABEL[st] || st)}</span><span class="task">${alarm ? esc(alarm.name) : low.length ? `${low.length} string(s) below baseline` : 'All strings normal'}</span>`;
    $('cInfo').innerHTML = `<dl class="kv2">
      <div><dt>AC power</dt><dd>${fmt(d.ac_power_kw, 1)} kW</dd></div><div><dt>DC power</dt><dd>${fmt(d.dc_power_kw, 1)} kW</dd></div>
      <div><dt>Efficiency</dt><dd>${d.efficiency == null ? '—' : (d.efficiency * 100).toFixed(1) + '%'}</dd></div><div><dt>Internal temp</dt><dd>${fmt(d.internal_temp_c, 1)} °C</dd></div>
      <div><dt>Energy today</dt><dd>${fmt(d.energy_today_kwh, 0)} kWh</dd></div><div><dt>Data as of</dt><dd>${esc(tsHHMM(d.as_of))}</dd></div></dl>
      <h4>Strings</h4><div class="sgrid">${list.map((s) => `<button type="button" data-s="${esc(s.string_id)}" class="sg ${esc(s.status)}" title="${esc(s.string_id)}">${s.string_id.slice(-2)}<small>${pct(stringRatio(s))}</small></button>`).join('')}</div>`;
    $('cInfo').querySelectorAll('[data-s]').forEach((b) => b.addEventListener('click', () => openInfo({ kind: 'string', id: b.dataset.s })));
    selectStrings(list.map((s) => s.string_id));
    return;
  }
  // string (+ optimizers on INV-12)
  const ps = parseStr(t.id); if (!ps) return;
  const iid = invId(ps.inv);
  const s = (store.strings[iid] || []).find((x) => x.string_id === t.id) || {};
  const tone = ST_TONE[s.status] || ST_TONE.normal;
  $('cAvatar').textContent = 'PV'; $('cName').textContent = t.id; $('cRole').textContent = `String · 22 × 580 W · ${iid}`;
  $('cBlurb').textContent = s.status === 'low' && s.low_since ? `Below baseline since ${tsHHMM(s.low_since)}.` : '';
  $('cStatus').innerHTML = `<span class="pill" style="--p:${tone[1]}"><span></span>${tone[0]}</span><span class="task">${s.comparable === false ? 'Not comparable right now (low light, limit or offline)' : ''}</span>`;
  selectStrings(t.scope?.length ? t.scope : [t.id]);
  const base = `<dl class="kv2">
    <div><dt>Current</dt><dd>${fmt(s.current_a, 2)} A</dd></div><div><dt>Voltage</dt><dd>${fmt(s.voltage_v, 0)} V</dd></div>
    <div><dt>vs peers</dt><dd>${pct(s.peer_ratio)}</dd></div><div><dt>vs own baseline</dt><dd>${pct(s.baseline_ratio)}</dd></div>
    <div><dt>Power</dt><dd>${fmt(s.power_kw, 2)} kW</dd></div><div><dt>Lost today</dt><dd>${fmt(s.est_loss_today_kwh, 1)} kWh</dd></div></dl>`;
  $('cInfo').innerHTML = base + (s.optimizer_count ? '<h4>Modules (optimizers)</h4><div class="mstrip" id="mstrip"><p class="empty">Loading…</p></div><div id="mdetail"></div>' : '<p class="empty">No module-level optimizers on this string.</p>');
  if (!s.optimizer_count) return;
  let opts = [];
  try { opts = items(await api.optimizers(t.id)); } catch (e) { if (my === infoSeq) $('mstrip').innerHTML = `<p class="empty">Optimizer data unavailable: ${esc(userMessage(e))}</p>`; return; }
  if (my !== infoSeq) return;
  if (!opts.length) { $('mstrip').innerHTML = '<p class="empty">Optimizers are off (no light).</p>'; return; }
  const pick = (m) => {
    const o = opts.find((x) => (x.position || x.module) === m) || opts[0];
    $('mdetail').innerHTML = `<dl class="kv2"><div><dt>Module</dt><dd>M${String(o.position || o.module).padStart(2, '0')}</dd></div><div><dt>Output</dt><dd>${fmt(o.output_power_w, 0)} W</dd></div>
      <div><dt>vs string</dt><dd>${pct(o.peer_ratio)}</dd></div><div><dt>Temperature</dt><dd>${fmt(o.temp_c, 1)} °C (${o.temp_delta_c >= 0 ? '+' : ''}${fmt(o.temp_delta_c, 1)})</dd></div></dl>`;
    $('mstrip').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.m === (o.position || o.module))));
  };
  $('mstrip').innerHTML = opts.map((o) => {
    const m = o.position || o.module, d = o.temp_delta_c || 0;
    const heat = Math.max(0, Math.min(1, d / 18));
    const bg = o.status === 'disconnected' ? '#3a4556' : `hsl(${Math.round(210 - heat * 200)} ${55 + heat * 35}% ${30 + heat * 22}%)`;
    return `<button type="button" data-m="${m}" style="background:${bg}" title="M${m}: ${fmt(o.output_power_w, 0)} W, ${fmt(o.temp_c, 1)} °C">${m}</button>`;
  }).join('');
  $('mstrip').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => pick(+b.dataset.m)));
  const worst = t.module || opts.reduce((a, b) => ((b.temp_delta_c || 0) > (a.temp_delta_c || 0) ? b : a)).position;
  pick(worst);
}
bus.on('store:telemetry', () => { if (cardInfo && !DASH) renderInfo(); });

/* selection outline for strings */
const selBox = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({ color: 0xffffff }));
selBox.visible = false; scene.add(selBox);
function selectStrings(ids) {
  const b = stringsBox(ids); if (b.isEmpty()) { selBox.visible = false; return; }
  const c = b.getCenter(new V3()), s = b.getSize(new V3());
  selBox.position.set(c.x, 1.8, c.z); selBox.scale.set(s.x + 1.2, 0.7, s.z + 1.6); selBox.visible = true;
}

/* ---------------- HUD controls (drive the platform clock) ---------------- */
const speedBox = $('speeds');
speedBox.innerHTML = CFG.speedPresets.map((p) => `<button class="ib" type="button" data-speed="${p.speed}" aria-pressed="false">${esc(p.label)}</button>`).join('');
$('play').addEventListener('click', () => clock.control({ action: clock.paused ? 'play' : 'pause' }));
speedBox.querySelectorAll('[data-speed]').forEach((b) => b.addEventListener('click', () => clock.control({ action: clock.paused ? 'pause' : 'play', speed: +b.dataset.speed })));
function syncHud() {
  $('play').dataset.paused = clock.paused ? '1' : '0';
  $('play').setAttribute('aria-label', clock.paused ? 'Play' : 'Pause');
  speedBox.querySelectorAll('[data-speed]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.speed === clock.speed)));
}
bus.on('clock:mode', syncHud);
// operator panel (?op=1): branch switch and reset — never shown to the audience
if (new URLSearchParams(location.search).get(CFG.operatorParam) === '1') {
  const op = $('opPanel'); op.hidden = false;
  op.querySelector('#opBranch').addEventListener('change', async (e) => { try { await api.simBranch(e.target.value); toast(`Branch: ${e.target.value}`); } catch (er) { toast(userMessage(er), 'warn'); } clock.sync(); });
  op.querySelector('#opReset').addEventListener('click', async () => { try { await api.simReset(); } catch (er) { toast(userMessage(er), 'warn'); } resetScene(); clock.sync(); });
  bus.on('clock:mode', (m) => { if (m.branch) op.querySelector('#opBranch').value = m.branch; });
}
// connection badge
const liveEl = $('live');
function setLive() {
  const ok = clock.ready && !clock.error && sseState.connected;
  liveEl.textContent = !clock.ready || clock.error ? 'Platform offline' : sseState.connected ? (clock.paused ? 'Paused' : 'Live') : 'Reconnecting…';
  liveEl.dataset.state = ok ? (clock.paused ? 'paused' : 'live') : 'off';
}
bus.on('sse:state', setLive); bus.on('clock:mode', setLive); bus.on('clock:error', setLive);
setInterval(setLive, 3000);

/* ---------------- data → scene ---------------- */
const confirmed = {}; // string id -> 'soiling' | 'shading' (from drone results)
function paintStrings() {
  for (const [iid, list] of Object.entries(store.strings)) {
    for (const s of list || []) {
      const L = STR_LOOK[s.string_id]; if (!L) continue;
      const r = stringRatio(s);
      const was = L.status;
      if (DASH && mapMode === 'heat') L.want.copy(heatColor(s.status === 'no_data' ? null : r));
      else if (s.status === 'no_data') L.want.copy(NODATA);
      else if (s.status === 'zero') L.want.copy(ZERO);
      else if (s.status === 'low') {
        const k = Math.max(0.25, Math.min(1, (1 - (r == null ? 0.8 : r)) / 0.3));
        const tint = confirmed[s.string_id] === 'soiling' ? DUST : confirmed[s.string_id] === 'shading' ? SHADE : LOW;
        L.want.copy(CLEAN).lerp(tint, 0.35 + 0.55 * k);
      } else L.want.copy(CLEAN);
      if ((was === 'low' || was === 'zero') && s.status === 'normal') L.flash = 1;
      L.status = s.status;
    }
  }
}
function updatePanelColors(dt) {
  const k = 1 - Math.exp(-dt * 2.5);
  const c = new THREE.Color();
  let dirty = false;
  for (const [id, L] of Object.entries(STR_LOOK)) {
    const before = L.cur.getHex();
    L.cur.lerp(L.want, k);
    L.flash = Math.max(0, L.flash - dt * 0.35);
    if (L.cur.getHex() === before && L.flash <= 0 && !L.flashing) continue;
    L.flashing = L.flash > 0;
    c.copy(L.cur).lerp(FLASH, L.flash * 0.7);
    for (const i of STRING_PANELS[id]) panels.setColorAt(i, c);
    dirty = true;
  }
  if (dirty) panels.instanceColor.needsUpdate = true;
}
function paintInverters() {
  for (const iv of INVERTERS) {
    const id = invId(iv.userData.id), d = store.inverters[id], st = invState(d);
    const alarm = store.alarms.find((a) => a.device_id === id);
    const low = (store.strings[id] || []).filter((s) => s.status === 'low' || s.status === 'zero').length;
    let col = 0x35d07f, label = '';
    if (st === 'comm_lost') { col = 0x6f7a89; label = 'no data'; }
    else if (alarm && (alarm.severity === 'critical' || alarm.severity === 'major')) { col = 0xff5d5d; label = alarm.name; }
    else if (st === 'limited') { col = 0x5fa0ff; label = 'grid curtailment'; }
    else if (st === 'derating' || (d && d.internal_temp_c >= 70)) { col = 0xffb03a; label = 'derating'; }
    else if (st === 'no_irradiance') { col = 0x2a3a4a; }
    else if (low) { col = 0xf5a623; }
    iv.userData.led.material.color.setHex(col);
    const L = invLabels.find((x) => x.iv === iv);
    L.el.hidden = !label; if (label) L.el.textContent = `${id} · ${label}`;
  }
}
function paintHotspot() {
  const top = (store.hotspots || [])[0];
  const id = top && (top.optimizer_id || '');
  const ps = parseStr(id);
  if (!top || !ps || ps.m == null || (top.temp_delta_c || 0) < 10) { hotspot.visible = false; hotEl.hidden = true; hotspot.userData.id = null; return; }
  const sid = strKey(ps.inv, ps.pv), pi = modulePanel(sid, ps.m);
  if (pi == null) return;
  hotspot.position.copy(PANEL[pi].pos).add(new V3(0, 0.6, 0)); hotspot.visible = true;
  hotspot.userData = { ...hotspot.userData, id, string: sid, module: ps.m };
  hotEl.hidden = false;
  hotEl.innerHTML = `<b>${esc(sid.replace('.', ' '))} · M${String(ps.m).padStart(2, '0')}</b><span>hotspot +${fmt(top.temp_delta_c, 1)} °C · ${pct(top.peer_ratio)} of string</span>`;
  hotEl.dataset.tone = 'hot';
}
// zone follows the newest open incident that targets strings
function paintZone() {
  const cases = (store.incidents || []).filter((i) => (i.targets || []).some((t) => /\.PV\d+$/.test(normId(t))));
  const inc = !store.replaying && mapSelection?.incidentId
    ? {targets: mapSelection.targets || [], status: mapSelection.status}
    : cases.at(-1);
  if (!inc) { if (!zoneHold) { zone.visible = false; zoneEl.hidden = true; } return; }
  const ids = inc.targets.map(normId).filter(id => parseStr(id));
  if (!ids.length) { zone.visible = false; zoneEl.hidden = true; return; }
  placeZone(ids);
  const ratios = ids.map((id) => { const ps = parseStr(id); return ((store.strings[invId(ps.inv)] || []).find((s) => s.string_id === id) || {}).baseline_ratio; }).filter((x) => x != null);
  const avg = ratios.length ? ratios.reduce((a, b) => a + b, 0) / ratios.length : null;
  const ok = inc.status === 'resolved' || inc.status === 'closed';
  zoneLineMat.color.set(ok ? 0x2fb36b : 0xf5a623); zoneFillMat.color.set(ok ? 0x2fb36b : 0xf5a623);
  const cause = ids.some((x) => confirmed[x] === 'soiling') ? 'soiling confirmed' : ids.some((x) => confirmed[x] === 'shading') ? 'shading confirmed' : 'cause unknown';
  setZone(rangeLabel(ids), ok ? `${pct(avg)} of baseline · resolved` : `${pct(avg)} of baseline · ${cause !== 'cause unknown' ? cause : STATUS_TEXT[inc.status] || cause}`, ok ? 'ok' : 'warn');
  const b = stringsBox(ids); zoneAnchor.set(b.max.x + 1, 1.5, (b.min.z + b.max.z) / 2 + 2);
}
let zoneHold = null;
const STATUS_TEXT = { open: 'cause unknown', investigating: 'investigating', awaiting_field: 'waiting for the field', awaiting_approval: 'waiting for approval', in_progress: 'being fixed' };
function rangeLabel(ids) {
  const ps = ids.map(parseStr).filter(Boolean); if (!ps.length) return '';
  const pvs = ps.map((p) => p.pv).sort((a, b) => a - b);
  return `${invId(ps[0].inv)} · PV${String(pvs[0]).padStart(2, '0')}${pvs.length > 1 ? '–' + String(pvs[pvs.length - 1]).padStart(2, '0') : ''}`;
}

/* weather → light, fog, clouds, rain */
const WX = { fog: 0.0026, sunK: 1, rain: 0, cloud: 0, gust: 0, dark: 0, flash: 0, dome: 0, fogCol: new THREE.Color(0xd8ccb2), domeCol: new THREE.Color(0x56606b) };
const cloudTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  for (let i = 0; i < 26; i++) {
    const x = 50 + rnd() * 156, y = 90 + rnd() * 76, r = 30 + rnd() * 42;
    const gr = g.createRadialGradient(x, y, 2, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  }
  return new THREE.CanvasTexture(c);
})();
for (let i = 0; i < 14; i++) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(90, 50), new THREE.MeshBasicMaterial({ map: cloudTex, transparent: true, depthWrite: false, opacity: 0, color: 0xffffff }));
  m.rotation.x = -Math.PI / 2; m.position.set(-220 + rnd() * 440, 70 + rnd() * 25, -150 + rnd() * 260);
  m.userData.v = 1.5 + rnd() * 2; m.userData.o = 0.5 + rnd() * 0.5; scene.add(m); clouds.push(m);
}
const RAIN_N = 6000;
const rain = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xbfd3e6, transparent: true, opacity: 0.45 }));
{
  const p = new Float32Array(RAIN_N * 6);
  for (let i = 0; i < RAIN_N; i++) { const x = (rnd() - 0.5) * 220, y = rnd() * 60, z = (rnd() - 0.5) * 180; p.set([x, y, z, x + 0.15, y - 1.3, z], i * 6); }
  rain.geometry.setAttribute('position', new THREE.BufferAttribute(p, 3));
  rain.frustumCulled = false; rain.visible = false; scene.add(rain);
}
const SUN_BASE = sun.intensity, HEMI = scene.children.find((o) => o.isHemisphereLight), HEMI_BASE = HEMI ? HEMI.intensity : 0.55;
const EXPO_BASE = renderer.toneMappingExposure;
function applyWeather() {
  const w = store.weather || {}, e = store.emi || {};
  const vis = w.visibility_km != null ? w.visibility_km : 16;
  const cond = String(w.condition || 'clear');
  WX.fog = 0.0018 + Math.max(0, (16 - vis) / 16) * 0.0055 + (cond.includes('rain') || cond === 'thunderstorm' ? 0.0015 : 0); // keep the plant readable in storms
  WX.cloud = Math.max(0, Math.min(1, (w.cloud_pct != null ? w.cloud_pct : 0) / 100 + (cond === 'overcast' ? 0.3 : 0)));
  WX.rain = cond === 'thunderstorm' ? 1 : cond === 'heavy_rain' ? 0.85 : cond === 'light_rain' ? 0.45 : (w.rain_mm > 0 ? 0.4 : 0);
  WX.gust = Math.max(0, ((w.gust_m_s || 0) - 4) / 6);
  const irr = e.irradiance_w_m2;
  // light follows measured irradiance, kept bright enough to read the scene
  WX.sunK = irr == null ? 1 : Math.max(0.12, Math.min(1.15, irr / 750));
  $('wx').textContent = w.condition ? `${cond.replace('_', ' ')} · ${fmt(e.ambient_temp_c, 0)} °C` : '';
  const fx = fxFromWeather(w); wxfx.set(fx);
  WX.dark = fx.dark;
  // fog and sky tint: sandy haze on dry days, cold grey under rain clouds
  WX.fogCol.set(cond === 'thunderstorm' ? 0x4e5762 : cond === 'heavy_rain' ? 0x67717c : cond === 'light_rain' ? 0x8a939d : cond === 'overcast' ? 0xa7aeb5 : cond === 'haze' ? 0xcbbf9f : 0xd8ccb2);
  WX.dome = cond === 'thunderstorm' ? 0.92 : cond === 'heavy_rain' ? 0.85 : cond === 'light_rain' ? 0.7 : cond === 'overcast' ? 0.6 : cond === 'partly_cloudy' ? 0.12 : cond === 'haze' ? 0.3 : 0;
  WX.domeCol.set(cond === 'haze' ? 0xc8bc9c : cond === 'overcast' ? 0x9aa3ac : 0x56606b);
}
const wxfx = createWeatherFx(document.body, { fixed: true, z: 0, isActive: () => !window.__vsfPaused, onFlash: (f) => { WX.flash = f; } });
$('overlay').before(wxfx.el); window.__wxfx = wxfx;
const dome = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), new THREE.MeshBasicMaterial({ color: 0x56606b, side: THREE.BackSide, transparent: true, opacity: 0, fog: false, depthWrite: false }));
dome.renderOrder = -1; scene.add(dome);
{
  const b = $('snd');
  const paintSnd = () => { b.textContent = sound.muted ? '🔇' : '🔊'; b.title = sound.muted ? 'Weather sound off' : 'Weather sound on (rain, thunder)'; };
  b.addEventListener('click', (e) => { e.stopPropagation(); sound.toggle(); paintSnd(); }); paintSnd();
}
function updateWeather(dt) {
  const k = 1 - Math.exp(-dt * 0.8);
  scene.fog.density += (WX.fog - scene.fog.density) * k;
  scene.fog.color.lerp(WX.fogCol, k);
  dome.material.opacity += (WX.dome - dome.material.opacity) * k;
  dome.material.color.lerp(WX.domeCol, k);
  dome.visible = dome.material.opacity > 0.01;
  if (dome.visible) dome.position.copy(camera.position);
  sun.intensity += (SUN_BASE * WX.sunK * (1 - WX.cloud * 0.45) * (1 - WX.dark * 0.5) - sun.intensity) * k;
  if (HEMI) HEMI.intensity += (HEMI_BASE * (0.55 + 0.45 * WX.sunK) * (1 - WX.dark * 0.35) - HEMI.intensity) * k;
  renderer.toneMappingExposure += (EXPO_BASE * (0.6 + 0.4 * Math.min(1, WX.sunK + 0.2)) * (1 - WX.dark * 0.25) - renderer.toneMappingExposure) * k;
  // lightning lights the whole scene for a moment
  if (WX.flash > 0.02) { if (HEMI) HEMI.intensity = Math.max(HEMI.intensity, HEMI_BASE * (0.6 + 2.6 * WX.flash)); dome.material.color.setRGB(0.34 + 0.6 * WX.flash, 0.38 + 0.58 * WX.flash, 0.44 + 0.56 * WX.flash); }
  for (const cl of clouds) {
    cl.material.opacity += (Math.min(0.85, WX.cloud * cl.userData.o * 1.2) - cl.material.opacity) * k;
    cl.visible = cl.material.opacity > 0.01;
    cl.material.color.setScalar(1 - WX.rain * 0.45);
    cl.position.x += dt * cl.userData.v * (1 + WX.gust * 2); if (cl.position.x > 240) cl.position.x = -240;
  }
  rain.visible = WX.rain > 0.02;
  if (rain.visible) {
    rain.material.opacity = 0.35 + WX.rain * 0.4;
    const p = rain.geometry.attributes.position.array, fall = dt * (38 + 20 * WX.rain), drift = dt * (2 + WX.gust * 8);
    const fw = new THREE.Vector3(); camera.getWorldDirection(fw);
    const cx = camera.position.x + fw.x * 30, cz = camera.position.z + fw.z * 30, cy = camera.position.y + fw.y * 30;
    for (let i = 0; i < RAIN_N; i++) {
      const o = i * 6; p[o + 1] -= fall; p[o + 4] -= fall; p[o] += drift; p[o + 3] += drift;
      if (p[o + 4] < Math.max(0, cy - 32) || Math.abs(p[o] - cx) > 45 || Math.abs(p[o + 2] - cz) > 45 || i > RAIN_N * WX.rain) {
        const x = cx + (rnd() - 0.5) * 90, y = cy - 30 + rnd() * 60, z = cz + (rnd() - 0.5) * 90;
        p[o] = x; p[o + 1] = y; p[o + 2] = z; p[o + 3] = x + 0.25 + WX.gust * 0.8; p[o + 4] = y - 2.4; p[o + 5] = z;
        if (i > RAIN_N * WX.rain) { p[o + 1] = -50; p[o + 4] = -50; }
      }
    }
    rain.geometry.attributes.position.needsUpdate = true;
  }
  WIND.value += dt * (1 + WX.gust * 3);
}

/* ---------------- drone scan: frames taken over the strings, then the result card ----------------
   The platform reports a drone result as data (finding, coverage, hotspots), never as an image.
   So the farm photographs its own 3D strings from above while the drone flies over them, and
   shows the platform's result on top of that frame for a few seconds after the task completes. */
const droneScan = (() => {
  const HOLD_MS = 7000, EVERY_MS = 1400, MAX_FRAMES = 6, VIDEO_S = 5, FPS = 15;
  const W = 640, H = 360;
  const css = `
#dscan{position:fixed;left:16px;bottom:16px;width:min(360px,calc(100% - 32px));z-index:6;border-radius:16px;overflow:hidden;
  background:rgba(14,18,24,.86);backdrop-filter:blur(16px);border:1px solid rgba(255,255,255,.12);box-shadow:0 18px 48px rgba(0,0,0,.45);
  color:#eef2f4;font:13px/1.35 Inter,system-ui,sans-serif;opacity:0;transform:translateY(12px);transition:opacity .35s,transform .35s;pointer-events:none}
#dscan.on{opacity:1;transform:none}
#dscan .dh{display:flex;align-items:center;gap:8px;padding:9px 12px;font-weight:600}
#dscan .dh small{margin-left:auto;color:#9aa5ad;font-weight:500}
#dscan .rec{width:9px;height:9px;border-radius:50%;background:#ff4d4d;box-shadow:0 0 0 3px rgba(255,77,77,.25);animation:dsrec 1s steps(2) infinite}
#dscan.done .rec{background:#3ccf6e;box-shadow:0 0 0 3px rgba(60,207,110,.25);animation:none}
@keyframes dsrec{50%{opacity:.25}}
#dscan .ph{position:relative;aspect-ratio:16/9;background:#0b0f15}
#dscan canvas,#dscan video{display:block;width:100%;height:100%;object-fit:cover}
#dscan .flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none}
#dscan .flash.go{animation:dsflash .45s ease-out}
@keyframes dsflash{0%{opacity:.85}100%{opacity:0}}
#dscan .hud{position:absolute;left:8px;top:6px;right:8px;display:flex;justify-content:space-between;font:11px/1.2 ui-monospace,Menlo,monospace;color:#d8f5e0;text-shadow:0 1px 2px #000}
#dscan .res{padding:10px 12px 4px;display:none}
#dscan.done .res{display:block}
#dscan .fd{font-size:15px;font-weight:700}
#dscan .fd.warn{color:#f4b223}#dscan .fd.bad{color:#ff6b5e}#dscan .fd.ok{color:#3ccf6e}
#dscan .kv{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:8px}
#dscan .kv div{background:rgba(255,255,255,.05);border-radius:9px;padding:6px 8px}
#dscan .kv b{display:block;font-size:15px}#dscan .kv span{font-size:11px;color:#9aa5ad}
#dscan .note{font-size:11px;color:#7f8b94;padding:6px 12px 10px}
#dscan .bar{height:3px;background:#f4b223;transform-origin:left;transform:scaleX(0)}
#dscan.done .bar{animation:dsbar linear forwards}
@keyframes dsbar{from{transform:scaleX(1)}to{transform:scaleX(0)}}
body.dash #dscan{display:none!important}
body.story #dscan{top:72px;bottom:auto;width:min(320px,calc(100% - 32px))}
@media (prefers-reduced-motion:reduce){#dscan .rec,#dscan .flash.go{animation:none}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'dscan'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
  el.innerHTML = `<div class="dh"><i class="rec"></i><span class="tt">Drone scan</span><small class="id"></small></div>
<div class="ph"><canvas width="${W}" height="${H}"></canvas><video muted loop playsinline hidden></video><div class="flash"></div><div class="hud"><span class="h1"></span><span class="h2"></span></div></div>
<div class="res"><div class="fd"></div><div class="kv"></div></div><div class="note"></div><div class="bar"></div>`;
  document.body.appendChild(el);
  const q = (s) => el.querySelector(s), cv = q('canvas'), g = cv.getContext('2d');
  const cam = new THREE.PerspectiveCamera(42, W / H, 0.5, 600);
  let job = null, timer = null, hideT = null, gen = 0;

  const span = (ids) => {
    const by = {};
    for (const id of ids) { const p = parseStr(id); if (p) (by[p.inv] = by[p.inv] || []).push(p.pv); }
    return Object.entries(by).map(([i, pv]) => {
      pv.sort((a, b) => a - b); const f = (n) => 'PV' + String(n).padStart(2, '0');
      return `INV-${String(i).padStart(2, '0')} · ${pv.length > 1 ? f(pv[0]) + '–' + f(pv[pv.length - 1]) : f(pv[0])}`;
    }).join(', ') || ids.join(', ');
  };
  function aim(ids) {
    const box = stringsBox(ids);
    const c = box.isEmpty() ? new V3(30, 0, 0) : box.getCenter(new V3());
    const sz = box.isEmpty() ? 20 : Math.max(box.max.x - box.min.x, (box.max.z - box.min.z) * 1.8);
    const h = Math.max(12, sz * 0.62);
    cam.position.set(c.x, c.y + h, c.z + h * 0.42); cam.lookAt(c); cam.updateMatrixWorld();
    return box;
  }
  // render the farm from the drone camera into a 2D context (centre 16:9 crop), then put the main view back in the
  // same task so the screen never shows the drone view. Returns world → frame pixels, or null when nothing is drawn.
  function grab(ctx) {
    if (document.hidden || window.__vsfPaused || !window.innerWidth) return null;
    const was = beam.visible; beam.visible = false;
    const dc = renderer.domElement;
    cam.aspect = dc.width / dc.height; cam.updateProjectionMatrix();
    let sw = dc.width, sh = dc.width * H / W; if (sh > dc.height) { sh = dc.height; sw = sh * W / H; }
    try {
      renderer.setRenderTarget(null); renderer.render(scene, cam);
      ctx.drawImage(dc, (dc.width - sw) / 2, (dc.height - sh) / 2, sw, sh, 0, 0, W, H);
    } finally {
      beam.visible = was;
      if (window.__raw) renderer.render(scene, camera); else composer.render(0);
    }
    return (p) => { const v = p.clone().project(cam); return [((v.x + 1) / 2 * dc.width - (dc.width - sw) / 2) * W / sw, ((1 - v.y) / 2 * dc.height - (dc.height - sh) / 2) * H / sh]; };
  }
  function shoot(ids) {
    const box = aim(ids);
    const toPx = grab(g);
    if (!toPx) return false;
    const y = box.isEmpty() ? 0 : box.max.y;
    job.poly = box.isEmpty() ? null : [[box.min.x, box.min.z], [box.max.x, box.min.z], [box.max.x, box.max.z], [box.min.x, box.max.z]].map(([x, z]) => toPx(new V3(x, y, z)));
    job.hot = hotspot.visible ? toPx(hotspot.position) : null;
    job.raw = g.getImageData(0, 0, W, H);
    return true;
  }
  function outline(color, fill) {
    if (!job.poly) return;
    g.save(); g.beginPath(); job.poly.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
    if (fill) { g.fillStyle = fill; g.fill(); }
    g.setLineDash([8, 6]); g.lineWidth = 2.5; g.strokeStyle = color; g.stroke(); g.restore();
  }
  function thermal() { // luminance → ironbow, for a thermal-looking frame
    const d = new ImageData(new Uint8ClampedArray(job.raw.data), W, H), a = d.data;
    for (let i = 0; i < a.length; i += 4) {
      const l = (0.3 * a[i] + 0.59 * a[i + 1] + 0.11 * a[i + 2]) / 255;
      a[i] = Math.min(255, 40 + l * 330); a[i + 1] = Math.max(0, Math.min(255, (l - 0.35) * 420)); a[i + 2] = Math.max(0, 120 - Math.abs(l - 0.25) * 420);
    }
    g.putImageData(d, 0, 0);
  }
  // in the dashboard's map (index.html?view=dash) the frames go to the dashboard's "Drone & thermal" card
  // ...and to any dashboard of this origin over a BroadcastChannel (Helio's Overview farm films; its Dashboard shows it)
  const bc = typeof BroadcastChannel === 'function' ? new BroadcastChannel('vsf-drone') : null;
  const sent = new Map(); // task id → clip and result frames, resent to a dashboard that opens later
  const toDash = (m) => {
    const msg = { type: 'vsf:drone-frame', ...m };
    if (DASH && parent !== window) parent.postMessage(msg, location.origin);
    if (bc) bc.postMessage(msg);
    if (m.clip || m.final) {
      sent.set(m.task_id, { ...(sent.get(m.task_id) || {}), ...msg });
      while (sent.size > 3) sent.delete(sent.keys().next().value);
    }
  };
  const jpg = () => cv.toDataURL('image/jpeg', 0.85);
  const vc = document.createElement('canvas'); vc.width = W; vc.height = H; const vg = vc.getContext('2d');
  const vid = q('video');
  let clipT = null;
  function stopClip() { clearInterval(clipT); clipT = null; }
  function playVideo() { // loop the 5-second clip in the card
    if (!job || !job.clip) return;
    stopClip();
    const imgs = job.clip.map((u) => { const i = new Image(); i.src = u; return i; });
    let f = 0;
    clipT = setInterval(() => { const i = imgs[f++ % imgs.length]; if (i.complete) g.drawImage(i, 0, 0, W, H); }, 1000 / FPS);
    vid.hidden = true; cv.hidden = false;
  }
  function hud(ctx, k, ids, my) {
    ctx.save(); ctx.font = '600 15px ui-monospace,Menlo,monospace'; ctx.textBaseline = 'top';
    ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(0, 0, W, 30); ctx.fillRect(0, H - 28, W, 28);
    ctx.fillStyle = Math.floor(k * VIDEO_S * 2) % 2 ? 'rgba(255,77,77,.35)' : '#ff4d4d'; ctx.beginPath(); ctx.arc(16, 15, 6, 0, 7); ctx.fill();
    ctx.fillStyle = '#e8fff0';
    ctx.fillText(`REC  ${my.asset || 'DRONE'}  00:0${Math.min(VIDEO_S, Math.floor(k * VIDEO_S))}`, 30, 8);
    ctx.textAlign = 'right'; ctx.fillText(span(ids), W - 10, 8);
    ctx.textAlign = 'left'; ctx.fillText('RGB · ALT 9 m · 4K', 10, H - 22);
    ctx.textAlign = 'right'; ctx.fillText(my.id || '', W - 10, H - 22);
    // crosshair
    ctx.strokeStyle = 'rgba(232,255,240,.7)'; ctx.lineWidth = 1.5; ctx.beginPath();
    ctx.moveTo(W / 2 - 18, H / 2); ctx.lineTo(W / 2 - 6, H / 2); ctx.moveTo(W / 2 + 6, H / 2); ctx.lineTo(W / 2 + 18, H / 2);
    ctx.moveTo(W / 2, H / 2 - 18); ctx.lineTo(W / 2, H / 2 - 6); ctx.moveTo(W / 2, H / 2 + 6); ctx.lineTo(W / 2, H / 2 + 18); ctx.stroke();
    ctx.restore();
  }
  // a 5-second pass along the target strings: FPS × VIDEO_S frames from a camera flying over them.
  // Kept as frames (not a recorded video) so it plays the same on any machine.
  let replayCapture = null;
  function film(ids, my = job) {
    const replay = my !== job;
    const N = FPS * VIDEO_S, box = stringsBox(ids);
    if (box.isEmpty()) return false;
    my.frames = [];
    const c = box.getCenter(new V3()), x0 = box.max.x + 5, x1 = box.min.x - 5;
    let last = -1e9;
    const tick = (now) => {
      if (my !== (replay ? replayCapture : job)) return;
      if (now - last >= 1000 / FPS) {
        last = now;
        const k = my.frames.length / (N - 1), x = x0 + (x1 - x0) * k;
        cam.position.set(x, c.y + 9, c.z + 6); cam.lookAt(x - 2, c.y, c.z); cam.updateMatrixWorld();
        if (grab(vg)) {
          hud(vg, k, ids, my);
          my.frames.push(vc.toDataURL('image/jpeg', 0.72));
          if (!replay && !el.classList.contains('done')) { g.drawImage(vc, 0, 0); q('.h2').textContent = `00:0${Math.min(VIDEO_S, Math.floor(k * VIDEO_S))}`; }
          if (!replay && my.frames.length % 20 === 1) { // shutter flash + a preview for the dashboard card
            my.n += 1;
            const f = q('.flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
            toDash({ task_id: my.id, n: my.n, rgb: my.frames[my.frames.length - 1] });
          }
        }
      }
      if (my.frames.length < N) { requestAnimationFrame(tick); return; }
      my.clip = my.frames;
      toDash({ task_id: my.id, clip: my.clip, fps: FPS });
      if (replay) replayCapture = null;
      else if (el.classList.contains('done')) playVideo();
    };
    requestAnimationFrame(tick);
    if (!replay) show();
    return true;
  }
  function show() { clearTimeout(hideT); el.classList.add('on'); }
  function hide() { el.classList.remove('on', 'done'); clearInterval(timer); timer = null; job = null; stopClip(); }
  function frame(ids) {
    if (!job || !shoot(ids)) return;
    job.n += 1;
    outline('rgba(244,178,35,.95)');
    q('.h2').textContent = `frame ${job.n}`;
    toDash({ task_id: job.id, n: job.n, rgb: jpg() });
    const f = q('.flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
    show();
  }
  function start(task) {
    const ids = (task.targets || []).map(normId);
    clearInterval(timer); clearTimeout(hideT); gen += 1;
    job = { id: task.task_id, ids, n: 0, asset: task.asset_id };
    el.classList.remove('done'); vid.hidden = true; cv.hidden = false; stopClip();
    q('.tt').textContent = `Drone ${task.asset_id || ''} scanning`.replace('  ', ' ');
    q('.id').textContent = task.task_id || '';
    q('.h1').textContent = `● REC  ${span(ids)}`;
    q('.note').textContent = 'Capturing frames over the target strings…';
    q('.h1').textContent = `● REC  ${span(ids)}`;
    if (film(ids)) { q('.note').textContent = `Filming a ${VIDEO_S}-second pass over the target strings…`; return; }
    frame(ids);
    timer = setInterval(() => { if (!job || job.n >= MAX_FRAMES) { clearInterval(timer); return; } frame(ids); }, EVERY_MS);
  }
  async function result(d) {
    const my = ++gen;
    let r = d.result;
    if (!r && d.task_id) { try { const t = await api.task(d.task_id); r = t && t.result; } catch (e) { /* keep the event */ } }
    if (my !== gen) return;
    r = r || {};
    const ids = (d.targets || []).map(normId);
    if (!job || job.id !== d.task_id) job = { id: d.task_id, ids, n: 0, asset: d.asset_id };
    clearInterval(timer); timer = null;
    if (!job.raw) shoot(ids);        // page opened mid-flight, or the frame was hidden: take one now
    if (!job.raw) return;            // nothing on screen to photograph
    const f = String(r.finding || '').toLowerCase();
    const hot = Array.isArray(r.hotspots) ? r.hotspots.length : Number(r.hotspots) || 0;
    const cov = r.coverage != null ? Math.round(r.coverage * 100) : null;
    const kind = f === 'soiling' ? ['Dust on the panels (soiling)', 'warn'] : f === 'shading' ? ['Shading on the panels', 'warn']
      : f === 'hotspot' || f === 'module_hotspot' || hot ? [`Hotspot found${hot > 1 ? 's' : ''}`, 'bad'] : f === 'no_anomaly' ? ['No visible problem', 'ok']
      : [f ? f.replace(/_/g, ' ') : 'Inspection complete', 'warn'];
    const paint = (ir) => {
      if (ir) thermal(); else g.putImageData(job.raw, 0, 0);
      outline(kind[1] === 'ok' ? 'rgba(60,207,110,.95)' : ir ? 'rgba(255,255,255,.9)' : 'rgba(244,178,35,.95)', !ir && kind[1] === 'warn' ? 'rgba(168,120,52,.28)' : null);
      if (ir && job.hot) { const [x, y] = job.hot; g.beginPath(); g.arc(x, y, 14, 0, 7); g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke(); }
      if (!ir && cov != null && job.poly) {
        const cx = job.poly.reduce((s, p) => s + p[0], 0) / 4, cy = Math.min(...job.poly.map((p) => p[1])) - 12;
        g.font = '600 18px Inter,system-ui,sans-serif'; const t = `${cov}% covered`, w = g.measureText(t).width + 16;
        g.fillStyle = 'rgba(14,18,24,.85)'; g.fillRect(cx - w / 2, cy - 22, w, 28); g.fillStyle = '#f4b223'; g.textAlign = 'center'; g.fillText(t, cx, cy - 2); g.textAlign = 'start';
      }
    };
    paint(false); const rgb = jpg(); paint(true); toDash({ task_id: d.task_id, final: true, rgb, ir: jpg() });
    paint(kind[1] === 'bad');
    if (job.clip && kind[1] !== 'bad') playVideo(); else stopClip();
    el.classList.add('done');
    q('.tt').textContent = 'Drone scan result';
    q('.id').textContent = [d.task_id, d.asset_id].filter(Boolean).join(' · ');
    q('.h1').textContent = span(ids);
    q('.h2').textContent = kind[1] === 'bad' ? 'thermal' : cov != null ? `${cov}% covered` : 'RGB';
    const fd = q('.fd'); fd.textContent = kind[0]; fd.className = 'fd ' + kind[1];
    q('.kv').innerHTML = [[cov != null ? cov + '%' : '—', 'area covered'], [r.cracks ? 'Yes' : 'None', 'cracks'], [String(hot), 'hotspots']]
      .map(([b, s]) => `<div><b>${b}</b><span>${s}</span></div>`).join('');
    q('.note').textContent = 'Footage rendered from the virtual farm; result from the platform drone task.';
    const bar = q('.bar'); bar.style.animationDuration = HOLD_MS + 'ms'; bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = '';
    show();
    hideT = setTimeout(() => { if (my === gen) hide(); }, HOLD_MS);
  }
  function stop() { gen += 1; replayCapture = null; clearTimeout(hideT); hide(); }
  function asked(m, own) { // a dashboard asks for a flight's frames
    if (!m || m.type !== 'vsf:drone-shoot' || !m.task || !m.task.task_id) return;
    const have = sent.get(m.task.task_id);
    if (own && m.wantClip && m.task.status === 'completed' && !have?.clip && replayCapture?.id !== m.task.task_id) {
      const ids = (m.task.targets || []).map(normId);
      replayCapture = { id: m.task.task_id, asset: m.task.asset_id };
      if (!film(ids, replayCapture)) replayCapture = null;
    }
    if (have) {
      if (own && DASH) parent.postMessage(have, location.origin);
      if (!own && bc) bc.postMessage(have);
      if (have.final || m.task.status !== 'completed') return;
    }
    if (job && job.id === m.task.task_id) { if (m.task.status !== 'completed' || el.classList.contains('done')) return; } // already filming it
    if (m.task.status === 'in_progress') { if (own && DR.phase === 'docked' && Array.isArray(m.task.targets)) droneMission(m.task); return; }
    if (m.task.status === 'completed' && (own || !have)) result(m.task);
  }
  addEventListener('message', (e) => { if (DASH && e.origin === location.origin && e.source === parent) asked(e.data, true); });
  if (bc) bc.onmessage = (e) => asked(e.data, false);
  return { start, result, stop, get el() { return el; } };
})();

/* ---------------- field assets: drone, robot, technician ---------------- */
const DR = { phase: 'docked', targets: [], t: 0, task: null };
async function droneMission(task) {
  if (DR.phase !== 'docked') return;
  DR.phase = 'out'; DR.task = task.task_id; droneSpin = 1;
  const box = stringsBox(task.targets.map(normId));
  const p0 = drone.position.clone();
  await tween(1.6, (k) => drone.position.set(p0.x, p0.y + ease(k) * 12, p0.z));
  const a = drone.position.clone(), b = new V3(box.isEmpty() ? 40 : box.max.x + 2, 10, box.isEmpty() ? 0 : (box.min.z + box.max.z) / 2 + 1);
  drone.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
  await tween(3.2, (k) => { drone.position.lerpVectors(a, b, ease(k)); drone.rotation.x = Math.sin(k * Math.PI) * 0.25; });
  drone.rotation.set(0, -Math.PI / 2, 0);
  DR.phase = 'scan'; DR.from = b.x; DR.to = box.isEmpty() ? b.x - 18 : box.min.x - 1; DR.z = b.z; DR.t = 0;
  beam.visible = true;
  droneScan.start(task);
}
async function droneReturn() {
  if (DR.phase === 'docked' || DR.phase === 'back') return;
  while (DR.phase === 'out') await sleep(0.2);
  DR.phase = 'back'; beam.visible = false;
  const c = drone.position.clone(), d = new V3(PAD.x, 12.6, PAD.z);
  drone.rotation.y = Math.atan2(d.x - c.x, d.z - c.z);
  await tween(3.2, (k) => { drone.position.lerpVectors(c, d, ease(k)); drone.rotation.x = Math.sin(k * Math.PI) * 0.25; });
  drone.rotation.set(0, 0, 0);
  await tween(1.6, (k) => drone.position.set(PAD.x, 12.6 - ease(k) * 12, PAD.z));
  droneSpin = 0; DR.phase = 'docked';
}
function updateDrone(dt) {
  if (DR.phase !== 'scan') return;
  DR.t += dt;
  const k = (Math.sin(DR.t * 0.45 - Math.PI / 2) + 1) / 2; // sweep back and forth until the task completes
  drone.position.set(DR.from + (DR.to - DR.from) * k, 10 + Math.sin(DR.t * 3) * 0.15, DR.z);
  drone.rotation.y = Math.cos(DR.t * 0.45 - Math.PI / 2) > 0 ? -Math.PI / 2 : Math.PI / 2;
}
const RB = { phase: 'parked', task: null };
const robotRow = (invNo) => { const iv = inv(invNo); return iv ? iv.userData : null; };
function robotPark(invNo) {
  const r = robotRow(invNo || 9); if (!r) return;
  const n = new V3(0, Math.cos(TILT), Math.sin(TILT));
  const parkX = r.x0 > 0 ? r.x1 + 1 : r.x0 - 1;
  robot.position.set(parkX, H, r.rowZ).addScaledVector(n, 0.2);
  RB.parkX = parkX;
}
robotPark(9);
async function robotMission(task) {
  if (RB.phase !== 'parked') return;
  const ids = task.targets.map(normId), ps = parseStr(ids[0]); if (!ps) return;
  RB.phase = 'cleaning'; RB.task = task.task_id; robotPark(ps.inv);
  const box = stringsBox(ids);
  RB.from = RB.parkX; RB.to = RB.parkX > 0 ? box.min.x - 0.6 : box.max.x + 0.6; RB.t = 0; RB.ids = ids;
}
async function robotReturn(ok) {
  if (RB.phase !== 'cleaning') return;
  RB.phase = 'back';
  for (const id of RB.ids || []) { if (STR_LOOK[id]) STR_LOOK[id].flash = ok ? 1 : 0; }
  const x0 = robot.position.x;
  await tween(2.4, (k) => { robot.position.x = x0 + (RB.parkX - x0) * ease(k); });
  RB.phase = 'parked';
}
function updateRobot(dt) {
  robot.userData.brush.rotation.y += dt * (RB.phase === 'cleaning' ? 14 : 0);
  if (RB.phase !== 'cleaning') return;
  RB.t += dt;
  const k = Math.min(1, RB.t / 9);
  robot.position.x = RB.from + (RB.to - RB.from) * (k < 1 ? k : 1) + (k >= 1 ? Math.sin(RB.t * 0.8) * 0.4 : 0);
}
// technician (vendor field visit)
const tech = { a: null };
function techShow(target, text) {
  if (!tech.a) {
    tech.a = { id: 'tech', name: 'Technician', color: '#2fb36b', cfg: { style: 'helmet', skin: '#c99a76', hair: '#1d1712', top: '#3e6b4f', pants: '#3b3f46', shoes: '#2b2b2b', vest: '#2fb36b', helmet: '#f3f2ed' } };
    tech.a.char = makeCharacter({ ...tech.a.cfg, color: tech.a.color });
  }
  const ps = parseStr(normId(target)); const sid = ps ? strKey(ps.inv, ps.pv) : null;
  const pi = sid ? modulePanel(sid, ps.m || 11) : null;
  const p = pi != null ? PANEL[pi].pos : new V3(30, 0, 0);
  tech.a.char.root.position.set(p.x, 0, p.z + 2.6); tech.a.char.root.rotation.y = Math.PI; tech.a.char.root.visible = true;
  crewEl.hidden = false; crewEl.textContent = text; tech.anchor = new V3(p.x, 3.6, p.z + 2.6);
}
function techHide() { if (tech.a) tech.a.char.root.visible = false; crewEl.hidden = true; }

/* ---------------- events → agents ---------------- */
const chain = {}; // per-agent promise chain so walks never overlap
const pendingWalks = {};
function queue(id, fn) { chain[id] = (chain[id] || Promise.resolve()).then(fn).catch((e) => console.error(e)); return chain[id]; }
const NEAR = (a, b) => { const d = new V3().subVectors(b.root.position, a.root.position); d.y = 0; const len = d.length(); return d.setLength(Math.max(0, len - 1.8)).add(a.root.position); };
function routeTo(a, p) {
  // stay on the service road (z = 15) between the control room and the field
  const pts = [];
  if (Math.abs(a.root.position.z - 15) > 1) pts.push([a.root.position.x, 15]);
  pts.push([p.x, 15], [p.x, p.z]);
  return walkTo(a, pts);
}
async function doHandoff(fromId, toId, summary, quick) {
  const A = AGENTS[fromId], B = AGENTS[toId]; if (!A || !B) return;
  const gen = sceneGen;
  // at high replay speed or with a backlog, skip the walk so the scene keeps up with the platform
  const k = Math.max(replayPace, Math.min(3, (clock.speed || 60) / 60));
  for (const x of [A, B]) x.speed = 3.4 * k;
  if (quick) {
    setStatus(A, 'talk', `Handing over to ${B.name}`); say(A, summary.length > 110 ? summary.slice(0, 107) + '…' : summary, 3);
    await sleep(1.5); setStatus(B, 'think', B.task); setStatus(A, A.status ? STATUS_KIND[A.status] || 'idle' : 'idle', A.serverTask || A.task);
    return;
  }
  setStatus(A, 'walk', `Handing over to ${B.name}`);
  await routeTo(A, NEAR(A, B));
  if (gen !== sceneGen) return;
  face(A, B); face(B, A);
  setStatus(A, 'talk', `Talking to ${B.name}`); setStatus(B, 'talk', `Listening to ${A.name}`);
  say(A, summary.length > 110 ? summary.slice(0, 107) + '…' : summary, 4);
  await sleep(4);
  if (gen !== sceneGen) return;
  face(A, null); face(B, null);
  setStatus(B, 'think', B.task);
  setStatus(A, 'walk', 'Back to base');
  await routeTo(A, A.home);
  A.yawWant = A.yaw;
  setStatus(A, A.status ? STATUS_KIND[A.status] || 'idle' : 'idle', A.serverTask || A.task);
}
const agentOf = (x) => AGENTS[agentKey(x)];
function stepCode(d) {
  const tc = d.tool_call; if (!tc) return '';
  if (typeof tc === 'string') return tc;
  return `${tc.method || ''} ${tc.path || tc.tool || ''}${tc.params ? '\n' + JSON.stringify(tc.params) : ''}${tc.response_summary ? '\n→ ' + tc.response_summary : ''}`.trim();
}
bus.on('ev:agent.status', (ev) => {
  const A = agentOf(ev.data.agent); if (!A) return;
  A.status = ev.data.status; A.serverTask = ev.data.task || ev.data.current_task || A.serverTask;
  if (A.path.length || A.kind === 'talk') return; // keep walking/talking; status applies when back
  setStatus(A, STATUS_KIND[ev.data.status] || 'idle', A.serverTask);
});
bus.on('ev:incident.step', (ev) => {
  const d = ev.data, A = agentOf(d.agent); if (!A) return;
  const kind = STEP_KIND[d.kind] || String(d.kind || '').toUpperCase();
  log([A.id], kind, d.text, stepCode(d), A.id, null, ev.time ? tsHHMM(ev.time) : null, ev.seq != null ? 'e' + ev.seq : null);
  if ((d.kind === 'decision' || d.kind === 'result') && !A.path.length) say(A, d.text.length > 90 ? d.text.slice(0, 87) + '…' : d.text, 4);
});
bus.on('ev:handoff', (ev) => {
  const d = ev.data, A = agentOf(d.from), B = agentOf(d.to); if (!A || !B) return;
  log([A.id, B.id], 'HANDOFF', d.summary || d.type, d.type ? `handoff(type: "${d.type}")` : '', A.id, B.id, ev.time ? tsHHMM(ev.time) : null, ev.seq != null ? 'e' + ev.seq : null);
  pendingWalks[A.id] = (pendingWalks[A.id] || 0) + 1;
  queue(A.id, () => doHandoff(A.id, B.id, d.summary || '', pendingWalks[A.id] > 1 || (clock.speed || 60) > 180).finally(() => { pendingWalks[A.id]--; }));
});
bus.on('ev:anomaly.detected', (ev) => {
  const ids = (ev.data.targets || []).map(normId);
  placeZone(ids); setZone(rangeLabel(ids), `${pct(ev.data.value)} of baseline · cause unknown`, 'warn');
  const b = stringsBox(ids); zoneAnchor.set(b.max.x + 1, 1.5, (b.min.z + b.max.z) / 2 + 2);
  toast(`anomaly.detected · ${rangeLabel(ids)} below baseline${ev.incident_id ? ' · ' + ev.incident_id : ''}`, 'warn');
});
bus.on('ev:incident.updated', (ev) => {
  if (ev.data.status === 'resolved' || ev.data.status === 'closed') {
    if (zone.visible && !zoneEl.hidden) {
      zoneLineMat.color.set(0x2fb36b); zoneFillMat.color.set(0x2fb36b);
      zoneEl.dataset.tone = 'ok'; zoneEl.querySelector('span').textContent = 'resolved';
    }
    toast(`${ev.incident_id || 'Incident'} ${ev.data.status}${ev.data.title ? ' · ' + ev.data.title : ''}`, 'ok');
    zoneHold = setTimeout(() => { zoneHold = null; paintZone(); }, 12000);
  }
});
bus.on('ev:task.started', (ev) => {
  const d = ev.data; store.tasks[d.task_id] = d;
  if (d.type === 'drone_inspection') { droneMission(d); toast(`task.started · ${d.task_id} drone ${d.asset_id || ''}`.trim()); }
  if (d.type === 'robot_cleaning') { robotMission(d); toast(`task.started · ${d.task_id} robot cleaning`); }
});
bus.on('ev:task.completed', (ev) => {
  const d = ev.data;
  if (d.type === 'drone_inspection' || DR.task === d.task_id) {
    droneReturn(); droneScan.result(d);
    const f = d.result && d.result.finding;
    if (f === 'soiling' || f === 'shading') for (const id of (d.targets || []).map(normId)) confirmed[id] = f;
    paintStrings(); paintZone();
    toast(`task.completed · ${d.task_id}${f ? ' · finding: ' + f.replace('_', ' ') : ''}`);
  }
  if (d.type === 'robot_cleaning' || RB.task === d.task_id) { robotReturn(true); for (const id of (d.targets || []).map(normId)) delete confirmed[id]; toast(`task.completed · ${d.task_id} cleaning`, 'ok'); }
});
bus.on('ev:task.failed', (ev) => { if (DR.task === ev.data.task_id) droneScan.stop(); droneReturn(); robotReturn(false); toast(`task.failed · ${ev.data.task_id}`, 'warn'); });
bus.on('ev:approval.requested', (ev) => toast(`approval.requested · ${ev.data.summary || ev.data.approval_id}`, 'warn'));
bus.on('ev:approval.decided', (ev) => { const word = decisionOf(ev.data); toast(`approval.decided · ${ev.data.approval_id} ${word}`.trim(), word === 'approved' ? 'ok' : 'warn'); });
bus.on('ev:alarm.raised', (ev) => toast(`alarm · ${ev.data.device_id} ${ev.data.name}`, 'warn'));
bus.on('ev:alarm.cleared', (ev) => toast(`alarm cleared · ${ev.data.device_id} ${ev.data.name}`, 'ok'));
bus.on('ev:ticket.updated', (ev) => toast(`Vendor ticket ${ev.data.ticket_id} · ${ev.data.status}${ev.data.text ? ': ' + ev.data.text : ''}`));
bus.on('ev:field.visit', (ev) => {
  const d = ev.data;
  if (d.status === 'arrived' || d.status === 'technician_arrived') {
    const target = d.target || d.targets?.[0] || 'INV-12.PV03.M14';
    techShow(target, `${d.who || 'Technician'} · ${rangeLabel([target.replace(/\.M\d+$/, '')])}`);
    toast(`field.visit · ${d.who || 'technician'} arrived`);
  }
  else { techHide(); toast(`field.visit · ${d.status}${d.result ? ' · ' + d.result : ''}`, 'ok'); }
});
bus.on('ev:isolation.updated', (ev) => toast(`Isolation ${ev.data.target || ''} · ${ev.data.status}`, ev.data.status === 'pending_approval' ? 'warn' : 'info'));
bus.on('ev:schedule.daily_review', () => { const A = AGENTS.pe; setStatus(A, 'think', 'Daily review (18:00)'); });

/* store → scene */
bus.on('store:strings', () => { paintStrings(); paintZone(); paintInverters(); });
bus.on('store:inverters', paintInverters);
bus.on('store:alarms', paintInverters);
bus.on('store:hotspots', paintHotspot);
bus.on('store:incidents', paintZone);
bus.on('store:weather', applyWeather); bus.on('store:emi', applyWeather);
bus.on('store:agents', (list) => {
  for (const x of list || []) {
    const A = agentOf(x.agent_id || x.id || x.name); if (!A) continue;
    A.status = x.status; A.serverTask = x.current_task || x.task || '';
    if (!A.path.length && A.kind !== 'talk') setStatus(A, STATUS_KIND[x.status] || 'idle', A.serverTask);
  }
});
bus.on('store:assets', (list) => { // a page opened mid-task: show the drone or robot already out
  for (const a of list || []) {
    if (a.type === 'drone' && a.status === 'busy' && a.task_id && DR.phase === 'docked') api.task(a.task_id).then((t) => t && t.status === 'in_progress' && droneMission(t)).catch(() => {});
    if (a.type === 'cleaning_robot' && a.status === 'busy' && a.task_id && RB.phase === 'parked') api.task(a.task_id).then((t) => t && t.status === 'in_progress' && robotMission(t)).catch(() => {});
  }
});
// load reasoning history of open incidents into the agent cards
async function loadTraces() {
  if (store.replaying) return;
  if (DASH && dashboardHistory) return;
  for (const inc of store.incidents || []) {
    try {
      const d = await api.incident(inc.incident_id);
      for (const s0 of d.timeline || []) {
        const s = { ...s0, ts: s0.ts || s0.time };
        const A = agentOf(s.agent); if (!A) continue;
        const kind = s.kind === 'handoff' ? 'HANDOFF' : STEP_KIND[s.kind] || String(s.kind || '').toUpperCase();
        const B = s.to ? agentOf(s.to) : null;
        log(B ? [A.id, B.id] : [A.id], kind, s.text || s.summary || '', stepCode(s), A.id, B ? B.id : null, tsHHMM(s.ts), `${inc.incident_id}:${s.ts}:${s.kind}:${(s.text || '').slice(0, 20)}`);
      }
    } catch (e) { /* incident may be closed by now */ }
  }
}
bus.on('store:incidents', loadTraces);
bus.on('ev:field.visit', () => {});
// a reset clears local scene state
let sceneGen = 0; // a reset ends every walk and handoff in progress
function resetScene() {
  sceneGen += 1;
  for (const id of Object.keys(chain)) { chain[id] = Promise.resolve(); pendingWalks[id] = 0; }
  for (const a of agents) { if (a.arrive) a.arrive.res(); }
  for (const a of agents) { a.trace = []; a.bubble = null; a.path = []; a.arrive = null; a.lookAt = null; a.root.position.copy(a.home); a.yawNow = a.yawWant = a.yaw; renderBubble(a); }
  for (const k of Object.keys(confirmed)) delete confirmed[k];
  zone.visible = false; zoneEl.hidden = true; techHide();
  drone.position.set(PAD.x, 0.6, PAD.z); drone.rotation.set(0, 0, 0); droneSpin = 0; beam.visible = false; DR.phase = 'docked'; droneScan.stop();
  RB.phase = 'parked'; robotPark(9);
  $('toasts').innerHTML = '';
  if (cardAgent) renderCard();
}
bus.on('ev:sim.reset', resetScene);

/* a story replay from Helio: recorded events of one incident, played on the scene (shared/replay.js) */
let replayPace = 1; // agents walk faster in a replay, so a handoff fits in its few seconds
const replay = createReplay({
  store, bus,
  onStart: () => { replayPace = 3; resetScene(); },
  onStop: () => { replayPace = 1; resetScene(); clock.sync(); refreshAll(); },
});
// the director: during a replay the camera follows whoever the story is about at that moment
const director = createDirector();
// wide enough that the rows, roads and buildings around the subject stay in view
const SHOT_DIST = { agent: 52, drone: 60, robot: 52, technician: 52 };
function film(shot) {
  document.body.dataset.shot = shot.on === 'agent' ? shot.id : shot.on; // what the camera is on, for tests
  if (shot.on === 'home') { if (cardAgent || cardInfo) closeCard(shot.notify === true); else { focus = null; homeAnim = { t: 0 }; } return; } // the whole farm
  if (shot.on === 'issue') {
    // the outlined strings, or the hot panel
    const at = zone.visible ? zoneAnchor.clone() : hotspot.visible ? hotspot.position.clone() : null;
    if (at) { focus = { point: at, t: 0, dist: zone.visible ? 56 : 48 }; homeAnim = null; }
    return;
  }
  const subject = shot.on === 'drone' ? { root: drone } : shot.on === 'robot' ? { root: robot }
    : shot.on === 'technician' ? (tech.a && tech.a.char) : shot.on === 'agent' ? AGENTS[shot.id] : null;
  if (subject && subject.root) { focus = { agent: subject, t: 0, dist: SHOT_DIST[shot.on] }; homeAnim = null; }
}
const shots = createShotQueue({ film });
const followButton = $('cameraFollow');
function syncCameraControls() {
  followButton.hidden = !store.replaying;
  followButton.setAttribute('aria-pressed', String(shots.following));
}
function takeCamera() {
  focus = null;
  homeAnim = null;
  intro = null;
  if (store.replaying) {
    shots.pause();
    syncCameraControls();
  }
}
function zoomCamera(factor) {
  takeCamera();
  const offset = camera.position.clone().sub(controls.target);
  offset.setLength(THREE.MathUtils.clamp(offset.length() * factor, controls.minDistance, controls.maxDistance));
  camera.position.copy(controls.target).add(offset);
  controls.update();
}
$('cameraOut').onclick = () => zoomCamera(1.5);
$('cameraIn').onclick = () => zoomCamera(1 / 1.5);
$('cameraHome').onclick = () => { takeCamera(); film({ on: 'home', notify: true }); };
followButton.onclick = () => {
  if (shots.following) takeCamera();
  else { shots.resume(); syncCameraControls(); }
};
controls.addEventListener('start', takeCamera);
addEventListener('message', (e) => {
  const m = e.data;
  if (e.origin !== location.origin || e.source !== parent || !m || m.type !== 'vsf:replay') return;
  if (m.action === 'hello') parent.postMessage({ type: 'vsf:replay-ready' }, location.origin);
  else if (m.action === 'focus') {
    // Helio's chapters: the end pulls back wide once the last shot has held; the director already films the problem
    if (m.on === 'home' && !store.replaying) shots.now({ on: 'home' });
    else if (m.on === 'home') { const wait = director.remaining(); director.end(); shots.after(wait * 1000, { on: 'home' }); }
    else if (m.on === 'issue' && !director.filming) shots.now({ on: 'issue' });
  }
  else if (m.action === 'start') { director.reset(); shots.reset(); replay.start(); syncCameraControls(); shots.now({ on: 'home' }); }
  else if (m.action === 'event') {
    replay.event(m.ev);
    const shot = director.take(m.ev);
    if (shot) shots.later(shot); // after the farm has drawn the event (zone, drone, technician)
  }
  else if (m.action === 'stop') { director.reset(); shots.reset(); replay.stop(); syncCameraControls(); shots.now({ on: 'home' }); }
});
setInterval(() => { const shot = director.tick(); if (shot) shots.now(shot); }, 250); // a shot that waited its turn
parent.postMessage({ type: 'vsf:replay-ready' }, location.origin);
