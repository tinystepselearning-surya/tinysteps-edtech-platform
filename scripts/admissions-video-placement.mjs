import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
export const placementAsset='/assets/admissions-video-placement.js';
export const placementStyle='/assets/admissions-video-placement.css';
export const placementClient=String.raw`
(()=>{
 'use strict';
 const allowed=/^[A-Za-z0-9_-]{11}$/;
 const root='/videos/sri-raama/';
 function card(r){
  if(!r||!allowed.test(r.id)||typeof r.title!=='string'||typeof r.summary!=='string'||typeof r.category!=='string'||!Number.isInteger(r.durationSeconds)||r.durationSeconds<1)return null;
  const a=document.createElement('a');a.className='sr-video-card';a.href=root+r.id+'/';
  const visual=document.createElement('div');visual.className='sr-video-thumbnail';
  const image=document.createElement('img');image.src='https://i.ytimg.com/vi/'+r.id+'/hqdefault.jpg';image.alt='';image.width=480;image.height=360;image.loading='lazy';image.decoding='async';image.addEventListener('error',()=>{image.hidden=true});
  const play=document.createElement('span');play.className='sr-video-play';play.textContent='▶';play.setAttribute('aria-hidden','true');
  const duration=document.createElement('span');duration.className='sr-video-duration';duration.textContent=Math.floor(r.durationSeconds/60)+':'+String(r.durationSeconds%60).padStart(2,'0');
  visual.append(image,play,duration);
  const label=document.createElement('p');label.className='sr-video-label';label.textContent=(r.featured?'Featured · ':'')+r.category;
  const h=document.createElement('h3');h.textContent=r.title;
  const description=document.createElement('p');description.className='sr-video-summary';description.textContent=r.summary;
  a.append(visual,label,h,description);return a;
 }
 function enhance(section,rail){
  const controls=section.querySelector('.sr-video-controls'),prev=controls.querySelector('[data-video-prev]'),next=controls.querySelector('[data-video-next]'),pause=controls.querySelector('[data-video-pause]');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let visible=false,hover=false,focused=false,pressed=false,paused=false,timer=0;
  const overflow=()=>rail.scrollWidth-rail.clientWidth>2;
  const points=()=>[...new Set([...rail.children].map(c=>Math.round(Math.min(rail.scrollWidth-rail.clientWidth,c.offsetLeft-rail.children[0].offsetLeft))))];
  function step(dir){
   if(!overflow())return;
   const stops=points(),i=stops.reduce((best,p,n)=>Math.abs(p-rail.scrollLeft)<Math.abs(stops[best]-rail.scrollLeft)?n:best,0);
   const next=(i+dir+stops.length)%stops.length;
   rail.scrollTo({left:stops[next],behavior:motion.matches?'instant':'smooth'});
  }
  function schedule(){
   clearTimeout(timer);controls.hidden=!overflow();pause.hidden=motion.matches;pause.textContent=paused?'Play':'Pause';pause.setAttribute('aria-label',paused?'Resume automatic video carousel':'Pause automatic video carousel');
   if(!overflow()||!visible||hover||focused||pressed||paused||motion.matches||document.hidden)return;
   timer=setTimeout(()=>{step(1);schedule()},5000);
  }
  const halt=()=>rail.scrollTo({left:rail.scrollLeft,behavior:'instant'});
  prev.addEventListener('click',()=>{step(-1);schedule()});next.addEventListener('click',()=>{step(1);schedule()});
  pause.addEventListener('click',()=>{paused=!paused;if(paused)halt();schedule()});
  const shell=rail.parentElement;
  shell.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hover=true;halt();schedule()}});
  shell.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'){hover=false;schedule()}});
  shell.addEventListener('focusin',()=>{focused=true;halt();schedule()});
  shell.addEventListener('focusout',()=>queueMicrotask(()=>{focused=shell.contains(document.activeElement);schedule()}));
  rail.addEventListener('pointerdown',()=>{pressed=true;halt();schedule()});
  for(const e of ['pointerup','pointercancel'])window.addEventListener(e,()=>{pressed=false;schedule()});
  rail.addEventListener('keydown',e=>{if(e.target===rail&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){e.preventDefault();step(e.key==='ArrowRight'?1:-1);schedule()}});
  rail.addEventListener('wheel',()=>schedule(),{passive:true});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)halt();schedule()});
  motion.addEventListener('change',()=>{if(motion.matches)halt();schedule()});
  const measure=()=>{const r=rail.getBoundingClientRect();visible=r.top<innerHeight&&r.bottom>0;schedule()};
  if('IntersectionObserver'in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(!visible)halt();schedule()},{threshold:.2}).observe(rail);
  else window.addEventListener('scroll',measure,{passive:true});
  if('ResizeObserver'in window)new ResizeObserver(schedule).observe(rail);else window.addEventListener('resize',schedule);
  measure();
 }
 async function load(section){
  const rail=section.querySelector('.sr-video-placement-rail');
  try{
   const placement=section.dataset.videoPlacement;
   const response=await fetch(root+'feed.json?placement='+encodeURIComponent(placement),{cache:'no-store',credentials:'omit',redirect:'error'});
   if(!response.ok)return;
   const data=await response.json();if(data.placement!==placement||!Array.isArray(data.cards)||data.cards.length>8)return;
   const seen=new Set(),nodes=[];
   for(const r of data.cards){if(!r||seen.has(r.id))continue;const a=card(r);if(a){seen.add(r.id);nodes.push(a)}}
   rail.replaceChildren(...nodes);rail.hidden=!nodes.length;if(nodes.length)enhance(section,rail);
  }catch{/* retain server-rendered discovery link on network or service failure */}
 }
 const sections=[...document.querySelectorAll('[data-video-placement]')];
 if('IntersectionObserver'in window){
  const observer=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){observer.unobserve(e.target);load(e.target)}},{rootMargin:'250px'});
  sections.forEach(s=>observer.observe(s));
 }else sections.forEach(load);
})();
`;
export const placementIntegrity='sha256-'+createHash('sha256').update(placementClient).digest('base64');
export const placementCss=`
.sr-video-placement{margin:24px 0 32px;min-width:0}.sr-video-placement-heading{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}.sr-video-placement-heading h2{font-size:clamp(1.25rem,2.1vw,1.8rem);margin:0 0 8px;color:#173d65}.sr-video-placement-rail[hidden]{display:none!important}.sr-video-placement-rail{display:flex;flex-wrap:nowrap;gap:12px;overflow-x:auto;padding:6px 0 12px;scroll-snap-type:x mandatory;scroll-padding:0;min-width:0}.sr-video-card{flex:0 0 calc((100% - 24px)/3);min-width:0;scroll-snap-align:start;text-decoration:none;color:#183957;border:1px solid #dce4ed;background:#fff;border-radius:14px;padding:10px;box-sizing:border-box}.sr-video-card:focus-visible{outline:2px solid #245ac7;outline-offset:2px}.sr-video-thumbnail{position:relative;aspect-ratio:16/9;background:#173d65;overflow:hidden;border-radius:8px;display:grid;place-items:center}.sr-video-thumbnail img{width:100%;height:100%;object-fit:contain}.sr-video-play{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);color:white;background:#102e49c9;border-radius:100px;padding:9px 13px;font-size:1rem}.sr-video-duration{position:absolute;right:7px;bottom:7px;background:#102e49de;color:white;padding:3px 6px;border-radius:4px;font-size:.72rem}.sr-video-label{color:#8a3153;font-size:.75rem;font-weight:700;margin:10px 0 5px}.sr-video-card h3{font-size:1.02rem;margin:0 0 7px;overflow-wrap:anywhere}.sr-video-summary{font-size:.82rem;line-height:1.45;margin:0;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}.sr-video-placement-link{font-weight:650;font-size:.88rem}.sr-video-placement-rail:focus-visible{outline:2px solid #245ac7}@media(max-width:900px){.sr-video-card{flex-basis:calc((100% - 12px)/2)}}@media(max-width:600px){.sr-video-card{flex-basis:82%}}@media print{.sr-video-placement-rail,.sr-video-controls{display:none!important}}.sr-video-shell{position:relative;min-width:0}.sr-video-placement-rail{position:relative;scrollbar-width:thin}.sr-video-controls[hidden],.sr-video-controls button[hidden]{display:none!important}.sr-video-controls{position:absolute;inset:0;pointer-events:none}.sr-video-controls button{position:absolute;pointer-events:auto;border:1px solid #d4e0ed;background:#fff;color:#183957;border-radius:100px;min-width:44px;min-height:44px;font:inherit;font-weight:700;cursor:pointer;box-shadow:0 2px 10px #18395722}.sr-video-controls [data-video-prev],.sr-video-controls [data-video-next]{top:37%;font-size:1.55rem}.sr-video-controls [data-video-prev]{left:5px}.sr-video-controls [data-video-next]{right:5px}.sr-video-controls [data-video-pause]{top:9px;right:10px;font-size:.7rem;min-height:34px;padding:6px 10px}.sr-video-controls button:focus-visible{outline:2px solid #245ac7;outline-offset:2px}@media(prefers-reduced-motion:reduce){.sr-video-placement-rail{scroll-behavior:auto!important}}
`;
export function addPlacementSection(html,label){
 assert.match(label,/^[a-z-]+$/);assert.equal(html.split('</main>').length,2);assert.equal(html.split('</head>').length,2);
 const link='/videos/sri-raama/?placement='+label;
 const block='<section class="sr-video-placement" data-video-placement="'+label+'" aria-labelledby="mapped-video-heading"><div class="sr-video-placement-heading"><h2 id="mapped-video-heading">Student experiences &amp; videos</h2><a class="sr-video-placement-link" href="'+link+'">Explore related videos</a></div><div class="sr-video-shell"><div class="sr-video-placement-rail" hidden tabindex="0" role="region" aria-label="Related approved videos"></div><div class="sr-video-controls" hidden><button type="button" data-video-prev aria-label="Previous video">‹</button><button type="button" data-video-next aria-label="Next video">›</button><button type="button" data-video-pause aria-label="Pause automatic video carousel">Pause</button></div></div></section>';
 // Keep pre-existing institution video links. Insert at the relevant section when present.
 const existing=/<section\b[^>]*\bid="voices-of-sri-raama"[^>]*>[\s\S]*?<\/section>/;
 html=existing.test(html)?html.replace(existing,m=>m.replace('</section>',block+'</section>')):html.replace('</main>','<div class="wrap content">'+block+'</div></main>');
 return html.replace('</head>','<link rel="stylesheet" href="'+placementStyle+'"><script defer src="'+placementAsset+'" integrity="'+placementIntegrity+'"></script></head>');
}
export function allowPlacementDelivery(config){
 for(const path of ['/sri-raama','/sri-raama/**']){
  const h=config.hosting.headers.find(x=>x.source===path)?.headers.find(x=>x.key==='Content-Security-Policy');
  assert.ok(h,'Missing public policy '+path);const old=h.value;
  assert.match(old,/script-src [^;]+/);assert.match(old,/connect-src 'none'/);assert.match(old,/img-src 'self'/);
  h.value=old.replace(/script-src ([^;]+)/,(_,value)=>"script-src "+(value.trim()==="'none'"?'':value.trim()+' ')+"'"+placementIntegrity+"'").replace("connect-src 'none'","connect-src 'self'").replace("img-src 'self'","img-src 'self' https://i.ytimg.com");
 }
 return config;
}
