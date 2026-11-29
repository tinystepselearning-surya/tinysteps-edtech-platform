import test from 'node:test';
import assert from 'node:assert/strict';
import {lessonsFor} from '../packages/academy/content/school-stem.ts';
import {visualExamples,visualExampleFor} from '../packages/academy/content/school-stem-visual-examples.ts';
import {academicItems} from '../packages/academy/content/school-stem-bank-quality.ts';
import {stemReleaseReadiness} from '../packages/academy/content/school-stem-release-readiness.ts';
test('visual worked examples attach to twelve distinct existing lessons across both grades',()=>{
 const lessons=[...lessonsFor(6),...lessonsFor(7)];
 assert.equal(visualExamples.length,12);
 assert.equal(new Set(visualExamples.map(e=>e.lessonId)).size,12);
 assert.equal(new Set(visualExamples.map(e=>e.kind)).size,12);
 for(const e of visualExamples){
  assert.ok(lessons.some(l=>l.id===e.lessonId),e.lessonId);
  assert.ok(e.title.trim()&&e.conclusion.trim());
  assert.equal(e.steps.length,3);
  assert.ok(e.steps.every(s=>s.trim()));
  assert.equal(visualExampleFor(e.lessonId),e);
 }
 assert.equal(visualExamples.filter(e=>lessonsFor(6).some(l=>l.id===e.lessonId)).length,6);
 assert.equal(visualExamples.filter(e=>lessonsFor(7).some(l=>l.id===e.lessonId)).length,6);
 assert.equal(visualExampleFor('unknown'),undefined);
});
test('worked example expansion does not alter existing academic inventory or public eligibility',()=>{
 assert.equal(lessonsFor(6).length,70);
 assert.equal(lessonsFor(7).length,80);
 assert.equal(academicItems().length,986);
 assert.equal(stemReleaseReadiness().eligible,false);
 assert.equal(stemReleaseReadiness().publicRoute,false);
});
