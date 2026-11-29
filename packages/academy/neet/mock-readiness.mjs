import {historicalNeetSharedRecords} from './integration-shared-cohort.mjs';
import registry from './registry.json' with {type:'json'};
import physics from './depth-physics-19-7.json' with {type:'json'};
import chemistry from './depth-chemistry-19-7.json' with {type:'json'};
import biology from './depth-biology-19-7.json' with {type:'json'};
import {biologyDraft} from './biology-inventory.mjs';
import {depthInventory} from './depth-review.mjs';
import {auditSharedCandidates} from './shared-candidate-audit.mjs';
const need=(ok,msg)=>{if(!ok)throw Error(msg)};
const norm=s=>s.trim().normalize('NFC').toLowerCase().replace(/\s+/g,' ');
const units=new Map(registry.units.map(u=>[u.id,u]));
const chapters=new Map(registry.chapters.map(c=>[c.id,c]));
const quota=Object.freeze({physics:45,chemistry:45,biology:90});
const targets=Object.freeze({physics:300,chemistry:300,biology:600});
const subjects=Object.keys(quota);
const priorBio=biologyDraft.questions.map(q=>({id:q.id,subject:'biology',unitId:chapters.get(q.chapter).unitId,chapterId:q.chapter,conceptId:q.concept,stem:q.stem,source:'prior-timed-draft'}));
const priorDepth=depthInventory().map(q=>({id:q.id,subject:'biology',unitId:chapters.get(q.chapterId).unitId,chapterId:q.chapterId,conceptId:q.conceptId,stem:q.stem,source:'prior-supplemental-draft'}));
export function validateNewDepth(batches){
 const ids=new Set([...priorBio,...priorDepth].map(q=>q.id)),stems=new Set([...priorBio,...priorDepth].map(q=>norm(q.stem))),rows=[];
 for(const batch of batches){
  need(batch?.schemaVersion===1&&batch.referenceCycle===2026&&Array.isArray(batch.questions),'Invalid batch');
  for(const q of batch.questions){
   need(typeof q.id==='string'&&q.id.startsWith('neet19-7-')&&!ids.has(q.id)&&q.status==='draft'&&q.publicationReady===false,'Invalid question identity or authority: '+q.id);ids.add(q.id);
   const u=units.get(q.unitId);need(u&&subjects.includes(q.subject)&&u.subject===q.subject,'Invalid subject/unit: '+q.id);
   if(q.subject==='biology'){const c=chapters.get(q.chapterId);need(c&&c.unitId===q.unitId&&c.concepts.some(k=>k.id===q.conceptId),'Invalid Biology concept: '+q.id)}
   else need(q.chapterId===undefined&&u.reuse?.conceptIds.includes(q.conceptId),'Invalid shared concept: '+q.id);
   need(typeof q.stem==='string'&&q.stem.trim()&&!stems.has(norm(q.stem)),'Duplicate or empty stem: '+q.id);stems.add(norm(q.stem));
   need(['foundation','application','challenge'].includes(q.difficulty)&&Array.isArray(q.choices)&&q.choices.length===4&&q.choices.every(c=>typeof c.text==='string'&&c.text.trim()&&typeof c.rationale==='string'&&c.rationale.trim())&&new Set(q.choices.map(c=>norm(c.text))).size===4&&Number.isInteger(q.correct)&&q.correct>=0&&q.correct<4,'Invalid MCQ: '+q.id);
   rows.push(structuredClone(q));
  }
 }
 return rows;
}
const authored=validateNewDepth([physics,chemistry,biology]);
export function newDepthInventory(){return structuredClone(authored)}
export function newDepthQuestions(subject,unitId,chapterId){
 need(subjects.includes(subject),'Unknown subject');
 if(unitId!==undefined)need(units.get(unitId)?.subject===subject,'Invalid unit');
 if(chapterId!==undefined)need(subject==='biology'&&chapters.has(chapterId)&&(!unitId||chapters.get(chapterId).unitId===unitId),'Invalid chapter');
 return authored.filter(q=>q.subject===subject&&(!unitId||q.unitId===unitId)&&(!chapterId||q.chapterId===chapterId)).map(({correct,choices,...q})=>({...structuredClone(q),choices:choices.map(c=>c.text)}))
}
export function newDepthFeedback(id,index){
 const q=authored.find(x=>x.id===id);need(q&&Number.isInteger(index)&&index>=0&&index<4,'Invalid response');return {correct:index===q.correct,correctIndex:q.correct,choices:structuredClone(q.choices),publicationReady:false}
}
export function mockReadinessAudit(sharedRecords,additionalBatches=[]){
 sharedRecords=historicalNeetSharedRecords(sharedRecords);
 need(Array.isArray(additionalBatches),'Invalid additional batches');
 const expanded=additionalBatches.length?validateNewDepth([physics,chemistry,biology,...additionalBatches]):authored;
 const audit=auditSharedCandidates(sharedRecords),raw=new Map();
 for(const r of sharedRecords)if(r?.body?.kind==='question'&&!raw.has(r.id))raw.set(r.id,r);
 const shared=audit.candidates.map(c=>({id:c.id,subject:c.subject,unitId:c.unitIds[0],conceptId:c.conceptIds[0],stem:raw.get(c.id).body.stem,source:'shared-structural-candidate'}));
 const inputs=[...priorBio,...priorDepth,...expanded.map(q=>({...q,source:'new-original-draft'})),...shared];
 const usedIds=new Set(),usedStems=new Set(),rows=[],excluded=[];
 for(const q of inputs){const key=norm(q.stem);if(usedIds.has(q.id)||usedStems.has(key)){excluded.push({id:q.id,reason:'exact-normalized-id-or-stem-overlap'});continue}usedIds.add(q.id);usedStems.add(key);rows.push(q)}
 const detail=Object.fromEntries(subjects.map(s=>{const selected=rows.filter(q=>q.subject===s);return [s,{priorOriginal:[...priorBio,...priorDepth].filter(q=>q.subject===s).length,newOriginal:expanded.filter(q=>q.subject===s).length,sharedCandidates:shared.filter(q=>q.subject===s).length,uniqueDraftCandidates:selected.length,approved:0,quota:quota[s],target:targets[s],targetGap:Math.max(0,targets[s]-selected.length),fivePaperGap:Math.max(0,5*quota[s]-selected.length),representedUnits:new Set(selected.map(q=>q.unitId)).size}]}));
 const structuralPaperCeiling=Math.min(...subjects.map(s=>Math.floor(detail[s].uniqueDraftCandidates/quota[s])));
 return {referenceCycle:2026,currentCycleVerified:false,publicationReady:false,fullMockEnabled:false,approvedPaperCapacity:0,structuralPaperCeiling,subjects:detail,excluded,sharedAudit:audit.counts,uniqueDraftCandidates:rows.length,rows:rows.map(({id,subject,unitId,chapterId,source})=>({id,subject,unitId,...(chapterId?{chapterId}:{}),source}))}
}
// ID-only offline allocation. No question payload, answer key, attempt, or student exam.
export function allocateOfflineBlueprints(sharedRecords,count,additionalBatches=[]){
 const audit=mockReadinessAudit(sharedRecords,additionalBatches);
 need(Number.isInteger(count)&&count>=1&&count<=audit.structuralPaperCeiling,'Insufficient distinct structural candidates for requested paper count');
 const pools=new Map(subjects.map(s=>[s,new Map()]));
 for(const q of audit.rows){const group=pools.get(q.subject);const list=group.get(q.unitId)??[];list.push(q);group.set(q.unitId,list)}
 const papers=[];
 for(let i=0;i<count;i++){const selected=[];for(const s of subjects){const groups=[...pools.get(s).values()];let n=0;while(n<quota[s]){let progressed=false;for(const g of groups){if(!g.length)continue;selected.push(g.shift());n++;progressed=true;if(n===quota[s])break}need(progressed,'Insufficient group capacity')}}
 papers.push({id:'offline-blueprint-'+(i+1),mode:'ID_ONLY_DRAFT_CAPACITY',referenceCycle:2026,minutes:180,maximumMarks:720,rows:selected,publicationReady:false,studentAccessible:false})}
 return papers
}
