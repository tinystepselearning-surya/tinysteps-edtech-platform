import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {clauseCatalogue,clauseEvidenceReport} from '../packages/academy/neet/clause-evidence-19-9a2.mjs';
import {fullMockReadiness,capacity} from '../packages/academy/neet/test-engine.mjs';
import {publicationPlan} from '../packages/academy/neet/review-pages.mjs';
const source=readFileSync(new URL('../packages/academy/content/draft-inventory.ts',import.meta.url),'utf8');
const files=[...source.matchAll(/import\s+\w+\s+from\s+'\.\/(.+?\.json)'/g)].map(m=>m[1]);
const shared=files.flatMap(f=>JSON.parse(readFileSync(new URL('../packages/academy/content/'+f,import.meta.url),'utf8')));
test('historical target catalogue tracks all units and named experiment/ion targets without claiming exhaustive coverage',()=>{
 const c=clauseCatalogue();assert.equal(c.total,373);assert.equal(c.unitCount,50);assert.deepEqual(c.subjects,{physics:129,chemistry:136,biology:108});assert.equal(c.experiments,18);assert.equal(c.practicalIonTargets,18);assert.equal(c.lessonRemediations.length,4);
 assert.ok(c.lessonRemediations.every(x=>x.beforeFingerprint!==x.afterFingerprint&&!x.facultyApproved&&!x.publicationReady));assert.equal(c.currentCycleVerified,false);assert.equal(c.exhaustiveCoverageCertified,false);assert.equal(c.publicationReady,false);
});
test('all targets retrieve typed resource leads bound to source fingerprints; no lexical claim becomes academic acceptance',()=>{
 const r=clauseEvidenceReport(shared);assert.equal(r.clauses.length,373);assert.equal(r.resourceCounts.question,1200);assert.equal(r.resourceCounts['review-supplement'],58);assert.equal(r.resourceCounts['biology-lesson'],35);assert.ok(r.resourceCounts['shared-lesson']>0);
 assert.deepEqual(r.answerReview,{total:1200,checked:1200,agreement:1200});assert.ok(r.clauses.every(c=>c.leads.every(e=>/^[a-f0-9]{64}$/.test(e.fingerprint)&&(e.matchedTerms.length||e.explicitActivityLink))&&!c.coverageCertified&&!c.facultyApproved&&!c.publicationReady));
 assert.equal(r.clauses.filter(c=>c.supplementId&&c.leads.some(e=>e.id===c.supplementId&&e.explicitActivityLink)).length,18);
 assert.equal(r.summary.manuallyCertified,0);assert.equal(r.summary.noInstructionalLead+r.summary.instructionalLeads,373);assert.equal(r.summary.noAssessmentLead+r.summary.assessmentLeads,373);
 assert.equal(fullMockReadiness().enabled,false);assert.equal(capacity({mode:'biology'}).questions,215);assert.deepEqual(publicationPlan().urls,[]);
 console.log('NEET clause evidence summary',JSON.stringify({summary:r.summary,resourceCounts:r.resourceCounts,remediations:r.lessonRemediations.map(x=>x.id)}));
});
