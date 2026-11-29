import p from './answer-review-19-8c-physics.json' with {type:'json'};
import c from './answer-review-19-8c-chemistry.json' with {type:'json'};
import b1 from './answer-review-19-8c-biology-a.json' with {type:'json'};
import b2 from './answer-review-19-8c-biology-b.json' with {type:'json'};
import repairs from './remediation-19-8c.json' with {type:'json'};
import {academicReviewBank,evaluateAnswerEvidence,reviewSummary} from './academic-review-19-8.mjs';
import {cumulativeAnswerReview,offlineIntegrityAudit} from './assessment-integrity-19-8b.mjs';
import {finalTargetInventory} from './final-target-19-7c.mjs';
const need=(ok,msg)=>{if(!ok)throw Error(msg)};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const snapshot=q=>({stem:q.stem,choices:q.choices,correct:q.correct,solution:q.solution,difficulty:q.difficulty,conceptIds:q.conceptIds});
const revisedReasoning={
 'neet19-7-physics-c048':'At the apex vy=0 while vx remains nonzero and constant; gravity continues to act vertically.',
 'neet19-7-chemistry-c090':'An ordinary tetrahedral sp3 stereogenic centre has four distinguishable substituents; the other arrangements repeat substituents.',
 'neet19-7-chemistry-c096':'Reductive ozonolysis yields aldehydes and ketones whose carbon skeletons reveal the original C=C position.',
 'neet19-7-chemistry-c101':'Dimethyl ether and ethanol both have molecular formula C2H6O, but dimethyl ether has C–O–C connectivity.',
 'neet19-7-biology-c227':'A typical monocot root is polyarch with a well-developed central pith; a typical dicot root has fewer poles and a small or absent pith.',
 'neet19-7-biology-c230':'Uraemia is the clinical syndrome from retained toxins and metabolic derangements in severe renal dysfunction; azotaemia is a biochemical finding.'
};
export function targetExpansionReview(shared){
 const bank=academicReviewBank(shared),byId=new Map(bank.map(q=>[q.id,q])),previous=cumulativeAnswerReview(shared),seen=new Set(previous.results.map(e=>e.id));
 const target=new Set(finalTargetInventory().map(q=>q.id)),byRepair=new Map(repairs.remediations.map(r=>[r.id,r]));
 need(byRepair.size===repairs.remediations.length&&Object.keys(revisedReasoning).length===byRepair.size,'Invalid remediation inventory');
 const evidence=[p,c,b1,b2].flatMap(batch=>{need(batch.schemaVersion===1&&batch.referenceCycle===2026&&batch.publicationReady===false,'Invalid evidence batch');return batch.evidence});
 const checks=evidence.map(({snapshot:old,...e})=>{const q=byId.get(e.id),r=byRepair.get(e.id);need(q&&target.has(e.id)&&!seen.has(e.id),'Unknown or repeated target evidence '+e.id);seen.add(e.id);
 if(r){need(same(old,r.before)&&same(snapshot(q),r.after)&&r.independentAnswer===e.independentAnswer&&r.facultyApproved===false&&r.publicationReady===false&&revisedReasoning[e.id],'Unreconciled remediation '+e.id);}
 else need(same(old,snapshot(q)),'Stale evidence '+e.id);
 return {...e,fingerprint:q.fingerprint,reasoning:r?revisedReasoning[e.id]:e.reasoning};
 });
 need([...byRepair.keys()].every(id=>seen.has(id)),'Unreviewed remediation');
 need(seen.size===target.size&&[...target].every(id=>seen.has(id)),'Incomplete target expansion review');
 const current=evaluateAnswerEvidence(bank,checks),results=[...previous.results,...current];
 const subjects=Object.fromEntries(['physics','chemistry','biology'].map(s=>{const qs=bank.filter(q=>q.subject===s),cs=current.filter(e=>byId.get(e.id).subject===s),rs=results.filter(e=>byId.get(e.id).subject===s);return [s,{inventory:qs.length,newChecks:cs.length,checked:rs.length,agreement:rs.filter(e=>e.answerAgreement).length,remaining:qs.length-rs.length}]}));
 return {total:bank.length,newChecks:current.length,provisionalChecks:results.length,agreement:results.filter(e=>e.answerAgreement).length,remaining:bank.length-results.length,newRemediations:byRepair.size,cumulativeRemediations:previous.remediated+byRepair.size,subjects,results,independentFacultyVerified:0,currentCycleVerified:false,publicationReady:false,fullMockEnabled:false};
}
export function academicQualityQueue(shared){
 const bank=academicReviewBank(shared),review=targetExpansionReview(shared),quality=reviewSummary(shared),checked=new Set(review.results.map(e=>e.id));
 return {mode:'OFFLINE_REVIEW_ONLY',pendingReasonedChecks:bank.filter(q=>!checked.has(q.id)).map(q=>({id:q.id,subject:q.subject,unitId:q.unitId,fingerprint:q.fingerprint})),missingOptionRationales:bank.filter(q=>q.choices.some(c=>!c.rationale?.trim())).map(q=>q.id),missingStandaloneSolutions:bank.filter(q=>!q.solution?.trim()).map(q=>q.id),semanticReviewHints:quality.lexicalHints,subjectDetail:quality.subjectDetail,facultyApproved:0,publicationReady:false};
}
export {offlineIntegrityAudit};
