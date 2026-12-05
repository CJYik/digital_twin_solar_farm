// Read-only dashboard snapshots. Viewing or replaying history never changes the farm clock.
import { observationAt } from './chartReplay.js';

export const DAY = 86400000, SAMPLE = 300000;
export const normalizeSeries = data => (data?.series || []).map(s => ({ ...s,
  points: (s.points || []).map(p => Array.isArray(p) ? { t: Date.parse(p[0]), v: p[1] }
    : { t: Date.parse(p.t || p.ts || p.time), v: p.v ?? p.value ?? null })
    .filter(p => Number.isFinite(p.t)).sort((a, b) => a.t - b.t),
}));

export function replayWindow(day, series, now) {
  const times = series.flatMap(s => s.points).filter(p => p.v != null && p.t >= day && p.t < day + DAY).map(p => p.t);
  const last = times.reduce((last, t) => Math.max(last, t), day);
  // A complete day has samples 00:00..23:55; its final sample covers the last five minutes.
  const end = last >= day + DAY - SAMPLE && now >= day + DAY ? day + DAY : last;
  return { end, duration: 5000 * (end - day) / DAY, available: times.length > 0 };
}

const indexes = new WeakMap();
function indexSeries(series) {
  if (!indexes.has(series)) {
    const index = new Map();
    for (const s of series) { if (!index.has(s.id)) index.set(s.id, []); index.get(s.id).push(s); }
    indexes.set(series, index);
  }
  return indexes.get(series);
}
export function deviceAt(series, id, at) {
  const row = { device_id: id, as_of: new Date(at).toISOString() };
  for (const s of indexSeries(series).get(id) || []) row[s.metric] = observationAt(s.points, at)?.v ?? null;
  return row;
}

export function telemetryAt(series, at, plant = {}) {
  const sampleTime = Math.floor(at / SAMPLE) * SAMPLE;
  const read = id => deviceAt(series, id, sampleTime);
  const inverters = Object.fromEntries(Array.from({ length: 12 }, (_, i) => {
    const id = `INV-${String(i + 1).padStart(2, '0')}`, row = read(id);
    row.online = row.ac_power_kw != null;
    return [id, row];
  }));
  const rows = Object.values(inverters), emi = read('EMI-01');
  const sum = metric => rows.every(r => r[metric] != null) ? rows.reduce((total, r) => total + r[metric], 0) : null;
  const energy = sum('energy_today_kwh');
  const realtime = { as_of: new Date(sampleTime).toISOString(), ac_power_kw: sum('ac_power_kw'), energy_today_kwh: energy,
    revenue_today: energy != null && plant.tariff_per_kwh != null ? energy * plant.tariff_per_kwh : null,
    performance_ratio_today: energy != null && emi.irradiation_today_kwh_m2 && plant.capacity_kwp
      ? energy / (emi.irradiation_today_kwh_m2 * plant.capacity_kwp) : null };
  const strings = {};
  for (const id of indexSeries(series).keys()) if (/^INV-\d+\.PV\d+$/.test(id)) {
    const row = read(id), iid = id.split('.')[0]; row.string_id = id; row.inverter_id = iid;
    row.status = row.current_a == null ? 'no_data' : row.current_a === 0 && emi.irradiance_w_m2 >= 300 ? 'zero'
      : row.baseline_ratio != null && row.baseline_ratio < 0.85 ? 'low' : 'normal';
    (strings[iid] ||= []).push(row);
  }
  return { realtime, inverters, emi, ess: read('ESS-01'), meter: read('METER-01'), acd: read('ACD-01'),
    weather: {}, forecast: [], hotspots: [], strings, assets: [], tasks: {} };
}

export function recordsAt(rows, at) {
  return rows.filter(r => {
    const opened = Date.parse(r.opened_at || r.created_at || r.started_at || r.raised_at || r.detected_at);
    return Number.isFinite(opened) && opened <= at;
  }).map(r => {
    const row = { ...r };
    const closed = Date.parse(r.closed_at || r.resolved_at || r.done_at || r.completed_at || r.cleared_at);
    if (closed > at) {
      row.status = r.cleared_at ? 'active' : 'open';
      for (const k of ['closed_at', 'resolved_at', 'done_at', 'completed_at', 'cleared_at', 'resolution', 'diagnosis', 'root_cause', 'loss_kwh', 'cost_rm', 'cost', 'result']) row[k] = null;
    }
    if (row.replies) {
      const replies = typeof row.replies === 'string' ? JSON.parse(row.replies) : row.replies;
      row.replies = replies.filter(reply => Date.parse(reply.ts || reply.at) <= at);
    }
    return row;
  });
}
