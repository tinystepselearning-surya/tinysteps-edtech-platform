import {historicalNeetSharedRecords} from './integration-shared-cohort.mjs';
import registry from './registry.json' with {type:'json'};
import a from './shared-answer-review-19-8f-a.json' with {type:'json'};
import b from './shared-answer-review-19-8f-b.json' with {type:'json'};
import c from './shared-answer-review-19-8f-c.json' with {type:'json'};
import {academicReviewBank,evaluateAnswerEvidence} from './academic-review-19-8.mjs';
import {biologyBankReview,biologyQualityFollowup,offlineIntegrityAudit} from './biology-review-19-8e.mjs';
import {auditSharedCandidates} from './shared-candidate-audit.mjs';
const need=(ok,msg)=>{if(!ok)throw Error(msg)};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const snapshot=q=>({stem:q.stem,choices:q.choices,correct:q.correct,solution:q.solution,difficulty:q.difficulty,conceptIds:q.conceptIds});
const clarifications=[
 {id:'q-fluid-capillary-radius-ratio',issue:'The ratio is undefined for a 90° contact angle, where both capillary heights vanish.',proposedStem:'Two ideal capillaries of radii r and 3r are placed in the same liquid with the same contact angle, with cos θ nonzero. What is the ratio of their signed equilibrium capillary heights h(r)/h(3r)?'},
 {id:'q-depth-orbit-escape-speed',issue:'The point-mass gravitational formula requires a location outside or on the surface of the spherical planet.',proposedStem:'At the same radial distance r outside an isolated spherically symmetric planet, compare ideal escape speed with circular orbital speed.'}
];
const overlapPairs=[
 ['question-matter-wave-ratio','q-matter-wave-momentum','Same tripling of momentum and one-third wavelength.', ['chemistry','physics']],
 ['q-gap-collision-inelastic','neet19-7-physics-008','Same 2 kg and 4 kg perfectly inelastic collision, 6 m/s, 24 J energy loss.'],
 ['question-gravity-interior','neet19-7-physics-b021','Uniform-density interior field at half the radius.'],
 ['question-thermal-equilibrium-law','neet19-7-physics-b028','Identical zeroth-law inference.'],
 ['question-gas-mean-energy','neet19-7-physics-b032','Equal mean translational kinetic energy at equal temperature.'],
 ['q-magnetic-charge-force','neet19-7-physics-b045','Zero magnetic force for velocity parallel to field.'],
 ['q-organic-functional-isomers','neet19-7-chemistry-027','Same ethanol/dimethyl ether functional isomer pair.'],
 ['q-phenol-conjugate-base','neet19-7-chemistry-b047','Same phenol/cyclohexanol acidity comparison.'],
 ['q-propene-hbr-orientation','neet19-7-chemistry-029','Same Markovnikov addition of HBr to propene.'],
 ['q-aniline-lone-pair-basicity','neet19-7-chemistry-035','Same resonance explanation of aniline versus methylamine basicity.'],
 ['question-hydrogen-bond-water','q-pblock-hydrogen-bond','Same water versus hydrogen sulfide boiling point explanation.']
];
export function sharedBankReview(shared){
 shared=historicalNeetSharedRecords(shared);
 const bank=academicReviewBank(shared),byId=new Map(bank.map(q=>[q.id,q])),prior=biologyBankReview(shared),seen=new Set(prior.results.map(e=>e.id));
 const expected=bank.filter(q=>q.source==='shared-structural-candidate'),ids=new Set(expected.map(q=>q.id));
 const mapped=new Map(auditSharedCandidates(shared).candidates.map(q=>[q.id,q])),conditionIds=new Set(clarifications.map(q=>q.id));
 const records=[a,b,c].flatMap(batch=>{need(batch.schemaVersion===1&&batch.referenceCycle===2026&&batch.publicationReady===false,'Invalid evidence batch');return batch.evidence});
 const details=new Map();
 const checks=records.map(({sourceSnapshot,sourceFile,...e})=>{
  const q=byId.get(e.id),m=mapped.get(e.id);
  need(q&&ids.has(e.id)&&m&&!seen.has(e.id),'Unknown or duplicate shared evidence '+e.id);seen.add(e.id);
  need(same(snapshot(q),sourceSnapshot),'Stale shared source snapshot '+e.id);
  need(m.subject===q.subject&&m.unitIds.includes(q.unitId)&&same(m.conceptIds,q.conceptIds),'Changed shared concept mapping '+e.id);
  need(typeof sourceFile==='string'&&/^[a-z0-9-]+\.json$/.test(sourceFile),'Invalid source filename');
  details.set(e.id,{sourceFile,mappedUnitIds:m.unitIds.slice(),conceptIds:m.conceptIds.slice(),sourceDifficulty:q.difficulty??'unspecified',suitability:conditionIds.has(e.id)?'wording-clarification-required':'historical-concept-mapped-pending-faculty',difficultyCalibrated:false});
  return {...e,fingerprint:q.fingerprint};
 });
 need(checks.length===expected.length&&expected.every(q=>seen.has(q.id))&&seen.size===bank.length,'Incomplete shared review coverage');
 const current=evaluateAnswerEvidence(bank,checks).map(e=>({...e,...details.get(e.id)})),results=[...prior.results,...current];
 const subjects=Object.fromEntries(['physics','chemistry','biology'].map(s=>{const total=bank.filter(q=>q.subject===s).length,rows=results.filter(e=>byId.get(e.id).subject===s);return [s,{inventory:total,checked:rows.length,agreement:rows.filter(e=>e.answerAgreement).length,sharedChecks:current.filter(e=>byId.get(e.id).subject===s).length,remaining:total-rows.length}]}));
 return {total:bank.length,newChecks:current.length,provisionalChecks:results.length,agreement:results.filter(e=>e.answerAgreement).length,remaining:bank.length-results.length,conditionalSharedItems:current.filter(e=>e.suitability==='wording-clarification-required').length,subjects,results,facultyApproved:0,currentCycleVerified:false,difficultyCalibrated:false,publicationReady:false,fullMockEnabled:false};
}
export function sharedWorkedCards(shared){
 const bank=academicReviewBank(shared),byId=new Map(bank.map(q=>[q.id,q])),review=sharedBankReview(shared);
 return review.results.filter(e=>e.sourceFile&&e.answerAgreement).map(e=>{const q=byId.get(e.id);return {id:e.id,fingerprint:e.fingerprint,sourceFile:e.sourceFile,subject:q.subject,mappedUnitIds:e.mappedUnitIds,conceptIds:e.conceptIds,stem:q.stem,answer:q.choices[e.independentAnswer].text,workedExplanation:e.reasoning,originalSolution:q.solution,optionExplanations:q.choices.map(c=>({...c})),sourceDifficulty:e.sourceDifficulty,suitability:e.suitability,facultyApproved:false,publicationReady:false,studentAccessible:false};});
}
export function crossProgrammeReview(shared){
 const review=sharedBankReview(shared),bank=academicReviewBank(shared),byId=new Map(bank.map(q=>[q.id,q])),units=new Map(registry.units.map(u=>[u.id,u]));
 const cards=sharedWorkedCards(shared);
 const overlapReview=overlapPairs.map(([left,right,reason,expectedSubjects])=>{
  const l=byId.get(left),r=byId.get(right);need(l&&r&&left!==right,'Unknown or identical overlap pair '+left);
  const subjectPair=[l.subject,r.subject];
  if(expectedSubjects){
   need(same(subjectPair,expectedSubjects)&&l.subject!==r.subject&&l.source==='shared-structural-candidate'&&r.source==='shared-structural-candidate','Unexpected declared cross-subject overlap '+left);
  }else need(l.subject===r.subject,'Undeclared cross-subject overlap '+left);
  return {left,right,leftSubject:l.subject,rightSubject:r.subject,crossSubject:l.subject!==r.subject,leftFingerprint:l.fingerprint,rightFingerprint:r.fingerprint,reason,status:'manual-semantic-review-required',autoExcluded:false};
 });
 const wordingProposals=clarifications.map(p=>{const q=byId.get(p.id);need(q?.source==='shared-structural-candidate','Unknown shared proposal');return {...p,fingerprint:q.fingerprint,sourceStem:q.stem,status:'pending-controlled-neet-review',sourceModified:false};});
 const chapterUnits=units.size;
 return {referenceCycle:2026,mode:'OFFLINE_REVIEW_ONLY',sharedCount:cards.length,unitCoverage:[...units.values()].filter(u=>u.reuse).map(u=>({unitId:u.id,subject:u.subject,sharedCandidates:cards.filter(c=>c.mappedUnitIds.includes(u.id)).length})),sourceDifficulty:Object.fromEntries([...new Set(cards.map(c=>c.sourceDifficulty))].map(d=>[d,cards.filter(c=>c.sourceDifficulty===d).length])),overlapReview,biologyOverlapReview:biologyQualityFollowup(shared).overlapReview,wordingProposals,allReasonedChecks:review.provisionalChecks,registeredUnits:chapterUnits,facultyApproved:0,currentCycleVerified:false,publicationReady:false};
}
export {offlineIntegrityAudit};
