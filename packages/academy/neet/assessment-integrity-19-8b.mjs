import {createHmac} from 'node:crypto';
import a from './answer-review-19-8a.json' with {type:'json'};
import b from './answer-review-19-8b.json' with {type:'json'};
import repairs from './remediation-19-8b.json' with {type:'json'};
import {academicReviewBank,evaluateAnswerEvidence} from './academic-review-19-8.mjs';
import {allocateFinalBlueprints} from './final-target-19-7c.mjs';
const need=(ok,msg)=>{if(!ok)throw Error(msg)};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const snapshot=q=>({stem:q.stem,choices:q.choices,correct:q.correct,solution:q.solution,difficulty:q.difficulty,conceptIds:q.conceptIds});
export function cumulativeAnswerReview(shared){
 const bank=academicReviewBank(shared),byId=new Map(bank.map(q=>[q.id,q])),byRepair=new Map(repairs.remediations.map(r=>[r.id,r]));
 need(byRepair.size===repairs.remediations.length,'Duplicate remediation');
 const entries=[...a.evidence,...b.evidence],seen=new Set();
 const checks=entries.map(({snapshot:old,...e})=>{const q=byId.get(e.id),r=byRepair.get(e.id);need(q&&!seen.has(e.id),'Missing or duplicate review '+e.id);seen.add(e.id);
 if(r){need(same(old,r.before)&&same(snapshot(q),r.after)&&r.independentAnswer===e.independentAnswer&&r.facultyApproved===false&&r.publicationReady===false,'Unreconciled remediation '+e.id);}
 else need(same(old,snapshot(q)),'Changed source snapshot '+e.id);
 return {...e,fingerprint:q.fingerprint,reasoning:r?e.reasoning+' Revision: '+r.reason:e.reasoning};
 });
 need([...byRepair.keys()].every(id=>seen.has(id)),'Repair without source review');
 const results=evaluateAnswerEvidence(bank,checks),subjects=Object.fromEntries(['physics','chemistry','biology'].map(s=>[s,{inventory:bank.filter(q=>q.subject===s).length,checked:results.filter(e=>byId.get(e.id).subject===s).length,agreement:results.filter(e=>byId.get(e.id).subject===s&&e.answerAgreement).length}]));
 return {total:bank.length,provisionalChecks:results.length,agreement:results.filter(e=>e.answerAgreement).length,remaining:bank.length-results.length,remediated:byRepair.size,subjects,results,independentFacultyVerified:0,publicationReady:false,fullMockEnabled:false};
}
// Offline deterministic preview only. The caller must provide a distinct private seed per attempt.
// This is not a student endpoint, authorization service, or publication gate.
export function offlineOptionOrder(question,seed,paperId){
 need(typeof seed==='string'&&Buffer.byteLength(seed)>=32,'Private seed must have at least 32 bytes');
 need(typeof paperId==='string'&&paperId.trim()&&question?.id&&/^[a-f0-9]{64}$/.test(question.fingerprint)&&question.choices?.length===4&&Number.isInteger(question.correct)&&question.correct>=0&&question.correct<4,'Invalid offline preview question');
 const entries=question.choices.map((c,i)=>({i,text:c.text,rank:createHmac('sha256',seed).update(JSON.stringify([paperId,question.id,question.fingerprint,i])).digest('hex')}));
 entries.sort((a,b)=>a.rank.localeCompare(b.rank)||a.i-b.i);
 return {question:{id:question.id,stem:question.stem,choices:entries.map(e=>e.text),publicationReady:false},privateMapping:{id:question.id,fingerprint:question.fingerprint,paperId,order:entries.map(e=>e.i),correctIndex:entries.findIndex(e=>e.i===question.correct)}};
}
export function offlineIntegrityAudit(shared,seed){
 const bank=academicReviewBank(shared),byId=new Map(bank.map(q=>[q.id,q]));
 return {mode:'OFFLINE_REVIEW_ONLY',papers:allocateFinalBlueprints(shared,6).map(p=>{
 const items=p.rows.map(row=>offlineOptionOrder(byId.get(row.id),seed,p.id)),positions=items.map(x=>x.privateMapping.correctIndex);
 const cycles=positions.filter((v,i)=>i+7<positions.length&&positions.slice(i,i+8).every((x,j)=>x===(v+j)%4)).length;
 const longestRun=positions.reduce((a,v,i)=>{const run=i>0&&v===positions[i-1]?a.current+1:1;return {current:run,max:Math.max(run,a.max)}},{current:0,max:0}).max;
 return {id:p.id,count:items.length,answerPositions:[0,1,2,3].map(k=>positions.filter(v=>v===k).length),cyclicWindows:cycles,longestRun,publicationReady:false,studentAccessible:false};
 }),fullMockEnabled:false,publicationReady:false};
}
