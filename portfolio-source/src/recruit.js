import {games, films, demos, startMedia, releaseMedia, prepareVideoPlayer} from './portfolio.js';

// Keep previously shared links to spatial chapters on the retained exhibition.
const legacyChapters=new Set(['intro','spatial-gallery','machine','lab','confluence']);
const legacyScenes=new Set(['emblem','intro','gallery','machine','lab']);
function routeLegacy(){
  if(legacyChapters.has(location.hash.slice(1))||legacyScenes.has(new URLSearchParams(location.search).get('scene'))){
    location.replace('./exhibition.html'+location.search+location.hash);
  }
}
routeLegacy();window.addEventListener('hashchange',routeLegacy);

const dialog=document.querySelector('#video-dialog');
const slot=document.querySelector('#player-slot');
const title=document.querySelector('#video-dialog-title');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let opener=null, savedScroll=0, warmTimer=0;

// The initial image is a render of this same scene. It stays available when
// WebGL is off, the user prefers a still page or the network is constrained.
const portal=document.querySelector('.exhibition-invite');
let portalVisible=false,portalRequested=false;
async function startPortal(){
  if(!portalVisible||portalRequested||reduce.matches||dialog.open||document.hidden)return;
  portalRequested=true;
  entryObserver.disconnect();
  dialog.removeEventListener('close',startPortal);
  document.removeEventListener('visibilitychange',startPortal);
  reduce.removeEventListener('change',startPortal);
  try{
    const {mountPortal}=await import('./portal.js');
    mountPortal(portal);
  }catch{
    portal.classList.remove('portal-ready');
  }
}
let entryObserver;
if(!navigator.connection?.saveData && !/2g/.test(navigator.connection?.effectiveType||'') && window.WebGL2RenderingContext &&
   'IntersectionObserver' in window && 'ResizeObserver' in window){
  entryObserver=new IntersectionObserver(([entry])=>{
    portalVisible=entry.isIntersecting;
    if(portalVisible)requestAnimationFrame(startPortal);
  });
  entryObserver.observe(portal);
  reduce.addEventListener('change',startPortal);
  dialog.addEventListener('close',startPortal);
  document.addEventListener('visibilitychange',startPortal);
}

function setPreview(id,focus=false){
  const tabs=[...document.querySelectorAll('[data-preview]')];
  for(const tab of tabs){
    const selected=tab.dataset.preview===id;
    tab.setAttribute('aria-selected',String(selected));tab.tabIndex=selected?0:-1;
    const panel=document.getElementById(tab.getAttribute('aria-controls'));
    panel.hidden=!selected;
    if(selected&&focus)tab.focus();
  }
}
const previewTabs=[...document.querySelectorAll('[data-preview]')];
document.querySelector('.preview-tabs').hidden=false;
setPreview(location.hash==='#echo-project'?'echo':'ash');
window.addEventListener('hashchange',()=>{
  const match=location.hash.match(/^#(ash|echo)-project$/);
  if(match)setPreview(match[1]);
});
previewTabs.forEach((tab,i)=>{
  tab.addEventListener('click',()=>setPreview(tab.dataset.preview));
  tab.addEventListener('keydown',event=>{
    let index=i;
    if(event.key==='ArrowRight')index=(i+1)%previewTabs.length;
    else if(event.key==='ArrowLeft')index=(i+previewTabs.length-1)%previewTabs.length;
    else if(event.key==='Home')index=0;
    else if(event.key==='End')index=previewTabs.length-1;
    else return;
    event.preventDefault();setPreview(previewTabs[index].dataset.preview,true);
  });
});

function playWork(button){
  const id=button.dataset.film||button.dataset.play;
  const item=demos[id]||films[id]||games[id];
  if(!item||dialog.open)return;
  clearTimeout(warmTimer);
  opener=button;savedScroll=window.scrollY;
  title.textContent=demos[id]?'京东方精电实习 · '+item.duration:
    films[id]?(item.group==='ae'?'AE 动态影像':'AIGC 视觉')+' · '+item.duration:item.title+' · '+item.subtitle;
  dialog.showModal();document.documentElement.classList.add('dialog-open');
  startMedia(demos[id]?'demo':films[id]?'film':'game',id,slot);
  if(id==='ash'||id==='echo')slot.querySelector('video').poster='./art/recruit/'+id+'-960.webp';
}
document.addEventListener('click',event=>{
  const play=event.target.closest('[data-play],[data-film]');
  if(play){playWork(play);return;}
  const jump=event.target.closest('[data-open-case]');
  if(jump){const target=document.getElementById(jump.dataset.openCase);if(target)target.open=true;}
});
document.querySelector('.dialog-close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',event=>{
  if(event.target!==dialog)return;
  const box=dialog.getBoundingClientRect();
  if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)dialog.close();
});
dialog.addEventListener('close',()=>{
  releaseMedia(slot);slot.replaceChildren();
  document.querySelector('#detail-content').classList.remove('is-playing');
  document.documentElement.classList.remove('dialog-open');
  window.scrollTo({top:savedScroll,behavior:'instant'});opener?.focus({preventScroll:true});
});
// Intent warms the existing player; merely browsing requests no video fragments.
for(const type of ['pointerover','focusin','pointerdown'])document.addEventListener(type,event=>{
  const button=event.target.closest('[data-play],[data-film]');if(!button||dialog.open)return;
  clearTimeout(warmTimer);
  if(type==='pointerover'&&event.pointerType==='touch')return;
  warmTimer=setTimeout(()=>prepareVideoPlayer(button.dataset.film||button.dataset.play).catch(()=>{}),type==='pointerover'?140:0);
});
document.addEventListener('pointerout',event=>{
  const button=event.target.closest('[data-play],[data-film]');
  if(button&&!button.contains(event.relatedTarget))clearTimeout(warmTimer);
});
window.addEventListener('pagehide',()=>{clearTimeout(warmTimer);releaseMedia(slot);});

function openHashCase(){
  const hash=location.hash.slice(1);
  if(hash==='ash-case'||hash==='echo-case')document.getElementById(hash).open=true;
}
openHashCase();window.addEventListener('hashchange',openHashCase);

// All reading content is present before JavaScript. Enhance entrances only when
// motion is welcome; keep the final state if a browser lacks the observer API.
if(!reduce.matches&&'IntersectionObserver' in window){
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries)if(entry.isIntersecting){entry.target.classList.add('enter');observer.unobserve(entry.target);}
  },{threshold:.08});
  document.querySelectorAll('main section h2,.case-study,.archive-grid article,.internship,.film-pair article').forEach(element=>observer.observe(element));
}
