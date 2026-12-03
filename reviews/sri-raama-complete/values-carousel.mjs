// Owner review: progressive enhancement of the existing six real DOM cards.
import {createHash} from 'node:crypto';
export const valuesControls='<div class="sr-values-controls" hidden aria-label="Student life carousel controls"><button type="button" data-values-prev aria-label="Previous value">←</button><span class="sr-values-position" aria-hidden="true">01–03 / 06</span><button type="button" data-values-next aria-label="Next value">→</button><button type="button" data-values-pause aria-label="Pause automatic scrolling">Pause</button></div>';
export const valuesClient=String.raw`
(()=>{
 'use strict';
 const section=document.getElementById('whole-student-life');
 const rail=section?.querySelector('.sr-values-gallery'),controls=section?.querySelector('.sr-values-controls');
 if(!rail||!controls)return;
 const cards=[...rail.querySelectorAll('.sr-value-card')];
 if(cards.length!==6)return;
 const prev=controls.querySelector('[data-values-prev]'),next=controls.querySelector('[data-values-next]'),pause=controls.querySelector('[data-values-pause]'),position=controls.querySelector('.sr-values-position');
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 let visible=false,hover=false,focused=false,pressed=false,paused=false,timer=0,target=0;
 const offset=card=>card.offsetLeft-cards[0].offsetLeft;
 const maximum=()=>Math.max(0,rail.scrollWidth-rail.clientWidth);
 const left=i=>Math.min(maximum(),offset(cards[i]));
 const nearest=()=>{let best=0;for(let i=1;i<cards.length;i++)if(Math.abs(offset(cards[i])-rail.scrollLeft)<Math.abs(offset(cards[best])-rail.scrollLeft))best=i;return best};
 const lastStart=()=>{let i=0;while(i<cards.length-1&&offset(cards[i])<maximum()-2)i++;return i};
 function update(){
  const start=nearest(),edge=rail.scrollLeft+rail.clientWidth+2;
  let end=start;while(end+1<cards.length&&offset(cards[end+1])+cards[end+1].offsetWidth<=edge)end++;
  position.textContent=String(start+1).padStart(2,'0')+'–'+String(end+1).padStart(2,'0')+' / 06';
 }
 function show(i,manual=false){const max=lastStart();target=(i+max+1)%(max+1);rail.scrollTo({left:left(target),behavior:motion.matches?'instant':'smooth'});if(manual)schedule();}
 function schedule(){
  clearTimeout(timer);
  pause.disabled=motion.matches;
  pause.textContent=motion.matches?'Motion off':paused?'Play':'Pause';
  pause.setAttribute('aria-label',motion.matches?'Reduced motion enabled':paused?'Resume automatic scrolling':'Pause automatic scrolling');
  if(!visible||hover||focused||pressed||paused||motion.matches||document.hidden||maximum()<2)return;
  timer=setTimeout(()=>{show(nearest()+1);schedule()},5000);
 }
 prev.addEventListener('click',()=>show(nearest()-1,true));
 next.addEventListener('click',()=>show(nearest()+1,true));
 pause.addEventListener('click',()=>{paused=!paused;schedule()});
 section.querySelectorAll('.sr-value-jumps a').forEach(a=>a.addEventListener('click',event=>{
  const index=cards.findIndex(c=>'#'+c.id===a.getAttribute('href'));
  if(index<0)return;event.preventDefault();show(Math.min(index,lastStart()),true);
 }));
 rail.addEventListener('keydown',e=>{if(e.target===rail&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){e.preventDefault();show(nearest()+(e.key==='ArrowRight'?1:-1),true)}});
 rail.addEventListener('scroll',update,{passive:true});
 section.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hover=true;schedule()}});
 section.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'){hover=false;schedule()}});
 section.addEventListener('focusin',()=>{focused=true;schedule()});
 section.addEventListener('focusout',()=>queueMicrotask(()=>{focused=section.contains(document.activeElement);schedule()}));
 rail.addEventListener('pointerdown',()=>{pressed=true;schedule()});
 for(const e of ['pointerup','pointercancel'])window.addEventListener(e,()=>{pressed=false;schedule()});
 document.addEventListener('visibilitychange',schedule);
 motion.addEventListener('change',schedule);
 if('IntersectionObserver'in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;schedule()},{threshold:.25}).observe(rail);
 if('ResizeObserver'in window)new ResizeObserver(()=>{update();schedule()}).observe(rail);
 controls.hidden=false;update();schedule();
})();
`;
export const valuesIntegrity='sha256-'+createHash('sha256').update(valuesClient).digest('base64');
export const valuesCss=`
/* Preserve one horizontal row on screens; all six remain in the document. */
.sr-values-controls[hidden]{display:none!important}.sr-values-controls{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 12px}.sr-values-controls button{font:inherit;font-size:.8rem;font-weight:650;min-width:44px;min-height:44px;padding:8px 12px;background:#fff;color:#24476c;border:1px solid #c9d8eb;border-radius:999px;cursor:pointer}.sr-values-controls button:hover{background:#e5efff}.sr-values-controls button:disabled{opacity:.75;cursor:default}.sr-values-position{font-size:.76rem;font-variant-numeric:tabular-nums;color:#48607a}.sr-values-controls button:focus-visible{outline:2px solid #245ac7;outline-offset:2px}
@media screen{.sr-overview-content #whole-student-life .sr-editorial-heading{max-width:none;width:100%;margin-bottom:15px}.sr-overview-content #whole-student-life .sr-editorial-heading>p:last-child{max-width:none}.sr-overview-content #whole-student-life .sr-values-gallery{position:relative;display:grid;grid-template:none / none;grid-auto-flow:column;grid-auto-columns:calc((100% - 28px)/3);grid-auto-rows:auto;align-items:stretch;gap:14px;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;scroll-padding:0;min-width:0;width:100%;padding:2px 0 12px}.sr-overview-content #whole-student-life .sr-value-card{scroll-snap-align:start;scroll-margin:0;min-width:0;min-height:0;height:auto}.sr-overview-content #whole-student-life .sr-value-visual{aspect-ratio:16/9}.sr-overview-content #whole-student-life .sr-values-hint{margin-bottom:8px}.sr-overview-content #whole-student-life .sr-value-card p{font-size:.9rem;line-height:1.5}.sr-overview-content #whole-student-life .sr-value-jumps{margin-bottom:9px}}
@media screen and (min-width:1024px){.sr-overview-content #whole-student-life .sr-editorial-heading h2{white-space:nowrap;font-size:clamp(1.8rem,2.65vw,2.65rem);letter-spacing:-.04em}}
@media screen and (min-width:681px) and (max-width:1023px){.sr-overview-content #whole-student-life .sr-values-gallery{grid-auto-columns:calc((100% - 14px)/2)}}
@media screen and (max-width:680px){.sr-overview-content #whole-student-life .sr-editorial-heading h2{font-size:clamp(1.65rem,6vw,2.1rem);white-space:normal}.sr-overview-content #whole-student-life .sr-values-gallery{grid-auto-columns:86%;gap:10px}.sr-values-controls{gap:6px}}
@media(prefers-reduced-motion:reduce){.sr-values-gallery{scroll-behavior:auto!important}}
@media print{.sr-values-controls{display:none!important}.sr-overview-content #whole-student-life{break-inside:auto!important}.sr-overview-content #whole-student-life .sr-editorial-heading{max-width:none;break-after:avoid;animation:none!important}.sr-overview-content #whole-student-life .sr-values-gallery{animation:none!important;scroll-snap-type:none}.sr-overview-content #whole-student-life .sr-value-visual img{animation:none!important;transform:none!important}}
/* Soft institutional scholarship palette; retain exact terms and three tiers. */
#merit-scholarships{background:linear-gradient(125deg,#f4f8ff 0%,#f9f8ff 65%,#fffaf1 100%);color:#1d3856;border:1px solid #dbe5f1;box-shadow:none;margin:22px 0 34px;padding:clamp(16px,2.5vw,26px)}
#merit-scholarships .private-banner{display:inline-block;background:#edf2fa;border:1px solid #dbe4ef;color:#42546a;padding:5px 9px;margin-bottom:10px}
#merit-scholarships .intro h2{color:#193c68;font-size:clamp(1.6rem,2.7vw,2.35rem)}#merit-scholarships .intro p{color:#43576d}#merit-scholarships .intro .kicker{color:#8a6330}
#merit-scholarships .award-card{border:1px solid #e2e6ec;padding:11px 14px}#merit-scholarships .award-card:first-child{background:#fff3d7;color:#775017;border-color:#eddbb2}#merit-scholarships .award-card:nth-child(2){background:#e7f6ef;color:#215c4c;border-color:#cde7da}#merit-scholarships .award-card:nth-child(3){background:#f0ebfb;color:#59417c;border-color:#ded4ef}
#merit-scholarships .panel,#merit-scholarships .panel.dark{background:#ffffffcf;border:1px solid #dce5ef;color:#24405d;padding:10px 14px}#merit-scholarships .panel h3,#merit-scholarships .panel p,#merit-scholarships .panel.dark h3,#merit-scholarships .panel.dark p{color:#24405d}#merit-scholarships .panel .kicker,#merit-scholarships .panel.dark .kicker{color:#775729}
#merit-scholarships .sr-merit-coverage{background:#eef4fc;border:1px solid #dce6f3;color:#1e416c;padding:9px 12px}#merit-scholarships .sr-merit-coverage span,#merit-scholarships .fine{color:#43576d}#merit-scholarships .sr-merit-faq{background:white;border:1px solid #dbe5ef;color:#23446a}#merit-scholarships .sr-merit-faq summary{color:#23446a}
@media(max-width:760px){#merit-scholarships .award-card{padding:9px 6px}}
`;
