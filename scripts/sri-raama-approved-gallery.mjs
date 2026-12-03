// Production successor to PR #162. Only nine institution-authorized historical panels.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
export const assetCommit='19ba965c113ac63c56d37938fabb5e2b02e978d2';
const assetDir='content/sri-raama/approved-gallery/';
export const prefix='/images/sri-raama/';
export const assets=Object.freeze([
 ['jee-rank','sri-raama-jee-2023-rank-55.webp','JEE 2023 — reported All India Rank 55','2023 brochure · historical rank',2560,1440],
 ['eapcet-rank','sri-raama-eapcet-state-rank-174.webp','EAPCET — reported State Rank 174','Photographed brochure · year and state not confirmed',2560,1440],
 ['engineering24','sri-raama-iit-engineering-achievers-2024.webp','Engineering destinations — 2024','2025 brochure · 2024 panel',3840,2160],
 ['neet24','sri-raama-neet-achievers-2024.webp','NEET and medical-related achievers — 2024','2025 brochure · 2024 panel',3840,2160],
 ['ipe25','sri-raama-ipe-2025-achievers.webp','Intermediate academic achievements — 2025','Photographed IPE 2025 panel · senior totals require confirmation',3840,2160],
 ['ipe24','sri-raama-ipe-2024-achievers.webp','Intermediate academic achievements — 2024','2025 brochure · 2024 panel',3840,2160],
 ['engineering23','sri-raama-jee-engineering-achievers-2023-brochure.webp','Engineering destinations — 2023 brochure','Historical brochure · not a separate verified annual cohort',3840,2160],
 ['neet23','sri-raama-neet-achievers-2023-brochure.webp','NEET and medical-related achievers — 2023 brochure','Historical brochure · examination year not separately confirmed',3840,2160],
 ['eapcet-panel','sri-raama-eapcet-extended-gallery.webp','EAPCET achievers — additional brochure panel','Photographed brochure · some labels unclear; year/state not confirmed',3840,2160],
].map(([id,file,title,note,width,height])=>Object.freeze({id,file,title,note,width,height})));
// R06: keep institution-approved originals and their provenance, but exclude unresolved panels from visitor galleries pending confirmation.
const withheld=new Set(['eapcet-rank','ipe25','eapcet-panel']);
const canonical='/sri-rama/achievements/';
const map=Object.freeze({
 '/sri-rama/':{title:'Student results and destinations',kind:'carousel',ids:['jee-rank','engineering24','ipe24']},
 [canonical]:{title:'Explore the historical achievement galleries',kind:'sheet',ids:assets.filter(x=>!withheld.has(x.id)).map(x=>x.id)},
 '/sri-rama/programmes/jee/':{title:'Historical engineering achievements',kind:'carousel',ids:['jee-rank','engineering24','engineering23']},
 '/sri-rama/programmes/neet/':{title:'Historical medical-related achievements',kind:'carousel',ids:['neet24','neet23']},
});
export const routes=Object.freeze(Object.keys(map));
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const shortTitles={'jee-rank':'JEE · All India Rank 55','eapcet-rank':'EAPCET · State Rank 174',engineering24:'Engineering · 2024',neet24:'Medical-related · 2024',ipe25:'Intermediate · 2025',ipe24:'Intermediate · 2024',engineering23:'Engineering · 2023 brochure',neet23:'Medical-related · 2023 brochure','eapcet-panel':'EAPCET · Brochure gallery'};
const storyCopy={
 '/sri-rama/':['A record of ambition.','Explore selected ranks and academic results from Sri Raama’s historical brochures.'],
 '/sri-rama/programmes/jee/':['Engineering journeys.','Explore reported ranks and higher-education destinations.'],
 '/sri-rama/programmes/neet/':['The next chapter in medicine.','Explore medical and related college destinations from the institutional brochures.'],
 [canonical]:['Milestones worth exploring.','Explore selected entrance examination ranks and historical academic results.']
};
function photo(a){return '<a class="srvg-image" href="'+prefix+a.file+'" target="_blank" rel="noopener" data-image-id="'+a.id+'" aria-label="Enlarge '+esc(a.title)+'"><img src="'+prefix+a.file+'" alt="'+esc(a.title+' — historical brochure panel')+'" width="'+a.width+'" height="'+a.height+'" loading="lazy" decoding="async"><span class="srvg-expand" aria-hidden="true">↗</span></a>'}
function controls(){return '<div class="srvg-controls" hidden><button type="button" data-prev aria-label="Previous achievement">←</button><button type="button" data-pause aria-label="Pause animation">Pause</button><button type="button" data-next aria-label="Next achievement">→</button></div>'}
function stage(cards,path){
 const items=cards.map((a,i)=>'<article class="srvg-story" data-gallery-card data-index="'+i+'">'+photo(a)+'<div class="srvg-story-label"><h3>'+esc(a.title)+'</h3><p>'+esc(a.note)+'</p></div></article>').join('');
 const nav=cards.map((a,i)=>'<button type="button" data-slide="'+i+'" aria-label="Show '+esc(a.title)+'"><span>'+String(i+1).padStart(2,'0')+'</span>'+esc(shortTitles[a.id])+'</button>').join('');
 return '<div class="srvg-stage" data-stage><div class="srvg-editorial"><p class="srvg-kicker">SELECTED ACHIEVEMENTS</p><h3>'+esc(storyCopy[path][0])+'</h3><p>'+esc(storyCopy[path][1])+'</p><div class="srvg-story-nav" hidden>'+nav+'</div>'+controls()+'<div class="srvg-progress" aria-hidden="true"><i></i></div></div><div class="srvg-stage-media">'+items+'</div></div>';
}
function rail(cards,label,reverse=false){
 const items=cards.map(a=>'<article class="srvg-tile" data-gallery-card>'+photo(a)+'<div class="srvg-tile-label"><h3>'+esc(shortTitles[a.id])+'</h3><p>'+esc(a.note)+'</p></div></article>').join('');
 return '<div class="srvg-lane" data-rail data-reverse="'+reverse+'"><div class="srvg-lane-head"><h3>'+esc(label)+'</h3>'+controls()+'</div><div class="srvg-window" tabindex="0" role="region" aria-label="'+esc(label)+'"><div class="srvg-belt"><div class="srvg-cycle">'+items+'</div></div></div></div>';
}
export function gallery(path){
 const entry=Object.hasOwn(map,path)?map[path]:null;if(!entry)return '';
 const cards=entry.ids.map(id=>assets.find(a=>a.id===id));
 const content=path===canonical?stage(cards.slice(0,2),path)+rail(cards.slice(2),'Academic results & college destinations',true):stage(cards,path);
 return '<section class="srvg" id="visual-achievements" aria-labelledby="srvg-heading"><header class="srvg-header"><div><p class="srvg-kicker">SRI RAAMA / ACADEMIC LEGACY</p><h2 id="srvg-heading">'+esc(entry.title)+'</h2></div>'+(path===canonical?'':'<a class="srvg-all" href="'+canonical+'">Explore all achievements ↗</a>')+'</header>'+content+'<p class="srvg-intro">Historical institutional brochure material; not Tiny Steps Academy course outcomes or guarantees. Published with institutional permission. Select a panel to enlarge.</p><dialog class="srvg-dialog" aria-label="Achievement image viewer"><div class="srvg-dialog-head"><p data-dialog-title></p><a data-original href="'+prefix+cards[0].file+'" target="_blank" rel="noopener">Open original ↗</a><button type="button" data-close aria-label="Close full image">Close ×</button></div><div class="srvg-dialog-body"><img data-full alt=""></div></dialog></section>';
}
export function enrich(path,html){
 const fragment=gallery(path);if(!fragment)return html;
 assert.equal(html.split('</main>').length,2,'Expected one main element: '+path);
 assert.ok(!html.includes('id="visual-achievements"'));assert.ok(html.includes('</head>'));
 const withAssets=html.replace('</head>','<link rel="stylesheet" href="'+prefix+'gallery.css"><script defer src="'+prefix+'gallery.js" integrity="'+integrity+'"></script></head>');
 // Keep the institutional homepage gallery alongside the verified score cards.
 // Legacy preview fixtures without the consolidated section retain their existing layout.
 if(path==='/sri-rama/'&&withAssets.includes('<div id="achievements"><section class="content-section" id="academic-insights">')){
  const marker=/<div id="achievements"><section class="content-section" id="academic-insights">[\s\S]*?<\/section><\/div>/g;
  assert.equal([...withAssets.matchAll(marker)].length,1);
  return withAssets.replace(marker,block=>block.slice(0,-6)+fragment+'</div>');
 }
 return withAssets.replace('</main>','<div class="wrap content">'+fragment+'</div></main>');
}
export const css=`
.srvg{margin:clamp(30px,5vw,64px) auto;min-width:0;max-width:100%;color:#172238;box-sizing:border-box}
.srvg-header{display:flex;align-items:end;justify-content:space-between;flex-wrap:wrap;gap:16px;margin-bottom:20px}.srvg h2{font-size:clamp(1.45rem,2.6vw,2.1rem);line-height:1.15;margin:5px 0 0;letter-spacing:-.035em}.srvg-kicker{font-size:.67rem;letter-spacing:.16em;font-weight:800;margin:0;color:#842032}.srvg-all{color:#842032;font-size:.85rem;font-weight:750}.srvg-intro{font-size:.75rem;color:#526071;margin:12px 0 0;line-height:1.5}
.srvg-stage{display:grid;grid-template-columns:minmax(220px,1fr) minmax(0,1.32fr);align-items:center;gap:clamp(18px,4vw,48px);background:radial-gradient(ellipse at 85% 10%,#324158 0,transparent 48%),#14243a;border:1px solid #24364c;border-radius:24px;padding:clamp(20px,3.5vw,48px);color:#fff;overflow:hidden;min-width:0}
.srvg-editorial{min-width:0}.srvg-editorial .srvg-kicker{color:#e3c9a1}.srvg-editorial>h3{font-size:clamp(1.65rem,3.1vw,3rem);line-height:1.05;letter-spacing:-.045em;color:white;margin:12px 0}.srvg-editorial>p:not(.srvg-kicker){color:#d2d9e2;font-size:.9rem;line-height:1.6;margin:0 0 16px}
.srvg-story-nav{display:grid;gap:3px;margin:16px 0}.srvg-story-nav[hidden],.srvg-controls[hidden]{display:none}.srvg-story-nav button{display:flex;align-items:center;gap:10px;text-align:left;color:#d2d9e2;border:0;border-left:2px solid #617087;background:transparent;font:inherit;font-size:.8rem;padding:9px 12px;cursor:pointer;min-height:44px}.srvg-story-nav button span{font-size:.69rem;color:#e3c9a1;font-variant-numeric:tabular-nums}.srvg-story-nav button[aria-current=true]{border-color:#e3c9a1;color:white;background:#ffffff0b}
.srvg-stage-media{min-width:0;width:100%;max-width:640px;justify-self:center;display:grid;gap:12px;touch-action:pan-y}.srvg-story{min-width:0;background:#fff;color:#172238;border-radius:13px;overflow:hidden;box-shadow:0 16px 36px #0003}.srvg-stage[data-enhanced] .srvg-stage-media{grid-template-columns:minmax(0,1fr);grid-template-rows:1fr}.srvg-stage[data-enhanced] .srvg-story{grid-area:1/1;visibility:hidden;opacity:0;pointer-events:none}.srvg-stage[data-enhanced] .srvg-story[data-active]{visibility:visible;opacity:1;pointer-events:auto;z-index:1}.srvg-story-label{padding:10px 14px 12px}.srvg-story-label h3,.srvg-tile-label h3{font-size:.88rem;line-height:1.3;margin:0 0 3px;color:#172238}.srvg-story-label p,.srvg-tile-label p{font-size:.7rem;line-height:1.4;color:#526071;margin:0;overflow-wrap:anywhere}
.srvg-image{position:relative;display:block;overflow:hidden;background:#f5f6f7;min-width:0}.srvg-image img{display:block;width:100%;height:auto;aspect-ratio:16/9;object-fit:contain}.srvg-expand{position:absolute;bottom:8px;right:8px;display:grid;place-items:center;width:32px;height:32px;background:#fff;color:#842032;border:1px solid #dce0e5;border-radius:50%;font-weight:800}
.srvg-controls{display:flex;gap:6px;align-items:center}.srvg-controls button,.srvg-dialog button{font:inherit;font-size:.76rem;min-width:44px;min-height:44px;border:1px solid #d0d5dc;border-radius:999px;background:white;color:#172238;cursor:pointer;padding:6px 12px}.srvg-stage .srvg-controls button{color:#fff;background:#ffffff0a;border-color:#ffffff44}.srvg-controls button:disabled{opacity:.6;cursor:default}.srvg-progress{height:2px;background:#ffffff25;margin-top:12px;overflow:hidden}.srvg-progress i{display:block;height:100%;background:#e3c9a1;transform-origin:left;transform:scaleX(0)}
.srvg-lane{margin-top:30px;min-width:0}.srvg-lane-head{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:12px}.srvg-lane-head h3{font-size:1rem;margin:0}.srvg-window{overflow-x:auto;min-width:0;max-width:100%;overscroll-behavior-inline:contain}.srvg-belt,.srvg-cycle{display:flex;gap:14px;width:max-content;align-items:stretch}.srvg-belt{padding:4px 0 12px}.srvg-cycle{flex-shrink:0;padding-right:14px;gap:14px}.srvg-belt{gap:0}.srvg-tile{flex:0 0 clamp(240px,29vw,345px);width:clamp(240px,29vw,345px);background:white;border-radius:12px;border:1px solid #e0e3e6;overflow:hidden;box-sizing:border-box;box-shadow:0 5px 16px #1722380c}.srvg-tile-label{padding:10px 12px}
.srvg-lane[data-enhanced] .srvg-window{overflow:hidden;touch-action:pan-y}.srvg-lane[data-enhanced] .srvg-belt{will-change:transform}.srvg-lane[data-enhanced] .srvg-window:focus-within{overflow-x:auto}.srvg a:focus-visible,.srvg button:focus-visible,.srvg-window:focus-visible{outline:3px solid #c69b58;outline-offset:-3px}
.srvg-dialog{max-width:min(96vw,1400px);max-height:94vh;width:fit-content;padding:12px;border:0;border-radius:14px;color:#172238;background:white;box-sizing:border-box}.srvg-dialog::backdrop{background:#111d30d9}.srvg-dialog-head{display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:0 4px 10px}.srvg-dialog-head p{flex:1;min-width:140px;font-weight:700;margin:0;font-size:.9rem}.srvg-dialog-head a{font-size:.8rem}.srvg-dialog-body{max-height:76vh;overflow:auto;overscroll-behavior:contain}.srvg-dialog-body img{display:block;max-width:none;height:auto;width:min(1400px,140vw);min-width:min(1100px,85vw)}
@media(max-width:700px){.srvg-stage{grid-template-columns:minmax(0,1fr);padding:16px;gap:18px;border-radius:16px}.srvg-stage-media{grid-row:1}.srvg-editorial>h3{font-size:1.5rem}.srvg-story-nav{display:flex;flex-wrap:wrap;margin:8px 0}.srvg-story-nav button{font-size:.7rem;flex:1;min-width:90px;padding:5px 8px}.srvg-tile{flex-basis:min(76vw,300px);width:min(76vw,300px)}.srvg-dialog{width:96vw}.srvg-dialog-body img{width:1100px}}
@media(prefers-reduced-motion:reduce){.srvg-lane[data-enhanced] .srvg-window{overflow-x:auto;touch-action:auto}.srvg-belt{transform:none!important}}
`;
export const client=`
(()=>{'use strict';
const root=document.querySelector('.srvg');if(!root)return;
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const dialog=root.querySelector('.srvg-dialog');let returnFocus=null;
if(dialog&&typeof dialog.showModal==='function'){
 root.addEventListener('click',e=>{
  const link=e.target.closest('.srvg-image');if(!link||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0)return;
  e.preventDefault();returnFocus=link.closest('[data-clone]')?root.querySelector('.srvg-cycle:not([data-clone]) [data-image-id="'+link.dataset.imageId+'"]'):link;
  const image=dialog.querySelector('[data-full]'),original=dialog.querySelector('[data-original]');
  image.src=link.href;image.alt=link.querySelector('img').alt;original.href=link.href;
  dialog.querySelector('[data-dialog-title]').textContent=image.alt;dialog.showModal();root.dispatchEvent(new Event('srvg-visibility'));
 });
 dialog.querySelector('[data-close]').addEventListener('click',()=>dialog.close());
 dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
 dialog.addEventListener('close',()=>{dialog.querySelector('[data-full]').removeAttribute('src');returnFocus?.focus({preventScroll:true});returnFocus=null;root.dispatchEvent(new Event('srvg-visibility'))});
}
function visibility(el,update){
 let visible=false,hover=false,focus=false,held=false,userPaused=false;
 const pause=el.querySelector('[data-pause]'),controls=el.querySelector('.srvg-controls');controls.hidden=false;
 const can=()=>visible&&!hover&&!focus&&!held&&!userPaused&&!motion.matches&&!document.hidden&&!dialog?.open;
 const sync=()=>{pause.disabled=motion.matches;pause.textContent=motion.matches?'Motion off':userPaused?'Play':'Pause';pause.setAttribute('aria-label',motion.matches?'Reduced motion enabled':userPaused?'Resume animation':'Pause animation');update(can())};
 pause.addEventListener('click',()=>{userPaused=!userPaused;sync()});
 el.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hover=true;sync()}});el.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'){hover=false;sync()}});
 el.addEventListener('focusin',()=>{focus=true;sync()});el.addEventListener('focusout',()=>queueMicrotask(()=>{focus=el.contains(document.activeElement);sync()}));
 el.addEventListener('pointerdown',()=>{held=true;sync()});window.addEventListener('pointerup',()=>{held=false;sync()});window.addEventListener('pointercancel',()=>{held=false;sync()});
 document.addEventListener('visibilitychange',sync);motion.addEventListener('change',sync);root.addEventListener('srvg-visibility',sync);
 new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync()},{threshold:.2}).observe(el);
 return {can,sync};
}
root.querySelectorAll('[data-stage]').forEach(stage=>{
 const cards=[...stage.querySelectorAll('[data-gallery-card]')],buttons=[...stage.querySelectorAll('[data-slide]')],bar=stage.querySelector('.srvg-progress i');
 if(!cards.length)return;
 let index=0,timer=0,progress=null,transition=null,playing=false;
 stage.dataset.enhanced='true';stage.querySelector('.srvg-story-nav').hidden=false;
 function stop(){clearTimeout(timer);progress?.cancel();progress=null}
 function schedule(can){playing=can;stop();if(!can)return;cards[(index+1)%cards.length].querySelector('img').loading='eager';progress=bar.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:5200,fill:'forwards'});timer=setTimeout(()=>show(index+1),5200)}
 function show(next,initial=false){
  index=(next+cards.length)%cards.length;transition?.cancel();
  cards.forEach((card,i)=>{card.toggleAttribute('data-active',i===index);card.inert=i!==index;card.setAttribute('aria-hidden',String(i!==index));buttons[i].toggleAttribute('data-selected',i===index);if(i===index)buttons[i].setAttribute('aria-current','true');else buttons[i].removeAttribute('aria-current')});
  if(!initial&&!motion.matches)transition=cards[index].animate([{opacity:0,transform:'translateY(9px) scale(.985)'},{opacity:1,transform:'translateY(0) scale(1)'}],{duration:600,easing:'cubic-bezier(.22,1,.36,1)'});
  schedule(playing);
 }
 buttons.forEach((b,i)=>b.addEventListener('click',()=>show(i)));
 stage.querySelector('[data-prev]').addEventListener('click',()=>show(index-1));stage.querySelector('[data-next]').addEventListener('click',()=>show(index+1));
 const media=stage.querySelector('.srvg-stage-media');let swipe=null,blockClick=false;
 media.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')swipe={x:e.clientX,y:e.clientY,id:e.pointerId}});
 media.addEventListener('pointerup',e=>{if(!swipe||swipe.id!==e.pointerId)return;const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;swipe=null;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.3){blockClick=true;show(index+(dx<0?1:-1));setTimeout(()=>{blockClick=false},150)}});
 media.addEventListener('pointercancel',()=>{swipe=null});
 media.addEventListener('click',e=>{if(blockClick){e.preventDefault();e.stopPropagation()}},true);
 show(0,true);visibility(stage,schedule);
});
root.querySelectorAll('[data-rail]').forEach(lane=>{
 const win=lane.querySelector('.srvg-window'),belt=lane.querySelector('.srvg-belt'),cycle=lane.querySelector('.srvg-cycle'),cards=[...cycle.children];
 if(!cards.length)return;
 let animation=null,duration=0,distance=0,playing=false,drag=null,skipClick=false;
 const reverse=lane.dataset.reverse==='true',mod=(n,m)=>((n%m)+m)%m;
 const apply=can=>{playing=can;if(!animation)return;if(can)animation.play();else animation.pause()};
 const setup=()=>{
  const phase=animation&&duration?mod(Number(animation.currentTime)||0,duration)/duration:0;
  animation?.cancel();animation=null;belt.querySelectorAll('[data-clone]').forEach(c=>c.remove());
  delete lane.dataset.enhanced;
  if(motion.matches){win.scrollLeft=0;return}
  distance=cycle.getBoundingClientRect().width;if(!distance)return;
  for(let i=0;i<Math.ceil(win.clientWidth/distance)+1;i++){
   const clone=cycle.cloneNode(true);clone.dataset.clone='true';clone.setAttribute('aria-hidden','true');clone.querySelectorAll('a').forEach(a=>a.tabIndex=-1);belt.append(clone);
  }
  lane.dataset.enhanced='true';duration=distance/26*1000;
  win.scrollLeft=0;
  animation=belt.animate(reverse?[{transform:'translateX(-'+distance+'px)'},{transform:'translateX(0)'}]:[{transform:'translateX(0)'},{transform:'translateX(-'+distance+'px)'}],{duration,iterations:Infinity,easing:'linear'});
  animation.pause();animation.currentTime=phase*duration;apply(playing);
 };
 const step=dir=>{if(animation){animation.currentTime=mod((Number(animation.currentTime)||0)+dir*(reverse?-1:1)*duration/cards.length,duration)}else win.scrollBy({left:dir*(cards[0].offsetWidth+14),behavior:motion.matches?'instant':'smooth'})};
 lane.querySelector('[data-prev]').addEventListener('click',()=>step(-1));lane.querySelector('[data-next]').addEventListener('click',()=>step(1));
 win.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}});
 win.addEventListener('pointerdown',e=>{if(!animation||e.button!==0)return;drag={x:e.clientX,time:Number(animation.currentTime)||0,id:e.pointerId}});
 win.addEventListener('pointermove',e=>{if(!drag||!animation)return;const delta=e.clientX-drag.x;if(Math.abs(delta)>6){skipClick=true;win.setPointerCapture(drag.id);animation.currentTime=mod(drag.time-delta*(reverse?-1:1)*duration/distance,duration)}});
 for(const event of ['pointerup','pointercancel'])win.addEventListener(event,()=>{drag=null;if(skipClick)setTimeout(()=>{skipClick=false},100)});
 win.addEventListener('click',e=>{if(skipClick){e.preventDefault();e.stopPropagation()}},true);
 // Keyboard focus must land on the original visible item, not a duplicate.
 cycle.addEventListener('focusin',e=>{if(!animation)return;const card=e.target.closest('[data-gallery-card]');if(!card)return;const x=card.getBoundingClientRect().left-cycle.getBoundingClientRect().left;animation.currentTime=reverse?Math.min(duration-1,Math.max(0,(distance-x)/distance*duration)):Math.max(0,x/distance*duration);win.scrollLeft=0});
 new ResizeObserver(setup).observe(win);motion.addEventListener('change',setup);
 visibility(lane,apply);setup();
});
})();
`;

export const integrity='sha256-'+createHash('sha256').update(client).digest('base64');
export const approvedBlobs=Object.freeze({
  "sri-raama-eapcet-extended-gallery.webp": "53a0ee0a96a100ec6c185731c42394968e1d0b6e",
  "sri-raama-eapcet-state-rank-174.webp": "d06dab6a854eb7128bf773cd20d282dcfa7f91a5",
  "sri-raama-iit-engineering-achievers-2024.webp": "f01a771b21113d0b5e51cfeabd49f53d28422d4f",
  "sri-raama-ipe-2024-achievers.webp": "93999cf63250980ee290547fc6d70fb29f488fa6",
  "sri-raama-ipe-2025-achievers.webp": "0578f5fbfc1d9de2dd248439dfacf3cef62ab0e7",
  "sri-raama-jee-2023-rank-55.webp": "81aded74adad539384af726a7f1cce330824b01d",
  "sri-raama-jee-engineering-achievers-2023-brochure.webp": "59069330e7039d236f387ff1c0a17feee580b8bc",
  "sri-raama-neet-achievers-2023-brochure.webp": "240ca9beb2baa331f6f68b10030f9f62f15a9d07",
  "sri-raama-neet-achievers-2024.webp": "7c3558fee7a3d9795352f6923e4d467677feab65"
});
export function writeApprovedGallery(root,out){const dest=resolve(out,'.'+prefix);mkdirSync(dest,{recursive:true});for(const a of assets){const bytes=readFileSync(resolve(root,assetDir,a.file));assert.equal(bytes.toString('ascii',0,4),'RIFF');assert.equal(bytes.toString('ascii',8,12),'WEBP');assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),approvedBlobs[a.file],a.file+' approved blob mismatch');writeFileSync(resolve(dest,a.file),bytes,{flag:'wx'});}writeFileSync(resolve(dest,'gallery.css'),css,{flag:'wx'});writeFileSync(resolve(dest,'gallery.js'),client,{flag:'wx'});return [...assets.map(a=>prefix.slice(1)+a.file),prefix.slice(1)+'gallery.css',prefix.slice(1)+'gallery.js'];}

export const compactHomepageIds=Object.freeze(['jee-rank','engineering24','neet24','ipe24','engineering23','neet23']);
export function compactHomepageGallery(){
 const cards=compactHomepageIds.map(id=>{assert.ok(!withheld.has(id));return assets.find(a=>a.id===id)});
 return '<div class="srvg srvg-compact" id="visual-achievements" aria-label="Selected historical student achievements">'+rail(cards,'IIT-JEE · NEET · Intermediate',false)+'<div class="srvg-compact-footer"><p class="srvg-intro">Historical institutional results and brochure panels. Select any image to view the original. Past results do not guarantee future outcomes.</p><a class="srvg-all" href="'+canonical+'">Explore all achievements →</a></div></div>';
}

export function compactPublicHomepage(html){
 const marker=/<section class="srvg" id="visual-achievements"[\s\S]*?<\/section>/;
 assert.match(html,marker);
 return html.replace(marker,original=>{
  const dialog=original.match(/<dialog class="srvg-dialog"[\s\S]*?<\/dialog>/)?.[0];
  assert.ok(dialog,'Gallery viewer missing');
  return compactHomepageGallery().replace(/<\/div>$/,()=>dialog+'</div>');
 });
}
