import test from 'node:test';
import assert from 'node:assert/strict';
import {lessons} from '../packages/academy/content/school-stem.ts';
import {chapterChecks} from '../packages/academy/content/school-stem-expansion.ts';
import {lessonAnswerAudit,lessonReferenceReviews} from '../packages/academy/content/school-stem-lesson-audit.ts';
import {academicQualityStatus} from '../packages/academy/content/school-stem-bank-quality.ts';
import {stemReleaseReadiness} from '../packages/academy/content/school-stem-release-readiness.ts';
test('all 450 lesson MCQs and 16 checkpoint MCQs have matching separately reasoned references',()=>{
 const lessonItems=lessons.flatMap(l=>l.questions),checkpointItems=chapterChecks.flatMap(c=>c.questions);
 assert.equal(lessons.length,150);assert.equal(lessonItems.length,450);assert.equal(chapterChecks.length,4);assert.equal(checkpointItems.length,16);
 const ids=[...lessonItems,...checkpointItems].map(q=>q.id),audit=lessonAnswerAudit();
 assert.equal(audit.length,466);assert.equal(new Set(lessonReferenceReviews.map(q=>q.itemId)).size,466);
 assert.deepEqual(new Set(audit.map(q=>q.itemId)),new Set(ids));
 for(const q of audit)assert.ok(q.match&&q.uniqueChoice&&q.reason.trim(),q.itemId);
});
test('checkpoint question keys are complete and correspond to an existing lesson of the same grade',()=>{
 for(const c of chapterChecks){
  assert.equal(c.questions.length,4);assert.deepEqual(c.questions.map(q=>q.correct),[1,2,0,3]);
  const lesson=lessons.find(l=>l.id===c.lessonId);assert.ok(lesson,c.id);
  assert.ok(lesson.pathwayId.startsWith('stem-g'+c.grade+'-'));
  assert.deepEqual(c.questions.map(q=>q.level),['understand','apply','apply','reason']);
 }
});
test('worked solution corrections include actual mathematical justification and precise assumptions',()=>{
 const items=lessons.flatMap(l=>l.questions),q=id=>items.find(x=>x.id===id);
 assert.match(q('stem-gap-integer-products-3').explanation,/p\+p/);
 assert.match(q('stem-gap-average-speed-1').choices[q('stem-gap-average-speed-1').correct],/total elapsed time/);
 assert.match(q('stem-close-circle-chords-3').explanation,/AB ≤ AO \+ OB = 2r/);
 assert.match(q('stem-close-congruence-correspondence-2').prompt,/Congruent triangles/);
 assert.match(q('stem-complete-shadow-model-2').explanation,/measured from the source/);
});
test('full academic item AI review is complete without promoting curriculum, faculty or release gates',()=>{
 const a=academicQualityStatus(6),b=academicQualityStatus(7),r=stemReleaseReadiness();
 assert.equal(a.independentlyChecked,406);assert.equal(b.independentlyChecked,482);
 assert.equal(a.remainingObjective+b.remainingObjective,0);assert.equal(a.writtenReviewed+b.writtenReviewed,98);
 assert.equal(r.objectiveChecked,888);assert.equal(r.eligible,false);assert.equal(r.publicRoute,false);
 assert.equal(r.gates.find(g=>g.id==='objective').status,'passed');
 assert.equal(r.gates.find(g=>g.id==='curriculum').status,'blocked');
 assert.equal(r.gates.find(g=>g.id==='faculty').status,'pending');
});
