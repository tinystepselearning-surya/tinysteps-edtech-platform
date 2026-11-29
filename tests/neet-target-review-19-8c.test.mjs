import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {targetExpansionReview,academicQualityQueue,offlineIntegrityAudit} from '../packages/academy/neet/target-review-19-8c.mjs';
import {fullMockReadiness,capacity} from '../packages/academy/neet/test-engine.mjs';
import {publicationPlan} from '../packages/academy/neet/review-pages.mjs';
const source=readFileSync(new URL('../packages/academy/content/draft-inventory.ts',import.meta.url),'utf8');
const files=[...source.matchAll(/import\s+\w+\s+from\s+'\.\/(.+?\.json)'/g)].map(m=>m[1]);
const shared=files.flatMap(f=>JSON.parse(readFileSync(new URL('../packages/academy/content/'+f,import.meta.url),'utf8')));
test('all 466 expansion candidates have distinct source-bound provisional checks, including six new revisions',()=>{
 const a=targetExpansionReview(shared);assert.equal(a.total,1200);assert.equal(a.newChecks,300);assert.equal(a.provisionalChecks,466);assert.equal(a.agreement,466);assert.equal(a.remaining,734);assert.equal(a.newRemediations,6);assert.equal(a.cumulativeRemediations,13);assert.equal(new Set(a.results.map(e=>e.id)).size,466);
 assert.deepEqual(['physics','chemistry','biology'].map(s=>a.subjects[s].checked),[117,117,232]);assert.deepEqual(['physics','chemistry','biology'].map(s=>a.subjects[s].newChecks),[75,75,150]);assert.ok(a.results.every(e=>!e.facultyApproved&&!e.publicationReady));assert.equal(a.independentFacultyVerified,0);assert.equal(a.currentCycleVerified,false);assert.equal(a.fullMockEnabled,false);
 console.log('NEET 19.8C review',JSON.stringify({...a,results:undefined}));
});
test('quality queue identifies exact outstanding IDs and preserves all publication restrictions',()=>{
 const q=academicQualityQueue(shared);assert.equal(q.pendingReasonedChecks.length,734);assert.equal(new Set(q.pendingReasonedChecks.map(x=>x.id)).size,734);assert.ok(q.pendingReasonedChecks.every(x=>/^[a-f0-9]{64}$/.test(x.fingerprint)));
 assert.ok(q.missingOptionRationales.length>0);assert.ok(q.missingStandaloneSolutions.length>0);assert.ok(q.semanticReviewHints.every(h=>h.status==='manual-semantic-review-required'));assert.equal(q.facultyApproved,0);assert.equal(q.publicationReady,false);
 console.log('NEET 19.8C quality queue',JSON.stringify({missingRationales:q.missingOptionRationales.length,missingStandaloneSolutions:q.missingStandaloneSolutions.length,lexicalHints:q.semanticReviewHints.length,subjectDetail:q.subjectDetail}));
 assert.equal(fullMockReadiness().enabled,false);assert.equal(capacity({mode:'biology'}).questions,215);assert.deepEqual(publicationPlan().urls,[]);
 const p=offlineIntegrityAudit(shared,'test-only-private-seed-32-bytes-0001');assert.equal(p.papers.length,6);assert.ok(p.papers.every(x=>x.count===180&&!x.studentAccessible&&!x.publicationReady));
});
