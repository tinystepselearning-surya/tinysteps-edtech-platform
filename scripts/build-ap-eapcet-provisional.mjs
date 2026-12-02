// Explicit student-only build. Output is an AP subtree, never a complete Firebase hosting site.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,readFileSync,existsSync,readdirSync,lstatSync} from 'node:fs';
import {resolve,dirname,relative,sep} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {build} from 'vite';
import {ilpPublicBundleGuard} from './ilp-public-bundle-guard.mjs';
import {apSearchRoutes,breadcrumbIds,plannedSchema,auditApSearchRoutes} from '../packages/academy/site/ap-eapcet-search.mjs';
import {provisionalPracticeInventory} from '../packages/academy/assessment/ap-eapcet-governance.mjs';
import {inventory,learning,units,sources,subjects,streams,references,cards,lessons} from '../apps/ap-eapcet-review/src/data.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
export const outputRoot=resolve(root,'apps/ap-eapcet-provisional/dist');
const reviewRoot=resolve(root,'apps/ap-eapcet-review');
const assessment=resolve(root,'packages/academy/assessment');
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const notice='2026 syllabus reference. Independent faculty review and 2027 syllabus verification are pending. Original practice, not official papers or a secure examination.';
const byId=new Map(apSearchRoutes.map(r=>[r.id,r]));
export function studentSnapshot(){
 const questions=provisionalPracticeInventory(),baselineIds=new Set(inventory.config.questions.map(q=>q.id));
 const config={exam:inventory.config.exam,baselineCycle:inventory.config.baselineCycle,streams:inventory.config.streams,chapters:inventory.config.chapters,publicationReady:false,syllabusComplete:false};
 const cleanUnits=units.map(u=>({id:u.id,title:u.title,subject:u.subject,sourceSections:u.sourceSections,conceptClusters:u.conceptClusters.map(c=>({id:c.id,title:c.title}))}));
 const cleanLessons=lessons.map(l=>({id:l.id,unitId:l.unitId,title:l.title,blocks:l.blocks.map(b=>({kind:b.kind,text:b.text}))}));
 return {questions,baselineIds:[...baselineIds],config,units:cleanUnits,sources:Object.fromEntries(Object.entries(sources).map(([s,v])=>[s,{url:v.url}])),subjects,streams,references:references.map(r=>({id:r.id,unitId:r.unitId,subject:r.subject,summary:r.summary,misconception:r.misconception})),cards:cards.map(c=>({id:c.id,unitId:c.unitId,subject:c.subject,front:c.front,back:c.back})),lessons:cleanLessons,rows:learning.rows.map(r=>({unitId:r.unitId,referenceId:r.referenceId}))};
}
function studentModule(snapshot){
 return `import {planApChapterSet} from ${JSON.stringify(resolve(assessment,'ap-eapcet-bank.mjs'))};
import {apRevisionPriorities,planApAdaptiveDrill} from ${JSON.stringify(resolve(assessment,'ap-eapcet-revision.mjs'))};
import {apMockCapacity,planApMockSeries} from ${JSON.stringify(resolve(assessment,'ap-eapcet-mock-series.mjs'))};
const data=${JSON.stringify(snapshot)};
export const {subjects,streams,units,sources,questions,references,cards,lessons}=data;
const baseline=new Set(data.baselineIds);
export const inventory={config:{...data.config,questions:questions.filter(q=>baseline.has(q.id))}};
export const learning={config:{...data.config,questions},rows:data.rows};
export const unitById=new Map(units.map(u=>[u.id,u]));
export const views=['overview','chapters','revision','questions','mock','performance'];
export function scope(stream){if(!Object.hasOwn(streams,stream))throw Error('Unknown stream');return units.filter(u=>streams[stream].subjects.includes(u.subject)&&Object.hasOwn(u.sourceSections,stream));}
export function questionScope(stream){const ids=new Set(scope(stream).map(u=>u.id));return questions.filter(q=>ids.has(q.chapterId));}
export function unitResources(id){if(!unitById.has(id))throw Error('Unknown unit');return {lessons:lessons.filter(l=>l.unitId===id),reference:references.find(r=>r.unitId===id),questions:questions.filter(q=>q.chapterId===id),sharedLessonCandidates:0,sharedMcqCandidates:0,externalCandidates:0};}
export function getView(hash){const v=String(hash).replace(/^#/,'');return views.includes(v)?v:'overview';}
export function formatTime(seconds){const n=Math.max(0,Math.ceil(seconds));return [Math.floor(n/3600),Math.floor(n%3600/60),n%60].map(x=>String(x).padStart(2,'0')).join(':');}
export function makePractice(stream,opts){return planApChapterSet(learning,stream,opts);}
export function makeAdaptive(stream,opts){return planApAdaptiveDrill(learning,stream,opts);}
export function priorities(stream,attempts){return apRevisionPriorities(learning,stream,attempts);}
export function mockCapacity(stream){return apMockCapacity(inventory,stream);}
export function makeSeries(stream){return planApMockSeries(inventory,stream,{count:2,seed:'ap-review-v1'});}
export function attemptEvidence(result,sequence){return result.review.filter(q=>q.seconds>0||q.response!==null).map((q,i)=>({attemptId:'review-'+sequence+'-'+i,questionId:q.id,outcome:q.outcome,seconds:q.seconds}));}
`;
}
const css='*{box-sizing:border-box}body{margin:0;background:#f3f6fa;color:#132d43;font:16px/1.65 system-ui,sans-serif}header{background:#10283f;color:white;padding:16px clamp(16px,5vw,64px);display:flex;gap:16px;align-items:center;flex-wrap:wrap}header a{color:white}main{max-width:1050px;margin:auto;padding:clamp(16px,4vw,48px)}h1{font-size:clamp(1.8rem,5vw,3.2rem);line-height:1.12;letter-spacing:-.04em}h2{font-size:1.3rem;line-height:1.3}a{color:#006f70;overflow-wrap:anywhere}a:focus-visible{outline:3px solid #006f70;outline-offset:3px}.notice{background:#fff9ed;border:1px solid #dbc293;padding:12px;border-radius:10px;font-size:.87rem}.panel{background:white;border:1px solid #d7e0e9;border-radius:14px;padding:clamp(16px,3vw,28px);margin:16px 0}.hero{border-top:4px solid #006f70}.action{display:inline-block;padding:10px 16px;border-radius:8px;background:#006f70;color:white;text-decoration:none;font-weight:650}.links{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;list-style:none;padding:0}.links a{display:block;padding:10px;background:#edf3f6;border-radius:8px}.crumb,footer{font-size:.85rem;color:#526477}p{overflow-wrap:anywhere}@media(max-width:620px){.links{grid-template-columns:1fr}}';
export function guideMarkup(r){
 const indexable=r.kind==='programme'||r.kind==='stream'||r.kind==='guide';
 const answer=r.id==='ap-question-bank'?'Explore 545 original questions: 495 assistant-reviewed and 50 author-checked additions. Independent faculty review is pending.':r.id==='ap-mock-tests'?'Practise two question-ID-disjoint historical-format papers within each stream. Each paper has 160 questions and a three-hour timer. Keys are available on your device; this is self-study, not secure examination delivery.':r.answer;
 const sections=r.sections.map(s=>({heading:s.heading,body:s.body.replace('the internal bank is awaiting academic release approval','the provisional bank is available for self-study').replace('The local draft bank contains 495 original MCQs.','The practice bank contains 545 original MCQs, including 50 author-checked additions.').replace('The internal engine supports two question-ID-disjoint papers per stream; public test delivery is not available.','The practice engine offers two question-ID-disjoint papers per stream; this is not secure test delivery.')}));
 const links=r.links.map(id=>'<li><a href="'+esc(byId.get(id).path)+'">'+esc(byId.get(id).h1)+'</a></li>').join('');
 const trail=breadcrumbIds(r).map(id=>id===r.id?esc(r.h1):'<a href="'+esc(byId.get(id).path)+'">'+esc(byId.get(id).h1)+'</a>').join(' / ');
 // No inline scripts: compatible with the existing Academy CSP.
 const html='<!doctype html><html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="'+(indexable?'index,follow':'noindex,follow')+'"><title>'+esc(r.title)+'</title><meta name="description" content="'+esc(r.description)+'"><link rel="canonical" href="'+esc(r.canonical)+'"><link rel="stylesheet" href="/ap-eapcet/guide.css"></head><body><header><a href="/">Tiny Steps Academy</a><a href="/jee/">JEE Main</a><a href="/ap-eapcet/">AP EAPCET</a><a href="/ap-eapcet/practice/">Student workspace</a></header><main>'+(r.path==='/ap-eapcet/'?'':'<nav class="crumb" aria-label="Breadcrumb">'+trail+'</nav>')+'<article><section class="panel hero"><h1>'+esc(r.h1)+'</h1><p>'+esc(answer)+'</p><a class="action" href="/ap-eapcet/practice/">Open free practice workspace</a></section><p class="notice">'+esc(notice)+'</p>'+sections.map(s=>'<section class="panel"><h2>'+esc(s.heading)+'</h2><p>'+esc(s.body)+'</p></section>').join('')+'<section class="panel"><h2>Official references</h2><ul>'+r.sources.map(s=>'<li><a href="'+esc(s.url)+'">'+esc(s.label)+'</a></li>').join('')+'</ul></section><section class="panel"><h2>Explore related resources</h2><ul class="links">'+links+'</ul></section></article><footer>Historical 2026 reference · Tiny Steps Academy</footer></main></body></html>';
 return {html,indexable};
}
export async function buildApProvisional(out=outputRoot){
 out=resolve(out);assert.ok(!existsSync(out)||readdirSync(out).length===0,'Use a new or empty AP artifact directory; never overwrite a complete site');
 const snapshot=studentSnapshot();assert.equal(snapshot.questions.length,545);assert.equal(snapshot.baselineIds.length,495);
 auditApSearchRoutes();
 const subtree=resolve(out,'ap-eapcet'),practice=resolve(subtree,'practice');mkdirSync(subtree,{recursive:true});
 const virtual='\0ap-provisional-student-data';
 let intercepted=false;
 await build({root:reviewRoot,configFile:false,mode:'ap-public-practice',base:'/ap-eapcet/practice/',publicDir:false,logLevel:'warn',plugins:[ilpPublicBundleGuard(),{
  name:'ap-public-student-data',enforce:'pre',
  resolveId(id,importer){if(id==='./data.mjs'&&importer?.endsWith('/src/main.jsx')){intercepted=true;return virtual;}},
  load(id){if(id===virtual)return studentModule(snapshot);},
  transformIndexHtml(html){return html.replace('noindex,nofollow,noarchive','noindex,follow').replace('Internal Tiny Steps Academy AP EAPCET learning and assessment review. Historical 2026 draft resources; not a public release.','AP EAPCET original practice, revision and timed mock tests based on the historical 2026 syllabus. Faculty review pending.').replace('AP EAPCET | Tiny Steps Academy — review','AP EAPCET Practice | Tiny Steps Academy').replace('</head>','<link rel="canonical" href="https://academy.tinystepslearning.com/ap-eapcet/practice/"></head>').replace('AP EAPCET development review','AP EAPCET practice').replace('internal learning workspace','learning workspace');}
 }],build:{outDir:practice,emptyOutDir:true}});
 assert.ok(intercepted,'Student data isolation failed');
 const paths=[],indexable=[];
 for(const r of apSearchRoutes){const {html,indexable:i}=guideMarkup(r),file=resolve(out,r.path.slice(1),'index.html');mkdirSync(dirname(file),{recursive:true});writeFileSync(file,html);paths.push(r.path);if(i)indexable.push(r.canonical);}
 writeFileSync(resolve(subtree,'guide.css'),css);
 const files=[];function walk(dir){for(const name of readdirSync(dir).sort()){const p=resolve(dir,name),stat=lstatSync(p);assert.ok(!stat.isSymbolicLink());if(stat.isDirectory())walk(p);else{const path=relative(out,p).split(sep).join('/');assert.ok(path.startsWith('ap-eapcet/'));const bytes=readFileSync(p);if(path.endsWith('.js'))assert.doesNotMatch(bytes.toString(),/assistant-rederivation-not-independent-faculty|reviewerReferences|facultyQueue|expectedOptions|reviewMethod/,'Internal evidence leaked');files.push({path,sha256:createHash('sha256').update(bytes).digest('hex')});}}}walk(subtree);
 const manifest={mode:'PROVISIONAL_AP_STUDENT_SUBTREE',historicalCycle:2026,currentCycleVerified:false,facultyApproved:false,officialExam:false,questionCount:545,mockPool:495,routeCount:paths.length+1,indexable,files,deployAuthorized:false};
 // Manifest is outside hosting subtree and is not itself a public resource.
 writeFileSync(resolve(out,'ap-provisional-manifest.json'),JSON.stringify(manifest,null,2)+'\n');
 return manifest;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){const out=process.argv[2]??outputRoot;const m=await buildApProvisional(out);console.log(JSON.stringify({mode:m.mode,questions:m.questionCount,routes:m.routeCount,indexable:m.indexable.length,files:m.files.length},null,2));}
