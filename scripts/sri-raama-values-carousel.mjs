// Public homepage: compact native horizontal carousel; no duplicate cards.
import {createHash} from 'node:crypto';
export const valuesControls='<div class="sr-values-controls" hidden><button type="button" data-values-prev aria-label="Previous value">‹</button><button type="button" data-values-next aria-label="Next value">›</button><button type="button" class="sr-values-accessible-pause" data-values-pause aria-label="Pause automatic scrolling">Pause scrolling</button></div>';
export const valuesClient=String.raw`
(()=>{
 'use strict';
 const section=document.getElementById('whole-student-life');
 const rail=section?.querySelector('.sr-values-gallery'),controls=section?.querySelector('.sr-values-controls');
 if(!rail||!controls)return;
 const cards=[...rail.querySelectorAll('.sr-value-card')];
 if(cards.length!==6)return;
 const prev=controls.querySelector('[data-values-prev]'),next=controls.querySelector('[data-values-next]'),pause=controls.querySelector('[data-values-pause]');
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 let visible=false,hover=false,focused=false,pressed=false,paused=false,timer=0;
 const offset=card=>card.offsetLeft-cards[0].offsetLeft;
 const maximum=()=>Math.max(0,rail.scrollWidth-rail.clientWidth);
 const stops=()=>[...new Set(cards.map(c=>Math.round(Math.min(maximum(),offset(c)))))];
 const nearest=()=>{const points=stops();return points.reduce((best,p,i)=>Math.abs(p-rail.scrollLeft)<Math.abs(points[best]-rail.scrollLeft)?i:best,0)};
 function update(){pause.disabled=motion.matches;pause.textContent=paused?'Resume scrolling':'Pause scrolling';pause.setAttribute('aria-label',paused?'Resume automatic scrolling':'Pause automatic scrolling');}
 function stopMotion(){rail.scrollTo({left:rail.scrollLeft,behavior:'instant'});}
 function step(dir){const points=stops(),i=nearest(),n=(i+dir+points.length)%points.length;rail.scrollTo({left:points[n],behavior:motion.matches?'instant':'smooth'});}
 function schedule(){
  clearTimeout(timer);update();
  if(!visible||hover||focused||pressed||paused||motion.matches||document.hidden||maximum()<2)return;
  timer=setTimeout(()=>{step(1);schedule()},4000);
 }
 function manual(dir){clearTimeout(timer);step(dir);schedule();}
 prev.addEventListener('click',()=>manual(-1));next.addEventListener('click',()=>manual(1));
 pause.addEventListener('click',()=>{paused=!paused;if(paused)stopMotion();schedule()});
 rail.addEventListener('keydown',e=>{if(e.target===rail&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){e.preventDefault();manual(e.key==='ArrowRight'?1:-1)}});
 // Only interaction with the actual viewport pauses movement, not the surrounding heading or section.
 rail.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hover=true;stopMotion();schedule()}});
 rail.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'){hover=false;schedule()}});
 const shell=rail.parentElement;
 shell.addEventListener('focusin',()=>{focused=shell.querySelector(':focus-visible')!==null;if(focused)stopMotion();schedule()});
 shell.addEventListener('focusout',()=>queueMicrotask(()=>{focused=shell.querySelector(':focus-visible')!==null;schedule()}));
 rail.addEventListener('pointerdown',()=>{pressed=true;stopMotion();schedule()});
 rail.addEventListener('wheel',()=>{clearTimeout(timer);schedule()},{passive:true});
 for(const e of ['pointerup','pointercancel'])window.addEventListener(e,()=>{pressed=false;schedule()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopMotion();schedule()});
 motion.addEventListener('change',()=>{if(motion.matches)stopMotion();schedule()});
 function visibility(){const r=rail.getBoundingClientRect();visible=r.bottom>0&&r.top<innerHeight&&r.width>0&&r.height>0;schedule();}
 if('IntersectionObserver'in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(!visible)stopMotion();schedule()},{threshold:0.1}).observe(rail);
 else{window.addEventListener('scroll',visibility,{passive:true});window.addEventListener('resize',visibility);}
 if('ResizeObserver'in window)new ResizeObserver(schedule).observe(rail);
 controls.hidden=false;visibility();
})();
`;
export const valuesIntegrity='sha256-'+createHash('sha256').update(valuesClient).digest('base64');
export const valuesCss=`
.sr-values-controls[hidden]{display:none!important}.sr-values-shell{position:relative;min-width:0;width:100%}.sr-values-controls{position:absolute;inset:0;pointer-events:none;z-index:3}.sr-values-controls button{pointer-events:auto;position:absolute;top:50%;transform:translateY(-50%);width:42px;height:42px;border:1px solid #d2dbe6;border-radius:50%;background:#fffffff2;color:#173d65;font:inherit;font-size:1.65rem;line-height:1;cursor:pointer;box-shadow:0 3px 12px #19395620;display:grid;place-items:center;padding:0}.sr-values-controls [data-values-prev]{left:7px}.sr-values-controls [data-values-next]{right:7px}.sr-values-controls button:hover{background:#e6f0ff}.sr-values-controls button:focus-visible{outline:2px solid #245ac7;outline-offset:2px}.sr-values-controls .sr-values-accessible-pause:not(:focus-visible){width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;pointer-events:none}.sr-values-controls .sr-values-accessible-pause:focus-visible{top:8px;left:50%;transform:translateX(-50%);width:auto;height:auto;padding:10px 14px;font-size:.78rem;white-space:nowrap;border-radius:10px}.sr-values-note{margin:9px 0 0;font-size:.76rem;color:#486078}.sr-values-note summary{cursor:pointer;display:list-item;width:fit-content;padding:5px 0;font-weight:650}.sr-values-note p{margin:5px 0 0;font-size:.8rem;color:#486078}.sr-owner-faq{border:1px solid #dce5ef;border-radius:13px;padding:0 15px;background:#fff}.sr-owner-faq>summary{cursor:pointer;padding:13px 0;font-weight:750;color:#24476c}.sr-owner-faq .sr-editorial-heading{display:none}.sr-owner-faq .w77-faq{padding-bottom:12px}.sr-owner-faq:not([open]){margin-bottom:0}.sr-overview-content #institution-faq{margin-bottom:16px}
@media screen{.sr-overview-content #whole-student-life{padding:clamp(14px,2.2vw,24px);background:linear-gradient(135deg,#f0f5fc,#f9f7fd);margin-bottom:clamp(22px,3vw,36px)}.sr-overview-content #whole-student-life .sr-editorial-heading{max-width:none;width:100%;margin-bottom:12px;animation:none}.sr-overview-content #whole-student-life .sr-editorial-heading h2{margin:0 0 7px}.sr-overview-content #whole-student-life .sr-editorial-heading>p:last-child{max-width:none;margin:0;font-size:.91rem;line-height:1.45}.sr-overview-content #whole-student-life .sr-values-gallery{position:relative;display:flex!important;flex-wrap:nowrap!important;align-items:stretch;gap:12px;overflow-x:auto!important;overflow-y:hidden;scroll-snap-type:x mandatory;scroll-padding:0;min-width:0;width:100%;padding:1px 0 4px;scrollbar-width:none}.sr-overview-content #whole-student-life .sr-values-gallery::-webkit-scrollbar{display:none}.sr-overview-content #whole-student-life .sr-value-card{flex:0 0 calc((100% - 24px)/3);width:calc((100% - 24px)/3);scroll-snap-align:start;scroll-margin:0;min-width:0;min-height:0;height:auto;padding-bottom:12px}.sr-overview-content #whole-student-life .sr-value-visual{aspect-ratio:16/9}.sr-overview-content #whole-student-life .sr-value-card p{font-size:.87rem;line-height:1.45;margin-bottom:10px}.sr-overview-content #whole-student-life .sr-value-card>.sr-kicker{margin-top:11px}.sr-overview-content #whole-student-life .sr-value-card>h3{font-size:1.13rem;margin-bottom:7px}}
@media screen and (min-width:1024px){.sr-overview-content #whole-student-life .sr-editorial-heading h2{white-space:nowrap;font-size:clamp(1.7rem,2.55vw,2.55rem);letter-spacing:-.04em}}
@media screen and (min-width:681px) and (max-width:1023px){.sr-overview-content #whole-student-life .sr-value-card{flex-basis:calc((100% - 12px)/2);width:calc((100% - 12px)/2)}}
@media screen and (max-width:680px){.sr-overview-content #whole-student-life .sr-editorial-heading h2{font-size:clamp(1.55rem,6vw,2rem);white-space:normal}.sr-overview-content #whole-student-life .sr-values-gallery{gap:10px}.sr-overview-content #whole-student-life .sr-value-card{flex-basis:86%;width:86%}.sr-values-controls button{width:38px;height:38px}}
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
