import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {academicReviewBank,evaluateAnswerEvidence} from '../packages/academy/neet/academic-review-19-8.mjs';
import {cumulativeAnswerReview,offlineOptionOrder,offlineIntegrityAudit} from '../packages/academy/neet/assessment-integrity-19-8b.mjs';
import {fullMockReadiness,capacity} from '../packages/academy/neet/test-engine.mjs';
import {publicationPlan} from '../packages/academy/neet/review-pages.mjs';
import repairs from '../packages/academy/neet/remediation-19-8b.json' with {type:'json'};
const source=readFileSync(new URL('../packages/academy/content/draft-inventory.ts',import.meta.url),'utf8');
const files=[...source.matchAll(/import\s+\w+\s+from\s+'\.\/(.+?\.json)'/g)].map(m=>m[1]);
const shared=files.flatMap(f=>JSON.parse(readFileSync(new URL('../packages/academy/content/'+f,import.meta.url),'utf8')));
const seed='test-only-private-seed-32-bytes-0001',bank=academicReviewBank(shared);
test('cumulative reasoned checks reconcile 166 distinct questions and seven exact revisions',()=>{
 const a=cumulativeAnswerReview(shared);assert.equal(a.total,1200);assert.equal(a.provisionalChecks,166);assert.equal(a.agreement,166);assert.equal(a.remaining,1034);assert.equal(a.remediated,7);
 assert.deepEqual(['physics','chemistry','biology'].map(s=>a.subjects[s].checked),[42,42,82]);assert.equal(new Set(a.results.map(e=>e.id)).size,166);assert.ok(a.results.every(e=>!e.facultyApproved&&!e.publicationReady));assert.equal(a.independentFacultyVerified,0);
 for(const r of repairs.remediations){assert.notDeepEqual(r.before,r.after);assert.equal(r.before.correct,r.after.correct);assert.ok(a.results.some(e=>e.id===r.id));}
 console.log('NEET 19.8B cumulative review',JSON.stringify({total:a.total,checked:a.provisionalChecks,agreement:a.agreement,remaining:a.remaining,remediated:a.remediated,subjects:a.subjects}));
});
test('all offline permutations preserve exact options and answer identity without exposing key in question projection',()=>{
 const positions=[0,0,0,0];for(const q of bank){const x=offlineOptionOrder(q,seed,'paper-a');assert.deepEqual(x,offlineOptionOrder(q,seed,'paper-a'));assert.deepEqual(x.privateMapping.order.slice().sort(),[0,1,2,3]);assert.deepEqual(x.question.choices.slice().sort(),q.choices.map(c=>c.text).sort());assert.equal(x.question.choices[x.privateMapping.correctIndex],q.choices[q.correct].text);assert.ok(!Object.hasOwn(x.question,'correctIndex')&&!Object.hasOwn(x.question,'privateMapping')&&!Object.hasOwn(x.question,'rationale'));positions[x.privateMapping.correctIndex]++;}
 assert.ok(positions.every(n=>n>200));assert.throws(()=>offlineOptionOrder(bank[0],'short','paper-a'));assert.throws(()=>offlineOptionOrder(bank[0],seed,''));
 assert.ok(bank.some(q=>JSON.stringify(offlineOptionOrder(q,seed,'paper-a').privateMapping.order)!==JSON.stringify(offlineOptionOrder(q,seed,'paper-b').privateMapping.order)));
});
test('six offline paper integrity summaries retain counts and publication locks',()=>{
 const a=offlineIntegrityAudit(shared,seed);assert.equal(a.papers.length,6);for(const p of a.papers){assert.equal(p.count,180);assert.equal(p.answerPositions.reduce((x,y)=>x+y,0),180);assert.ok(p.answerPositions.every(n=>n>0));assert.equal(p.studentAccessible,false);assert.equal(p.publicationReady,false);}
 assert.equal(a.fullMockEnabled,false);assert.equal(fullMockReadiness().enabled,false);assert.equal(capacity({mode:'biology'}).questions,215);assert.deepEqual(publicationPlan().urls,[]);
 console.log('NEET 19.8B offline integrity',JSON.stringify(a.papers));
});
