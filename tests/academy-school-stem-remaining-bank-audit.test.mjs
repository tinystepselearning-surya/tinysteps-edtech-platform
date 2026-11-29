import test from 'node:test';
import assert from 'node:assert/strict';
import {scenarioMcqs} from '../packages/academy/content/school-stem-scenario-bank.ts';
import {completionMcqs,completionWritten} from '../packages/academy/content/school-stem-completion-bank.ts';
import {remainingBankAudit,remainingWrittenReview} from '../packages/academy/content/school-stem-remaining-bank-audit.ts';
import {academicQualityStatus} from '../packages/academy/content/school-stem-bank-quality.ts';
import {stemReleaseReadiness} from '../packages/academy/content/school-stem-release-readiness.ts';
test('all 196 remaining independent MCQ keys match unique separately reasoned reference options',()=>{
 const audit=remainingBankAudit();
 assert.equal(audit.length,196);assert.equal(new Set(audit.map(x=>x.itemId)).size,196);
 assert.equal(new Set(audit.map(x=>x.chapterId)).size,49);
 for(const q of audit)assert.ok(q.match&&q.uniqueChoice&&q.reason.trim(),q.itemId);
 assert.deepEqual(new Set(audit.map(x=>x.itemId)),new Set([...scenarioMcqs,...completionMcqs].map(x=>x.id)));
});
test('all 49 remaining written tasks have item-specific AI review records',()=>{
 const reviewed=remainingWrittenReview();
 assert.equal(reviewed.length,49);assert.deepEqual(new Set(reviewed.map(x=>x.id)),new Set(completionWritten.map(x=>x.id)));
 for(const q of reviewed)assert.ok(q.exists&&q.note.trim()&&q.status==='ai-reviewed',q.id);
});
test('selected ambiguity and distractor fixes remain in actual learner content',()=>{
 const q=(id)=>[...scenarioMcqs,...completionMcqs].find(x=>x.id===id);
 const decimal=q('stem-completion-mcq-g7-math-1-3-2');
 const products=decimal.choices.map(choice=>{const [a,b]=choice.split('×').map(Number);return Math.round(a*b*1000);});
 assert.equal(new Set(products).size,4);assert.equal(products[decimal.correct],6090);
 assert.match(decimal.explanation,/8.99/);
 assert.match(q('stem-completion-mcq-g7-math-1-4-2').prompt,/sum of three consecutive integers/);
 assert.match(q('stem-completion-mcq-g6-math-9-1').prompt,/smallest positive rotation/);
 assert.match(q('stem-completion-mcq-g7-science-7-2').prompt,/above 4°C/);
 assert.match(q('stem-scenario-g6-science-6-2').prompt,/equal volume/);
 assert.match(q('stem-completion-mcq-g7-science-8-2').prompt,/no additional pause/);
});
test('independent bank AI review closes without promoting remaining academic or release gates',()=>{
 const six=academicQualityStatus(6),seven=academicQualityStatus(7);
 assert.equal(six.independentlyChecked+seven.independentlyChecked,422);
 assert.equal(six.writtenReviewed+seven.writtenReviewed,98);
 assert.equal(six.remainingObjective+seven.remainingObjective,466);
 assert.equal(six.writtenPending+seven.writtenPending,0);
 const result=stemReleaseReadiness();
 assert.equal(result.eligible,false);assert.equal(result.publicRoute,false);
 assert.equal(result.gates.find(x=>x.id==='written').status,'passed');
 assert.equal(result.gates.find(x=>x.id==='objective').status,'blocked');
 assert.equal(result.gates.find(x=>x.id==='faculty').status,'pending');
});
