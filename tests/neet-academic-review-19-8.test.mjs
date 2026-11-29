import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync as exec} from 'node:child_process';
import {academicReviewBank,blindReviewPacket,evaluateAnswerEvidence,reviewSummary} from '../packages/academy/neet/academic-review-19-8.mjs';
import {fullMockReadiness,capacity} from '../packages/academy/neet/test-engine.mjs';
import {publicationPlan} from '../packages/academy/neet/review-pages.mjs';
const source=readFileSync(new URL('../packages/academy/content/draft-inventory.ts',import.meta.url),'utf8');
const files=[...source.matchAll(/import\s+\w+\s+from\s+'\.\/(.+?\.json)'/g)].map(m=>m[1]);
const shared=files.flatMap(f=>JSON.parse(readFileSync(new URL('../packages/academy/content/'+f,import.meta.url),'utf8')));
const bank=academicReviewBank(shared);
test('review bank reconciles all exact-deduplicated candidates with stable content fingerprints',()=>{
 assert.equal(bank.length,1200);assert.equal(new Set(bank.map(q=>q.id)).size,1200);
 assert.deepEqual(['physics','chemistry','biology'].map(s=>bank.filter(q=>q.subject===s).length),[300,300,600]);
 for(const q of bank){assert.match(q.fingerprint,/^[a-f0-9]{64}$/);assert.equal(q.academicStatus,'unreviewed');assert.equal(q.publicationReady,false);}
 assert.deepEqual(academicReviewBank(shared).map(q=>q.fingerprint),bank.map(q=>q.fingerprint));
});
test('blind review projections contain no correct answer, solution or rationales',()=>{
 const packet=blindReviewPacket(bank,'biology');
 assert.equal(packet.length,600);for(const q of packet){assert.equal(q.choices.length,4);assert.ok(q.choices.every(c=>typeof c==='string'));for(const k of ['correct','solution','rationale','academicStatus'])assert.ok(!Object.hasOwn(q,k));assert.equal(q.publicationReady,false);}
 assert.throws(()=>blindReviewPacket(bank,'invalid'));assert.throws(()=>blindReviewPacket(bank,'biology','neet26-physics-01'));
});
test('answer evidence requires exact content identity and explicit reasoning; disagreement is not approval',()=>{
 const q=bank[0],e={id:q.id,fingerprint:q.fingerprint,independentAnswer:q.correct,reasoning:'Example reason for validation test',reviewer:'test reviewer'};
 const same=evaluateAnswerEvidence(bank,[e])[0];assert.equal(same.answerAgreement,true);assert.equal(same.facultyApproved,false);assert.equal(same.publicationReady,false);
 const different=evaluateAnswerEvidence(bank,[{...e,independentAnswer:(q.correct+1)%4}])[0];assert.equal(different.status,'answer-discrepancy');
 assert.throws(()=>evaluateAnswerEvidence(bank,[{...e,fingerprint:'stale'}]),/Stale/);
 assert.throws(()=>evaluateAnswerEvidence(bank,[e,e]),/duplicate/);assert.throws(()=>evaluateAnswerEvidence(bank,[{...e,reasoning:' '}]),/Incomplete/);
});
test('quality report measures known cyclic answer pattern, coverage and missing explanations without unlocking examinations',()=>{
 const a=reviewSummary(shared);assert.equal(a.total,1200);assert.ok(a.cyclicWindows.length>0);
 assert.equal(a.papers.length,6);for(const p of a.papers){assert.equal(p.questions,180);assert.equal(p.publicationReady,false);assert.equal(p.studentAccessible,false);assert.deepEqual(['physics','chemistry','biology'].map(s=>p.subjects[s].count),[45,45,90]);}
 assert.equal(a.facultyApproved,0);assert.equal(a.currentCycleVerified,false);assert.equal(a.fullMockEnabled,false);assert.equal(fullMockReadiness().enabled,false);assert.equal(capacity({mode:'biology'}).questions,215);assert.deepEqual(publicationPlan().urls,[]);
});
test('CLI verifies exact snapshots of 36 provisional reasoned checks',()=>{
 const report=JSON.parse(exec(process.execPath,['scripts/neet-academic-review.mjs'],{encoding:'utf8',maxBuffer:16*1024*1024}));
 assert.equal(report.provisionalAnswerChecks.count,36);assert.equal(report.provisionalAnswerChecks.agreement,36);assert.equal(report.provisionalAnswerChecks.remaining,1164);assert.equal(report.provisionalAnswerChecks.facultyApproved,0);
});
