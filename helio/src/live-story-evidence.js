// Read existing platform measurements once per case. Both views use the same chart format.
import {api} from '../../command-centre/src/shared/api.js';

const localTime = new Intl.DateTimeFormat('en-GB', {timeZone:'Asia/Kuala_Lumpur', hour:'2-digit', minute:'2-digit'});

function outputFinding(record) {
  if (!record || record.metric !== 'baseline_ratio' || !Number.isFinite(record.value)) return null;
  const start = Date.parse(record.started_at), end = Date.parse(record.detected_at);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return null;
  const from = localTime.format(start), to = localTime.format(end);
  if (to <= from) return null;
  return {
    title:'Panel string output compared with expected output',
    windows:[{from, to, percent:Math.round(record.value * 1000) / 10}]
  };
}

function inspectionFinding(task) {
  const {finding, coverage} = task.result || {};
  if (finding !== 'soiling' || !Number.isFinite(coverage) || coverage < 0 || coverage > 1) return null;
  return {title:'Drone inspection · surface coverage', scale:100, unit:'%',
    rows:[{label:'Area covered by deposits', value:Math.round(coverage * 1000) / 10}],
    note:'Coverage describes the inspected surface. Power loss is measured separately.'};
}

export function storyEvidenceReader() {
  const records = new Map();
  function once(key, read) {
    if (!records.has(key)) records.set(key, read().catch(() => { records.delete(key); return null; }));
    return records.get(key);
  }
  return async run => {
    if (!run.incident) return new Map();
    const feed = (run.feed || []).filter(item => item.incident_id === run.incident);
    const figures = new Map();
    const opened = feed.find(item => item.kind === 'incident_opened');
    const work = [];
    let output, cleaning;
    if (opened) work.push(once('output:'+run.incident, async () => {
      const incident = await api.incident(run.incident);
      if (incident.trigger?.kind !== 'anomaly') return null;
      const data = await api.anomalies(null);
      return data.items?.find(a => a.incident_id === run.incident && a.anomaly_id === incident.trigger.id);
    }).then(record => {
      const chart = outputFinding(record);
      if (!chart) return;
      output = chart;
      const reply = (run.replies || []).find(r => r.agent === 'pe' && Date.parse(r.time) === Date.parse(record.detected_at));
      figures.set(reply || opened, chart);
    }));
    for (const event of feed) {
      if (event.kind !== 'task_completed' || !event.ref || !/^(?:drone inspection|robot cleaning)\b/i.test(event.text)) continue;
      work.push(once(event.ref, () => api.task(event.ref)).then(task => {
        if (task?.task_id !== event.ref || task.incident_id !== run.incident) return;
        if (task.type === 'robot_cleaning' && task.result?.cleaned === true && Number.isFinite(Date.parse(task.completed_at))) {
          cleaning = {event, time:localTime.format(new Date(task.completed_at))};
          return;
        }
        const chart = inspectionFinding(task);
        if (chart) figures.set(event, chart);
      }));
    }
    await Promise.all(work);
    if (output && cleaning && cleaning.time > output.windows[0].to) {
      const pending = {...output, cleanedAt:cleaning.time};
      figures.set(cleaning.event, pending);
      // Only chart a later window when engineering explicitly reports its measured level and both times.
      for (const event of feed) {
        if (event.kind !== 'result' || event.agent !== 'pe' || Date.parse(event.time) < Date.parse(cleaning.event.time)) continue;
        const match = /(?:held|reached|produced)\s+(\d+(?:\.\d+)?)% of (?:expected output|baseline)[^.!?\n]{0,100}?readings? from (\d\d:\d\d) (?:through|to) (\d\d:\d\d)/i.exec(event.text);
        if (!match || match[2] < cleaning.time || match[3] <= match[2]) continue;
        figures.set(event, {...pending, windows:[...output.windows,{from:match[2],to:match[3],percent:Number(match[1])}]});
      }
    }
    return figures;
  };
}
