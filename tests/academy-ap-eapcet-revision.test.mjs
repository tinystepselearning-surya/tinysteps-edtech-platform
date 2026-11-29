import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {allDrafts} from '../packages/academy/content/draft-inventory.ts';
import {resolveApResources} from '../packages/academy/assessment/ap-eapcet-resources.mjs';
import {extendApBank} from '../packages/academy/assessment/ap-eapcet-bank.mjs';
import {buildApRevision,apRevisionReferences,apRevisionQuestions,apRevisionPriorities,planApAdaptiveDrill} from '../packages/academy/assessment/ap-eapcet-revision.mjs';
import {planApPractice,scoreApPractice} from '../packages/academy/assessment/ap-eapcet-draft.mjs';
const read=(dir,name)=>JSON.parse(readFileSync(new URL('../packages/academy/'+dir+'/'+name,import.meta.url),'utf8'));
const cross=read('knowledge','ap-eapcet-2026-crosswalk.json');
const baseline=extendApBank(resolveApResources(cross,read('knowledge','ap-eapcet-2026-draft.json'),read('content','ap-eapcet-gap-drafts.json'),allDrafts),cross);
const revision=buildApRevision(baseline,cross);
test('all 96 historical tagging gaps filled, old questions preserved, no academic release implication',()=>{
 assert.deepEqual(revision.summary,{questions:379,added:106,references:123,formulaOrPrinciple:94,flashcards:246,previouslyUntagged:96,remainingUntagged:0,closedTagGaps:96,clustersWithTaggedQuestions:329,subjects:{mathematics:100,physics:90,chemistry:85,botany:48,zoology:56}});
 for(const q of baseline.config.questions)assert.deepEqual(revision.config.questions.find(x=>x.id===q.id),q);
 assert.ok(revision.rows.every(r=>r.missingClusterIds.length===0&&r.review==='pending'));
 assert.equal(revision.clauseCoverageVerified,false);
 assert.equal(revision.facultyApproved,false);
 for(const stream of ['engineering','agriculture-pharmacy']){
  const p=planApPractice(revision.config,stream);
  assert.equal(p.quotaComplete,true);assert.equal(p.complete,false);assert.deepEqual(p.items,[]);
 }
});
test('one revision reference and two recall cards per heading; no copied question body',()=>{
 assert.equal(new Set(revision.cards.map(c=>c.id)).size,246);
 for(const row of revision.rows){
  const ref=revision.references.find(r=>r.id===row.referenceId);
  assert.equal(ref.unitId,row.unitId);
  assert.equal(row.cardIds.length,2);
  const cards=revision.cards.filter(c=>c.unitId===row.unitId);
  assert.equal(cards.find(c=>c.kind==='reference-recall').back,ref.summary);
  assert.equal(cards.find(c=>c.kind==='misconception').back,ref.misconception);
 }
});
const qFor=(id)=>revision.config.questions.find(q=>q.chapterId===id&&q.conceptId);
const error=qFor('ap26-mathematics-functions');
const slow=qFor('ap26-physics-kinematics');
const fast=qFor('ap26-chemistry-bonding');
const a=(id,q,outcome,seconds)=>({attemptId:id,questionId:q.id,outcome,seconds});
test('recent errors outrank slow correct answers, unpractised and maintained chapters',()=>{
 const p=apRevisionPriorities(revision,'engineering',[a('e',error,'incorrect',20),a('s',slow,'correct',85),a('f',fast,'correct',30)]);
 assert.equal(p[0].unitId,error.chapterId);assert.equal(p[0].state,'review-errors');
 assert.equal(p[1].unitId,slow.chapterId);assert.equal(p[1].state,'review-speed');
 assert.ok(p[0].weakConceptIds.includes(error.conceptId));
 assert.equal(p.find(x=>x.unitId===fast.chapterId).state,'maintain');
 assert.ok(p.every(x=>!['botany','zoology'].includes(x.subject)));
 const history=[a('old',error,'incorrect',20),...Array.from({length:5},(_,i)=>a('new-'+i,error,'correct',30))];
 assert.equal(apRevisionPriorities(revision,'engineering',history).find(x=>x.unitId===error.chapterId).state,'maintain');
});
test('adaptive drills focus weak concepts, retain shuffled correct answer and exclude used IDs',()=>{
 const opts={attempts:[a('e',error,'incorrect',20)],chapterIds:[error.chapterId],limit:1,seed:'repro'};
 const p=planApAdaptiveDrill(revision,'engineering',opts);
 assert.equal(p.reason,'accuracy-first');assert.equal(p.targetSeconds,90);assert.equal(p.durationSeconds,90);
 assert.equal(p.items[0].conceptId,error.conceptId);
 assert.deepEqual(p,planApAdaptiveDrill(revision,'engineering',opts));
 for(const q of p.items){
  const original=revision.config.questions.find(x=>x.id===q.id);
  assert.equal(q.options[q.answer],original.options[original.answer]);
 }
 assert.equal(scoreApPractice(p.items,p.items.map(q=>q.answer)).marks,1);
 const excluded=revision.config.questions.filter(q=>q.chapterId===error.chapterId).map(q=>q.id);
 const empty=planApAdaptiveDrill(revision,'engineering',{...opts,excludeIds:excluded});
 assert.equal(empty.complete,false);assert.equal(empty.missing,1);assert.equal(empty.reason,'no-eligible-items');
});
test('slow-only drills use speed target; missing supply stays explicit',()=>{
 const p=planApAdaptiveDrill(revision,'engineering',{chapterIds:[slow.chapterId],attempts:[a('s',slow,'correct',90)],limit:60});
 assert.equal(p.targetSeconds,60);assert.equal(p.reason,'speed-focus');
 assert.equal(p.complete,false);assert.equal(p.missing,60-p.items.length);
 assert.equal(p.durationSeconds,p.items.length*60);
 assert.ok(p.items.every(q=>q.chapterId===slow.chapterId));
});
test('invalid attempt evidence, unknown chapter and malformed revision assets rejected',()=>{
 assert.throws(()=>apRevisionPriorities(revision,'engineering',[a('x',error,'correct',-1)]));
 assert.throws(()=>apRevisionPriorities(revision,'engineering',[a('x',error,'correct',30),a('x',slow,'incorrect',20)]));
 assert.throws(()=>planApAdaptiveDrill(revision,'engineering',{chapterIds:['ap26-botany-cell'],limit:2}));
 const refs=structuredClone(apRevisionReferences);refs[0].subject='botany';
 assert.throws(()=>buildApRevision(baseline,cross,refs));
 const qs=structuredClone(apRevisionQuestions);qs[0].conceptId='unknown';
 assert.throws(()=>buildApRevision(baseline,cross,apRevisionReferences,qs));
});
