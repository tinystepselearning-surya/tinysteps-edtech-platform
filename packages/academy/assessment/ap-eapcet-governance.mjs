// Faculty evidence workbench: local evidence only, never authentication or release authority.
import {buildApQualityRegister,qualityGapCandidates} from './ap-eapcet-quality.mjs';
import {inventory} from '../../../apps/ap-eapcet-review/src/data.mjs';
const need=(x,m)=>{if(!x)throw Error(m);};
const text=x=>typeof x==='string'&&x.trim().length>0&&x.length<=2000;
const levels=['foundation','application','challenge'];
export function facultyQueue(){
 const reg=buildApQualityRegister();
 const questions=new Map([...inventory.config.questions,...qualityGapCandidates].map(q=>[q.id,q]));
 return reg.rows.map(r=>({id:r.id,subject:r.subject,chapterId:r.chapterId,fingerprint:r.fingerprint,review:r.assistantAnswerCheck,question:structuredClone(questions.get(r.id)),answerReason:r.answerReason,optionRationales:r.optionRationale,historicalClause:r.historicalClause,faculty:'pending'}));
}
export function reconcileFacultyEvidence(records=[],queue=facultyQueue()){
 need(Array.isArray(records),'Review records required');
 const byId=new Map(queue.map(q=>[q.id,q])),seen=new Set(),current=[],stale=[];
 for(const r of records){
  need(r&&text(r.recordId)&&!seen.has(r.recordId)&&text(r.reviewerRef)&&text(r.evidenceRef)&&text(r.note)&&['accept','revise','reject'].includes(r.decision)&&levels.includes(r.proposedDifficulty)&&typeof r.fingerprint==='string'&&/^[a-f0-9]{64}$/.test(r.fingerprint)&&byId.has(r.questionId),'Invalid faculty record');
  seen.add(r.recordId);
  (byId.get(r.questionId).fingerprint===r.fingerprint?current:stale).push(structuredClone(r));
 }
 const rows=queue.map(q=>{
  const decisions=current.filter(r=>r.questionId===q.id),latest=new Map();
  for(const r of decisions)latest.set(r.reviewerRef,r);
  const votes=[...latest.values()],accept=votes.filter(r=>r.decision==='accept'),difficulties=new Set(accept.map(r=>r.proposedDifficulty));
  const status=votes.some(r=>r.decision==='revise'||r.decision==='reject')?'changes-requested':accept.length>=2&&difficulties.size===1?'two-local-references-agree':accept.length>=2?'calibration-disagreement':votes.length?'awaiting-second-reference':'pending';
  return {id:q.id,subject:q.subject,chapterId:q.chapterId,fingerprint:q.fingerprint,status,reviewerReferences:votes.length,proposedDifficulty:status==='two-local-references-agree'?accept[0].proposedDifficulty:null,facultyApproved:false,publicationEligible:false};
 });
 return {rows,current,stale,summary:{total:rows.length,pending:rows.filter(r=>r.status==='pending').length,localAgreement:rows.filter(r=>r.status==='two-local-references-agree').length,changesRequested:rows.filter(r=>r.status==='changes-requested').length,stale:stale.length,facultyApproved:0},authority:'unverified-local-reviewer-references',deployAuthorized:false};
}
export function calibrationReport(attempts=[],queue=facultyQueue()){
 need(Array.isArray(attempts),'Attempt evidence required');const byId=new Map(queue.map(q=>[q.id,q])),seen=new Set(),groups=new Map(),stale=[];
 for(const a of attempts){
  need(a&&text(a.attemptId)&&!seen.has(a.attemptId)&&text(a.participantRef)&&byId.has(a.questionId)&&typeof a.fingerprint==='string'&&/^[a-f0-9]{64}$/.test(a.fingerprint)&&[null,0,1,2,3].includes(a.response)&&Number.isFinite(a.seconds)&&a.seconds>=0&&a.seconds<=10800,'Invalid calibration evidence');seen.add(a.attemptId);
  if(byId.get(a.questionId).fingerprint!==a.fingerprint){stale.push(a.attemptId);continue;}
  if(!groups.has(a.questionId))groups.set(a.questionId,new Map());
  const g=groups.get(a.questionId);if(!g.has(a.participantRef))g.set(a.participantRef,a); // first exposure only, input in chronological order
 }
 return {rows:queue.map(q=>{
  const a=[...(groups.get(q.id)?.values()??[])],attempted=a.filter(x=>x.response!==null),correct=attempted.filter(x=>x.response===q.question.answer).length,n=attempted.length,p=n?correct/n:null;
  const selections=[0,1,2,3].map(i=>attempted.filter(x=>x.response===i).length);
  const times=attempted.map(x=>x.seconds).sort((a,b)=>a-b),median=n?(times[Math.floor((n-1)/2)]+times[Math.floor(n/2)])/2:null;
  return {id:q.id,fingerprint:q.fingerprint,exposures:a.length,attempted:n,unanswered:a.length-n,correct,facility:p,optionSelections:selections,medianSeconds:median,advisory:n<30?'insufficient-sample':p>=.8?'easier':p<.4?'harder':'moderate',calibrated:false};
 }),stale,minimumAttempted:30,method:'first exposure per supplied participant reference; descriptive only, no validated discrimination or population inference',deployAuthorized:false};
}
export function provisionalPracticeInventory(){
 const queue=facultyQueue(),reg=buildApQualityRegister();
 need(queue.length===545&&reg.summary.assistantRederived===495&&reg.summary.newAuthorChecked===50&&reg.summary.withAllOptionRationales===545,'Incomplete provisional inventory');
 return queue.map(({question:q,review,subject,optionRationales})=>({id:q.id,chapterId:q.chapterId,conceptId:q.conceptId??null,subject,difficulty:q.difficulty??null,type:q.type,stem:q.stem,options:q.options.slice(),answer:q.answer,solution:q.solution,choiceExplanations:Object.fromEntries(q.options.map((option,i)=>[option,optionRationales[i]])),review:'pending',practiceStatus:review==='rederived'?'assistant-reviewed':'author-checked'}));
}
