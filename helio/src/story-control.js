// Selecting a story resets the dedicated farm. The operator starts the investigation explicitly.
import {STORIES, STORY_ORDER} from './story.js';
import {userMessage} from '../../command-centre/src/shared/uiText.js';
const $ = id => document.getElementById(id);
export const RUN_TITLES = {dust:STORIES.dust.title, crack:STORIES.crack.title, rain:'Rain on Inverter 9'};
const pause = ms => new Promise(resolve => setTimeout(resolve,ms));
export const investigationBase = '/agent/investigation';
export const storyBase = new URLSearchParams(location.search).get('investigation') === '1' ? investigationBase : '';
async function state(signal, base = storyBase) {
  const response = await fetch(base+'/demo/state',{cache:'no-store',signal});
  return response.ok ? response.json() : null;
}
export function installStoryPicker() {
  document.body.insertAdjacentHTML('beforeend', `<dialog id="storyMenu" aria-labelledby="storyHeading"><h2 id="storyHeading">Start a story</h2>
    <p>Choose the investigation you want to explore with the team.</p>
    ${STORY_ORDER.map((id,i) => `<button type="button" data-reset-story="${id}">Story ${i+1} · ${RUN_TITLES[id]}</button>`).join('')}
    <form method="dialog"><button>Cancel</button></form></dialog><p id="storyNotice" role="status" hidden></p>`);
  const menu = $('storyMenu');
  return () => {
    if (resetting) return;
    $('storyNotice').hidden = true;
    menu.showModal();
  };
}
let resetting = false;
export async function selectLiveStory(id, openSharedStory) {
  const notice = $('storyNotice');
  if (resetting) return;
  resetting = true;
  $('storyMenu').close();
  notice.hidden = false;
  try {
    const s = await state();
    if (!s) throw new Error('Could not reach the story service. Please try again.');
    if (!s.interactive) {
      notice.hidden = true;
      await openSharedStory(id);
      return;
    }
    notice.textContent = `Resetting ${RUN_TITLES[id]}…`;
    const response = await fetch(storyBase+'/demo/rewind',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({checkpoint:'story-'+id})});
    if (!response.ok) throw new Error((await response.json()).error || 'Could not reset the farm.');
    await waitForStory(id, s.run);
    location.reload();
  } catch (e) { notice.textContent = userMessage(e, 'The story farm could not be reset. Please try again.'); }
  finally { resetting = false; }
}
async function waitForStory(id, previous, base = storyBase) {
  for (;;) {
    const s = await state(AbortSignal.timeout(8000), base);
    if (s?.status === 'failed') throw new Error(s.error || 'Story reset failed.');
    if (s?.status === 'running' && s.run !== previous) {
      if (s.story !== id) throw new Error('Another story was selected. Use the quick menu to choose again.');
      return;
    }
    await pause(750);
  }
}
export async function currentStory() {
  try {
    const s = await state(AbortSignal.timeout(1500));
    if (!s?.interactive) return null;
    if (s.status === 'rewinding') {
      $('storyNotice').hidden = false; $('storyNotice').textContent = 'Preparing the story farm…';
      while ((await state(AbortSignal.timeout(3000)))?.status === 'rewinding') await pause(750);
    }
    const response = await fetch(storyBase+'/agent/story',{cache:'no-store',signal:AbortSignal.timeout(3000)});
    if (response.ok) return response.json();
  } catch { /* ordinary gateways still offer general chat */ }
  return null;
}

export async function launchInvestigation(id, prompt, followUp = false) {
  const base = investigationBase;
  const status = await state(AbortSignal.timeout(8000), base);
  if (!status?.interactive) throw new Error('The investigation farm is unavailable.');
  if (status.status === 'rewinding') throw new Error('A story is being prepared. Try again in a moment.');
  const read = async () => {
    const r = await fetch(base+'/agent/story', {cache:'no-store'});
    if (!r.ok) throw new Error('Could not read the current investigation.');
    return r.json();
  };
  let run = await read();
  if (run.story !== id || ['done','blocked'].includes(run.phase)) {
    if (['starting','running','approval'].includes(run.phase) &&
        !window.confirm('Switch stories and stop the current demo investigation?')) return;
    const reset = await fetch(base+'/demo/rewind', {method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({checkpoint:'story-'+id})});
    if (!reset.ok) throw new Error('Could not prepare the selected investigation.');
    await waitForStory(id, status.run, base);
    run = await read();
  }
  if (run.story !== id) throw new Error('The selected story changed. Please choose it again.');
  if (run.phase === 'ready') {
    const result = await fetch(base+'/agent/story/start', {method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({run_id:run.id,prompt})});
    if (!result.ok) throw new Error('The Farm Manager could not start the investigation.');
  } else if (followUp) {
    const chat = base+'/agent/chat/group/messages';
    const page = await fetch(chat+'?limit=1', {cache:'no-store'});
    if (!page.ok) throw new Error('Could not open the investigation conversation.');
    const {context_epoch} = await page.json();
    const response = await fetch(chat, {method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({context_epoch,client_message_id:crypto.randomUUID(),mentions:['farm_manager'],
        text:prompt + '\n\nSelected investigation: ' + RUN_TITLES[id] + (run.incident ? ' · '+run.incident : '')})});
    if (!response.ok) throw new Error('Could not send your follow-up to the investigation team.');
  }
  const url = new URL(location.href);
  url.searchParams.set('view','agents');
  url.searchParams.set('investigation','1');
  url.searchParams.delete('caseStory');
  location.assign(url);
}
