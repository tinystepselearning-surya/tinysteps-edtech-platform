// AR02–AR04: isolated candidate. No network, database access or production publishing.
import {createHash} from 'node:crypto';
export const origin='https://admissions.tinystepslearning.com';
export const root='/sri-rama/achievements/';
const categories=Object.freeze({iit:'IIT admissions',nit:'NIT admissions',engineering:'Engineering admissions','neet-medical':'NEET and medical-related admissions',eapcet:'EAPCET admissions',intermediate:'Intermediate examination results',other:'Other reported admissions'});
const streams=new Set(['Junior MPC','Junior BiPC','Junior MEC','Junior CEC','Senior MPC','Senior BiPC','Senior MEC','Senior CEC']);
const clean=(v,max=180)=>typeof v==='string'&&v.trim()===v&&v.length>0&&v.length<=max&&!/[\u0000-\u001f\u007f]/.test(v);
const nullableText=v=>v===null||clean(v);
const positive=v=>Number.isSafeInteger(v)&&v>0;
const digest=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const normal=v=>v?.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')??'';
const key=r=>[normal(r.student_name),r.exam_year,r.category_key,normal(r.stream),normal(r.institution)].join('|');
const assert=(ok,msg)=>{if(!ok)throw Error(msg);};
const exactKeys=(value,keys)=>value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===keys.length&&keys.every(k=>Object.hasOwn(value,k));
const publicFields=['record_id','student_name','category_key','exam_year','stream','score','maximum_marks','reported_rank','rank_type','institution','course_attended','course_duration','course_paid_or_free','source'];
// Approval packet is prepared privately by an authorized reviewer. Explicit booleans are
// necessary, not proof of actual consent; operator must independently verify evidence.
export function normalize(packet){
 assert(exactKeys(packet,['schema_version','organization_key','records'])&&packet.schema_version===1&&packet.organization_key==='sri-raama'&&Array.isArray(packet.records)&&packet.records.length<=366,'Invalid academic approval packet');
 const seen=new Set(),claims=new Set(),facts=[],holds={};
 for(const r of packet.records){
  assert(r&&typeof r==='object'&&/^SR-\d{4}$/.test(r.record_id)&&!seen.has(r.record_id),'Invalid or repeated source ID');
  seen.add(r.record_id);
  const hold=reason=>{holds[reason]=(holds[reason]??0)+1;};
  if(r.organization_key!=='sri-raama'||r.import_batch_id!=='sri-raama-historical-v1'||r.schema_version!==1){hold('wrong_source');continue;}
  if(r.publication_approved!==true||r.publication_status!=='approved'||r.verification_status!=='verified'||r.consent_verified!==true){hold('approval_required');continue;}
  if(r.academic_evidence_verified!==true||r.duplicate_review_completed!==true||r.course_disclosure_verified!==true||r.post_result_written_consent_verified!==true){hold('evidence_required');continue;}
  if(!clean(r.student_name)||!Object.hasOwn(categories,r.category_key)||![2023,2024,2025].includes(r.exam_year)||!clean(r.source)||!clean(r.course_attended)||!clean(r.course_duration)||!['paid','free'].includes(r.course_paid_or_free)||!nullableText(r.stream)||!nullableText(r.institution)||!nullableText(r.rank_type)){hold('incomplete_fields');continue;}
  if(r.score_inconsistent!==false||!((r.score===null&&r.maximum_marks===null)||(Number.isSafeInteger(r.score)&&r.score>=0&&positive(r.maximum_marks)&&r.score<=r.maximum_marks))){hold('invalid_score');continue;}
  if(r.category_key==='intermediate'&&(!streams.has(r.stream)||r.score===null||r.reported_rank!==null||r.rank_type!==null||r.maximum_marks!==(r.stream.startsWith('Senior')?1000:r.stream==='Junior MPC'?470:r.stream==='Junior BiPC'?440:500))){hold('invalid_intermediate');continue;}
  if(r.category_key!=='intermediate'&&!clean(r.institution)){hold('missing_destination');continue;}
  if(r.reported_rank!==null&&(!positive(r.reported_rank)||!clean(r.rank_type)||r.rank_classification_verified!==true)){hold('rank_unverified');continue;}
  if(r.reported_rank===null&&r.rank_type!==null){hold('rank_unverified');continue;}
  const k=key(r);assert(!claims.has(k),'Repeated approved achievement; reconcile before generating any page');claims.add(k);
  const fact=Object.fromEntries(publicFields.map(f=>[f,r[f]]));
  facts.push(Object.freeze({...fact,percentage:r.category_key==='intermediate'?Math.round(r.score/r.maximum_marks*10000)/100:null}));
 }
 facts.sort((a,b)=>b.exam_year-a.exam_year||a.record_id.localeCompare(b.record_id));
 return {facts,holds,sourceCount:packet.records.length};
}
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const link=(path,title)=>'<a href="'+esc(path)+'">'+esc(title)+'</a>';
export function plan(packet){
 const {facts,holds,sourceCount}=normalize(packet);
 const routes=[{path:root,title:'Sri Raama academic achievement records',facts}];
 const add=(suffix,title,items)=>{if(items.length)routes.push({path:root+'records/'+suffix+'/',title,facts:items});};
 for(const [category,label] of Object.entries(categories))add('exam/'+category,label+' | Sri Raama',facts.filter(r=>r.category_key===category));
 for(const year of [2023,2024,2025])add('year/'+year,'Sri Raama academic achievements '+year,facts.filter(r=>r.exam_year===year));
 return {routes,holds,sourceCount,approvedCount:facts.length};
}
export function renderCandidate(route,routes){
 const {title,facts,path}=route;
 const nav=routes.filter(r=>r.path!==path).map(r=>link(r.path,r.title)).join(' · ');
 const table=facts.length?'<div class="table-scroll"><table><caption>Approved historical achievement records, not a complete cohort or success rate</caption><thead><tr>'+['Student','Year','Category / stream','Marks','Reported rank','Institution','Course attended','Duration / fee status','Source'].map(h=>'<th scope="col">'+h+'</th>').join('')+'</tr></thead><tbody>'+facts.map(r=>'<tr><th scope="row">'+esc(r.student_name)+'</th>'+[r.exam_year,categories[r.category_key]+(r.stream?' / '+r.stream:''),r.score===null?'Not supplied':r.score+'/'+r.maximum_marks+(r.percentage===null?'':' ('+r.percentage+'%)'),r.reported_rank===null?'Not supplied':r.reported_rank+' — '+r.rank_type,r.institution??'Not supplied',r.course_attended,r.course_duration+' / '+r.course_paid_or_free,r.source].map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>':'<p>No achievement records have cleared the publication checks. Historical records will appear only after verification and approval.</p>';
 return '<!doctype html><html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>'+esc(title)+'</title><meta name="description" content="'+esc('Historical Sri Raama academic outcomes — '+title)+'"><link rel="stylesheet" href="/assets/results.css"></head><body><main><p class="eyebrow">SRI RAAMA EDUCATIONAL INSTITUTIONS</p><h1>'+esc(title)+'</h1><p>Historical institutional results. These are not outcomes of newly launched Tiny Steps Academy courses or guarantees of future performance.</p><nav aria-label="Achievement records">'+nav+'</nav><section><h2>Academic achievements</h2>'+table+'</section></main></body></html>';
}
export const css=':root{font:16px/1.6 system-ui,sans-serif;color:#18283c;background:#f5f7fa}*{box-sizing:border-box}main{max-width:1200px;margin:auto;padding:clamp(20px,5vw,64px)}h1{font-size:clamp(28px,4vw,48px);line-height:1.15}h2{font-size:24px}.eyebrow{color:#a52c35;font-size:12px;font-weight:700;letter-spacing:.12em}nav{padding:18px 0;display:flex;flex-wrap:wrap;gap:10px}a{color:#8d2630}section{background:white;border:1px solid #dbe2e9;border-radius:12px;padding:clamp(12px,3vw,30px)}.table-scroll{overflow:auto}table{border-collapse:collapse;width:100%;text-align:left}caption{text-align:left;margin-bottom:14px}th,td{padding:12px;border-bottom:1px solid #e0e5eb;vertical-align:top}thead{background:#e9eef4}@media(max-width:600px){table{font-size:14px}th,td{padding:8px}}';
export function manifest(p){
 return {mode:'LOCAL_REVIEW_ONLY',publicationEnabled:false,sourceCount:p.sourceCount,approvedCount:p.approvedCount,holds:p.holds,routes:p.routes.map(r=>({path:r.path,canonicalCandidate:origin+r.path,indexEligible:false,factCount:r.facts.length,contentSha256:digest(renderCandidate(r,p.routes))}))};
}
