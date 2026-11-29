import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {syllabusBaseline,syllabusReconciliation} from '../packages/academy/neet/syllabus-reconciliation-19-9a.mjs';
import {fullMockReadiness,capacity} from '../packages/academy/neet/test-engine.mjs';
import {publicationPlan} from '../packages/academy/neet/review-pages.mjs';
const source=readFileSync(new URL('../packages/academy/content/draft-inventory.ts',import.meta.url),'utf8');
const files=[...source.matchAll(/import\s+\w+\s+from\s+'\.\/(.+?\.json)'/g)].map(m=>m[1]);
const shared=files.flatMap(f=>JSON.parse(readFileSync(new URL('../packages/academy/content/'+f,import.meta.url),'utf8')));
test('historical NMC syllabus scope maps all 50 units and 320 registered groups without current-cycle certification',()=>{
 const s=syllabusBaseline();assert.equal(s.unitCount,50);assert.equal(s.registeredConceptGroups,320);assert.deepEqual(['physics','chemistry','biology'].map(x=>s.subjects[x].units),[20,20,10]);assert.deepEqual(['physics','chemistry','biology'].map(x=>s.subjects[x].conceptGroups),[78,71,171]);
 assert.equal(s.referenceCycle,2026);assert.equal(s.targetCycle,2027);assert.equal(s.currentCycleVerified,false);assert.equal(s.clauseCoverageCertified,false);assert.equal(s.publicationReady,false);
 assert.equal(s.experimentalActivities,18);assert.equal(s.targetedSupplementCount,40);assert.equal(s.totalSupplementCount,58);assert.deepEqual(['physics','chemistry','biology'].map(x=>s.subjects[x].supplementalCards),[30,20,8]);
 assert.ok(s.items.every(x=>x.explanation.trim()&&x.workedExample.trim()&&!x.publicationReady));
});
test('scope review binds candidate leads to exact questions and preserves all earlier answer-review evidence',()=>{
 const s=syllabusReconciliation(shared);
 assert.equal(s.answerReview.total,1200);assert.equal(s.answerReview.provisionalChecks,1200);assert.equal(s.answerReview.agreement,1200);
 assert.equal(s.unitEvidence.length,50);assert.equal(s.unitEvidence.reduce((n,u)=>n+u.representedRegisteredGroups,0),320);
 assert.equal(s.items.length,58);assert.ok(s.items.every(x=>!x.coverageCertified&&x.reviewStatus==='manual-clause-content-review-required'&&x.candidateLeadCount===x.existingQuestionLeads.length&&x.existingQuestionLeads.every(e=>/^[a-f0-9]{64}$/.test(e.fingerprint)&&e.resourceMatches.length)));
 assert.equal(s.scopeExceptions.length,4);assert.ok(s.scopeExceptions.every(x=>!x.autoExcluded&&x.stem.trim()&&/^[a-f0-9]{64}$/.test(x.fingerprint)));
 assert.equal(s.sourceAmbiguities.length,1);assert.equal(s.facultyApproved,0);assert.equal(s.fullMockEnabled,false);assert.equal(s.publicationReady,false);
 assert.equal(fullMockReadiness().enabled,false);assert.equal(capacity({mode:'biology'}).questions,215);assert.deepEqual(publicationPlan().urls,[]);
 console.log('NEET 19.9A baseline',JSON.stringify({subjects:s.subjects,unitCount:s.unitCount,registeredConceptGroups:s.registeredConceptGroups,answerReview:s.answerReview,supplements:s.totalSupplementCount,scopeExceptions:s.scopeExceptions.length,itemsWithoutLexicalLeads:s.items.filter(x=>x.candidateLeadCount===0).map(x=>x.id)}));
});
