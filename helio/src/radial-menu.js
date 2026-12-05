import css from './radial-menu.css';
import {point, sectorAt, sectorPath} from './radial-geometry.js';

export const SHORTCUT = 'Tab';
export const SOUND_ENABLED = false;
const paths = {
  overview: 'M3 15l4-9h12l2 9H3zm4-5h13M11 6l-2 9m7-9-1 9m-3 0v4m-4 0h8',
  dashboard: 'M3 20h18M6 16v-5m6 5V4m6 12V8',
  agents: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm-5 8v-2a5 5 0 0 1 10 0v2m2-13a3 3 0 0 1 0 6m1 2a5 5 0 0 1 5 5',
  story: 'M4 5h12a3 3 0 0 1 3 3v12H7a3 3 0 0 1-3-3V5zm0 11h15M8 5v7l2-1.5 2 1.5V5',
  home: 'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0'
};
const icon = (id, attrs = '') => `<svg ${attrs} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[id]}"/></svg>`;

export function menuItems(go, stories) {
  const pages = [
    {id:'overview', label:'Overview', description:'Explore the 3D farm'},
    {id:'dashboard', label:'Dashboard', description:'View plant performance'},
    {id:'agents', label:'Agents', description:'Meet the operations team'},
  ];
  return [...pages.map(page => ({...page, icon:icon(page.id), action:()=>go(page.id)})),
    ...stories.map(story => ({...story, icon:icon('story')}))];
}

export function mountRadialMenu(items, currentId) {
  const style=document.createElement('style'); style.textContent=css; document.head.append(style);
  const button=document.createElement('button');
  button.className='rm-trigger'; button.type='button'; button.setAttribute('aria-label','Open quick menu');
  button.setAttribute('aria-haspopup','dialog');
  button.title='Quick menu ('+SHORTCUT+')';
  button.innerHTML=icon('home')+'<span>Menu</span>';
  const header=document.createElement('header'); header.className='rm-bar';
  const currentView=document.createElement('span'); currentView.id='rm-location';
  header.append(button, currentView);
  const dialog=document.createElement('dialog'); dialog.className='rm-dialog';
  dialog.setAttribute('aria-label','Helio quick menu'); dialog.tabIndex=-1;
  dialog.innerHTML=`<div class="rm-wheel">
    <svg viewBox="-225 -225 450 450" role="group" aria-label="Destinations"></svg>
    <div class="rm-hub" aria-label="Helio">
      <svg viewBox="0 0 60 60" aria-hidden="true"><g stroke="currentColor" stroke-width="4" stroke-linecap="round">
        <path d="M30 5v8M30 47v8M5 30h8M47 30h8M12.3 12.3l5.7 5.7M42 42l5.7 5.7M12.3 47.7l5.7-5.7M42 18l5.7-5.7"/>
      </g><circle cx="30" cy="30" r="11" fill="currentColor"/></svg>
      <b>Helio</b>
    </div></div>`;
  document.body.append(header,dialog);
  const wheel=dialog.firstElementChild, ring=wheel.firstElementChild;
  const n=items.length, step=360/n, half=Math.PI/n;
  const face=sectorPath(98,205,half), lip=sectorPath(196,201,half);
  const ticks=Array.from({length:n*10},(_,i)=>{
    const major=i%5===0;
    return `<path transform="rotate(${i*step/10})" d="M0 -212v${major?-7:-3}" stroke-width="${major?1.8:1}"/>`;
  }).join('');
  let selected=-1, held=null, rotation=0, closing=false, audio, lastFocus;
  function paint() {
    const sectors=items.map((item,i) => {
      const angle=i*step*Math.PI/180, [x,y]=point(150,angle), [dx,dy]=point(3,angle);
      const current=currentId()===item.id;
      return `<g class="rm-segment" role="button" data-index="${i}"
        aria-label="${item.label}${current?', current':''}" aria-current="${current?'page':'false'}"
        aria-description="${item.description}" aria-disabled="${item.available?.() === false}"
        style="--delay:${i*16}ms;--x:${dx}px;--y:${dy}px">
        <title>${item.description}</title><g class="rm-tile"><g transform="rotate(${i*step})">
          <path class="rm-card" d="${face}"/><path class="rm-lip" d="${lip}"/>
          ${current?'<path class="rm-current" d="M-5 -189l5 5 5-5z"/>':''}
        </g><g transform="translate(${x} ${y})">
          ${item.icon.replace('<svg ', '<svg x="-12.5" y="-22" width="25" height="25" ')}
          <text y="23">${item.label}</text>
        </g></g></g>`;
    });
    ring.innerHTML=`<defs>
      <radialGradient id="rm-metal" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="205">
        <stop offset=".47" stop-color="#161e21"/><stop offset=".75" stop-color="#252e30"/><stop offset="1" stop-color="#192023"/>
      </radialGradient>
      <radialGradient id="rm-amber" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="205">
        <stop offset=".48" stop-color="#322c22"/><stop offset=".8" stop-color="#453d2c"/><stop offset="1" stop-color="#614d30"/>
      </radialGradient>
    </defs><g class="rm-bezel" aria-hidden="true"><circle r="210"/><circle r="94"/>${ticks}</g>`+
      sectors.join('')+'<path class="rm-indicator" d="M-5 -92 L0 -97 L5 -92 Z"/>';

  }
  function select(i, silent=false) {
    selected=i;
    const item=items[i], indicator=ring.lastElementChild;
    for(const g of ring.querySelectorAll('.rm-segment')) g.classList.toggle('rm-selected',Number(g.dataset.index)===i);
    indicator.style.opacity=item?'1':'0';
    if (item) {
      rotation+=((i*step-rotation)%360+540)%360-180;
      indicator.style.transform=`rotate(${rotation}deg)`;
    }
    if (!silent && item && audio?.state==='running') {
      const osc=audio.createOscillator(), gain=audio.createGain();
      osc.frequency.value=720; gain.gain.setValueAtTime(.025,audio.currentTime);
      gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.025);
      osc.connect(gain); gain.connect(audio.destination); osc.start(); osc.stop(audio.currentTime+.03);
    }
  }
  function open() {
    if(dialog.open) return;
    if(SOUND_ENABLED && window.AudioContext) {audio??=new AudioContext(); audio.resume().catch(()=>{});}
    lastFocus=document.activeElement;
    paint(); select(-1,true); dialog.showModal(); dialog.focus();
  }
  function close(confirm=false) {
    if(!dialog.open || closing) return;
    const item=confirm?items[selected]:null;
    held=null; closing=true; dialog.classList.add('closing');
    setTimeout(()=>{
      dialog.close(); dialog.classList.remove('closing'); closing=false;
      lastFocus?.focus({preventScroll:true});
      if(item && item.id!==currentId() && item.available?.()!==false) item.action?.();
    },matchMedia('(prefers-reduced-motion: reduce)').matches?0:90);
  }
  function direction(e) {
    const r=wheel.getBoundingClientRect();
    return sectorAt(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2,n,41*r.width/450,selected);
  }
  dialog.onpointermove=e=>{if(!closing){const i=direction(e);if(i!==selected)select(i);}};
  dialog.onclick=e=>{
    if(!e.target.closest('.rm-segment')) {close();return;}
    const i=Number(e.target.closest('.rm-segment').dataset.index);
    select(i,true);
    if(items[i].available?.()!==false) close(true);
  };
  dialog.oncancel=e=>{e.preventDefault();close();};
  function bindKeys(doc) {
    doc.addEventListener('keydown',e=>{
      if(e.isComposing || e.ctrlKey || e.metaKey || e.altKey || e.target?.isContentEditable || e.target?.closest?.('input,textarea,select,dialog:not(.rm-dialog)')) return;
      const key=e.key.toLowerCase();
      if(e.key===SHORTCUT && !e.shiftKey) {
        e.preventDefault(); e.stopImmediatePropagation();
        if(!e.repeat && !closing){open();held=performance.now();}
      } else if(dialog.open && !closing) {
        const next=['arrowright','d','arrowdown','s'].includes(key);
        const prev=['arrowleft','a','arrowup','w'].includes(key);
        if(!next&&!prev&&!['escape','enter'].includes(key))return;
        e.preventDefault(); e.stopImmediatePropagation();
        if(next||prev)select(selected<0?(next?0:n-1):(selected+n+(next?1:-1))%n);
        else if(key==='escape' || items[selected]?.action) close(key==='enter');
      }
    },true);
    doc.addEventListener('keyup',e=>{
      if(e.key!==SHORTCUT || held===null)return;
      e.preventDefault(); e.stopImmediatePropagation();
      const long=performance.now()-held>=200; held=null;
      if(long)close(true);
    },true);
  }
  bindKeys(document);
  addEventListener('blur',()=>{if(dialog.open && held!==null)close();});
  button.onclick=open;
  return bindKeys;
}
