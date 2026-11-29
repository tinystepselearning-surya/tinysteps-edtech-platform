// 22B.6: internal historical draft assessment only. No public authorization.
import math from '../content/ap-eapcet-mock-mathematics.json' with {type:'json'};
import botany from '../content/ap-eapcet-mock-botany.json' with {type:'json'};
import zoology from '../content/ap-eapcet-mock-zoology.json' with {type:'json'};
export const apMockExpansion=[...math,...botany,...zoology];
const profiles={engineering:{mathematics:80,physics:40,chemistry:40},'agriculture-pharmacy':{botany:40,zoology:40,physics:40,chemistry:40}};
const unique=xs=>new Set(xs).size===xs.length;
const norm=s=>s.normalize('NFC').replace(/\s+/gu,' ').trim();
function need(ok,msg){if(!ok)throw Error(msg);}
function randomFor(seed){let h=2166136261;for(const c of seed){h^=c.codePointAt(0);h=Math.imul(h,16777619);}let x=h>>>0||1;return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296;};}
function shuffle(xs,r){const a=xs.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
export function buildApMockInventory(revision,crosswalk,added=apMockExpansion){
 need(revision.config.exam==='ap-eapcet'&&revision.config.baselineCycle===2026&&revision.publicationReady===false&&crosswalk.referenceCycle===2026,'Historical draft required');
 const units=new Map(crosswalk.units.map(u=>[u.id,u]));
 need(units.size===123&&added.length===116,'Unexpected inventory');
 for(const [s,n] of Object.entries({mathematics:60,botany:32,zoology:24}))need(added.filter(q=>q.subject===s).length===n,'Expansion count mismatch');
 for(const q of added){const u=units.get(q.chapterId);need(u?.subject===q.subject&&u.conceptClusters.some(c=>c.id===q.conceptId)&&/^ap26-mock-(math|bot|zoo)-\d{3}$/.test(q.id)&&['foundation','application','challenge'].includes(q.difficulty)&&q.sourceStatus==='historical-cluster-candidate','Invalid expansion link');}
 const questions=[...revision.config.questions,...added];
 need(unique(questions.map(q=>q.id))&&unique(questions.map(q=>norm(q.stem))),'Duplicate AP item');
 for(const q of questions)need(units.has(q.chapterId)&&q.type==='single-correct-mcq'&&q.origin==='original-academy-draft'&&q.review==='pending'&&q.stem.trim()&&q.solution.trim()&&q.options.length===4&&q.options.every(o=>o.trim())&&unique(q.options.map(o=>norm(o).toLowerCase()))&&Number.isInteger(q.answer)&&q.answer>=0&&q.answer<4,'Invalid AP item '+q.id);
 const config={...revision.config,questions:structuredClone(questions),syllabusComplete:false,publicationReady:false};
 return {config,summary:{questions:questions.length,added:added.length,subjects:Object.fromEntries([...new Set(crosswalk.units.map(u=>u.subject))].map(s=>[s,questions.filter(q=>units.get(q.chapterId).subject===s).length])),unitsWithTwo:crosswalk.units.filter(u=>questions.filter(q=>q.chapterId===u.id).length>=2).length},facultyApproved:false,clauseCoverageVerified:false,publicationReady:false};
}
function getScope(inventory,stream,excludeIds){
 need(Object.hasOwn(profiles,stream)&&Array.isArray(excludeIds)&&excludeIds.every(id=>typeof id==='string'),'Invalid stream or exclusions');
 const c=inventory.config,excluded=new Set(excludeIds),quota=profiles[stream];
 need(c.exam==='ap-eapcet'&&c.baselineCycle===2026&&c.publicationReady===false,'Draft inventory required');
 const units=c.chapters.filter(u=>Object.hasOwn(quota,u.subject)&&u.streams.includes(stream));
 const ids=new Set(units.map(u=>u.id));
 const pool=c.questions.filter(q=>ids.has(q.chapterId)&&!excluded.has(q.id));
 need(unique(pool.map(q=>q.id)),'Duplicate pool item');
 return {quota,units,pool};
}
export function apMockCapacity(inventory,stream,{excludeIds=[],chapterCoverage=true}={}){
 need(typeof chapterCoverage==='boolean','Invalid coverage flag');
 const {quota,units,pool}=getScope(inventory,stream,excludeIds);
 const subjects=Object.entries(quota).map(([subject,required])=>{
  const chapterCounts=units.filter(u=>u.subject===subject).map(u=>({unitId:u.id,available:pool.filter(q=>q.chapterId===u.id).length}));
  const available=chapterCounts.reduce((n,c)=>n+c.available,0);
  const quotaCapacity=Math.floor(available/required);
  const chapterCapacity=chapterCounts.length&&chapterCounts.length<=required?Math.min(...chapterCounts.map(c=>c.available)):0;
  return {subject,required,available,quotaCapacity,chapterCapacity,chapterCounts,capacity:chapterCoverage?Math.min(quotaCapacity,chapterCapacity):quotaCapacity};
 });
 return {stream,chapterCoverage,capacity:Math.min(...subjects.map(s=>s.capacity)),subjects,publicationReady:false};
}
export function planApMockSeries(inventory,stream,{count=2,seed='ap-mock-2026',excludeIds=[],chapterCoverage=true}={}){
 need(Number.isInteger(count)&&count>=1&&count<=5&&typeof seed==='string'&&seed.length>=1&&seed.length<=128,'Invalid mock series configuration');
 const capacity=apMockCapacity(inventory,stream,{excludeIds,chapterCoverage});
 if(capacity.capacity<count)return {stream,requested:count,capacity,complete:false,papers:[],reason:'insufficient-independent-capacity',publicationReady:false};
 const {quota,units,pool}=getScope(inventory,stream,excludeIds),r=randomFor(seed+':'+stream);
 const papers=Array.from({length:count},(_,i)=>({id:'ap26-internal-'+stream+'-'+(i+1),stream,ordinal:i+1,seed,durationSeconds:10800,items:[],mode:'internal-draft',publicationReady:false}));
 for(const [subject,required] of Object.entries(quota)){
  const chapterUnits=units.filter(u=>u.subject===subject);
  const queues=new Map(chapterUnits.map(u=>[u.id,shuffle(pool.filter(q=>q.chapterId===u.id),r)]));
  const selected=papers.map(()=>[]);
  // Reserve one item for every heading on EVERY paper before filling any remaining slots.
  if(chapterCoverage)for(const u of chapterUnits)for(let p=0;p<count;p++)selected[p].push(queues.get(u.id).shift());
  // Fill evenly across papers. Prefer underrepresented chapters and new tagged clusters.
  for(let slot=selected[0].length;slot<required;slot++)for(let p=0;p<count;p++){
   const chosen=selected[p],seen=new Set(chosen.map(q=>q.conceptId).filter(Boolean)),counts=new Map();
   for(const q of chosen)counts.set(q.chapterId,(counts.get(q.chapterId)||0)+1);
   const eligible=shuffle(chapterUnits.filter(u=>queues.get(u.id).length),r).sort((a,b)=>(counts.get(a.id)||0)-(counts.get(b.id)||0));
   need(eligible.length,'Capacity invariant failed');
   const queue=queues.get(eligible[0].id);
   const idx=queue.findIndex(q=>q.conceptId&&!seen.has(q.conceptId));
   chosen.push(queue.splice(idx<0?0:idx,1)[0]);
  }
  for(let p=0;p<count;p++)papers[p].items.push(...shuffle(selected[p],r).map(q=>{
   const order=shuffle([0,1,2,3],r);return {...structuredClone(q),subject,options:order.map(i=>q.options[i]),answer:order.indexOf(q.answer)};
  }));
 }
 for(const paper of papers){
  need(paper.items.length===160,'Invalid paper length');
  paper.coverage={headings: new Set(paper.items.map(q=>q.chapterId)).size,expectedHeadings:units.length,taggedClusters:new Set(paper.items.map(q=>q.conceptId).filter(Boolean)).size,difficulty:Object.fromEntries(['foundation','application','challenge','unclassified'].map(d=>[d,paper.items.filter(q=>(q.difficulty??'unclassified')===d).length]))};
 }
 need(unique(papers.flatMap(p=>p.items.map(q=>q.id))),'Repeated question across series');
 return {stream,requested:count,capacity,complete:true,papers,reason:'internal-preview-only',publicationReady:false,facultyApproved:false,clauseCoverageVerified:false};
}
// Public access is intentionally not implemented, even if historical quotas are met.
export function publicApMockStatus(){return {available:false,reason:'official-clause-review-faculty-approval-and-release-required',publicationReady:false};}
