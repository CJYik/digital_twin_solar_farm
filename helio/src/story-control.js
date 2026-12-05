// Selecting a story resets the dedicated farm. The operator starts the investigation explicitly.
import {STORIES, STORY_ORDER} from './story.js';
const $ = id => document.getElementById(id);
export const RUN_TITLES = {dust:STORIES.dust.title, crack:STORIES.crack.title, rain:'Rain on Inverter 9'};
const pause = ms => new Promise(resolve => setTimeout(resolve,ms));
async function state() {
  const response = await fetch('/demo/state',{cache:'no-store'});
  return response.ok ? response.json() : null;
}
export function installStoryPicker() {
  document.body.insertAdjacentHTML('beforeend', `<div id="storyControl"><button type="button" id="storyButton" aria-expanded="false" aria-controls="storyMenu">Stories ▾</button>
    <section id="storyMenu" hidden aria-label="Start a story"><h2>Start a story</h2>
    <p>Choose a story to reset the demo farm. Use Start story investigation when you’re ready.</p>
    ${STORY_ORDER.map((id,i) => `<button type="button" data-reset-story="${id}">Story ${i+1} · ${RUN_TITLES[id]}</button>`).join('')}
    </section><p id="storyNotice" role="status" hidden></p></div>`);
  const menu = $('storyMenu');
  const show = open => { menu.hidden = !open; $('storyButton').setAttribute('aria-expanded',String(open)); };
  $('storyButton').onclick = () => { $('storyNotice').hidden = true; show(menu.hidden); };
  document.addEventListener('click', e => { if (!e.target.closest('#storyControl')) show(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) {show(false); $('storyButton').focus();} });
}
export async function selectLiveStory(id) {
  const notice = $('storyNotice'), button = $('storyButton');
  if (button.disabled) return;
  $('storyMenu').hidden = true; button.setAttribute('aria-expanded','false'); button.disabled = true;
  notice.hidden = false;
  try {
    const s = await state();
    if (!s?.interactive) throw new Error('Open the interactive story demo to start an investigation.');
    notice.textContent = `Resetting ${RUN_TITLES[id]}…`;
    const response = await fetch('/demo/rewind',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({checkpoint:'story-'+id})});
    if (!response.ok) throw new Error((await response.json()).error || 'Could not reset the farm.');
    await waitForStory(id, s.run);
    location.reload();
  } catch (e) { notice.textContent = e.message; button.disabled = false; }
}
async function waitForStory(id, previous) {
  for (;;) {
    const s = await state();
    if (s?.status === 'failed') throw new Error(s.error || 'Story reset failed.');
    if (s?.status === 'running' && s.run !== previous) {
      if (s.story !== id) throw new Error('Another story was selected. Open Stories to choose again.');
      return;
    }
    await pause(750);
  }
}
export async function currentStory() {
  try {
    const s = await state();
    if (!s?.interactive) return null;
    if (s.status === 'rewinding') {
      $('storyNotice').hidden = false; $('storyNotice').textContent = 'Preparing the story farm…';
      while ((await state())?.status === 'rewinding') await pause(750);
    }
    const response = await fetch('/agent/story',{cache:'no-store'});
    if (response.ok) return response.json();
  } catch { /* ordinary gateways still offer general chat */ }
  return null;
}
