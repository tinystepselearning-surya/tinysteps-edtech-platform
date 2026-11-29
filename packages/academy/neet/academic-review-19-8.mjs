import {historicalNeetSharedRecords} from './integration-shared-cohort.mjs';
import {createHash} from 'node:crypto';
import registry from './registry.json' with {type:'json'};
import {biologyDraft} from './biology-inventory.mjs';
import {depthInventory} from './depth-review.mjs';
import {newDepthInventory} from './mock-readiness.mjs';
import {gapInventory} from './gap-closure.mjs';
import {finalTargetInventory,finalTargetAudit,allocateFinalBlueprints,finalLexicalReview} from './final-target-19-7c.mjs';
const need=(ok,msg)=>{if(!ok)throw Error(msg)};
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const chapters=new Map(registry.chapters.map(c=>[c.id,c]));
const subjects=['physics','chemistry','biology'];
const authored=()=>[...newDepthInventory(),...gapInventory(),...finalTargetInventory()];
export function academicReviewBank(shared){
 shared=historicalNeetSharedRecords(shared);
 const audit=finalTargetAudit(shared),raw=new Map();
 for(const q of biologyDraft.questions)raw.set(q.id,{stem:q.stem,choices:q.choices.map(text=>({text,rationale:null})),correct:q.correct,solution:q.solution??null,difficulty:q.difficulty,conceptIds:[q.concept]});
 for(const q of depthInventory())raw.set(q.id,{stem:q.stem,choices:q.choices.map(({text,rationale})=>({text,rationale})),correct:q.choices.findIndex(c=>c.correct),solution:null,difficulty:q.difficulty,conceptIds:[q.conceptId]});
 for(const q of authored())raw.set(q.id,{stem:q.stem,choices:q.choices.map(({text,rationale})=>({text,rationale})),correct:q.correct,solution:q.solution??null,difficulty:q.difficulty,conceptIds:[q.conceptId]});
 for(const q of shared){if(q?.body?.kind!=='question'||raw.has(q.id)||q.body.answer?.type!=='single-choice')continue;const a=q.body.answer;if(!Array.isArray(a.choices))continue;raw.set(q.id,{stem:q.body.stem,choices:a.choices.map(({text,rationale})=>({text,rationale})),correct:a.choices.findIndex(c=>c.id===a.correctId),solution:q.body.solution??null,difficulty:q.body.difficulty,conceptIds:q.conceptIds});}
 const bank=audit.rows.map(row=>{const q=raw.get(row.id);need(q&&Array.isArray(q.choices)&&q.choices.length===4&&Number.isInteger(q.correct)&&q.correct>=0&&q.correct<4&&Array.isArray(q.conceptIds),'Invalid review item '+row.id);const payload={...row,...q};return {...payload,fingerprint:hash(payload),academicStatus:'unreviewed',publicationReady:false}});
 need(new Set(bank.map(q=>q.id)).size===bank.length,'Duplicate review identity');
 return bank;
}
export function blindReviewPacket(bank,subject,unitId){
 need(subjects.includes(subject),'Unknown review subject');
 if(unitId!==undefined)need(registry.units.some(u=>u.id===unitId&&u.subject===subject),'Unknown review unit');
 return bank.filter(q=>q.subject===subject&&(!unitId||q.unitId===unitId)).map(q=>({id:q.id,fingerprint:q.fingerprint,subject:q.subject,unitId:q.unitId,chapterId:q.chapterId??null,conceptIds:q.conceptIds.slice(),stem:q.stem,choices:q.choices.map(c=>c.text),publicationReady:false}));
}
// Evidence binds the answer check to the exact content, including choice order and rationales.
// A matching answer is evidence, never faculty authentication or publication authority.
export function evaluateAnswerEvidence(bank,evidence){
 need(Array.isArray(evidence),'Expected evidence array');const byId=new Map(bank.map(q=>[q.id,q])),seen=new Set();
 return evidence.map(e=>{const q=byId.get(e.id);need(q&&!seen.has(e.id),'Unknown or duplicate evidence '+e.id);seen.add(e.id);
 need(e.fingerprint===q.fingerprint,'Stale evidence '+e.id);
 need(Number.isInteger(e.independentAnswer)&&e.independentAnswer>=0&&e.independentAnswer<4&&typeof e.reasoning==='string'&&e.reasoning.trim()&&typeof e.reviewer==='string'&&e.reviewer.trim(),'Incomplete evidence '+e.id);
 return {id:q.id,fingerprint:q.fingerprint,reviewer:e.reviewer,independentAnswer:e.independentAnswer,storedAnswer:q.correct,reasoning:e.reasoning,answerAgreement:e.independentAnswer===q.correct,status:e.independentAnswer===q.correct?'answer-agrees-pending-faculty':'answer-discrepancy',facultyApproved:false,publicationReady:false};
 });
}
export function reviewSummary(shared){
 const bank=academicReviewBank(shared),hints=finalLexicalReview(shared),byId=new Map(bank.map(q=>[q.id,q]));
 const detail=Object.fromEntries(subjects.map(s=>{const qs=bank.filter(q=>q.subject===s);return [s,{count:qs.length,missingOptionRationales:qs.filter(q=>q.choices.some(c=>!c.rationale?.trim())).length,missingStandaloneSolution:qs.filter(q=>!q.solution?.trim()).length,answerPositions:[0,1,2,3].map(i=>qs.filter(q=>q.correct===i).length),difficulty:Object.fromEntries([...new Set(qs.map(q=>q.difficulty??'unspecified'))].map(d=>[d,qs.filter(q=>(q.difficulty??'unspecified')===d).length]))}]}));
 const sourceOrder=authored(),cyclicWindows=[];for(let i=0;i+7<sourceOrder.length;i++){const window=sourceOrder.slice(i,i+8);if(window.every(q=>q.subject===window[0].subject)&&window.every((q,j)=>q.correct===(window[0].correct+j)%4))cyclicWindows.push({first:window[0].id,last:window[7].id,subject:window[0].subject});}
 const papers=allocateFinalBlueprints(shared,6).map(p=>({id:p.id,questions:p.rows.length,subjects:Object.fromEntries(subjects.map(s=>{const qs=p.rows.filter(q=>q.subject===s).map(q=>byId.get(q.id));return [s,{count:qs.length,representedUnits:new Set(qs.map(q=>q.unitId)).size,difficulty:Object.fromEntries([...new Set(qs.map(q=>q.difficulty??'unspecified'))].map(d=>[d,qs.filter(q=>(q.difficulty??'unspecified')===d).length]))}]})),publicationReady:false,studentAccessible:false}));
 return {referenceCycle:2026,currentCycleVerified:false,total:bank.length,subjectDetail:detail,lexicalHints:hints,cyclicWindows,papers,facultyApproved:0,publicationReady:false,fullMockEnabled:false};
}
