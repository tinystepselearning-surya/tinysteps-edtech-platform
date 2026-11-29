import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {sharedBankReview,sharedWorkedCards,crossProgrammeReview,offlineIntegrityAudit} from '../packages/academy/neet/shared-review-19-8f.mjs';
import {fullMockReadiness,capacity} from '../packages/academy/neet/test-engine.mjs';
import {publicationPlan} from '../packages/academy/neet/review-pages.mjs';
const source=readFileSync(new URL('../packages/academy/content/draft-inventory.ts',import.meta.url),'utf8');
const files=[...source.matchAll(/import\s+\w+\s+from\s+'\.\/(.+?\.json)'/g)].map(m=>m[1]);
const byFile=new Map(files.map(f=>[f,JSON.parse(readFileSync(new URL('../packages/academy/content/'+f,import.meta.url),'utf8'))]));
const shared=[...byFile.values()].flat();
test('all 1200 candidates reconcile against exact source snapshots and preserve academic locks',()=>{
 const r=sharedBankReview(shared);
 assert.equal(r.total,1200);assert.equal(r.newChecks,151);assert.equal(r.provisionalChecks,1200);assert.equal(r.agreement,1200);assert.equal(r.remaining,0);
 assert.equal(new Set(r.results.map(x=>x.id)).size,1200);assert.deepEqual(['physics','chemistry','biology'].map(s=>r.subjects[s].checked),[300,300,600]);assert.deepEqual(['physics','chemistry','biology'].map(s=>r.subjects[s].sharedChecks),[69,82,0]);
 assert.equal(r.conditionalSharedItems,2);assert.ok(r.results.every(e=>!e.facultyApproved&&!e.publicationReady));assert.equal(r.facultyApproved,0);assert.equal(r.currentCycleVerified,false);assert.equal(r.difficultyCalibrated,false);assert.equal(r.fullMockEnabled,false);
 for(const e of r.results.filter(e=>e.sourceFile)){assert.ok(byFile.get(e.sourceFile)?.some(q=>q.id===e.id));assert.ok(e.mappedUnitIds.length&&e.conceptIds.length&&!e.difficultyCalibrated);}
 console.log('NEET 19.8F review',JSON.stringify({...r,results:undefined}));
});
test('shared worked-answer catalogue retains source solutions and option rationales offline',()=>{
 const cards=sharedWorkedCards(shared);assert.equal(cards.length,151);assert.equal(new Set(cards.map(c=>c.id)).size,151);
 assert.ok(cards.every(c=>c.workedExplanation.trim()&&c.originalSolution.trim()&&c.optionExplanations.length===4&&c.optionExplanations.every(o=>o.rationale.trim())&&!c.studentAccessible&&!c.facultyApproved&&!c.publicationReady));
 const collision=cards.find(c=>c.id==='q-gap-collision-inelastic');assert.equal(collision.answer,'24 J');assert.match(collision.workedExplanation,/36 J/);
});
test('cross-programme overlaps and conditional clarifications are non-destructive and publication stays locked',()=>{
 const r=crossProgrammeReview(shared);assert.equal(r.sharedCount,151);assert.equal(r.unitCoverage.length,40);assert.equal(r.registeredUnits,50);assert.equal(r.overlapReview.length,11);
 const cross=r.overlapReview.filter(x=>x.crossSubject);assert.equal(cross.length,1);assert.equal(cross[0].left,'question-matter-wave-ratio');assert.equal(cross[0].right,'q-matter-wave-momentum');assert.equal(cross[0].leftSubject,'chemistry');assert.equal(cross[0].rightSubject,'physics');assert.ok(r.overlapReview.filter(x=>!x.crossSubject).every(x=>x.leftSubject===x.rightSubject));assert.equal(r.biologyOverlapReview.length,5);assert.equal(r.wordingProposals.length,2);
 assert.equal(Object.values(r.sourceDifficulty).reduce((x,y)=>x+y,0),151);
 assert.ok(r.overlapReview.every(x=>!x.autoExcluded&&x.status==='manual-semantic-review-required'&&/^[a-f0-9]{64}$/.test(x.leftFingerprint)&&/^[a-f0-9]{64}$/.test(x.rightFingerprint)));
 assert.ok(r.wordingProposals.every(x=>!x.sourceModified&&x.proposedStem!==x.sourceStem));
 assert.equal(r.publicationReady,false);assert.equal(fullMockReadiness().enabled,false);assert.equal(capacity({mode:'biology'}).questions,215);assert.deepEqual(publicationPlan().urls,[]);
 const papers=offlineIntegrityAudit(shared,'test-only-private-seed-32-bytes-0001').papers;assert.equal(papers.length,6);assert.ok(papers.every(x=>x.count===180&&!x.studentAccessible&&!x.publicationReady));
 console.log('NEET 19.8F scope',JSON.stringify({difficulty:r.sourceDifficulty,unitCoverage:r.unitCoverage,overlaps:r.overlapReview.length,clarifications:r.wordingProposals.length}));
});
