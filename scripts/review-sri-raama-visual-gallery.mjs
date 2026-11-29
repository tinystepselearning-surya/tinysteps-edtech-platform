// Local-only visual review. The R02 public release remains aggregate-only.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync,cpSync,rmSync,statSync,existsSync} from 'node:fs';
import {resolve,sep,extname} from 'node:path';
import {tmpdir} from 'node:os';
import {createServer} from 'node:http';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

export const assetCommit='19ba965c113ac63c56d37938fabb5e2b02e978d2';
const assetDir='apps/admissions/public/images/sri-raama/';
const prefix='/__gallery_review/';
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
const canonical='/sri-rama/achievements/';
const map=Object.freeze({
 '/sri-rama/':{title:'Academic achievements, across pathways',kind:'carousel',ids:['jee-rank','eapcet-rank','ipe25']},
 [canonical]:{title:'Explore the historical achievement galleries',kind:'sheet',ids:assets.map(x=>x.id)},
 '/sri-rama/programmes/jee/':{title:'Historical engineering achievements',kind:'carousel',ids:['jee-rank','engineering24','engineering23']},
 '/sri-rama/programmes/neet/':{title:'Historical medical-related achievements',kind:'carousel',ids:['neet24','neet23']},
});
export const routes=Object.freeze(Object.keys(map));
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function track(cards,label,id,reverse=false){
 const items=cards.map((a,i)=>'<article class="srvg-card" id="srvg-'+a.id+'" data-gallery-card><a class="srvg-image" href="'+prefix+a.file+'" target="_blank" rel="noopener" aria-label="Open full image: '+esc(a.title)+' (new tab)"><img src="'+prefix+a.file+'" alt="'+esc(a.title+' — historical brochure achievement panel')+'" width="'+a.width+'" height="'+a.height+'" loading="lazy" decoding="async"><span class="srvg-expand" aria-hidden="true">↗</span></a><div class="srvg-copy"><h3>'+esc(a.title)+'</h3><p>'+esc(a.note)+'</p></div></article>').join('');
 const nav='<nav class="srvg-nav" aria-label="Choose an achievement slide">'+cards.map((a,i)=>'<a href="#srvg-'+a.id+'" data-slide="'+i+'" aria-label="'+esc('Slide '+(i+1)+': '+a.title)+'">'+(i+1)+'</a>').join('')+'</nav>';
 return '<div class="srvg-lane" data-gallery-lane data-reverse="'+reverse+'"><div class="srvg-lane-head"><h3>'+esc(label)+'</h3><div class="srvg-controls" hidden><button type="button" data-prev aria-label="Previous '+esc(label)+'">←</button><button type="button" data-pause aria-label="Pause automatic movement">Pause</button><button type="button" data-next aria-label="Next '+esc(label)+'">→</button></div></div><div class="srvg-carousel" id="'+id+'" tabindex="0" role="region" aria-label="'+esc(label)+'">'+items+'</div><div class="srvg-footer">'+nav+'<span class="srvg-position" aria-hidden="true"></span></div></div>';
}
export function gallery(path){
 const entry=map[path];if(!entry)return '';
 const cards=entry.ids.map(id=>assets.find(a=>a.id===id));
 const content=entry.kind==='sheet'?track(cards.slice(0,2),'Rank spotlights','srvg-spotlights')+track(cards.slice(2),'Academic results and college destinations','srvg-archive',true):track(cards,'Featured achievements','srvg-featured');
 return '<section class="srvg" id="visual-achievements" aria-labelledby="srvg-heading"><div class="srvg-header"><div><p class="srvg-kicker">ACADEMIC LEGACY · LOCAL REVIEW</p><h2 id="srvg-heading">'+esc(entry.title)+'</h2></div>'+(path===canonical?'':'<a class="srvg-all" href="'+canonical+'">All achievements ↗</a>')+'</div><p class="srvg-intro">Historical Sri Raama brochure material, not Tiny Steps Academy course outcomes or guarantees. Publication consent and academic claim review remain subject to the release policy.</p>'+content+'<p class="srvg-hint">Select any image to view it at full resolution. Use the arrows, swipe, or pause automatic movement.</p><dialog class="srvg-dialog" aria-label="Full-resolution achievement image"><div class="srvg-dialog-head"><p data-dialog-title></p><a data-original target="_blank" rel="noopener">Open original ↗</a><button type="button" data-close aria-label="Close full image">Close ×</button></div><div class="srvg-dialog-body"><img data-full alt=""></div></dialog></section>';
}
export function enrich(path,html){
 const fragment=gallery(path);if(!fragment)return html;
 assert.equal(html.split('</main>').length,2,'Expected one main element: '+path);
 assert.ok(!html.includes('id="visual-achievements"'));
 assert.ok(html.includes('</head>'));
 return html.replace('</head>','<link rel="stylesheet" href="'+prefix+'gallery.css"><script defer src="'+prefix+'gallery.js"></script></head>').replace('</main>','<div class="wrap content">'+fragment+'</div></main>');
}
export const css=`
.srvg{margin:clamp(28px,4vw,52px) auto;padding:clamp(16px,2.4vw,30px);border:1px solid #e0e3e6;border-radius:20px;background:linear-gradient(135deg,#faf9f6,#fff);min-width:0;max-width:100%;box-sizing:border-box;color:#172238;overflow:hidden}
.srvg-header{display:flex;align-items:end;justify-content:space-between;gap:16px;flex-wrap:wrap}.srvg h2{font-size:clamp(1.4rem,2.6vw,2rem);line-height:1.2;margin:.25rem 0}.srvg-kicker{font-size:.7rem;letter-spacing:.13em;font-weight:800;color:#842032;margin:0}.srvg-all{font-size:.86rem;font-weight:750;color:#842032}.srvg-intro,.srvg-hint{font-size:.82rem;color:#526071;line-height:1.5;margin:.6rem 0}
.srvg-lane{margin-top:20px;min-width:0}.srvg-lane+.srvg-lane{border-top:1px solid #e0e3e6;padding-top:18px}.srvg-lane-head,.srvg-footer{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}.srvg-lane-head h3{font-size:.95rem;margin:0;line-height:1.25}.srvg-controls{display:flex;gap:6px;align-items:center}.srvg-controls[hidden]{display:none}.srvg-controls button,.srvg-dialog button{font:inherit;font-size:.8rem;font-weight:700;min-height:44px;min-width:44px;padding:6px 11px;border:1px solid #d0d5dc;background:white;color:#842032;border-radius:999px;cursor:pointer}.srvg-controls button:disabled{opacity:.5;cursor:default}.srvg-controls button:hover:not(:disabled){background:#f3e9e9}
.srvg-carousel{--card:clamp(240px,33vw,360px);display:flex;gap:14px;overflow-x:auto;scroll-snap-type:x mandatory;scroll-behavior:smooth;padding:12px 4px 16px;overscroll-behavior-inline:contain;max-width:100%;min-width:0;isolation:isolate}
.srvg-carousel::before,.srvg-carousel::after{content:'';flex:0 0 max(0px,calc((100% - var(--card))/2 - 14px))}
.srvg-card{flex:0 0 var(--card);scroll-snap-align:center;min-width:0;overflow:hidden;border-radius:12px;border:1px solid #e0e3e6;background:white;box-shadow:0 4px 12px #1722380c;transition:transform .55s cubic-bezier(.2,.8,.2,1),opacity .55s,box-shadow .55s}
.srvg-lane[data-enhanced] .srvg-carousel{scrollbar-width:none}.srvg-lane[data-enhanced] .srvg-carousel::-webkit-scrollbar{display:none}
.srvg-lane[data-enhanced] .srvg-card{transform:scale(.93);opacity:.72}.srvg-lane[data-enhanced] .srvg-card[data-active],.srvg-lane[data-enhanced] .srvg-card:focus-within{transform:scale(1);opacity:1;box-shadow:0 9px 24px #17223819}
.srvg-image{position:relative;display:block;background:#f4f4f5;overflow:hidden}.srvg-image img{width:100%;height:auto;aspect-ratio:16/9;object-fit:contain;display:block}.srvg-expand{position:absolute;right:8px;bottom:8px;border-radius:50%;display:grid;place-items:center;width:30px;height:30px;background:#fff;color:#842032;box-shadow:0 2px 8px #17223830;font-weight:800}
.srvg-copy{padding:10px 13px 12px}.srvg-copy h3{font-size:.91rem;line-height:1.3;margin:0 0 4px}.srvg-copy p{font-size:.72rem;color:#526071;line-height:1.4;margin:0;overflow-wrap:anywhere}
.srvg-nav{display:flex;flex-wrap:wrap;gap:4px}.srvg-nav a{display:inline-grid;place-items:center;min-width:44px;min-height:44px;border:1px solid transparent;border-radius:999px;color:#526071;text-decoration:none;font-size:.77rem;font-weight:700}.srvg-nav a[aria-current=true]{background:#842032;color:white}.srvg-position{font-size:.75rem;font-variant-numeric:tabular-nums;color:#526071}
.srvg a:focus-visible,.srvg button:focus-visible,.srvg-carousel:focus-visible{outline:3px solid #842032;outline-offset:2px}
.srvg-dialog{max-width:min(96vw,1400px);max-height:94vh;width:fit-content;padding:12px;border:0;border-radius:14px;color:#172238;background:white;box-sizing:border-box}.srvg-dialog::backdrop{background:#111d30d9}.srvg-dialog-head{display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:0 4px 10px}.srvg-dialog-head p{flex:1;min-width:140px;font-weight:700;margin:0;font-size:.9rem}.srvg-dialog-head a{font-size:.8rem}.srvg-dialog-body{max-height:76vh;overflow:auto;overscroll-behavior:contain}.srvg-dialog-body img{display:block;width:auto;max-width:none;height:auto;max-height:none;min-width:min(1100px,85vw);width:min(1400px,140vw)}
@media(max-width:700px){.srvg-carousel{--card:min(82vw,300px);--card:min(76cqw,300px)}.srvg-lane{container-type:inline-size}.srvg{padding:12px}.srvg-copy{padding:10px}.srvg-nav a{min-width:36px;min-height:44px}.srvg-header{align-items:start}.srvg-dialog{width:96vw}.srvg-dialog-body img{width:1100px}}
@media(prefers-reduced-motion:reduce){.srvg-carousel{scroll-behavior:auto}.srvg-card{transition:none;transform:none!important}}
`;
export const client=`
(()=>{'use strict';
const root=document.querySelector('.srvg');if(!root)return;
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const dialog=root.querySelector('.srvg-dialog');let returnFocus=null;
if(dialog&&typeof dialog.showModal==='function'){
 root.querySelectorAll('.srvg-image').forEach(link=>link.addEventListener('click',e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0)return;
  e.preventDefault();returnFocus=link;
  const image=dialog.querySelector('[data-full]'),original=dialog.querySelector('[data-original]');
  image.src=link.href;image.alt=link.querySelector('img').alt;original.href=link.href;
  dialog.querySelector('[data-dialog-title]').textContent=image.alt;dialog.showModal();
 }));
 dialog.querySelector('[data-close]').addEventListener('click',()=>dialog.close());
 dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
 dialog.addEventListener('close',()=>{dialog.querySelector('[data-full]').removeAttribute('src');returnFocus?.focus();returnFocus=null});
}
root.querySelectorAll('[data-gallery-lane]').forEach(lane=>{
 const track=lane.querySelector('.srvg-carousel'),cards=[...lane.querySelectorAll('[data-gallery-card]')],dots=[...lane.querySelectorAll('[data-slide]')];
 const pause=lane.querySelector('[data-pause]'),position=lane.querySelector('.srvg-position');
 let active=0,userPaused=false,hover=false,focus=false,visible=false,touch=false,timer=0,settle=0,pending=false;
 const reverse=lane.dataset.reverse==='true';lane.dataset.enhanced='true';lane.querySelector('.srvg-controls').hidden=false;
 const mark=i=>{active=i;cards.forEach((card,n)=>card.toggleAttribute('data-active',n===i));dots.forEach((dot,n)=>n===i?dot.setAttribute('aria-current','true'):dot.removeAttribute('aria-current'));position.textContent=String(i+1).padStart(2,'0')+' / '+String(cards.length).padStart(2,'0');};
 const canPlay=()=>!userPaused&&!motion.matches&&!hover&&!focus&&!touch&&visible&&!document.hidden&&!dialog?.open;
 const schedule=()=>{clearTimeout(timer);if(canPlay()&&!pending)timer=setTimeout(()=>go(active+(reverse?-1:1)),5400)};
 const go=(i,instant=false)=>{clearTimeout(timer);const next=(i+cards.length)%cards.length;const wraps=Math.abs(next-active)>1;const card=cards[next];pending=true;mark(next);const t=track.getBoundingClientRect(),c=card.getBoundingClientRect();track.scrollTo({left:track.scrollLeft+c.left-t.left+(c.width-t.width)/2,behavior:instant||motion.matches||wraps?'instant':'smooth'});clearTimeout(settle);settle=setTimeout(()=>{pending=false;schedule()},850)};
 const nearest=()=>{const center=track.getBoundingClientRect().left+track.clientWidth/2;let best=0,dist=Infinity;cards.forEach((c,i)=>{const r=c.getBoundingClientRect(),d=Math.abs(r.left+r.width/2-center);if(d<dist){dist=d;best=i}});mark(best)};
 track.addEventListener('scroll',()=>{clearTimeout(timer);clearTimeout(settle);settle=setTimeout(()=>{pending=false;nearest();schedule()},180)},{passive:true});
 dots.forEach((dot,i)=>dot.addEventListener('click',e=>{e.preventDefault();go(i)}));
 lane.querySelector('[data-prev]').addEventListener('click',()=>go(active-1));lane.querySelector('[data-next]').addEventListener('click',()=>go(active+1));
 const updatePause=()=>{pause.textContent=motion.matches?'Motion off':userPaused?'Play':'Pause';pause.setAttribute('aria-label',motion.matches?'Automatic movement disabled by reduced motion preference':userPaused?'Resume automatic movement':'Pause automatic movement');pause.disabled=motion.matches;};
 pause.addEventListener('click',()=>{userPaused=!userPaused;updatePause();schedule()});
 lane.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hover=true;schedule()}});
 lane.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'){hover=false;schedule()}});
 lane.addEventListener('focusin',()=>{focus=true;schedule()});lane.addEventListener('focusout',()=>{queueMicrotask(()=>{focus=lane.contains(document.activeElement);schedule()})});
 track.addEventListener('pointerdown',()=>{touch=true;schedule()},{passive:true});
 for(const event of ['pointerup','pointercancel'])window.addEventListener(event,()=>{touch=false;schedule()},{passive:true});
 track.addEventListener('keydown',e=>{if(e.target!==track)return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();go(active+(e.key==='ArrowRight'?1:-1))}});
 document.addEventListener('visibilitychange',schedule);motion.addEventListener('change',()=>{updatePause();schedule()});dialog?.addEventListener('close',schedule);
 new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;schedule()},{threshold:.25}).observe(lane);
 updatePause();mark(reverse?cards.length-1:0);requestAnimationFrame(()=>go(active,true));
});
})();
`;
export function start(){
 const source=resolve('release-evidence/admissions-multibrand/site');
 assert.ok(existsSync(resolve(source,'sri-rama/index.html')),'Run node scripts/build-admissions-multibrand.mjs first');
 const temp=mkdtempSync(resolve(tmpdir(),'sri-raama-visual-review-'));
 const site=resolve(temp,'site');
 try{
 cpSync(source,site,{recursive:true});rmSync(resolve(site,'surya'),{recursive:true,force:true});rmSync(resolve(site,'sitemap.xml'),{force:true});
 writeFileSync(resolve(site,'robots.txt'),'User-agent: *\nDisallow: /\n');
 const dest=resolve(site,'.'+prefix);mkdirSync(dest,{recursive:true});
 for(const a of assets){
  const data=execFileSync('git',['show',assetCommit+':'+assetDir+a.file],{maxBuffer:10*1024*1024});
  assert.equal(data.toString('ascii',0,4),'RIFF');assert.equal(data.toString('ascii',8,12),'WEBP');
  writeFileSync(resolve(dest,a.file),data,{flag:'wx'});
 }
 writeFileSync(resolve(dest,'gallery.css'),css,{flag:'wx'});
 writeFileSync(resolve(dest,'gallery.js'),client,{flag:'wx'});
 for(const path of routes){const file=resolve(site,'.'+path,'index.html');writeFileSync(file,enrich(path,readFileSync(file,'utf8')));}
 const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.webp':'image/webp','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml','.ttf':'font/ttf','.txt':'text/plain; charset=utf-8'};
 const server=createServer((req,res)=>{try{
  assert.ok(['GET','HEAD'].includes(req.method));
  const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);let file=resolve(site,'.'+path);
  assert.ok(file===site||file.startsWith(site+sep));if(statSync(file).isDirectory())file=resolve(file,'index.html');
  const bytes=readFileSync(file);res.writeHead(200,{'Content-Type':mime[extname(file)]??'application/octet-stream','X-Robots-Tag':'noindex, nofollow, noarchive','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; font-src 'self'; connect-src 'none'; frame-ancestors 'none'; form-action 'none'; base-uri 'self'"});res.end(req.method==='HEAD'?undefined:bytes);
 }catch{res.writeHead(404,{'X-Robots-Tag':'noindex','Cache-Control':'no-store'});res.end('Not found');}});
 const cleanup=()=>rmSync(temp,{recursive:true,force:true});server.once('error',e=>{cleanup();throw e;});server.on('close',cleanup);
 process.once('SIGINT',()=>server.close());process.once('SIGTERM',()=>server.close());
 server.listen(4188,'127.0.0.1',()=>console.log('LOCAL REVIEW ONLY: http://127.0.0.1:4188/sri-rama/ — Ctrl+C to stop.'));
 return server;
 }catch(e){rmSync(temp,{recursive:true,force:true});throw e;}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))start();
