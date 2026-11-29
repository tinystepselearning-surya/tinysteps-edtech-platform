// 22B.5 — local, deterministic revision and speed-practice domain; no persistence or release authority.
import library from '../content/ap-eapcet-revision-library.json' with {type:'json'};
import pcm from '../content/ap-eapcet-revision-gap-pcm-a.json' with {type:'json'};
import cz from '../content/ap-eapcet-revision-gap-cz.json' with {type:'json'};
import depth from '../content/ap-eapcet-revision-depth.json' with {type:'json'};
import {planApChapterSet} from './ap-eapcet-bank.mjs';
export const apRevisionReferences=library;
export const apRevisionQuestions=[...pcm,...cz,...depth];
const norm=s=>s.normalize('NFC').replace(/\s+/gu,' ').trim();
const unique=xs=>new Set(xs).size===xs.length;
function need(ok,msg){if(!ok)throw Error(msg);}
export function buildApRevision(bank,crosswalk,references=library,added=apRevisionQuestions){
 need(bank.config.exam==='ap-eapcet'&&bank.publicationReady===false&&crosswalk.referenceCycle===2026,'Historical AP draft required');
 const units=new Map(crosswalk.units.map(u=>[u.id,u]));
 const clusters=new Map(crosswalk.units.flatMap(u=>u.conceptClusters.map(c=>[c.id,u.id])));
 need(units.size===123&&clusters.size===329,'Unexpected historical registry');
 need(references.length===units.size&&unique(references.map(r=>r.id))&&unique(references.map(r=>r.unitId)),'One unique revision reference per unit required');
 for(const r of references)need(units.get(r.unitId)?.subject===r.subject&&r.review==='pending'&&r.summary.trim()&&r.misconception.trim()&&r.kind===(['mathematics','physics','chemistry'].includes(r.subject)?'formula-or-principle':'concept-reference'),'Invalid revision reference');
 need(added.length===106,'Revision batch size mismatch');
 for(const q of added)need(/^ap26-revision-q-\d{3}$/.test(q.id)&&clusters.get(q.conceptId)===q.chapterId&&units.get(q.chapterId)?.subject===q.subject&&['foundation','application','challenge'].includes(q.difficulty)&&q.review==='pending'&&q.sourceStatus==='historical-cluster-candidate','Invalid question linkage');
 const questions=[...bank.config.questions,...added];
 need(unique(questions.map(q=>q.id))&&unique(questions.map(q=>norm(q.stem))),'Duplicate question');
 for(const q of questions)need(units.has(q.chapterId)&&q.type==='single-correct-mcq'&&q.origin==='original-academy-draft'&&q.review==='pending'&&q.stem.trim()&&q.solution.trim()&&q.options.length===4&&q.options.every(o=>o.trim())&&unique(q.options.map(o=>norm(o).toLowerCase()))&&Number.isInteger(q.answer)&&q.answer>=0&&q.answer<4,'Invalid question '+q.id);
 const missingBefore=[...clusters.keys()].filter(id=>!bank.config.questions.some(q=>q.conceptId===id));
 const missingAfter=[...clusters.keys()].filter(id=>!questions.some(q=>q.conceptId===id));
 const cards=references.flatMap(r=>{const u=units.get(r.unitId);return [
  {id:r.id+'-recall',unitId:u.id,subject:r.subject,front:'Recall one key formula or principle: '+u.title,back:r.summary,review:'pending',kind:'reference-recall',sourceId:r.id},
  {id:r.id+'-trap',unitId:u.id,subject:r.subject,front:'What is a common error or condition to check: '+u.title+'?',back:r.misconception,review:'pending',kind:'misconception',sourceId:r.id}
 ];});
 const rows=crosswalk.units.map(u=>{const items=questions.filter(q=>q.chapterId===u.id);return {unitId:u.id,subject:u.subject,questionCount:items.length,referenceId:references.find(r=>r.unitId===u.id).id,cardIds:cards.filter(c=>c.unitId===u.id).map(c=>c.id),missingClusterIds:u.conceptClusters.filter(c=>!items.some(q=>q.conceptId===c.id)).map(c=>c.id),review:'pending',publicationReady:false};});
 const config={...bank.config,questions:structuredClone(questions),syllabusComplete:false,publicationReady:false};
 return {config,rows,cards:structuredClone(cards),references:structuredClone(references),summary:{questions:questions.length,added:added.length,references:references.length,formulaOrPrinciple:references.filter(r=>r.kind==='formula-or-principle').length,flashcards:cards.length,previouslyUntagged:missingBefore.length,remainingUntagged:missingAfter.length,closedTagGaps:missingBefore.filter(id=>!missingAfter.includes(id)).length,clustersWithTaggedQuestions:clusters.size-missingAfter.length,subjects:Object.fromEntries([...new Set(crosswalk.units.map(u=>u.subject))].map(subject=>[subject,questions.filter(q=>units.get(q.chapterId).subject===subject).length]))},facultyApproved:false,clauseCoverageVerified:false,publicationReady:false};
}
// Attempt evidence is supplied by the caller, using correctness calculated from a completed scored session.
// No user identity, persistence, prediction or automated scheduling.
export function apRevisionPriorities(revision,stream,attempts=[]){
 const c=revision.config;need(Object.hasOwn(c.streams,stream)&&Array.isArray(attempts),'Invalid revision request');
 const units=new Map(c.chapters.filter(u=>u.streams.includes(stream)&&Object.hasOwn(c.streams[stream],u.subject)).map(u=>[u.id,u]));
 const qs=new Map(c.questions.map(q=>[q.id,q]));
 const seen=new Set(),records=new Map();
 for(const a of attempts){
  need(typeof a.attemptId==='string'&&a.attemptId.trim()&&!seen.has(a.attemptId)&&qs.has(a.questionId)&&['correct','incorrect','unanswered'].includes(a.outcome)&&Number.isFinite(a.seconds)&&a.seconds>=0&&a.seconds<=10800,'Invalid attempt evidence');
  seen.add(a.attemptId);const q=qs.get(a.questionId);if(!units.has(q.chapterId))continue;
  if(!records.has(q.chapterId))records.set(q.chapterId,[]);
  records.get(q.chapterId).push({...a,conceptId:q.conceptId});
 }
 return [...units.values()].map(u=>{
  const all=records.get(u.id)||[],recent=all.slice(-5);
  const errors=recent.filter(a=>a.outcome!=='correct').length,slow=recent.filter(a=>a.outcome==='correct'&&a.seconds>67.5).length;
  const correct=recent.filter(a=>a.outcome==='correct').length;
  const state=!recent.length?'unpractised':errors?'review-errors':slow?'review-speed':'maintain';
  const priority=errors?3:slow?2:!recent.length?1:0;
  return {unitId:u.id,subject:u.subject,state,priority,attempts:recent.length,errors,slow,correct,accuracy:recent.length?correct/recent.length:null,weakConceptIds:[...new Set(recent.filter(a=>a.outcome!=='correct'||a.seconds>67.5).map(a=>a.conceptId).filter(Boolean))],referenceId:revision.rows.find(r=>r.unitId===u.id).referenceId};
 }).sort((a,b)=>b.priority-a.priority||b.errors-a.errors||b.slow-a.slow||a.unitId.localeCompare(b.unitId));
}
export function planApAdaptiveDrill(revision,stream,{attempts=[],chapterIds,limit=10,excludeIds=[],seed='ap-revision-1'}={}){
 need(Number.isInteger(limit)&&limit>=1&&limit<=60,'Invalid drill size');
 const priorities=apRevisionPriorities(revision,stream,attempts);
 const eligible=new Set(priorities.map(p=>p.unitId));
 need(chapterIds===undefined||(Array.isArray(chapterIds)&&chapterIds.length>0&&unique(chapterIds)&&chapterIds.every(id=>eligible.has(id))),'Invalid chapter scope');
 need(Array.isArray(excludeIds)&&excludeIds.every(id=>typeof id==='string'),'Invalid exclusions');
 const scope=chapterIds?priorities.filter(p=>chapterIds.includes(p.unitId)):priorities;
 const excluded=new Set(excludeIds);
 const available=scope.filter(p=>revision.config.questions.some(q=>q.chapterId===p.unitId&&!excluded.has(q.id)));
 const selected=available.slice(0,Math.min(limit,5));
 if(!selected.length)return {stream,requested:limit,selected:0,missing:limit,complete:false,items:[],cells:[],durationSeconds:0,reason:'no-eligible-items',priorities:scope,publicationReady:false};
 // Select weak concepts first in each chapter where available; fallback to all questions in the selected chapters.
 const weak=new Map(selected.map(p=>[p.unitId,new Set(p.weakConceptIds)]));
 const focused=revision.config.questions.filter(q=>!excluded.has(q.id)&&weak.get(q.chapterId)?.has(q.conceptId));
 const first=focused.length?planApChapterSet({...revision,config:{...revision.config,questions:focused}},stream,{chapterIds:selected.map(p=>p.unitId),limit:Math.min(limit,focused.length),seed:seed+'-focus'}):{items:[]};
 const firstIds=first.items.map(q=>q.id);
 const rest=first.items.length<limit?planApChapterSet(revision,stream,{chapterIds:selected.map(p=>p.unitId),limit:limit-first.items.length,excludeIds:[...excluded,...firstIds],seed:seed+'-rest'}):{items:[]};
 const items=[...first.items,...rest.items],cells=selected.map(p=>({unitId:p.unitId,selected:items.filter(q=>q.chapterId===p.unitId).length,reason:p.state}));
 const errorReview=selected.some(p=>p.state==='review-errors'),speedReview=selected.some(p=>p.state==='review-speed');
 const targetSeconds=errorReview?90:speedReview?60:67.5;
 return {stream,requested:limit,selected:items.length,missing:limit-items.length,complete:items.length===limit&&cells.every(c=>c.selected>0),items,cells,durationSeconds:Math.ceil(items.length*targetSeconds),targetSeconds,reason:errorReview?'accuracy-first':speedReview?'speed-focus':'mixed-recall',priorities:scope,publicationReady:false};
}
