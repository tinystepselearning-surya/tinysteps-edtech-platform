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
export function gallery(path){
 const entry=map[path];if(!entry)return '';
 const cards=entry.ids.map(id=>assets.find(a=>a.id===id));
 const items=cards.map((a,i)=>'<article class="srvg-card" id="srvg-'+a.id+'"><a class="srvg-image" href="'+prefix+a.file+'" target="_blank" rel="noopener" aria-label="Open full image: '+esc(a.title)+' (new tab)"><img src="'+prefix+a.file+'" alt="'+esc(a.title+' — historical brochure achievement panel')+'" width="'+a.width+'" height="'+a.height+'" loading="lazy" decoding="async"></a><div class="srvg-copy"><p class="srvg-index">'+String(i+1).padStart(2,'0')+' / '+String(cards.length).padStart(2,'0')+'</p><h3>'+esc(a.title)+'</h3><p>'+esc(a.note)+'</p></div></article>').join('');
 const nav=entry.kind==='carousel'?'<nav class="srvg-nav" aria-label="Choose an achievement slide">'+cards.map((a,i)=>'<a href="#srvg-'+a.id+'" aria-label="'+esc('Slide '+(i+1)+': '+a.title)+'">'+(i+1)+'</a>').join('')+'</nav>':'';
 return '<section class="srvg" id="visual-achievements" aria-labelledby="srvg-heading"><p class="srvg-kicker">LOCAL REVIEW · NOT APPROVED FOR PUBLICATION</p><h2 id="srvg-heading">'+esc(entry.title)+'</h2><p>Historical Sri Raama brochure material. These are not Tiny Steps Academy course outcomes or guarantees. Individual publication consent and academic claim review are pending.</p>'+nav+'<div class="srvg-'+entry.kind+'" '+(entry.kind==='carousel'?'tabindex="0" role="region" aria-label="Scrollable achievement cards"':'')+'>'+items+'</div><p class="srvg-hint">Open an image to inspect the original details at full size.</p>'+(path===canonical?'':'<p><a href="'+canonical+'">Explore all historical achievement galleries</a></p>')+'</section>';
}
export function enrich(path,html){
 const fragment=gallery(path);if(!fragment)return html;
 assert.equal(html.split('</main>').length,2,'Expected one main element: '+path);
 assert.ok(!html.includes('id="visual-achievements"'));
 assert.ok(html.includes('</head>'));
 return html.replace('</head>','<link rel="stylesheet" href="'+prefix+'gallery.css"></head>').replace('</main>','<div class="wrap content">'+fragment+'</div></main>');
}
export const css=`
.srvg{margin:clamp(28px,5vw,64px) auto;padding:clamp(16px,3vw,36px);border:1px solid #e0e3e6;border-radius:24px;background:#faf9f6;min-width:0;max-width:100%;box-sizing:border-box;color:#172238}
.srvg h2{margin:.3rem 0 .7rem}.srvg-kicker,.srvg-index{font-size:.72rem;letter-spacing:.12em;font-weight:800;color:#842032}.srvg-hint{font-size:.88rem;color:#526071}
.srvg-nav{display:flex;flex-wrap:wrap;gap:8px;margin:18px 0}.srvg-nav a{display:inline-grid;place-items:center;min-width:44px;min-height:44px;border:1px solid #c7cbd2;border-radius:50%;color:#842032;background:white;text-decoration:none;font-weight:700}
.srvg-carousel{display:flex;gap:18px;overflow-x:auto;scroll-snap-type:x mandatory;scroll-behavior:smooth;padding:6px 4px 16px;overscroll-behavior-inline:contain;max-width:100%;min-width:0}
.srvg-carousel .srvg-card{flex:0 0 76%;scroll-snap-align:center;scroll-margin-inline:6px}
.srvg-sheet{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}
.srvg-card{min-width:0;overflow:hidden;border-radius:16px;border:1px solid #e0e3e6;background:white;box-shadow:0 5px 16px #1722380c;transition:transform .28s ease,box-shadow .28s ease}
.srvg-card:focus-within,.srvg-card:hover{transform:translateY(-3px);box-shadow:0 10px 24px #17223818}
.srvg-image{display:block;background:#f4f4f5;overflow:hidden}.srvg-image img{width:100%;height:auto;aspect-ratio:16/9;object-fit:contain;display:block;transition:transform .45s ease}.srvg-image:hover img{transform:scale(1.015)}
.srvg-copy{padding:14px 18px}.srvg-copy h3{font-size:clamp(1rem,1.6vw,1.3rem);line-height:1.3;margin:.3rem 0}.srvg-copy p{margin:.4rem 0;overflow-wrap:anywhere}
.srvg a:focus-visible,.srvg-carousel:focus-visible{outline:3px solid #842032;outline-offset:2px}
@media(max-width:700px){.srvg-sheet{grid-template-columns:minmax(0,1fr)}.srvg-carousel .srvg-card{flex-basis:94%}.srvg-copy{padding:12px}.srvg{padding:12px}}
@media(prefers-reduced-motion:reduce){.srvg-carousel{scroll-behavior:auto}.srvg-card,.srvg-image img{transition:none;transform:none!important}}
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
