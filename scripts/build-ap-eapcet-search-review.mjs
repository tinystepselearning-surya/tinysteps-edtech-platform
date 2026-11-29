// Static HTML for local review only; not a public Academy release artifact.
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {apSearchRoutes,auditApSearchRoutes,apPublicationPlan,plannedSchema,breadcrumbIds} from '../packages/academy/site/ap-eapcet-search.mjs';
import {publicRoutes,publicSitemap} from '../packages/academy/site/public-routes.ts';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const byId=new Map(apSearchRoutes.map(r=>[r.id,r]));
const link=id=>{const r=byId.get(id);return '<a href="'+esc(r.path)+'">'+esc(r.h1)+'</a>';};
export const outputRoot=fileURLToPath(new URL('../apps/ap-eapcet-search-review/dist/',import.meta.url));
const css=`*{box-sizing:border-box}body{margin:0;background:#f2f6f9;color:#172e43;font:16px/1.65 system-ui,sans-serif}header{background:#10283f;color:white;padding:20px clamp(16px,5vw,60px);display:flex;align-items:center;gap:16px;flex-wrap:wrap}header a{color:white;text-decoration:none;font-weight:700}header small{color:#e7c789}main{max-width:1050px;margin:auto;padding:clamp(16px,4vw,40px)}h1,h2,h3{line-height:1.25;color:#10283f;overflow-wrap:anywhere}h1{font-size:clamp(1.8rem,4vw,3rem);letter-spacing:-.035em}h2{font-size:1.3rem}a{color:#006f70;overflow-wrap:anywhere}a:focus-visible{outline:3px solid #006b9b;outline-offset:3px}.notice{border:1px solid #dec59a;background:#fff9ef;color:#76541f;border-radius:9px;padding:12px;margin:0 0 18px;font-size:.86rem}.crumb{font-size:.8rem;margin-bottom:18px;display:flex;flex-wrap:wrap;gap:7px;align-items:center}.lead,.panel{background:white;border:1px solid #d9e2e9;border-radius:12px;padding:clamp(18px,3vw,28px);margin-bottom:16px;box-shadow:0 4px 20px #10283f08}.lead{border-top:4px solid #006f70}.answer{font-size:1.12rem;font-weight:550;white-space:pre-wrap;overflow-wrap:anywhere}.eyebrow{font-size:.72rem;font-weight:750;letter-spacing:.12em;color:#006f70;text-transform:uppercase}.links{list-style:none;padding:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.links a{display:block;padding:10px;border:1px solid #d9e2e9;border-radius:7px;text-decoration:none;background:#f7f9fb}.links a:hover{background:#e7f4f1}.metadata{font-size:.82rem;overflow-wrap:anywhere;color:#526477}footer{font-size:.78rem;color:#526477;margin-top:24px}@media(max-width:620px){.links{grid-template-columns:1fr}}`;
function shell(title,description,body){
 return '<!doctype html>\n<html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow,noarchive"><meta name="description" content="'+esc(description)+'"><title>'+esc(title)+'</title><link rel="stylesheet" href="/ap-review.css"></head><body><header><a href="/ap-eapcet/">Tiny Steps Academy · AP EAPCET</a><small>SEARCH ARCHITECTURE REVIEW</small></header><main>'+body+'<footer>Local review only · Not a public release · Historical 2026 academic reference</footer></main></body></html>\n';
}
function render(r){
 const trail=breadcrumbIds(r).map(id=>id===r.id?'<span aria-current="page">'+esc(r.h1)+'</span>':link(id)).join('<span aria-hidden="true"> / </span>');
 const sections=r.sections.map(s=>'<section class="panel"><h2>'+esc(s.heading)+'</h2><p>'+esc(s.body)+'</p></section>').join('');
 const related=r.links.map(id=>'<li>'+link(id)+'</li>').join('');
 const sources=r.sources.map(s=>'<li><a href="'+esc(s.url)+'">'+esc(s.label)+'</a></li>').join('');
 return shell(r.title+' — review',r.description,'<p class="notice">Internal development review. 2026 historical reference; 2027 syllabus reconciliation, independent faculty review and release approval pending.</p><nav class="crumb" aria-label="Breadcrumb">'+trail+'</nav><article><section class="lead"><p class="eyebrow">'+esc(r.kind)+' · AP EAPCET</p><h1>'+esc(r.h1)+'</h1><p class="answer">'+esc(r.answer)+'</p></section>'+sections+'<section class="panel"><h2>Official references</h2><ul>'+sources+'</ul></section><section class="panel"><h2>Related preparation resources</h2><ul class="links">'+related+'</ul></section></article><aside class="panel metadata"><h2>Proposed search metadata</h2><p>Intended canonical URL: '+esc(r.canonical)+'</p><p>Planned structured data: WebPage and BreadcrumbList (manifest only). No live canonical or structured data emitted by this review.</p><p>Publication status: held. '+esc(r.contentDepth??'programme or guide review')+'</p></aside>');
}
export function buildApSearchReview(out=outputRoot){
 const audit=auditApSearchRoutes(publicRoutes.map(r=>r.path));
 if(publicSitemap().includes('/ap-eapcet/'))throw Error('AP route leaked into existing public sitemap');
 const plan=apPublicationPlan();
 if(plan.approvedCount!==0||plan.urls.length||plan.sitemap!==null||plan.deployAuthorized)throw Error('Publication hold changed');
 const files=[];
 function write(file,data){const target=resolve(out,file);mkdirSync(dirname(target),{recursive:true});writeFileSync(target,data);files.push(file);}
 for(const r of apSearchRoutes)write(r.path.slice(1)+'index.html',render(r));
 write('index.html',shell('AP EAPCET search review','Local candidate page index.','<h1>AP EAPCET search architecture review</h1><p>Inspect '+audit.routeCount+' non-indexable static candidate pages.</p><p>'+link('ap-home')+'</p>'));
 write('404.html',shell('Page not found — AP review','Unknown review route.','<h1>Page not found</h1><p>'+link('ap-home')+'</p>'));
 write('ap-review.css',css);
 write('robots.txt','User-agent: *\nDisallow: /\n');
 write('review-manifest.json',JSON.stringify({mode:plan.mode,audit,approvedCount:0,sitemap:null,deployAuthorized:false,routes:apSearchRoutes.map(r=>({id:r.id,path:r.path,canonical:r.canonical,title:r.title,description:r.description,contentFingerprint:r.contentFingerprint,hold:plan.rows.find(x=>x.id===r.id).hold,sharedContentCandidates:r.sharedContentCandidates??null,plannedSchema:plannedSchema(r.id)}))},null,2)+'\n');
 return {out,audit,files};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const r=buildApSearchReview();console.log('AP local search review: '+r.audit.routeCount+' candidate routes; zero indexable. '+r.out);
}
