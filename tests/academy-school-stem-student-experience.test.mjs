import test from 'node:test';
import assert from 'node:assert/strict';
import {lessons} from '../packages/academy/content/school-stem.ts';
import {lessonAnswerAudit} from '../packages/academy/content/school-stem-lesson-audit.ts';
import {academicItems} from '../packages/academy/content/school-stem-bank-quality.ts';
import {stemReleaseReadiness} from '../packages/academy/content/school-stem-release-readiness.ts';
test('learner-facing misconception corrections state accurate understanding',()=>{
 const evaporation=lessons.find(l=>l.id==='stem-deeper-evaporation-evidence');
 const adolescence=lessons.find(l=>l.id==='stem-gap-adolescent-growth');
 assert.match(evaporation.misconception,/does not need to boil/);
 assert.match(adolescence.misconception,/different ages and rates/);
});
test('magnet distractor and reversal wording preserve checked answer identities',()=>{
 const magnet=lessons.find(l=>l.id==='stem-quality-magnet-interactions');
 const [first,second]=magnet.questions;
 assert.equal(first.choices[first.correct],'South and south');
 assert.equal(new Set(first.choices).size,4);
 assert.ok(!first.choices.includes('South and north'));
 assert.ok(!first.choices.some(c=>c.endsWith('necessarily')));
 assert.equal(second.choices[second.correct],'Attraction becomes repulsion');
 assert.match(second.prompt,/initially faces a south pole/);
 assert.equal(lessonAnswerAudit().filter(q=>q.match&&q.uniqueChoice).length,466);
});
test('redesign preserves inventory and does not authorize public release',()=>{
 assert.equal(lessons.length,150);
 assert.equal(academicItems().length,986);
 assert.equal(lessons.filter(l=>l.model).length,21);
 const release=stemReleaseReadiness();
 assert.equal(release.eligible,false);assert.equal(release.publicRoute,false);
});
