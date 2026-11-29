import test from 'node:test';
import assert from 'node:assert/strict';
import {expandedAnswerAudit,expandedWrittenReview} from '../packages/academy/content/school-stem-expanded-audit.ts';
import {academicQualityStatus} from '../packages/academy/content/school-stem-bank-quality.ts';
import {expansionMcqs,writtenItems} from '../packages/academy/content/school-stem-expanded-bank.ts';
import {stemReleaseReadiness} from '../packages/academy/content/school-stem-release-readiness.ts';
test('49 expanded objective answers match unique options and paired written reviews have individual evidence',()=>{
 const a=expandedAnswerAudit(),w=expandedWrittenReview();
 assert.equal(a.length,49);assert.equal(w.length,49);
 assert.equal(new Set(a.map(x=>x.itemId)).size,49);assert.equal(new Set(w.map(x=>x.id)).size,49);
 for(const x of a)assert.ok(x.match&&x.uniqueChoice&&x.reason.trim(),x.itemId);
 for(const x of w)assert.ok(x.exists&&x.note.trim()&&x.status==='ai-reviewed',x.id);
});
test('worked solution and rubric remediation remains visible in actual learner resources',()=>{
 const speed=writtenItems.find(x=>x.chapterId==='g7-science-8');
 assert.match(speed.prompt,/no extra pause/);assert.match(speed.modelAnswer,/90\/50=1.8 m\/s/);
 const lift=writtenItems.find(x=>x.chapterId==='g6-math-10');
 assert.match(lift.rubric[1],/12 floors.*\+2 floors/);
 assert.match(expansionMcqs.find(x=>x.chapterId==='g6-science-6').prompt,/return towards its original shape/);
 assert.match(expansionMcqs.find(x=>x.chapterId==='g7-math-2-4').explanation,/9×0.08=0.72/);
});
test('academic readiness remains blocked despite structural checks and partial academic reviews',()=>{
 const a=academicQualityStatus(6),b=academicQualityStatus(7);
 assert.equal(a.writtenReviewed,44);assert.equal(b.writtenReviewed,54);
 const release=stemReleaseReadiness();
 assert.equal(release.objectiveChecked,888);assert.equal(release.writtenReviewed,98);assert.equal(release.unresolved.length,14);
 assert.equal(release.eligible,false);assert.equal(release.publicRoute,false);
 for(const id of ['curriculum'])assert.equal(release.gates.find(x=>x.id===id).status,'blocked');
 assert.equal(release.gates.find(x=>x.id==='written').status,'passed');
 assert.equal(release.gates.find(x=>x.id==='objective').status,'passed');
 for(const id of ['faculty','permissions','accessibility','technical','release'])assert.equal(release.gates.find(x=>x.id===id).status,'pending');
 assert.equal(release.gates.find(x=>x.id==='structural').status,'passed');
});
