// Display names only. Tool arguments, stored evidence and original messages retain their exact identifiers.
const RECORDS = {INC:'Case', APR:'Approval', T:'Task', VT:'Vendor ticket', ISO:'Isolation', CMD:'Command',
  HI:'Past case', HT:'Past task', RPT:'Report', ANO:'Alert', ALM:'Alarm'};
export function displayNames(value) {
  return String(value ?? '')
    .replace(/`((?:INV-|PV|INC-|APR-|VT-|HT-|HI-|T-|D-|R-)\w+(?:[.–-]\w+)*)`/g, '$1')
    .replace(/\bINV-(\d+)\.PV(\d+)\s*[–—-]\s*INV-\1\.PV(\d+)\b/gi,
      (_, inverter, first, last) => `Inverter ${+inverter}, strings ${+first}–${+last}`)
    .replace(/\bINV-(\d+)(?:\.\s*|[’']s\s+|\s*[·,/]\s*|\s+)(?:strings?\s+)?PV(\d+)(?:\s*[-–—]\s*(?:PV)?(\d+))?(?:\.M(\d+))?(?:\s+strings?\b)?/gi,
      (_, inverter, pv, end, module) => `Inverter ${+inverter}, ${end ? 'strings' : 'string'} ${+pv}${end ? '–'+Number(end) : ''}${module ? ', panel '+Number(module) : ''}`)
    .replace(/\bINV-(\d+)\b/gi, (_, n) => 'Inverter '+Number(n))
    .replace(/\bPV(\d+)\s*[-–—]\s*PV(\d+)(?:\s+strings?\b)?/gi, (_, a, b) => `strings ${+a}–${+b}`)
    .replace(/\bM(\d+)\b/g, (_, n) => 'panel '+Number(n))
    .replace(/\bPV(\d+)\b/g, (_, n) => 'string '+Number(n))
    .replace(/\bHT-(\d+)-(\d+)\b/g, (_, incident, task) => `past task ${+task} for case ${+incident}`)
    .replace(/\b(INC|APR|VT|ISO|CMD|HI|HT|RPT|ANO|ALM|T)-(\d+)\b/g, (_, kind, n) => RECORDS[kind]+' '+Number(n))
    .replace(/\b(?:drone\s+)?D-(\d+)\b/gi, (_, n) => 'drone '+Number(n))
    .replace(/\b(?:cleaning robot\s+|robot\s+)?R-(\d+)\b/gi, (_, n) => 'cleaning robot '+Number(n))
    .replace(/\b(?:PE|pe)\b/g, 'Platform Engineer').replace(/\bmgr\b/gi, 'Farm Manager')
    .replace(/\bops\b(?!\s+manager)/gi, (s, pos, all) => /field\s$/i.test(all.slice(0,pos)) ? s : 'Field Ops')
    .replace(/\bMYR\s*/g,'RM')
    .replace(/\bsoiling-related\b/gi, 'dirt-related').replace(/\blocalized soiling\b/gi, 'dirt on the affected panels')
    .replace(/\bsoiling\b/gi,'dirt on the panels')
    .replace(/\bat ~(?=\d)/g, 'at about ').replace(/\bof baseline\b/gi,'of expected output')
    .replace(/\bpost-window readings\b/gi, 'readings after the forecast window')
    .replace(/\b(?:a )?baseline ratio of (\d+(?:\.\d+)?)\b/gi, (_, ratio) => `output at ${+(Number(ratio) * 100).toFixed(3)}% of the expected level`)
    .replace(/\bcomparable five-minute timestamps\b/gi, 'comparable five-minute readings')
    .replace(/\birradiance\b/gi,'sunlight level');
}

const sentences = new Intl.Segmenter('en', {granularity:'sentence'});
export function updateParts(text, label = 'Update') {
  const clean = displayNames(text).trim();
  const points = clean.split(/\n+/).flatMap(line => {
    const value = line.replace(/^\s*(?:#{1,6}\s+|[-*•]\s+|\d+[.)]\s+)/,'').trim();
    return [...sentences.segment(value)].flatMap(s => s.segment.split(/;\s+(?=\S)/)).map(s => s.trim()).filter(Boolean);
  });
  const first = points[0] || '';
  if (first && (first.length <= 90 || points.length === 1 && first.length <= 120)) {
    return {title:first, points:points.slice(1)};
  }
  return {title:label, points};
}
