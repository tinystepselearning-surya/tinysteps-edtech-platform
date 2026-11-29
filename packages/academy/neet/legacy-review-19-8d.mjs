import {createHash} from 'node:crypto';
import p from './answer-review-19-8d-physics-19-7.json' with {type:'json'};
import c from './answer-review-19-8d-chemistry-19-7.json' with {type:'json'};
import b from './answer-review-19-8d-biology-19-7.json' with {type:'json'};
import p2 from './answer-review-19-8d-physics-19-7b.json' with {type:'json'};
import c2 from './answer-review-19-8d-chemistry-19-7b.json' with {type:'json'};
import b2 from './answer-review-19-8d-biology-19-7b-a.json' with {type:'json'};
import b3 from './answer-review-19-8d-biology-19-7b-b.json' with {type:'json'};
import visuals from './answer-review-19-8d-diagrams-19-7b.json' with {type:'json'};
import repairs from './remediation-19-8d.json' with {type:'json'};
import {academicReviewBank,evaluateAnswerEvidence,reviewSummary} from './academic-review-19-8.mjs';
import {targetExpansionReview,offlineIntegrityAudit} from './target-review-19-8c.mjs';
import {newDepthInventory} from './mock-readiness.mjs';
import {gapInventory,depthDiagram} from './gap-closure.mjs';
const need=(ok,msg)=>{if(!ok)throw Error(msg)};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const snapshot=q=>({stem:q.stem,choices:q.choices,correct:q.correct,solution:q.solution,difficulty:q.difficulty,conceptIds:q.conceptIds});
const revisedReasoning={
 'neet19-7-physics-012':'Escape speed at radial distance r is √(2GM/r). Dividing the radial distance by its original value gives 2R/R=2; the new speed is v/√2.',
 'neet19-7-chemistry-024':'In square-planar MA2B2, identical ligands may be adjacent (cis) or opposite (trans). In a tetrahedron all vertex pairs are equivalent, so the corresponding cis/trans distinction is absent.',
 'neet19-7-biology-b032':'A plateau establishes that increasing light alone does not increase the observed rate at the given temperature and CO2. Additional experiments are needed to distinguish carbon supply, enzyme capacity and other saturation mechanisms.',
 'neet19-7-chemistry-b054':'Under the stated simple addition conditions, bromine adds across the alkene C=C bond and is consumed, so the orange-brown bromine colour fades.',
 'neet19-7-physics-b073':'From eVs=hν−φ, divide by e: Vs=(h/e)ν−φ/e. The slope is h/e, hence slope × e equals Planck constant h.'
};
export function legacyBankReview(shared){
 const bank=academicReviewBank(shared),byId=new Map(bank.map(q=>[q.id,q])),prior=targetExpansionReview(shared),seen=new Set(prior.results.map(e=>e.id));
 const expected=new Set([...newDepthInventory(),...gapInventory()].map(q=>q.id)),repairMap=new Map(repairs.remediations.map(r=>[r.id,r]));
 need(repairMap.size===repairs.remediations.length&&Object.keys(revisedReasoning).length===repairMap.size,'Invalid repair inventory');
 const evidence=[p,c,b,p2,c2,b2,b3,visuals].flatMap(batch=>{need(batch.schemaVersion===1&&batch.referenceCycle===2026&&batch.publicationReady===false,'Invalid review batch');return batch.evidence});
 const diagramEvidence=new Map();
 const checks=evidence.map(({snapshot:old,diagramSnapshot,...e})=>{
  const q=byId.get(e.id),r=repairMap.get(e.id),diagram=depthDiagram(e.id);
  need(q&&expected.has(e.id)&&!seen.has(e.id),'Unknown or repeated review '+e.id);seen.add(e.id);
  if(r)need(same(old,r.before)&&same(snapshot(q),r.after)&&r.independentAnswer===e.independentAnswer&&r.facultyApproved===false&&r.publicationReady===false&&revisedReasoning[e.id],'Unreconciled repair '+e.id);
  else need(same(old,snapshot(q)),'Stale question evidence '+e.id);
  if(diagram){need(diagramSnapshot&&same(diagramSnapshot,diagram),'Stale visual evidence '+e.id);diagramEvidence.set(e.id,hash(diagram));}
  else need(diagramSnapshot===undefined,'Unexpected diagram evidence '+e.id);
  return {...e,fingerprint:q.fingerprint,reasoning:r?revisedReasoning[e.id]:e.reasoning};
 });
 need([...expected].every(id=>seen.has(id))&&checks.length===expected.size&&[...repairMap.keys()].every(id=>expected.has(id)&&seen.has(id)),'Incomplete older bank review');
 const current=evaluateAnswerEvidence(bank,checks).map(e=>({...e,...(diagramEvidence.has(e.id)?{diagramFingerprint:diagramEvidence.get(e.id),visualReview:'source-label-and-description-only'}:{})})),results=[...prior.results,...current];
 const subjects=Object.fromEntries(['physics','chemistry','biology'].map(s=>{const total=bank.filter(q=>q.subject===s).length,cs=current.filter(e=>byId.get(e.id).subject===s),rs=results.filter(e=>byId.get(e.id).subject===s);return [s,{inventory:total,newChecks:cs.length,checked:rs.length,agreement:rs.filter(e=>e.answerAgreement).length,remaining:total-rs.length}]}));
 return {total:bank.length,newChecks:current.length,provisionalChecks:results.length,agreement:results.filter(e=>e.answerAgreement).length,remaining:bank.length-results.length,diagramChecks:diagramEvidence.size,newRemediations:repairMap.size,cumulativeRemediations:prior.cumulativeRemediations+repairMap.size,subjects,results,independentFacultyVerified:0,currentCycleVerified:false,publicationReady:false,fullMockEnabled:false};
}
// Review-only worked-answer cards. Source questions and student practice delivery are not changed.
export function legacyWorkedSolutionCards(shared){
 const bank=academicReviewBank(shared),byId=new Map(bank.map(q=>[q.id,q])),review=legacyBankReview(shared);
 const ids=new Set([...newDepthInventory(),...gapInventory()].map(q=>q.id));
 return review.results.filter(e=>ids.has(e.id)&&e.answerAgreement).map(e=>{
  const q=byId.get(e.id);
  return {id:e.id,fingerprint:e.fingerprint,subject:q.subject,unitId:q.unitId,stem:q.stem,answer:q.choices[e.independentAnswer].text,workedExplanation:e.reasoning,optionExplanations:q.choices.map(({text,rationale})=>({text,rationale})),...(e.diagramFingerprint?{diagramFingerprint:e.diagramFingerprint,visualReview:e.visualReview}:{}),facultyApproved:false,publicationReady:false,studentAccessible:false};
 });
}
export function remainingLegacyQualityQueue(shared){
 const bank=academicReviewBank(shared),review=legacyBankReview(shared),done=new Set(review.results.map(e=>e.id)),quality=reviewSummary(shared);
 return {mode:'OFFLINE_REVIEW_ONLY',pendingReasonedChecks:bank.filter(q=>!done.has(q.id)).map(q=>({id:q.id,subject:q.subject,unitId:q.unitId,source:q.source,fingerprint:q.fingerprint})),missingOptionRationales:bank.filter(q=>q.choices.some(c=>!c.rationale?.trim())).map(q=>q.id),missingStandaloneSourceSolutions:bank.filter(q=>!q.solution?.trim()).map(q=>q.id),semanticReviewHints:quality.lexicalHints,facultyApproved:0,publicationReady:false};
}
export {offlineIntegrityAudit};
