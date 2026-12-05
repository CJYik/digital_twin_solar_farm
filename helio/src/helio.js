import CSS from './helio.css';
import {mountRadialMenu,menuItems} from './radial-menu.js';
import {api,items} from '../../command-centre/src/shared/api.js';
import {clock} from '../../command-centre/src/shared/clock.js';
import {agentKey} from '../../command-centre/src/shared/store.js';
import {equipmentInfo,equipmentId,caseSelection,selectionForPick,selectionLabel} from '../../command-centre/src/shared/mapLink.js';
import {installStoryPicker,selectLiveStory,currentStory,RUN_TITLES} from './story-control.js';
import {STORIES,STORY_ORDER} from './story.js';

const $=id=>document.getElementById(id);
const boot=window.__boot||{step(){},done(){}};
const requestedView = new URLSearchParams(location.search).get('view');
const initialView = ['agents','dashboard','overview'].includes(requestedView) ? requestedView : null;
const S={tab:initialView || 'overview',story:STORY_ORDER[0],live:false};
let storyRequest;
function readStory() {return storyRequest ??= currentStory();}

const ORIGIN=location.origin==="null"?"*":location.origin;

const css=document.createElement("style");css.textContent=CSS;document.head.append(css);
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
let agents, stories, plan, storyEnabled = false, in3D = false, viewRevision = 0;
function explore(){
  in3D = true;
  S.tab = 'overview';
  render();
}
async function render(){
  const version = ++viewRevision;
  const planVisible = S.tab === 'overview' && !in3D;
  document.body.dataset.dimension = in3D ? '3d' : '2d';
  $('toPlan').hidden = !(S.live && S.tab === 'overview' && in3D);
  $('planView').hidden = !S.live || !planVisible;
  if (!planVisible) plan?.stop();
  $('viewStatus').hidden = true;
  document.body.dataset.tab=S.tab;
  $("offline").hidden=S.live;
  if(!S.live)return;
  if(S.tab !== 'story') stories?.leaveStory();
  if((S.tab==="overview" && in3D) || S.tab==="story"){
    const farm=frame("tfarm","index.html","Live 3D solar farm","#dashCard,#dashView,body.story #ctrl{display:none!important}");
    syncFarmStory(farm);
  }
  try {
    if(planVisible){
      const {mountOverview} = await import('./overview.js');
      if(version !== viewRevision) return;
      plan ??= mountOverview($('planView'), setSelection, explore);
      plan.show(selection);
    }
    if(S.tab==="story"){
      stories ??= await import('./stories.js');
      if(version !== viewRevision) return;
      stories.showStory(S.story);
    }
    if(S.tab==="agents"){
      const [module, run] = await Promise.all([import('./agents.js'), readStory()]);
      if(version !== viewRevision) return;
      agents = module;
      if(run && !storyEnabled){
        agents.enableStoryChat(run);
        storyEnabled=true;
        $("storyNotice").hidden=true;
        $("storyHeading").textContent="Start a story · Current: "+RUN_TITLES[run.story];
      }
      agents.setAgentContext(selection,clock.nowMs());
      agents.mountAgents();
      const button=$("storyButton");
      button.textContent=run ? RUN_TITLES[run.story]+" ▾" : "Choose a story";
      button.onclick=openStoryPicker;
    }
  } catch {
    if(version === viewRevision) $('viewStatus').hidden = false;
    return;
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
  plan?.select(info);
  agents?.setAgentContext(info, clock.nowMs());
}
function tick() {
  const ms = clock.nowMs();
  if (ms == null || Math.floor(ms / 60000) === publishedMinute) return;
  publishedMinute = Math.floor(ms / 60000);
  publish({farmTime:ms});
  agents?.setAgentContext(selection, ms);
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
addEventListener("message",async e=>{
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
  if(e.source === dash && e.data.type==="vsf:explore"){explore()}
  // the dashboard's "Ask about this": open the Agents tab on that agent with the question in the box
  if(e.data.type==="vsf:ask-agent"&&S.live){await go("agents");if(S.tab !== "agents")return;agents?.askAgent(agentKey(selection?.assignee) || e.data.agent || 'pe',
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
  if (S.live && b.id==="playAllStories") stories?.playAllStories(selectStory);
});
$('toPlan').onclick = () => {in3D=false;render();};
$('retryView').onclick = () => location.reload();

function go(tab) {
  if (S.tab === tab) return;
  const leavingStory = S.tab === 'story';
  S.tab = tab;
  const ready = render();
  if (leavingStory) publish({select:selection, silent:true, farmTime:clock.nowMs()});
  return ready;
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
if ((!initialView || initialView === 'agents') && await readStory()) S.tab='agents';
S.live=await checkLive();
if (S.live) {
  clock.start(); setInterval(tick, 300);
  setInterval(() => resolveSelection(selection), 5000);
}
document.body.classList.toggle("live",S.live);
boot.step(.9,S.live?"Waking the agents":"The agents are offline");
await render();
boot.done();
