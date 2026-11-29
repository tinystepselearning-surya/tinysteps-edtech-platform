import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {auditSharedCandidates} from '../packages/academy/neet/shared-candidate-audit.mjs';
import {historicalNeetSharedRecords,integratedSharedCohortReport} from '../packages/academy/neet/integration-shared-cohort.mjs';
import {academicReviewBank} from '../packages/academy/neet/academic-review-19-8.mjs';
import {sharedBankReview} from '../packages/academy/neet/shared-review-19-8f.mjs';
import {fullMockReadiness} from '../packages/academy/neet/test-engine.mjs';
const source=readFileSync(new URL('../packages/academy/content/draft-inventory.ts',import.meta.url),'utf8');
const current=[...source.matchAll(/import\s+\w+\s+from\s+'\.\/(.+?\.json)'/g)].flatMap(m=>JSON.parse(readFileSync(new URL('../packages/academy/content/'+m[1],import.meta.url),'utf8')));
test('combined NEET cohort preserves historical 151 shared assessments and quarantines 77 additions',()=>{
 const r=integratedSharedCohortReport(current),all=auditSharedCandidates(current),historical=auditSharedCandidates(historicalNeetSharedRecords(current));
 assert.equal(r.sourceSha,'3e7273533498f4554ce3880fe02ecf80b5a5cdc8');assert.equal(all.candidates.length,228);assert.equal(historical.candidates.length,151);assert.deepEqual(r.historical,{physics:69,chemistry:82,total:151});assert.deepEqual(r.currentStructural,{physics:103,chemistry:125,total:228});assert.equal(r.additional.length,77);assert.deepEqual(r.missing,[]);
 const ids=new Set(historical.candidates.map(q=>q.id));assert.ok(r.additional.every(q=>!ids.has(q.id)&&!q.eligibleForPublication));
 assert.equal(academicReviewBank(current).length,1200);const review=sharedBankReview(current);assert.equal(review.total,1200);assert.equal(review.agreement,1200);assert.equal(review.newChecks,151);assert.equal(review.facultyApproved,0);assert.equal(fullMockReadiness().enabled,false);assert.equal(r.facultyApproved,0);assert.equal(r.publicationAuthorized,false);
 assert.throws(()=>historicalNeetSharedRecords([]),/Incomplete/);
});
