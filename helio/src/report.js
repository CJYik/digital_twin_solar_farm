// A report stays in the conversation as Markdown. Tables and plots share the same parsed cells.
import MarkdownIt from 'markdown-it';

const md = new MarkdownIt('zero').enable(['table', 'heading', 'list', 'emphasis', 'backticks', 'fence', 'escape', 'newline']);
const escape = md.utils.escapeHtml;
const numberFormat = new Intl.NumberFormat('en', {maximumFractionDigits: 2});
const colors = ['#83d6bd', '#cfabff', '#f3bf80'];
const monthNames = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');

function dailyPosition(label, year) {
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(label);
  const named = /^([a-z]{3,9})\s+(\d{1,2})(?:,?\s+(\d{4}))?$/i.exec(label);
  if (!iso && !named) return null;
  const y = iso ? +iso[1] : Number(named[3] || year);
  const m = iso ? +iso[2] - 1 : monthNames.indexOf(named[1].slice(0, 3).toLowerCase());
  const d = Number(iso ? iso[3] : named[2]);
  const date = new Date(Date.UTC(y, m, d));
  return date.getUTCMonth() === m && date.getUTCDate() === d ? date.getTime() / 86400000 : null;
}

function numeric(text) {
  if (!/^[+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?%?$/.test(text)) return null;
  const value = Number(text.replace(/[,%]/g, ''));
  return Number.isFinite(value) ? value : null;
}

function dailyChart([head, ...rows]) {
  if (!head || !/^(?:date|day)\b/i.test(head[0])) return '';
  rows = rows.filter(row => !/^(?:(?:grand|weekly|daily|period)\s+)?(?:total|average|mean)s?\b/i.test(row[0]));
  if (rows.length < 2 || rows.length > 366) return '';
  // A leap year accommodates reports that omit the year but include Feb 29.
  let year = 2000;
  const days = [];
  for (const [label] of rows) {
    if (days.length && /^jan/i.test(label) && /^dec/i.test(rows[days.length - 1][0])) year++;
    const day = dailyPosition(label, year);
    if (day === null || day <= days.at(-1)) return '';
    days.push(day);
  }
  const series = [];
  for (let col = 1; col < head.length; col++) {
    const metric = /^(.*?)\s*[([]([^()[\]]+)[)\]]\s*$/.exec(head[col]);
    const values = rows.map(row => numeric(row[col]));
    const unit = metric?.[2] || (rows.some(row => row[col]?.endsWith('%')) ? '%' : '');
    if (!unit || values.filter(v => v !== null).length < 2 || (series.length && unit !== series[0].unit)) continue;
    series.push({name:metric?.[1] || head[col], unit, values});
    if (series.length === colors.length) break;
  }
  if (!series.length) return '';
  const values = series.flatMap(s => s.values).filter(v => v !== null);
  const low = Math.min(0, ...values), high = Math.max(0, ...values);
  if (high === low) return '';
  const left = 65, right = 450, bottom = 123, top = 18;
  const x = i => left + (right-left) * (days[i]-days[0]) / (days.at(-1)-days[0]);
  const y = v => bottom - (bottom-top) * (v-low) / (high-low);
  const ticks = [low,(low+high)/2,high].map(v => `<line class="ag-plot-grid" x1="${left}" x2="${right}" y1="${y(v)}" y2="${y(v)}"/><text x="${left-7}" y="${y(v)+4}" text-anchor="end">${numberFormat.format(v)}</text>`).join('');
  const lines = series.map(({name,values}, index) => {
    let path = '';
    const dots = values.map((v,i) => {
      if (v === null) return '';
      path += (i && values[i-1] !== null && days[i]-days[i-1] === 1 ? 'L' : 'M') + x(i) + ' ' + y(v) + ' ';
      return `<circle cx="${x(i)}" cy="${y(v)}" r="2.8"><title>${escape(rows[i][0])} · ${escape(name)} · ${numberFormat.format(v)} ${escape(series[0].unit)}</title></circle>`;
    }).join('');
    return `<g stroke="${colors[index]}" fill="${colors[index]}"><path d="${path}" fill="none" stroke-width="2.3" ${index===1?'stroke-dasharray="6 3"':''}/>${dots}</g>`;
  }).join('');
  const label = 'Daily ' + series.map(s => s.name).join(' and ') + ' (' + series[0].unit + ')';
  return `<figure class="ag-report-chart"><figcaption>${escape(label)}</figcaption><svg role="img" aria-label="${escape(label)}" viewBox="0 0 464 150">${ticks}${lines}
    <text x="${left}" y="144">${escape(rows[0][0])}</text><text x="${right}" y="144" text-anchor="end">${escape(rows.at(-1)[0])}</text></svg>
    <div class="ag-plot-key">${series.map((s,i) => `<span style="--series:${colors[i]}">${escape(s.name)}</span>`).join('')}</div></figure>`;
}

md.renderer.rules.table_open = () => '<div class="ag-table-scroll" tabindex="0" role="region" aria-label="Report table"><table>';
md.renderer.rules.table_close = (tokens,i) => '</table></div>' + dailyChart(tokens[i].meta.rows);
md.renderer.rules.text = (tokens,i,opts,env) => env.renderText(tokens[i].content);
md.renderer.rules.code_inline = (tokens,i,opts,env) => env.renderCode(tokens[i].content);

export function reportMarkup(raw, renderText, renderCode) {
  if (!raw.includes('|')) return '';
  const env = {renderText, renderCode};
  const tokens = md.parse(raw, env);
  if (!tokens.some(t => t.type === 'table_open')) return '';
  let rows = null;
  for (const token of tokens) {
    if (token.type === 'table_open') rows = [];
    if (!rows) continue;
    if (token.type === 'tr_open') rows.push([]);
    if (token.type === 'inline') rows.at(-1).push(token.children.map(c => c.content).join('').trim());
    if (token.type === 'table_close') { token.meta = {rows}; rows = null; }
  }
  return '<div class="ag-report">' + md.renderer.render(tokens, md.options, env) + '</div>';
}
