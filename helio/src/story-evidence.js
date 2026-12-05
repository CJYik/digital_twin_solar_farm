import css from './story-evidence.css';
const style=document.createElement('style');style.textContent=css;document.head.append(style);
// The recordings annotate selected messages with comparisons available at that moment.
function comparisonBars(chart, esc) {
  const fmt = new Intl.NumberFormat('en', {maximumFractionDigits: 1});
  return chart.rows.map(({label, value, approx, muted}) => {
    const measured = Number.isFinite(value);
    const width = measured ? Math.min(100, Math.max(0, value / chart.scale * 100)) : 0;
    const amount = measured ? (approx ? '≈' : '') + fmt.format(value) + esc(chart.unit) : 'Awaiting readings';
    return `<div class="ev-row"><div><span>${esc(label)}</span><b>${amount}</b></div>
      <div class="ev-track${measured ? '' : ' pending'}" aria-hidden="true"><i class="${muted ? 'reference' : ''}" style="width:${width}%"></i></div></div>`;
  }).join('');
}

function minutes(time) {
  const [hour, minute] = time.split(':').map(Number);
  return hour * 60 + minute;
}

// Each segment is the reported level for one observation window. Leave gaps between windows.
function powerTimeline(chart, esc) {
  const {windows, cleanedAt} = chart;
  const first = windows[0].from, last = windows.at(-1).to;
  const end = cleanedAt && cleanedAt > last ? cleanedAt : last;
  const startMinute = minutes(first), duration = minutes(end) - startMinute;
  const left = 34, right = 348;
  const x = time => left + (right - left) * (minutes(time) - startMinute) / duration;
  const top = Math.max(100, ...windows.map(w => w.percent));
  const y = percent => 102 - 57 * percent / top;
  const grid = [0, 100].map(percent => `<line class="${percent === 100 ? 'ev-expected' : 'ev-grid'}" x1="${left}" x2="${right}" y1="${y(percent)}" y2="${y(percent)}"/>
    <text x="${left - 5}" y="${y(percent) + 4}" text-anchor="end">${percent}%</text>`).join('');
  const descriptions = [];
  const levels = windows.map(w => {
    const phase = cleanedAt ? (w.to <= cleanedAt ? 'Before cleaning' : 'After cleaning') : 'Panel output';
    const value = (w.approx ? '≈' : '') + w.percent + '%';
    const timeRange = esc(w.from) + '–' + esc(w.to);
    descriptions.push(`${phase}: ${esc(value)} of expected output, ${timeRange}.`);
    const nearRight = x(w.from) > (left + right) / 2;
    const labelX = nearRight ? x(w.to) : x(w.from);
    return `<g class="ev-window"><line class="ev-measured" x1="${x(w.from)}" x2="${x(w.to)}" y1="${y(w.percent)}" y2="${y(w.percent)}"/>
      <text class="ev-value" x="${labelX}" y="${y(w.percent) - 9}" text-anchor="${nearRight ? 'end' : 'start'}">${phase} · ${esc(value)}</text>
      <text x="${labelX}" y="119" text-anchor="${nearRight ? 'end' : 'start'}">${timeRange}</text></g>`;
  }).join('');
  let marker = '';
  if (cleanedAt) {
    const position = x(cleanedAt);
    const anchor = position > right - 58 ? 'end' : position < left + 58 ? 'start' : 'middle';
    marker = `<line class="ev-cleaned" x1="${position}" x2="${position}" y1="20" y2="102"/>
      <text class="ev-event" x="${position}" y="14" text-anchor="${anchor}">Cleaned at ${esc(cleanedAt)}</text>`;
  }
  const pending = cleanedAt && last <= cleanedAt;
  const detail = pending ? 'Waiting for comparable readings after cleaning.' :
    windows.some((w, i) => i > 0 && w.from > windows[i-1].to) ? 'The gap is the time between the reported measurement windows.' : '';
  return `<svg class="ev-timeline" viewBox="0 0 360 126" role="img"
    aria-label="Power as a percentage of expected output. ${descriptions.join(' ')} ${cleanedAt ? 'Cleaned at ' + esc(cleanedAt) + '.' : ''}">
    ${grid}${marker}${levels}</svg>${detail ? `<p class="ev-gap">${detail}</p>` : ''}`;
}

function evidenceFigure(chart, esc) {
  if (!chart) return '';
  const hasTimeline = chart.windows?.length > 0;
  if (!hasTimeline && !(chart.rows?.length && chart.scale > 0)) return '';
  const plot = hasTimeline ? powerTimeline(chart, esc) : comparisonBars(chart, esc);
  const check = chart.check;
  const verification = check ? `<div class="ev-check"><span>${esc(check.done)} of ${esc(check.total)} qualifying readings</span><div aria-hidden="true">${Array.from({length: check.total}, (_, i) => `<i class="${i < check.done ? 'observed' : ''}"></i>`).join('')}</div></div>` : '';
  return `<figure class="st-evidence"><figcaption>${hasTimeline ? 'Panel power as a share of expected output' : esc(chart.title)}</figcaption>${plot}${verification}${chart.note ? `<p>${esc(chart.note)}</p>` : ''}</figure>`;
}

// Used by both the farm replay and the live investigation transcript.
export function storyCardBody(card, text, esc, keepPoints = false) {
  const figure = evidenceFigure(card.chart, esc);
  const points = (!figure || keepPoints) && card.points?.length
    ? `<ul>${card.points.map(point => `<li>${text(point)}</li>`).join('')}</ul>` : '';
  return `<h3>${text(card.title)}</h3>${points}${figure}`;
}
