import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {biologyBankReview,biologyWorkedCards,biologyChapterReview,biologyQualityFollowup,offlineIntegrityAudit} from '../packages/academy/neet/biology-review-19-8e.mjs';
import {fullMockReadiness,capacity} from '../packages/academy/neet/test-engine.mjs';
import {publicationPlan} from '../packages/academy/neet/review-pages.mjs';
const source=readFileSync(new URL('../packages/academy/content/draft-inventory.ts',import.meta.url),'utf8');
const files=[...source.matchAll(/import\s+\w+\s+from\s+'\.\/(.+?\.json)'/g)].map(m=>m[1]);
const shared=files.flatMap(f=>JSON.parse(readFileSync(new URL('../packages/academy/content/'+f,import.meta.url),'utf8')));
test('247 existing Biology questions reconcile with prior 802 checks and 988 authored option explanations',()=>{
 const a=biologyBankReview(shared);assert.equal(a.total,1200);assert.equal(a.newChecks,247);assert.equal(a.provisionalChecks,1049);assert.equal(a.agreement,1049);assert.equal(a.remaining,151);assert.equal(a.timedChecks,215);assert.equal(a.supplementalChecks,32);assert.equal(a.newOptionExplanations,988);assert.equal(a.missingSourceOptionExplanationsFilledOffline,860);assert.equal(a.biologyChecked,600);assert.equal(a.biologyInventory,600);assert.equal(new Set(a.results.map(e=>e.id)).size,1049);
 assert.equal(a.independentFacultyVerified,0);assert.equal(a.currentCycleVerified,false);assert.ok(a.results.every(e=>!e.facultyApproved&&!e.publicationReady));assert.equal(a.fullMockEnabled,false);
 console.log('NEET 19.8E review',JSON.stringify({...a,results:undefined}));
});
test('32 chapters expose 600 offline cards and 2400 option explanations with no publication authority',()=>{
 const cards=biologyWorkedCards(shared),chapters=biologyChapterReview(shared);
 assert.equal(cards.length,600);assert.equal(new Set(cards.map(c=>c.id)).size,600);assert.equal(chapters.length,32);assert.equal(chapters.reduce((n,c)=>n+c.questions,0),600);assert.equal(chapters.reduce((n,c)=>n+c.optionExplanations,0),2400);
 assert.ok(chapters.every(c=>c.questions>0&&c.representedConceptGroups===c.registeredConceptGroups&&!c.publicationReady));
 assert.ok(cards.every(c=>c.workedExplanation.trim()&&c.optionExplanations.length===4&&c.optionExplanations.every(o=>o.rationale.trim())&&!c.studentAccessible&&!c.publicationReady&&!c.facultyApproved));
 assert.equal(cards.filter(c=>c.diagramFingerprint).length,4);
 const sample=cards.find(c=>c.id==='neet-bio-19-3-challenge-07');assert.equal(sample.answer,'5250 mL');assert.match(sample.workedExplanation,/450\+2500\+1100\+1200/);
 assert.ok(biologyWorkedCards(shared,'neet-bio-cell').every(c=>c.chapterId==='neet-bio-cell'));assert.throws(()=>biologyWorkedCards(shared,'unknown'),/Unknown Biology chapter/);
 console.log('NEET 19.8E chapter summary',JSON.stringify(chapters));
});
test('review flags preserve stable sources and remaining 151 shared candidates; exam and publication locks persist',()=>{
 const q=biologyQualityFollowup(shared);assert.equal(q.remaining.length,151);assert.equal(new Set(q.remaining.map(x=>x.id)).size,151);assert.ok(q.remaining.every(x=>x.source==='shared-structural-candidate'));assert.equal(q.remaining.filter(x=>x.subject==='physics').length,69);assert.equal(q.remaining.filter(x=>x.subject==='chemistry').length,82);
 assert.equal(q.overlapReview.length,5);assert.ok(q.overlapReview.every(x=>!x.autoExcluded&&x.status==='manual-semantic-review-required'));assert.equal(q.sourceChangeProposals.length,1);
 assert.equal(fullMockReadiness().enabled,false);assert.equal(capacity({mode:'biology'}).questions,215);assert.deepEqual(publicationPlan().urls,[]);assert.equal(q.facultyApproved,0);assert.equal(q.publicationReady,false);
 const papers=offlineIntegrityAudit(shared,'test-only-private-seed-32-bytes-0001').papers;assert.equal(papers.length,6);assert.ok(papers.every(x=>x.count===180&&!x.studentAccessible&&!x.publicationReady));
});
