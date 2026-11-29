import assert from 'node:assert/strict';
import {test} from 'node:test';
import {inventory} from '../apps/ap-eapcet-review/src/data.mjs';
import {buildApQualityRegister,apQualityBatch,apQualityChapterBatch,apQualityProgress,apQualityReviewCohorts,apQualityMappingReview,qualityGapCandidates,assistantReviewSamples,questionFingerprint} from '../packages/academy/assessment/ap-eapcet-quality.mjs';
import {apPublicationPlan} from '../packages/academy/site/ap-eapcet-search.mjs';
const reg=buildApQualityRegister();
const q=id=>inventory.config.questions.find(q=>q.id===id);
test('quality queue accounts for all 495 baseline items and fifty new clause drafts, without approving any',()=>{
 assert.deepEqual(reg.summary,{baseline:495,newDrafts:50,total:545,structuralPass:545,assistantRederived:495,newAuthorChecked:50,existingAwaitingAnswerReview:0,withAllOptionRationales:545,exactHistoricalAnchors:532,remediated:16,untaggedExisting:13,proposedStarterMappings:11,facultyApproved:0,publicationEligible:0});
 assert.equal(reg.byChapter.length,123);
 assert.equal(reg.byChapter.flatMap(u=>u.clusters).length,329);
 assert.ok(reg.rows.every(r=>r.faculty==='pending'&&!r.eligible));
 assert.equal(inventory.config.questions.length,495);
});
test('recompute selected numerical keys independently from the displayed worked solutions',()=>{
 assert.equal(Number(q('ap26-original-001').options[q('ap26-original-001').answer]),3*4-2*5);
 assert.equal(Number(q('ap26-original-002').options[q('ap26-original-002').answer]),12/3);
 assert.equal(parseFloat(q('ap26-original-003').options[q('ap26-original-003').answer]),3+2*4);
 assert.equal(parseFloat(q('ap26-original-004').options[q('ap26-original-004').answer]),.5*4*3**2);
 assert.equal(parseFloat(q('ap26-original-009').options[q('ap26-original-009').answer]),75*60/1000);
 assert.equal(Number(q('ap26-original-011').options[q('ap26-original-011').answer]),1);
 assert.equal(Number(q('ap26-original-012').options[q('ap26-original-012').answer]),8/8+6/2);
 assert.equal(Number(q('ap26-bank-math-019').options[q('ap26-bank-math-019').answer]),2*1+1);
 assert.equal(q('ap26-bank-phys-003').options[q('ap26-bank-phys-003').answer],'4/7 m/s');
 assert.equal(parseFloat(q('ap26-revision-q-081').options[q('ap26-revision-q-081').answer]),(1000+3000)/2);
 const selected=qualityGapCandidates.slice(1,6).map(q=>parseFloat(q.options[q.answer]));
 assert.deepEqual(selected,[2**3,Math.sqrt(40*10*.25),2/8,(1000**2+3000**2)/(1000+3000),30000/20000]);
});
test('every newly authored gap candidate has distinct choices, precise page anchors and option rationales',()=>{
 assert.equal(new Set(qualityGapCandidates.map(q=>q.subject)).size,5);
 assert.ok(qualityGapCandidates.every(q=>q.distractorRationales.length===4&&q.solution===q.distractorRationales[q.answer]));
 assert.equal(reg.rows.filter(r=>r.revision==='new-clause-draft'&&r.historicalClause).length,50);
 assert.equal(reg.rows.find(r=>r.id==='ap26-bank-bot-021').historicalClause.clause,'carbon fixation as ecological service');
});
test('changed question content invalidates saved assistant evidence and changes fingerprint',()=>{
 const existing=structuredClone(inventory.config.questions);
 const item=existing.find(q=>q.id==='ap26-original-001'),before=questionFingerprint(item);
 item.stem+=' (revised)';
 assert.notEqual(questionFingerprint(item),before);
 assert.throws(()=>buildApQualityRegister({existing}),/Stale assistant review/);
 const bad=structuredClone(assistantReviewSamples);bad[0].optionRationales[1]='';
 assert.throws(()=>buildApQualityRegister({reviewSamples:bad}),/Incomplete rationale/);
});
test('per-subject review packets remain fail-closed and cannot enable the existing public plan',()=>{
 const ids=reg.rows.filter(r=>r.subject==='mathematics'&&r.assistantAnswerCheck==='rederived').map(r=>r.id);
 const b=apQualityBatch(reg,{subject:'mathematics',ids});
 assert.equal(b.items.length,ids.length);
 assert.match(b.batchFingerprint,/^[a-f0-9]{64}$/);
 assert.equal(b.approvedCount,0);assert.equal(b.releaseEligible,false);assert.equal(b.deployAuthorized,false);
 assert.throws(()=>apQualityBatch(reg,{subject:'mathematics',ids:['ap26-original-005']}));
 assert.throws(()=>apQualityBatch(reg,{subject:'mathematics',ids:[ids[0],ids[0]]}));
 assert.equal(apPublicationPlan().approvedCount,0);
});

test('batch 02 spans all five subjects, preserves current question scope, and validates review snapshots',()=>{
 const reviewed=assistantReviewSamples.slice(19,85);
 assert.equal(reviewed.length,66);
 assert.deepEqual(Object.fromEntries(['mathematics','physics','chemistry','botany','zoology'].map(s=>[s,reviewed.filter(r=>r.expectedSubject===s).length])),{mathematics:18,physics:12,chemistry:12,botany:12,zoology:12});
 assert.ok(reviewed.every(r=>r.historicalClause&&r.optionRationales.length===4));
 const existing=structuredClone(inventory.config.questions);
 const item=existing.find(q=>q.id==='ap26-bank-math-001');
 item.conceptId='ap26-mathematics-functions-topic-2';
 assert.throws(()=>buildApQualityRegister({existing}),/Stale assistant review/);
});
test('chapter-level progress and pending-only packets reconcile to the entire QA register',()=>{
 const p=apQualityProgress(reg);
 assert.equal(p.chapters.length,123);
 assert.equal(p.subjects.reduce((n,r)=>n+r.assistantRederived,0),495);
 assert.equal(p.subjects.reduce((n,r)=>n+r.existingAwaitingAnswerReview,0),0);
 assert.equal(p.chapters.reduce((n,r)=>n+r.total,0),545);
 assert.ok(p.chapters.every(r=>!r.releaseEligible&&!r.exhaustiveClauseReview));
 const id='ap26-mathematics-functions';
 const all=apQualityChapterBatch(reg,{unitId:id}),pending=apQualityChapterBatch(reg,{unitId:id,pendingOnly:true});
 assert.equal(all.items.length,reg.rows.filter(r=>r.chapterId===id).length);
 assert.ok(pending.items.length<all.items.length&&pending.items.every(r=>r.assistantAnswerCheck==='pending'));
 assert.ok(!all.releaseEligible&&!pending.deployAuthorized);
 assert.throws(()=>apQualityChapterBatch(reg,{unitId:'not-a-chapter'}));
});
test('new clause candidate arithmetic and option keys are consistent',()=>{
 const a=qualityGapCandidates.slice(10,20);
 assert.equal(a.length,10);
 assert.deepEqual(a.map(q=>q.options[q.answer]),['x²−4x+13','3','√(l/g)','2.5 m/s','+1','60 kPa','Axile','Apomixis','Metachronal beating','Pseudocoelom']);
 assert.equal(parseFloat(a[1].options[a[1].answer]),0*2+1*3);
 assert.equal(parseFloat(a[3].options[a[3].answer]),Math.hypot(2*3,2*4)/4);
 assert.equal(parseFloat(a[5].options[a[5].answer]),2/5*150);
});

test('40 targeted historical clauses preserve question linkage and explicit gaps',()=>{
 assert.equal(reg.clauses.length,40);
 assert.equal(new Set(reg.clauses.map(c=>c.unitId)).size,19);
 assert.equal(reg.clauses.filter(c=>c.questionIds.length).length,40);
 assert.ok(reg.clauses.every(c=>c.faculty==='pending'&&!c.publicationEligible));
 assert.deepEqual(apQualityProgress(reg).clauseTargets,{total:40,linkedDrafts:40,targetedGaps:0,exhaustiveClauseReview:false});
 for(const c of reg.clauses.filter(c=>c.questionIds.length)){
  const draft=qualityGapCandidates.find(q=>q.id===c.questionIds[0]);
  assert.equal(draft.chapterId,c.unitId);
  assert.deepEqual(draft.sourcePages,c.sourcePages);
 }
});

test('batch 03 adds 68 distinct reviewed existing questions across five subjects',()=>{
 const reviewed=assistantReviewSamples.slice(85,153);
 assert.equal(reviewed.length,68);
 assert.equal(new Set(assistantReviewSamples.map(r=>r.id)).size,495);
 assert.deepEqual(Object.fromEntries(['mathematics','physics','chemistry','botany','zoology'].map(s=>[s,reviewed.filter(r=>r.expectedSubject===s).length])),{mathematics:20,physics:12,chemistry:12,botany:12,zoology:12});
 assert.ok(reviewed.every(r=>r.historicalClause&&r.optionRationales.length===4));
 assert.equal(reg.rows.filter(r=>r.revision==='remediated-existing').length,16);
});
test('all 20 third-batch candidates have one exact target and selected independently recomputed answers',()=>{
 const a=qualityGapCandidates.slice(20,40);
 assert.equal(a.length,20);
 assert.equal(new Set(a.map(q=>q.clauseTargetId)).size,20);
 for(const q of a){
  const c=reg.clauses.find(c=>c.id===q.clauseTargetId);
  assert.deepEqual(c.questionIds,[q.id]);
  assert.equal(c.clause,q.clause);
 }
 for(const x of [-2,-.5,.5,2])assert.equal(4*x**4-17*x**2+4,0);
 assert.equal(a[2].options[a[2].answer],'{−2,−1/2,1/2,2}');
 assert.equal(Number(a[0].options[a[0].answer].replace('−','-')),-2*3);
 assert.equal(Number(a[3].options[a[3].answer].replace('−','-')),-(2*4*6));
 assert.equal(parseFloat(a[4].options[a[4].answer]),50*(.2/10+.1/5));
 assert.equal(parseFloat(a[5].options[a[5].answer]),Number((12.34+.6).toFixed(1)));
 assert.equal(a[6].options[a[6].answer],'90°');
 assert.equal(a[7].options[a[7].answer],'36 W and 18 W');
});
test('exact clause target mutation fails closed without changing prior question fingerprints',()=>{
 const additional=structuredClone(qualityGapCandidates);
 additional[20].clauseTargetId=additional[21].clauseTargetId;
 assert.throws(()=>buildApQualityRegister({additional}),/Mismatched exact clause target/);
 assert.ok(reg.clauses.every(c=>c.questionIds.length===1&&!c.publicationEligible));
 assert.equal(apPublicationPlan().approvedCount,0);
});

test('batch 04 completes the original 240 subject-bank reviews, not the full 495 bank',()=>{
 const a=assistantReviewSamples.slice(153,256);
 assert.equal(a.length,103);
 assert.deepEqual(Object.fromEntries(['mathematics','physics','chemistry','botany','zoology'].map(s=>[s,a.filter(r=>r.expectedSubject===s).length])),{mathematics:41,physics:15,chemistry:16,botany:15,zoology:16});
 const c=apQualityReviewCohorts(reg);
 assert.equal(c.subjectBank.existing,240);
 assert.equal(c.subjectBank.assistantRederived,240);
 assert.equal(c.subjectBank.existingAwaitingAnswerReview,0);
 assert.equal(c.otherExisting.existing,255);
 assert.equal(c.otherExisting.assistantRederived,255);
 assert.equal(c.otherExisting.existingAwaitingAnswerReview,0);
 assert.equal(c.additionalDrafts.newAuthorChecked,50);
 assert.equal(c.deployAuthorized,false);
});
test('revised circle, hyperbola and zoology items target distinct or aligned academic content',()=>{
 assert.equal(q('ap26-bank-math-052').options[q('ap26-bank-math-052').answer],'60°');
 assert.equal(q('ap26-bank-math-058').options[q('ap26-bank-math-058').answer],'x=3');
 assert.equal(q('ap26-bank-zoo-040').options[q('ap26-bank-zoo-040').answer],'EEG');
 for(const id of ['ap26-bank-math-052','ap26-bank-math-058','ap26-bank-zoo-040'])assert.equal(reg.rows.find(r=>r.id===id).revision,'remediated-existing');
});
test('ten new historical clause drafts have exact linkage and no release authorization',()=>{
 const a=qualityGapCandidates.slice(40);
 assert.equal(a.length,10);
 assert.deepEqual(a.map(q=>q.options[q.answer]),['(2,3)','a=b','2.4 V','0.75 m','LiCl','It increases because exp(−Eₐ/RT) increases','One intermediate-density band','Transduction','Directional','MRI']);
 assert.equal(parseFloat(a[3].options[a[3].answer]),3e8/1e8/4);
 for(const q of a)assert.deepEqual(reg.clauses.find(c=>c.id===q.clauseTargetId).questionIds,[q.id]);
 assert.equal(apPublicationPlan().approvedCount,0);
});

test('batch 05 completed gap and revision cohorts before final mock review',()=>{
 const a=assistantReviewSamples.slice(256,380);
 assert.equal(a.length,124);
 assert.equal(a.filter(r=>r.id.startsWith('ap26-gap-q-')).length,20);
 assert.equal(a.filter(r=>r.id.startsWith('ap26-revision-q-')).length,104);
 assert.equal(reg.rows.filter(r=>r.id.startsWith('ap26-revision-q-')&&r.assistantAnswerCheck==='rederived').length,106);
 assert.equal(reg.rows.filter(r=>r.id.startsWith('ap26-gap-q-')&&r.assistantAnswerCheck==='rederived').length,20);
 const previouslyPending=reg.rows.filter(r=>r.id.startsWith('ap26-mock-')&&!assistantReviewSamples.slice(0,380).some(s=>s.id===r.id));
 assert.equal(previouslyPending.length,115);
 assert.ok(previouslyPending.every(r=>r.assistantAnswerCheck==='rederived'));
});
test('starter mapping overlay covers all 13 without altering the original registry or inventory',()=>{
 const m=apQualityMappingReview(reg);
 assert.deepEqual(m.summary,{starterMapped:13,existingCluster:11,reviewOnlySubtopics:2,mappingRefinements:2,nearRepeatsRemediated:2});
 assert.equal(m.operationalMappingChanged,false);
 assert.equal(m.exhaustiveSemanticReview,false);
 assert.ok(m.starterMappings.every(x=>x.faculty==='pending'&&!x.publicationEligible&&x.questionFingerprint===questionFingerprint(q(x.id))));
 assert.equal(inventory.config.questions.filter(q=>!q.conceptId).length,13);
 assert.equal(m.deployAuthorized,false);
});
test('remediated revision items are bound to snapshots and retain answer indices',()=>{
 assert.equal(q('ap26-revision-q-044').options[q('ap26-revision-q-044').answer],'10 V');
 assert.equal(q('ap26-revision-q-092').options[q('ap26-revision-q-092').answer],'6 L/min');
 assert.equal(q('ap26-revision-q-094').options[q('ap26-revision-q-094').answer],'X');
 assert.equal(q('ap26-revision-q-106').options[q('ap26-revision-q-106').answer],'Large volume of dilute urine');
 assert.equal((120-45)*80/1000,6);
 assert.equal(reg.findings.filter(f=>f.kind==='near-repeat').length,2);
 assert.ok(reg.findings.every(f=>f.questionFingerprints.length===f.questionIds.length));
});

test('batch 06 closes all existing answer review cohorts and leaves publication fail-closed',()=>{
 const batch=assistantReviewSamples.slice(380);
 assert.equal(batch.length,115);
 assert.deepEqual(Object.fromEntries(['mathematics','botany','zoology'].map(subject=>[subject,batch.filter(r=>r.expectedSubject===subject).length])),{mathematics:59,botany:32,zoology:24});
 assert.ok(batch.every(r=>r.id.startsWith('ap26-mock-')&&r.historicalClause&&r.optionRationales.length===4));
 assert.equal(new Set(assistantReviewSamples.map(r=>r.id)).size,495);
 assert.ok(reg.rows.every(r=>r.assistantAnswerCheck!=='pending'&&r.optionRationale.length===4&&r.faculty==='pending'&&!r.eligible));
 assert.ok(apQualityProgress(reg).chapters.every(r=>r.existingAwaitingAnswerReview===0&&!r.releaseEligible));
 assert.ok(reg.byChapter.every(u=>apQualityChapterBatch(reg,{unitId:u.unitId,pendingOnly:true}).items.length===0));
 assert.equal(apPublicationPlan().approvedCount,0);
});
test('final mock remediation keys and selected calculations are correct',()=>{
 const a=q('ap26-mock-math-003'),b=q('ap26-mock-zoo-007');
 assert.equal(a.options[a.answer],'(k+1)(k+2)/2');
 for(const k of [0,1,4,10])assert.equal(k*(k+1)/2+k+1,(k+1)*(k+2)/2);
 assert.equal(a.conceptId,'ap26-mathematics-induction-topic-1');
 assert.equal(b.options[b.answer],'The extended cilium sweeps against the surrounding fluid');
 assert.equal(q('ap26-mock-math-004').options[q('ap26-mock-math-004').answer],String(2*2+1*3+3*1));
 assert.equal(q('ap26-mock-math-010').options[q('ap26-mock-math-010').answer],'37/4');
 assert.equal((7/2)**2-2*(3/2),37/4);
 assert.equal(q('ap26-mock-math-054').options[q('ap26-mock-math-054').answer],String(Math.sqrt(13**2-5**2)));
 assert.equal(q('ap26-mock-bot-007').options[q('ap26-mock-bot-007').answer],String(24/2*3));
 assert.equal(q('ap26-mock-zoo-016').options[q('ap26-mock-zoo-016').answer],'Increase of 0.6 L/min');
 assert.equal((90*60-60*80)/1000,.6);
 for(const item of [a,b])assert.equal(reg.rows.find(r=>r.id===item.id).revision,'remediated-existing');
 const existing=structuredClone(inventory.config.questions);
 existing.find(q=>q.id===a.id).options[0]='changed';
 assert.throws(()=>buildApQualityRegister({existing}),/Stale assistant review/);
});
