// Both views use the same equipment IDs and case selection as the 3D farm.
import {invId} from './api.js';
import {N_INV, STATE_LABEL, invState} from './store.js';
import {caseSelection, equipmentId, equipmentInfo, selectionForPick} from './mapLink.js';
import css from './sitePlan.css';

export function mountSitePlan(host, onPick) {
  const style = document.createElement('style');
  style.textContent = css;
  host.classList.add('site-plan');
  host.append(style);
  const field = document.createElement('div');
  field.className = 'sp-field';
  field.setAttribute('role', 'group');
  field.setAttribute('aria-label', 'Inverters on the farm');
  host.append(field);
  let records = [], selection = null;
  const blocks = ['Block A','Block B'].map(name => {
    const block = document.createElement('fieldset');
    const legend = document.createElement('legend');
    legend.textContent = name;
    block.append(legend);
    field.append(block);
    return block;
  });
  const buttons = [];
  for (let i = 1; i <= N_INV; i++) {
    const id = invId(i);
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.equipment = id;
    b.innerHTML = '<b></b><span></span>';
    b.firstChild.textContent = id;
    b.onclick = () => onPick(selectionForPick(equipmentInfo(id), records, selection?.incidentId));
    blocks[i <= N_INV / 2 ? 0 : 1].append(b);
    buttons.push(b);
  }
  const cases = document.createElement('div');
  cases.className = 'sp-cases';
  host.append(cases);
  let lastCases;
  function select(info) {
    selection = info;
    const inverter = equipmentId(info).split('.')[0];
    for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.equipment === inverter));
  }
  function update(inverters, incidents) {
    records = incidents || [];
    const affected = new Set(records.filter(r => !['resolved','closed'].includes(r.status))
      .flatMap(r => caseSelection(r)?.targets || []).map(id => id.split('.')[0]));
    for (const b of buttons) {
      const id = b.dataset.equipment, reading = inverters[id];
      const state = invState(reading);
      const status = STATE_LABEL[state] || state;
      b.dataset.state = state;
      b.dataset.incident = String(affected.has(id));
      b.lastChild.textContent = [status, affected.has(id) ? 'Active case' : ''].filter(Boolean).join(' · ');
      b.title = reading?.ac_power_kw != null ? id + ' · ' + reading.ac_power_kw + ' kW' : id;
    }
    const signature = JSON.stringify(records.map(r => [r.incident_id, r.status, r.title]));
    if (signature !== lastCases) {
      lastCases = signature;
      cases.replaceChildren();
      for (const record of records) {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = [record.incident_id, record.title || record.status].filter(Boolean).join(' · ');
        b.onclick = () => onPick(caseSelection(records.find(r => r.incident_id === record.incident_id)));
        cases.append(b);
      }
    }
  }
  update({}, []);
  select(null);
  return {update, select};
}
