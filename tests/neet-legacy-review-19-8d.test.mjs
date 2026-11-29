import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {legacyBankReview,legacyWorkedSolutionCards,remainingLegacyQualityQueue,offlineIntegrityAudit} from '../packages/academy/neet/legacy-review-19-8d.mjs';
import {fullMockReadiness,capacity} from '../packages/academy/neet/test-engine.mjs';
import {publicationPlan} from '../packages/academy/neet/review-pages.mjs';
const source=readFileSync(new URL('../packages/academy/content/draft-inventory.ts',import.meta.url),'utf8');
const files=[...source.matchAll(/import\s+\w+\s+from\s+'\.\/(.+?\.json)'/g)].map(m=>m[1]);
const shared=files.flatMap(f=>JSON.parse(readFileSync(new URL('../packages/academy/content/'+f,import.meta.url),'utf8')));
test('all 336 older original questions reconcile against exact current source including five repairs and 16 diagrams',()=>{
 const a=legacyBankReview(shared);assert.equal(a.total,1200);assert.equal(a.newChecks,336);assert.equal(a.provisionalChecks,802);assert.equal(a.agreement,802);assert.equal(a.remaining,398);assert.equal(a.diagramChecks,16);assert.equal(a.newRemediations,5);assert.equal(a.cumulativeRemediations,18);assert.equal(new Set(a.results.map(e=>e.id)).size,802);
 assert.deepEqual(['physics','chemistry','biology'].map(s=>a.subjects[s].newChecks),[114,101,121]);assert.deepEqual(['physics','chemistry','biology'].map(s=>a.subjects[s].checked),[231,218,353]);assert.deepEqual(['physics','chemistry','biology'].map(s=>a.subjects[s].remaining),[69,82,247]);
 assert.equal(a.results.filter(e=>e.diagramFingerprint&&/^[a-f0-9]{64}$/.test(e.diagramFingerprint)&&e.visualReview==='source-label-and-description-only').length,16);
 assert.ok(a.results.every(e=>!e.facultyApproved&&!e.publicationReady));assert.equal(a.independentFacultyVerified,0);assert.equal(a.currentCycleVerified,false);assert.equal(a.fullMockEnabled,false);
 console.log('NEET 19.8D cumulative review',JSON.stringify({...a,results:undefined}));
});
test('offline worked-answer cards preserve all four option explanations and stable question and diagram identity',()=>{
 const cards=legacyWorkedSolutionCards(shared);assert.equal(cards.length,336);assert.equal(new Set(cards.map(c=>c.id)).size,336);
 assert.ok(cards.every(c=>c.workedExplanation.trim()&&c.answer.trim()&&c.optionExplanations.length===4&&c.optionExplanations.every(o=>o.rationale.trim())&&c.optionExplanations.some(o=>o.text===c.answer)&&!c.studentAccessible&&!c.publicationReady&&!c.facultyApproved));
 assert.equal(cards.filter(c=>c.diagramFingerprint).length,16);
 const example=cards.find(c=>c.id==='neet19-7-physics-008');assert.equal(example.answer,'24 J');assert.match(example.workedExplanation,/36 J/);
});
test('remaining review queue contains 247 prior Biology and 151 shared candidates; all release locks persist',()=>{
 const q=remainingLegacyQualityQueue(shared);assert.equal(q.pendingReasonedChecks.length,398);assert.equal(new Set(q.pendingReasonedChecks.map(x=>x.id)).size,398);
 assert.deepEqual(['physics','chemistry','biology'].map(s=>q.pendingReasonedChecks.filter(x=>x.subject===s).length),[69,82,247]);assert.equal(q.pendingReasonedChecks.filter(x=>x.source==='prior-timed-draft'||x.source==='prior-supplemental-draft').length,247);assert.equal(q.pendingReasonedChecks.filter(x=>x.source==='shared-structural-candidate').length,151);
 assert.equal(q.facultyApproved,0);assert.equal(q.publicationReady,false);assert.equal(fullMockReadiness().enabled,false);assert.equal(capacity({mode:'biology'}).questions,215);assert.deepEqual(publicationPlan().urls,[]);
 const papers=offlineIntegrityAudit(shared,'test-only-private-seed-32-bytes-0001').papers;assert.equal(papers.length,6);assert.ok(papers.every(x=>x.count===180&&!x.studentAccessible&&!x.publicationReady));
 console.log('NEET 19.8D quality queue',JSON.stringify({remaining:q.pendingReasonedChecks.length,missingRationales:q.missingOptionRationales.length,missingSourceSolutions:q.missingStandaloneSourceSolutions.length,lexicalHints:q.semanticReviewHints.length}));
});
