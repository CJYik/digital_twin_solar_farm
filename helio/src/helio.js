// Helio: the team's frame around the live views. Overview is the Command Centre's live 3D farm (index.html) and
// Dashboard its live dashboard (dashboard.html); both show the platform's events and the solar-agents agents at work.
// Helio has no agents or story of its own: without the platform behind the gateway it says the agents are offline.
import CSS from './helio.css';
import evidenceCSS from './story-evidence.css';
import {mountRadialMenu,menuItems} from './radial-menu.js';
import {mountAgents,askAgent,setAgentContext,enableStoryChat} from './agents.js';
import {api,items} from '../../command-centre/src/shared/api.js';
import {clock} from '../../command-centre/src/shared/clock.js';
import {agentKey} from '../../command-centre/src/shared/store.js';
import {equipmentInfo,equipmentId,caseSelection,selectionForPick,selectionLabel} from '../../command-centre/src/shared/mapLink.js';
import {installStoryPicker,selectLiveStory,currentStory,RUN_TITLES} from './story-control.js';
import {STORIES,STORY_ORDER} from './story.js';
import {showStory,leaveStory,playAllStories} from './stories.js';

const $=id=>document.getElementById(id);
const boot=window.__boot||{step(){},done(){}};
const S={tab:"overview",story:STORY_ORDER[0],live:false};
const ORIGIN=location.origin==="null"?"*":location.origin;

const css=document.createElement("style");css.textContent=CSS+'\n'+evidenceCSS;document.head.append(css);
document.body.insertAdjacentHTML("beforeend",`<section id="offline" hidden role="alert"><h1>The agents are offline</h1>
<p>Helio shows the farm and the solar-agents agents live, through the team gateway. Nothing is answering at <code>/health</code>.</p>
<p>Start the platform backend, solar-agents and <code>npm run gateway</code> (see RUN_WITH_BACKEND.md in vsf-command-centre), then open Helio from the gateway, for example <code>http://127.0.0.1:8080/helio.html</code>.</p>
<button type="button" id="retry" class="btn pri">Try again</button></section>`);
const openStoryPicker = installStoryPicker();

/* ---------- live views ---------- */
function syncFarmStory(f){
  f.contentDocument?.body?.classList.toggle("story",S.tab==="story");
}
function selectStory(id){
  S.story=id;
  S.tab="story";
  render();
}
function frame(id,src,title,style){
  if($(id))return $(id);
  const f=document.createElement("iframe");f.id=id;f.title=title;f.src=src;
  f.addEventListener("load",()=>{try{const st=f.contentDocument.createElement("style");st.textContent=style;f.contentDocument.head.append(st);bindMenuKeys(f.contentDocument);if(id==="tfarm")syncFarmStory(f)}catch{}});
  document.body.append(f);return f;
}
function render(){
  document.body.dataset.tab=S.tab;
  $("offline").hidden=S.live;
  if(!S.live)return;
  // Helio's Dashboard tab is the dashboard: hide the farm page's own shortcut to it
  const farm=frame("tfarm","index.html","Live 3D solar farm","#dashCard,#dashView,body.story #ctrl{display:none!important}");
  syncFarmStory(farm);
  if(S.tab==="story")showStory(S.story);else leaveStory();
  if(S.tab==="agents"){
    mountAgents();
    const button=$("storyButton");
    button.textContent=storyRun ? RUN_TITLES[storyRun.story]+" ▾" : "Choose a story";
    button.onclick=openStoryPicker;
  }
  if(S.tab==="dashboard"){
    const known=!!$("tdash"),f=frame("tdash","dashboard.html","Command Centre dashboard","");
    // the dashboard stops refreshing when its "3D farm" button closes it; tell it when it is shown again
    if(known)try{f.contentWindow.postMessage({type:"vsf:dashboard-open"},ORIGIN)}catch{}
  }
}
// The Helio shell owns the live selection. An iframe may be mounted after the pick.
let selection = null, revision = 0, publishedMinute = null;
function publish(message) {
  for (const id of S.tab === 'story' ? ['tdash'] : ['tfarm','tdash']) {
    $(id)?.contentWindow?.postMessage({type:'vsf:map', ...message}, ORIGIN);
  }
}
function setSelection(info) {
  revision++;
  selection = info;
  publish({select:info, silent:true});
  setAgentContext(info, clock.nowMs());
}
function tick() {
  const ms = clock.nowMs();
  if (ms == null || Math.floor(ms / 60000) === publishedMinute) return;
  publishedMinute = Math.floor(ms / 60000);
  publish({farmTime:ms});
  setAgentContext(selection, ms);
}
async function resolveSelection(info) {
  const seq = revision;
  if (!info) return;
  try {
    let next;
    if (info.incidentId) {
      const record = await api.incident(info.incidentId);
      if (record?.incident_id !== info.incidentId) return;
      next = caseSelection(record, info.type === 'incident' ? null : equipmentInfo(equipmentId(info)));
    } else if (equipmentId(info)) {
      const records = items(await api.incidents({status:'open'}));
      next = selectionForPick(info, records);
      if (!next.incidentId) return;
    }
    if (seq === revision && next && JSON.stringify(next) !== JSON.stringify(info)) setSelection(next);
  } catch { /* Keep the last confirmed case while the platform reconnects. */ }
}
addEventListener("message",e=>{
  if(e.origin!==location.origin||!e.data)return;
  const farm = $('tfarm')?.contentWindow, dash = $('tdash')?.contentWindow;
  if (e.source !== farm && e.source !== dash) return;
  if (S.tab === 'story' && e.source === farm) return;
  if (e.data.type === 'vsf:map-ready') {
    e.source.postMessage({type:'vsf:map', select:selection, silent:true, farmTime:clock.nowMs()}, ORIGIN); return;
  }
  if (e.data.type === 'vsf:map-select') {
    let info = e.data.info;
    if (info && !info.incidentId && selection?.incidentId) {
      const prior = {incident_id:selection.incidentId,targets:selection.targets,status:selection.status,assignee:selection.assignee};
      info = selectionForPick(info, [prior], selection.incidentId);
    }
    setSelection(info); void resolveSelection(info); return;
  }
  if(e.data.type==="vsf:dashboard-close"){go("overview")}
  // the dashboard's "Ask about this": open the Agents tab on that agent with the question in the box
  if(e.data.type==="vsf:ask-agent"&&S.live){go("agents");askAgent(agentKey(selection?.assignee) || e.data.agent || 'pe',
    e.data.text || 'What is happening with ' + selectionLabel(selection) + '?')}
});
document.addEventListener("click",e=>{
  const b=e.target.closest("button");if(!b)return;
  if (b.dataset.caseRef) {
    const ref = b.dataset.caseRef;
    const info = equipmentInfo(ref);
    go(info && !['ess','meter'].includes(info.type) ? 'overview' : 'dashboard');
    const prior = selection?.incidentId ? [{incident_id:selection.incidentId, targets:selection.targets,status:selection.status,assignee:selection.assignee}] : [];
    setSelection(info ? selectionForPick(info, prior, selection?.incidentId) : caseSelection({incident_id:ref}));
    void resolveSelection(selection); return;
  }
  if (b.dataset.resetStory || b.dataset.chatStory) selectLiveStory(b.dataset.resetStory || b.dataset.chatStory);
  if (S.live && b.id==="playAllStories") playAllStories(selectStory);
});
$("retry").addEventListener("click", () => location.reload());

function go(tab) {
  if (S.tab === tab) return;
  const leavingStory = S.tab === 'story';
  S.tab = tab;
  render();
  if (leavingStory) publish({select:selection, silent:true, farmTime:clock.nowMs()});
}
const recordedStories = STORY_ORDER.map((id,index) => ({
  id, label:"Story "+(index+1), description:STORIES[id].title,
  action:()=>selectStory(id), available:()=>S.live
}));
const destinations = menuItems(go, [...recordedStories, {
  id:'live-stories', label:'Start a story', description:'Choose a live investigation', action:openStoryPicker
}]);
const bindMenuKeys = mountRadialMenu(destinations, () => S.tab === "story" ? S.story : S.tab);

/* ---------- start: is the platform behind this page? ---------- */
function checkLive(){
  if(!/^https?:$/.test(location.protocol))return Promise.resolve(false);
  const t=new Promise(r=>setTimeout(()=>r(null),1500));
  return Promise.race([fetch("/health",{cache:"no-store"}).then(r=>r.ok?r.json():null).catch(()=>null),t]).then(h=>!!(h&&h.playback));
}
boot.step(.6,"Connecting to the platform");
const storyRun=await currentStory();
S.live=await checkLive();
if (S.live) {
  clock.start(); setInterval(tick, 300);
  setInterval(() => resolveSelection(selection), 5000);
}
if(storyRun){S.tab="agents";enableStoryChat(storyRun);$("storyNotice").hidden=true;$("storyHeading").textContent="Start a story · Current: "+RUN_TITLES[storyRun.story]}
document.body.classList.toggle("live",S.live);
boot.step(.9,S.live?"Waking the agents":"The agents are offline");
render();
requestAnimationFrame(()=>requestAnimationFrame(()=>boot.done()));
