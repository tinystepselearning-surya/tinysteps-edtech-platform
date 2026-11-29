// R05A: read-only release reconciliation and production search inventory. No Firebase credentials.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,readdirSync,lstatSync} from 'node:fs';
import {resolve,join,relative,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';

export const origin='https://academy.tinystepslearning.com';
// Pin to the independently CI-verified premium landing release now observed on Hosting.
export const accepted='711fb9b5a502de6a2c8b664576f2312138d66c2a';
export const acceptedRun=46291007069;
export function integrityGate(summary,expectedFiles){return summary.fetchFailures===0&&summary.critical===0&&summary.matchingFiles===expectedFiles;}
const sha=b=>createHash('sha256').update(b).digest('hex');
export function historicalBaseline(path,bytes){
 const original=sha(bytes);
 if(path==='/jee-main/mathematics/coordinate-geometry/'){
  assert.equal(original,'ad0f575507707b2142fe48fb2e1278067fa79672d278b7a52a9f8e39da9cc542');
  const at=18156,old=Buffer.from('189.18440237676216'),replacement=Buffer.from('189.18440237676214');
  assert.deepEqual(bytes.subarray(at,at+old.length),old);
  const corrected=Buffer.concat([bytes.subarray(0,at),replacement,bytes.subarray(at+old.length)]);
  assert.equal(sha(corrected),'e600cb1797576359d68d2653ceec5a0b0d34e6750e0f32956e1e02affacd831a');
  return {bytes:corrected,reason:'Single verified historical SVG coordinate digit; no other bytes changed',original};
 }
 if(path==='/sitemap.xml'){
  assert.equal(original,'0990c8ad4d134bd25df2fc1126141c25bb1d920834fd90f28328a323c7ee657d');
  let count=0;const corrected=Buffer.from(bytes.toString('utf8').replace(/(<url><loc>[^<]+<\/loc>)(?!<\/url>)/g,(_,entry)=>{count++;return entry+'</url>';}));
  assert.equal(count,8);assert.equal(sha(corrected),'e31b7226806d6cd7b5c08f0505bb6604021941c06b5134a44fe9514592b75252');
  return {bytes:corrected,reason:'Eight precisely reconstructed missing URL closing tags; unchanged URL set',original};
 }
 return {bytes,reason:null,original};
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const attr=(tag,key)=>{const m=tag.match(new RegExp('\\b'+key+'\\s*=\\s*(?:"([^"]*)"|\\x27([^\\x27]*)\\x27|([^\\s>]+))','i'));return m?(m[1]??m[2]??m[3]):null;};
const plain=s=>s.replace(/<[^>]*>/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
const tags=(s,t)=>[...s.matchAll(new RegExp('<'+t+'\\b[^>]*>','gi'))].map(m=>m[0]);
export const route=p=>p==='index.html'?'/':p.endsWith('/index.html')?'/'+p.slice(0,-10):'/'+p;
export function inspectHtml(html,header=''){
 // Only document head titles are page metadata. SVG <title> is accessible diagram text.
 const head=html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1]??'';
 const title=[...head.matchAll(/<title\b[^>]*>([\s\S]*?)<\/title>/gi)].map(m=>plain(m[1]));
 const h1=[...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map(m=>plain(m[1]));
 const meta=tags(head,'meta'),links=tags(head,'link');
 const getMeta=name=>meta.filter(x=>(attr(x,'name')??'').toLowerCase()===name).map(x=>attr(x,'content')??'');
 const robots=[...getMeta('robots'),...getMeta('googlebot'),header].join(',').toLowerCase();
 const noindex=/(?:^|[\s,;:])(?:noindex|none)(?:$|[\s,;])/.test(robots);
 const canonical=links.filter(x=>(attr(x,'rel')??'').toLowerCase().split(/\s+/).includes('canonical')).map(x=>attr(x,'href'));
 const schema=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].filter(m=>attr(m[1],'type')==='application/ld+json').map(m=>{try{JSON.parse(m[2]);return true}catch{return false}});
 return {title,h1,description:getMeta('description'),canonical,robots,noindex,schemaCount:schema.length,invalidSchema:schema.filter(x=>!x).length,anchors:tags(html,'a').map(x=>attr(x,'href')).filter(Boolean)};
}
// Explicit /404.html is a real Hosting file; missing/excluded URLs must return 404.
export function expectedProductionStatus(kind){return kind==='excluded'?404:200;}
export function classifyPath(path){
 if(path==='/')return 'academy';
 for(const [prefix,id] of [['/jee-advanced/','jee-advanced'],['/neet/','neet'],['/tg-eapcet/','tg-eapcet'],['/ap-eapcet/','ap-eapcet'],['/classes-6-10/','school-stem']])if(path.startsWith(prefix))return id;
 return 'jee-main-and-shared';
}
export function sitemap(xml){
 const urls=[...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map(m=>m[1].replaceAll('&amp;','&'));
 assert.equal(new Set(urls).size,urls.length,'duplicate sitemap entries');
 for(const u of urls){const p=new URL(u);assert.equal(p.origin,origin);assert.equal(p.search+p.hash,'');}
 return urls;
}
export function strictSitemap(xml){
 // The actual builder emits only a declaration, one urlset, and simple url/loc entries.
 const body=xml.match(/^<\?xml version="1\.0" encoding="UTF-8"\?>\s*<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">([\s\S]*)<\/urlset>\s*$/);
 assert.ok(body,'Invalid sitemap envelope');
 assert.equal(body[1].replace(/<url>\s*<loc>[^<]+<\/loc>\s*<\/url>/g,'').trim(),'','Invalid sitemap URL structure');
 return sitemap(xml);
}
export function evaluatePage({path,html,header,indexed}){
 const m=inspectHtml(html,header),findings=[];
 const issue=(code,severity)=>findings.push({code,severity});
 if(indexed&&m.noindex)issue('INDEXED_ROUTE_HAS_NOINDEX','critical');
 if(!indexed&&!m.noindex)issue('HELD_ROUTE_MISSING_NOINDEX','critical');
 if(m.title.length!==1||!m.title[0])issue('MISSING_OR_MULTIPLE_TITLE',indexed?'high':'review');
 if(indexed){
  if(m.h1.length!==1||!m.h1[0])issue('INDEXED_STATIC_H1_MISSING_OR_MULTIPLE','high');
  if(m.description.length!==1||!m.description[0])issue('INDEXED_DESCRIPTION_MISSING_OR_MULTIPLE','high');
  if(m.canonical.length!==1||m.canonical[0]!==origin+path)issue('INDEXED_CANONICAL_MISMATCH','high');
 }else if(m.h1.length===0)issue('HELD_ROUTE_REQUIRES_RENDERED_CONTENT_REVIEW','review');
 if(m.invalidSchema)issue('INVALID_JSON_LD','high');
 return {...m,findings};
}
export function assertExactInventory(actual,expected){assert.equal(new Set(actual).size,actual.length,'duplicate actual path');assert.equal(new Set(expected).size,expected.length,'duplicate manifest path');assert.deepEqual([...actual].sort(),[...expected].sort(),'artifact inventory mismatch');}
function scan(root){const names=[];function visit(d){for(const n of readdirSync(d).sort()){const p=join(d,n),s=lstatSync(p);assert.ok(!s.isSymbolicLink(),p);if(s.isDirectory())visit(p);else{assert.ok(s.isFile());names.push(relative(root,p).split(sep).join('/'));}}}visit(root);return names;}
// Retry only a mismatched expected file, and require two consecutive exact responses.
// Keep the original failure evidence; never accept a different digest as equivalent.
export async function recheckFile(path,initial,expectedHash,request,delay=()=>Promise.resolve()){
 const summarize=res=>({status:res.status??null,sha256:res.body?sha(res.body):null,csp:res.csp??null,error:res.error??null,headers:res.diagnostics??{}});
 const attempts=[summarize(initial)];
 if(attempts[0].sha256===expectedHash||initial.status!==200)return {response:initial,attempts,converged:false};
 let consecutive=0,last=initial;
 for(let i=0;i<4;i++){
  await delay();last=await request(path);attempts.push(summarize(last));
  if(last.status===200&&sha(last.body)===expectedHash&&last.csp===initial.csp)consecutive++;else consecutive=0;
  if(consecutive===2)return {response:last,attempts,converged:true};
 }
 return {response:initial,attempts,converged:false,last};
}
export function byteDifference(expected,actual){
 let start=0;while(start<Math.min(expected.length,actual.length)&&expected[start]===actual[start])start++;
 let end=0;while(end<Math.min(expected.length,actual.length)-start&&expected[expected.length-1-end]===actual[actual.length-1-end])end++;
 return {expectedLength:expected.length,observedLength:actual.length,commonPrefixBytes:start,commonSuffixBytes:end,expectedWindow:expected.subarray(Math.max(0,start-60),Math.min(expected.length,start+180)).toString('utf8'),observedWindow:actual.subarray(Math.max(0,start-60),Math.min(actual.length,start+180)).toString('utf8')};
}
async function readLive(path){
 // Never follow redirects or contact linked external sites.
 try{
  const res=await fetch(origin+path,{redirect:'manual',signal:AbortSignal.timeout(20000),headers:{'user-agent':'TinySteps-R05-Owner-Acceptance/1.0','cache-control':'no-cache'}});
  return {status:res.status,header:res.headers.get('x-robots-tag')??'',csp:res.headers.get('content-security-policy')??'',type:res.headers.get('content-type')??'',diagnostics:Object.fromEntries(['etag','last-modified','age','cache-control','content-encoding','content-length','x-cache','via'].map(k=>[k,res.headers.get(k)])),body:Buffer.from(await res.arrayBuffer())};
 }catch(e){return {error:String(e)};}
}
export async function audit(release,out){
 const manifest=JSON.parse(readFileSync(join(release,'manifest.json'),'utf8')),verification=JSON.parse(readFileSync(join(release,'hosting-verification.json'),'utf8')),config=JSON.parse(readFileSync(join(release,'firebase.unified-public.json'),'utf8'));
 const root=join(release,'site');
 assert.equal(manifest.sourceHead,accepted);assert.equal(manifest.routes,786);assert.equal(manifest.indexable,185);assert.equal(manifest.files.length,831);assert.equal(manifest.programmes.length,6);
 assert.equal(verification.applicationCspViolations,0);assert.equal(verification.screenshotFreeApplicationAcceptance,true);assert.equal(verification.fileHashesVerified,831);
 assert.equal(config.hosting.site,'tiny-steps-academy-7a886');
 assertExactInventory(scan(root),manifest.files.map(f=>f.path));
 const policy=config.hosting.headers.find(h=>h.source==='**').headers.find(h=>h.key==='Content-Security-Policy').value;
 const originalSitemap=readFileSync(join(root,'sitemap.xml'));
 const correctedSitemap=historicalBaseline('/sitemap.xml',originalSitemap).bytes.toString('utf8');
 const indexed=new Set(strictSitemap(correctedSitemap));
 assert.deepEqual([...indexed],sitemap(originalSitemap.toString('utf8')),'Historical sitemap repair changed URL membership');
 assert.equal(indexed.size,185);
 const paths=new Set(manifest.files.map(f=>route(f.path)));
 const report={mode:'READ_ONLY_PRODUCTION_OBSERVATION',origin,acceptedSource:accepted,acceptedWorkflowRun:acceptedRun,observedAt:new Date().toISOString(),expected:{files:831,routes:786,indexable:185},rows:[],findings:[],academicApproval:false,automaticIndexPromotion:false,deployAuthorized:false};
 const add=(row,code,severity)=>row.findings.push({code,severity});
 const queue=manifest.files.map(f=>({...f,requestPath:route(f.path),kind:f.path.endsWith('index.html')?'page':'file'}));
 // Isolate known excluded namespaces and fail-closed behavior.
 for(const requestPath of ['/bitsat/','/owner-review/','/review/academic/','/ap-eapcet/faculty/','/__r05_missing_route__/'])queue.push({requestPath,kind:'excluded'});
 let cursor=0;
 async function worker(){
  while(cursor<queue.length){
   const f=queue[cursor++],p=f.requestPath,row={path:p,kind:f.kind,programme:classifyPath(p),findings:[]};
   let expectedBytes,expectedHash;
   if(f.sha256){
    const original=readFileSync(join(root,f.path));assert.equal(sha(original),f.sha256,'local artifact hash '+f.path);
    const baseline=historicalBaseline(p,original);expectedBytes=baseline.bytes;expectedHash=sha(expectedBytes);
    row.originalArtifactSha256=f.sha256;row.historicalCorrection=baseline.reason;
   }
   const initial=await readLive(p);
   let res=initial;
   if(f.sha256&&initial.status===200&&sha(initial.body)!==expectedHash){
    const recheck=await recheckFile(p,initial,expectedHash,readLive,()=>sleep(900));
    res=recheck.response;row.integrityAttempts=recheck.attempts;
    row.initialMismatch=true;row.converged=recheck.converged;
    // Diagnostic is bounded and contains only public bytes, no credentials or request headers.
    row.byteDifference=byteDifference(expectedBytes,initial.body);
    if(recheck.converged)add(row,'TRANSIENT_BYTE_DRIFT_REVALIDATED','review');
   }
   row.status=res.status??null;
   if(res.error){row.error=res.error;add(row,'FETCH_UNAVAILABLE','blocker');}
   else{
    const expectedStatus=expectedProductionStatus(f.kind);
    if(res.status!==expectedStatus)add(row,'HTTP_STATUS_MISMATCH','critical');
    if(res.csp!==policy)add(row,'SECURITY_POLICY_DRIFT','critical');
    if(f.sha256){row.observedSha256=sha(res.body);row.expectedSha256=expectedHash;row.hashMatches=row.observedSha256===expectedHash;row.originalArtifactHashMatches=row.observedSha256===f.sha256;if(!row.hashMatches)add(row,'DEPLOYED_BYTES_DIFFER_FROM_ACCEPTED_BASELINE','high');else if(row.historicalCorrection)add(row,'VERIFIED_HISTORICAL_BASELINE_CORRECTION','review');}
    if(f.kind==='page'&&res.status===200){
     row.indexed=indexed.has(origin+p);
     const observed=evaluatePage({path:p,html:res.body.toString('utf8'),header:res.header,indexed:row.indexed});
     const {anchors,...meta}=observed;row.metadata=meta;row.findings.push(...observed.findings);
     // Only absolute same-origin links. SPA fragments/relative links need rendered testing.
     for(const href of anchors){if(!href.startsWith('/')&&!href.startsWith(origin+'/'))continue;try{const u=new URL(href,origin);if(u.origin===origin&&!paths.has(u.pathname))add(row,'UNRESOLVED_STATIC_INTERNAL_LINK:'+u.pathname,'review');}catch{add(row,'INVALID_LINK','review');}}
    }
    if(p==='/sitemap.xml'&&res.status===200){try{const live=strictSitemap(res.body.toString('utf8'));row.sitemapCount=live.length;if(live.length!==indexed.size||live.some(u=>!indexed.has(u)))add(row,'SITEMAP_SET_DRIFT','critical');}catch(e){add(row,'INVALID_SITEMAP','critical');}}
   }
   report.rows.push(row);await sleep(160);
  }
 }
 await Promise.all(Array.from({length:4},worker));report.rows.sort((a,b)=>a.path.localeCompare(b.path));
 const pages=report.rows.filter(r=>r.kind==='page'),groups={};
 for(const r of pages){const g=groups[r.programme]??={routes:0,indexed:0,held:0,fetchFailed:0,hashMismatch:0};g.routes++;if(r.indexed===true)g.indexed++;else if(r.indexed===false)g.held++;else g.fetchFailed++;if(r.hashMatches===false)g.hashMismatch++;}
 for(const key of ['title','description']){const map=new Map();for(const r of pages.filter(x=>x.indexed&&x.metadata)){const value=r.metadata[key][0]?.toLowerCase().trim();if(value){const a=map.get(value)??[];a.push(r.path);map.set(value,a);}}for(const [value,rs] of map)if(rs.length>1)report.findings.push({code:'DUPLICATE_INDEXED_'+key.toUpperCase(),severity:'review',value,paths:rs});}
 report.programmes=groups;report.findings.push(...report.rows.flatMap(r=>r.findings.map(f=>({...f,path:r.path}))));
 // R05C/D work queue, not publication authority. One entry per currently held route.
 const heldReview=pages.filter(r=>r.indexed===false).map(r=>({path:r.path,programme:r.programme,observedNoindex:r.metadata?.noindex??null,staticH1:r.metadata?.h1??[],reviewState:'pending',academicEvidence:'pending',currentCycleEvidence:'pending',independentFacultyReview:'pending',renderedExperience:r.metadata?.h1?.length?'not-tested':'required',searchIntent:'pending',citationReview:'pending',indexPromotionAuthorized:false}));
 report.heldReviewCount=heldReview.length;
 report.findingCounts=Object.fromEntries([...new Set(report.findings.map(f=>f.code.split(':')[0]))].map(code=>[code,report.findings.filter(f=>f.code.split(':')[0]===code).length]));
 report.summary={requests:report.rows.length,successfulResponses:report.rows.filter(r=>r.status!==null).length,fetchFailures:report.rows.filter(r=>r.status===null).length,matchingFiles:report.rows.filter(r=>r.hashMatches===true).length,originalArtifactMatches:report.rows.filter(r=>r.originalArtifactHashMatches===true).length,verifiedHistoricalCorrections:report.rows.filter(r=>r.hashMatches&&r.historicalCorrection).length,findings:report.findings.length,critical:report.findings.filter(f=>f.severity==='critical').length};
 report.integrityAccepted=integrityGate(report.summary,manifest.files.length);
 mkdirSync(out,{recursive:true});writeFileSync(join(out,'production-audit.json'),JSON.stringify(report,null,2)+'\n');
 writeFileSync(join(out,'held-route-review.json'),JSON.stringify({mode:'PENDING_REVIEW_ONLY',sourceHead:accepted,publicationAuthorized:false,rows:heldReview},null,2)+'\n');
 console.log('Finding counts: '+JSON.stringify(report.findingCounts));
 console.log('Critical findings: '+JSON.stringify(report.findings.filter(f=>f.severity==='critical')));
 console.log('Integrity mismatch diagnostics: '+JSON.stringify(report.rows.filter(r=>r.initialMismatch||r.hashMatches===false).map(r=>({path:r.path,hashMatches:r.hashMatches,converged:r.converged??false,attempts:r.integrityAttempts??[],byteDifference:r.byteDifference??null}))));
 const md=['# R05A production observation','',JSON.stringify(report.summary),'','| Programme | Routes | Observed sitemap members | Observed held | Unavailable | Hash drift |','|---|---:|---:|---:|---:|---:|',...Object.entries(groups).map(([k,v])=>'| '+k+' | '+[v.routes,v.indexed,v.held,v.fetchFailed,v.hashMismatch].join(' | ')+' |'),'','Full findings: production-audit.json. Static HTML inspection is not rendered browser, accessibility, academic, search-index or conversion acceptance. No release or indexing changes.'];
 writeFileSync(join(out,'summary.md'),md.join('\n')+'\n');console.log(md.join('\n'));
 return report;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 assert.ok(process.argv[2],'Usage: node scripts/academy-r05-production-audit.mjs <verified production baseline package directory> [report directory]');
 const r=await audit(resolve(process.argv[2]),resolve(process.argv[3]??'release-evidence/academy-r05-production-audit'));
 if(!r.integrityAccepted)process.exitCode=2;
}
