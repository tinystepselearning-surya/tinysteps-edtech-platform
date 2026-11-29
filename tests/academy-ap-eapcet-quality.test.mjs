import assert from 'node:assert/strict';
import {test} from 'node:test';
import {inventory} from '../apps/ap-eapcet-review/src/data.mjs';
import {buildApQualityRegister,apQualityBatch,apQualityChapterBatch,apQualityProgress,qualityGapCandidates,assistantReviewSamples,questionFingerprint} from '../packages/academy/assessment/ap-eapcet-quality.mjs';
import {apPublicationPlan} from '../packages/academy/site/ap-eapcet-search.mjs';
const reg=buildApQualityRegister();
const q=id=>inventory.config.questions.find(q=>q.id===id);
test('quality queue accounts for all 495 baseline items and twenty new clause drafts, without approving any',()=>{
 assert.deepEqual(reg.summary,{baseline:495,newDrafts:20,total:515,structuralPass:515,assistantRederived:85,newAuthorChecked:20,existingAwaitingAnswerReview:410,withAllOptionRationales:105,exactHistoricalAnchors:92,remediated:5,untaggedExisting:13,proposedStarterMappings:11,facultyApproved:0,publicationEligible:0});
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
 assert.equal(reg.rows.filter(r=>r.revision==='new-clause-draft'&&r.historicalClause).length,20);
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
 const reviewed=assistantReviewSamples.slice(19);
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
 assert.equal(p.subjects.reduce((n,r)=>n+r.assistantRederived,0),85);
 assert.equal(p.subjects.reduce((n,r)=>n+r.existingAwaitingAnswerReview,0),410);
 assert.equal(p.chapters.reduce((n,r)=>n+r.total,0),515);
 assert.ok(p.chapters.every(r=>!r.releaseEligible&&!r.exhaustiveClauseReview));
 const id='ap26-mathematics-functions';
 const all=apQualityChapterBatch(reg,{unitId:id}),pending=apQualityChapterBatch(reg,{unitId:id,pendingOnly:true});
 assert.equal(all.items.length,reg.rows.filter(r=>r.chapterId===id).length);
 assert.ok(pending.items.length<all.items.length&&pending.items.every(r=>r.assistantAnswerCheck==='pending'));
 assert.ok(!all.releaseEligible&&!pending.deployAuthorized);
 assert.throws(()=>apQualityChapterBatch(reg,{unitId:'not-a-chapter'}));
});
test('new clause candidate arithmetic and option keys are consistent',()=>{
 const a=qualityGapCandidates.slice(10);
 assert.equal(a.length,10);
 assert.deepEqual(a.map(q=>q.options[q.answer]),['x²−4x+13','3','√(l/g)','2.5 m/s','+1','60 kPa','Axile','Apomixis','Metachronal beating','Pseudocoelom']);
 assert.equal(parseFloat(a[1].options[a[1].answer]),0*2+1*3);
 assert.equal(parseFloat(a[3].options[a[3].answer]),Math.hypot(2*3,2*4)/4);
 assert.equal(parseFloat(a[5].options[a[5].answer]),2/5*150);
});

test('30 targeted historical clauses preserve question linkage and explicit gaps',()=>{
 assert.equal(reg.clauses.length,30);
 assert.equal(new Set(reg.clauses.map(c=>c.unitId)).size,10);
 assert.equal(reg.clauses.filter(c=>c.questionIds.length).length,10);
 assert.ok(reg.clauses.every(c=>c.faculty==='pending'&&!c.publicationEligible));
 assert.deepEqual(apQualityProgress(reg).clauseTargets,{total:30,linkedDrafts:10,targetedGaps:20,exhaustiveClauseReview:false});
 for(const c of reg.clauses.filter(c=>c.questionIds.length)){
  const draft=qualityGapCandidates.find(q=>q.id===c.questionIds[0]);
  assert.equal(draft.chapterId,c.unitId);
  assert.deepEqual(draft.sourcePages,c.sourcePages);
 }
});
