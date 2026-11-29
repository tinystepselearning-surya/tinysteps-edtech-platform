import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {allDrafts} from '../packages/academy/content/draft-inventory.ts';
import {buildAdvancedCoverage} from '../packages/academy/advanced/coverage.mjs';
const load=p=>JSON.parse(readFileSync(new URL('../packages/academy/'+p,import.meta.url),'utf8'));
const registry=load('advanced/syllabus-registry-2026.json'),main=load('knowledge/jee-main-2026-reference.json'),pilot=load('advanced/reference.json'),questions=load('advanced/pilot-drafts.json');
const build=(r=registry)=>buildAdvancedCoverage(r,main,allDrafts,pilot,questions);
test('complete historical chapter index with page anchors and exact candidate resource references',()=>{
 const result=build();assert.equal(result.chapterCount,79);assert.equal(result.objectiveCount,241);
 assert.equal(result.distinctPilotQuestions,6);assert.ok(result.distinctCandidateLessons>0&&result.distinctCandidateQuestions>0);
 const byId=new Map(allDrafts.map(d=>[d.id,d]));
 for(const row of result.rows){for(const id of row.candidateLessonIds)assert.equal(byId.get(id).body.kind,'lesson');for(const id of row.candidateQuestionIds)assert.equal(byId.get(id).body.kind,'question');}
 assert.equal(result.facultyApproved,false);assert.equal(result.publicationReady,false);
});
test('deduplicated inventory and explicit gap handling',()=>{
 const result=build();for(const key of ['candidateLessonIds','candidateQuestionIds','mainConceptIds'])assert.equal(new Set(result.rows.flatMap(r=>r[key])).size,result[{candidateLessonIds:'distinctCandidateLessons',candidateQuestionIds:'distinctCandidateQuestions',mainConceptIds:'distinctMainConcepts'}[key]]);
 const solids=result.rows.find(r=>r.chapterId==='ja26-chemistry-solids');assert.deepEqual(solids.candidateLessonIds,[]);assert.deepEqual(solids.candidateQuestionIds,[]);assert.match(solids.gapNote,/new authoring/);
});
test('rejects false approval, missing chapters, invalid pages, wrong-subject links and duplicate objectives',()=>{
 for(const mutate of [r=>r.publicationReady=true,r=>r.chapters.pop(),r=>r.chapters[0].pages=[16],r=>r.chapters[0].mainUnitIds=['jm26-physics-01'],r=>r.chapters[0].objectives.push(r.chapters[0].objectives[0]),r=>r.chapters[0].scopeReview='approved']){
 const r=structuredClone(registry);mutate(r);assert.throws(()=>build(r));}
});
