import registry from './registry.json' with {type:'json'};
import starter from './review-19-8e-biology-starter.json' with {type:'json'};
import cell from './review-19-8e-biology-cell-photosynthesis.json' with {type:'json'};
import plant from './review-19-8e-biology-plant-cardiorespiratory.json' with {type:'json'};
import human from './review-19-8e-biology-human-regulation.json' with {type:'json'};
import challenge from './review-19-8e-biology-application-challenges.json' with {type:'json'};
import diversity from './review-19-8e-biology-diversity-structure.json' with {type:'json'};
import genetics from './review-19-8e-biology-reproduction-genetics.json' with {type:'json'};
import ecology from './review-19-8e-biology-welfare-biotech-ecology.json' with {type:'json'};
import remaining from './review-19-8e-biology-remaining-challenges.json' with {type:'json'};
import supplementalA from './review-19-8e-biology-depth-a.json' with {type:'json'};
import supplementalB from './review-19-8e-biology-depth-b.json' with {type:'json'};
import {academicReviewBank,evaluateAnswerEvidence} from './academic-review-19-8.mjs';
import {legacyBankReview,offlineIntegrityAudit} from './legacy-review-19-8d.mjs';
const batches=[starter,cell,plant,human,challenge,diversity,genetics,ecology,remaining,supplementalA,supplementalB];
const need=(ok,msg)=>{if(!ok)throw Error(msg)};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const snapshot=q=>({stem:q.stem,choices:q.choices,correct:q.correct,solution:q.solution,difficulty:q.difficulty,conceptIds:q.conceptIds});
const priorSources=new Set(['prior-timed-draft','prior-supplemental-draft']);
function reconcile(shared){
 const bank=academicReviewBank(shared),byId=new Map(bank.map(q=>[q.id,q])),prior=legacyBankReview(shared),seen=new Set(prior.results.map(e=>e.id)),options=new Map();
 const expected=bank.filter(q=>priorSources.has(q.source)),expectedIds=new Set(expected.map(q=>q.id));
 const entries=batches.flatMap(batch=>{need(batch.schemaVersion===1&&batch.referenceCycle===2026&&batch.publicationReady===false&&Array.isArray(batch.evidence),'Invalid Biology evidence batch');return batch.evidence});
 const checks=entries.map(({snapshot:old,optionRationales,...e})=>{
  const q=byId.get(e.id);need(q&&expectedIds.has(e.id)&&q.subject==='biology'&&!seen.has(e.id),'Unknown or duplicate Biology evidence '+e.id);seen.add(e.id);
  need(same(old,snapshot(q)),'Stale Biology source snapshot '+e.id);
  need(Array.isArray(optionRationales)&&optionRationales.length===4&&optionRationales.every(x=>typeof x==='string'&&x.trim())&&new Set(optionRationales).size===4,'Incomplete option explanations '+e.id);
  need(Number.isInteger(e.independentAnswer)&&e.reasoning===optionRationales[e.independentAnswer],'Answer reasoning mismatch '+e.id);
  options.set(e.id,optionRationales.slice());
  return {...e,fingerprint:q.fingerprint};
 });
 need(checks.length===expected.length&&expected.every(q=>seen.has(q.id)),'Incomplete Biology review scope');
 const current=evaluateAnswerEvidence(bank,checks),results=[...prior.results,...current],bio=bank.filter(q=>q.subject==='biology');
 const report={total:bank.length,newChecks:current.length,provisionalChecks:results.length,agreement:results.filter(e=>e.answerAgreement).length,remaining:bank.length-results.length,timedChecks:expected.filter(q=>q.source==='prior-timed-draft').length,supplementalChecks:expected.filter(q=>q.source==='prior-supplemental-draft').length,newOptionExplanations:options.size*4,missingSourceOptionExplanationsFilledOffline:expected.reduce((n,q)=>n+q.choices.filter(c=>!c.rationale?.trim()).length,0),biologyChecked:results.filter(e=>byId.get(e.id).subject==='biology').length,biologyInventory:bio.length,cumulativeRemediations:prior.cumulativeRemediations,independentFacultyVerified:0,currentCycleVerified:false,publicationReady:false,fullMockEnabled:false};
 return {bank,byId,results,options,report};
}
export function biologyBankReview(shared){
 const {report,results}=reconcile(shared);return {...report,results};
}
// Offline review projections: never replace the timed question payload or its feedback logic.
export function biologyWorkedCards(shared,chapterId){
 if(chapterId!==undefined)need(registry.chapters.some(c=>c.id===chapterId),'Unknown Biology chapter');
 const {bank,results,options}=reconcile(shared),byEvidence=new Map(results.map(e=>[e.id,e]));
 return bank.filter(q=>q.subject==='biology'&&(!chapterId||q.chapterId===chapterId)).flatMap(q=>{
  const e=byEvidence.get(q.id);if(!e?.answerAgreement)return [];
  const rationales=options.get(q.id)??q.choices.map(c=>c.rationale);
  need(rationales.every(x=>typeof x==='string'&&x.trim()),'Missing offline Biology explanation '+q.id);
  return [{id:q.id,fingerprint:q.fingerprint,chapterId:q.chapterId,unitId:q.unitId,conceptIds:q.conceptIds.slice(),source:q.source,stem:q.stem,answer:q.choices[e.independentAnswer].text,workedExplanation:e.reasoning,optionExplanations:q.choices.map((c,i)=>({text:c.text,rationale:rationales[i]})),originalSolution:q.solution??null,...(e.diagramFingerprint?{diagramFingerprint:e.diagramFingerprint,visualReview:e.visualReview}:{}),facultyApproved:false,publicationReady:false,studentAccessible:false}];
 });
}
export function biologyChapterReview(shared){
 const cards=biologyWorkedCards(shared);
 return registry.chapters.map(ch=>{
  const rows=cards.filter(q=>q.chapterId===ch.id),concepts=new Set(rows.flatMap(q=>q.conceptIds));
  return {chapterId:ch.id,title:ch.title,track:ch.track,questions:rows.length,timedQuestions:rows.filter(q=>q.source==='prior-timed-draft').length,supplementalQuestions:rows.filter(q=>q.source==='prior-supplemental-draft').length,originalQuestions:rows.filter(q=>q.source==='new-original-draft').length,representedConceptGroups:ch.concepts.filter(c=>concepts.has(c.id)).length,registeredConceptGroups:ch.concepts.length,optionExplanations:rows.reduce((n,q)=>n+q.optionExplanations.length,0),facultyApproved:0,publicationReady:false};
 });
}
const overlapPairs=[
 ['neet-bio-19-3-challenge-01','neet-depth-008','Same conventional ER-to-Golgi secretory route; review for independent mock allocation.'],
 ['neet-bio-19-3-challenge-03','neet-depth-010','Same 2n=12 meiosis-I chromosome and chromatid/DNA-count reasoning.'],
 ['neet-bio-19-3-plant-respiration-q-07','neet-depth-012','Same 7/10 respiratory quotient calculation.'],
 ['neet-bio-19-4-challenge-13','neet-depth-025','Same q²=0.09 Hardy–Weinberg calculation yielding 0.42.'],
 ['neet-bio-19-3-movement-q-02','neet-depth-017','Same constant A-band length during sarcomere shortening.']
];
export function biologyQualityFollowup(shared){
 const {bank,results}=reconcile(shared),byId=new Map(bank.map(q=>[q.id,q])),done=new Set(results.map(e=>e.id));
 const overlapReview=overlapPairs.map(([left,right,reason])=>{need(byId.get(left)?.subject==='biology'&&byId.get(right)?.subject==='biology','Missing overlap evidence');return {left,right,reason,status:'manual-semantic-review-required',autoExcluded:false};});
 return {remaining:bank.filter(q=>!done.has(q.id)).map(q=>({id:q.id,subject:q.subject,unitId:q.unitId,source:q.source,fingerprint:q.fingerprint})),overlapReview,sourceChangeProposals:[{id:'neet-bio-19-3-cell-q-03',reason:'Specify a photosynthetic mesophyll cell instead of a typical leaf cell; some leaf cells lack chloroplasts.',status:'pending-controlled-source-review'}],facultyApproved:0,currentCycleVerified:false,publicationReady:false};
}
export {offlineIntegrityAudit};
