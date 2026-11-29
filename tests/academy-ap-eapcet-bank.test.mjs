import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {allDrafts} from '../packages/academy/content/draft-inventory.ts';
import {resolveApResources} from '../packages/academy/assessment/ap-eapcet-resources.mjs';
import {planApPractice,scoreApPractice} from '../packages/academy/assessment/ap-eapcet-draft.mjs';
import {apExpansionBanks,extendApBank,planApChapterSet} from '../packages/academy/assessment/ap-eapcet-bank.mjs';
const read=(dir,name)=>JSON.parse(readFileSync(new URL('../packages/academy/'+dir+'/'+name,import.meta.url),'utf8'));
const cross=read('knowledge','ap-eapcet-2026-crosswalk.json');
const starter=read('knowledge','ap-eapcet-2026-draft.json');
const gaps=read('content','ap-eapcet-gap-drafts.json');
const baseline=resolveApResources(cross,starter,gaps,allDrafts);
const bank=extendApBank(baseline,cross);
test('240 new MCQs cover all 123 historical headings; preserve all 33 existing items',()=>{
 assert.equal(bank.summary.added,240);assert.equal(bank.summary.questions,273);
 assert.equal(bank.summary.unitsWithQuestions,123);
 assert.ok(bank.rows.every(r=>r.newQuestions>=1&&r.review==='pending'));
 assert.deepEqual(bank.summary.subjects,{mathematics:87,physics:46,chemistry:47,botany:46,zoology:47});
 assert.deepEqual(bank.summary.newDifficulty,{foundation:91,application:145,challenge:4});
 for(const item of baseline.config.questions)assert.deepEqual(bank.config.questions.find(q=>q.id===item.id),item);
 assert.equal(bank.summary.clustersWithTaggedQuestions+bank.summary.clustersWithoutTaggedQuestions,329);
 assert.ok(bank.summary.clustersWithoutTaggedQuestions>0);
 assert.equal(bank.duplicateScreen.exactStemDuplicates,0);
 console.log('AP 22B.4 authoring audit',JSON.stringify(bank.summary));
});
test('new bank structure, distinct options and provisional difficulty metadata',()=>{
 for(const [subject,items] of Object.entries(apExpansionBanks)){
  assert.equal(items.length,subject==='mathematics'?80:40);
  assert.deepEqual([0,1,2,3].map(a=>items.filter(q=>q.answer===a).length),Array(4).fill(items.length/4));
  for(const q of items){
   assert.ok(q.solution.trim().length>=15&&q.solution.trim().at(-1)!=='=');
   assert.equal(q.review,'pending');
   assert.ok(cross.units.some(u=>u.id===q.chapterId&&u.subject===subject&&u.conceptClusters.some(c=>c.id===q.conceptId)));
  }
 }
});
test('both full mock numerical quotas are possible but release fails closed',()=>{
 for(const stream of ['engineering','agriculture-pharmacy']){
  const p=planApPractice(bank.config,stream);
  assert.equal(p.requested,160);assert.equal(p.available,160);assert.equal(p.missing,0);
  assert.equal(p.quotaComplete,true);assert.equal(p.complete,false);assert.deepEqual(p.items,[]);
 }
 assert.equal(bank.config.syllabusComplete,false);
 assert.equal(bank.publicationReady,false);assert.equal(bank.facultyApproved,false);
});
test('chapter practice is exact and reports insufficient supply without padding',()=>{
 const p=planApChapterSet(bank,'engineering',{chapterIds:['ap26-mathematics-functions'],limit:5,seed:'unit-a'});
 assert.equal(p.selected,2);assert.equal(p.missing,3);assert.equal(p.complete,false);
 assert.ok(p.items.every(q=>q.chapterId==='ap26-mathematics-functions'));
 assert.equal(p.durationSeconds,338);
});
test('part syllabus balances selected chapters, preserves shuffled correct answers, and supports exclusion',()=>{
 const opts={chapterIds:['ap26-mathematics-matrices','ap26-physics-communications','ap26-chemistry-solid-state'],limit:6,seed:'part-a'};
 const p=planApChapterSet(bank,'engineering',opts);
 assert.equal(p.complete,true);assert.ok(p.cells.every(c=>c.selected===2));
 assert.deepEqual(p,planApChapterSet(bank,'engineering',opts));
 for(const q of p.items){
  const original=bank.config.questions.find(x=>x.id===q.id);
  assert.equal(q.options[q.answer],original.options[original.answer]);
 }
 const score=scoreApPractice(p.items,p.items.map(q=>q.answer));assert.equal(score.marks,6);
 const next=planApChapterSet(bank,'engineering',{...opts,excludeIds:p.items.map(q=>q.id)});
 assert.ok(next.items.every(q=>!p.items.some(x=>x.id===q.id)));
});
test('strict stream, difficulty and chapter representation checks',()=>{
 assert.throws(()=>planApChapterSet(bank,'engineering',{chapterIds:['ap26-botany-cell'],limit:2}));
 assert.throws(()=>planApChapterSet(bank,'engineering',{chapterIds:['ap26-physics-ac','ap26-physics-ac'],limit:2}));
 assert.throws(()=>planApChapterSet(bank,'engineering',{chapterIds:['ap26-physics-ac'],limit:61}));
 const p=planApChapterSet(bank,'engineering',{chapterIds:['ap26-mathematics-matrices','ap26-physics-measurements'],limit:2,difficulty:'challenge'});
 assert.ok(p.items.every(q=>q.difficulty==='challenge'));assert.equal(p.complete,false);assert.equal(p.allSelectedChaptersRepresented,false);
});
test('rejects duplicates, malformed answer index and wrong concept tags',()=>{
 for(const mutation of [b=>{b.mathematics[0].stem=b.mathematics[1].stem;},b=>{b.mathematics[0].answer=4;},b=>{b.mathematics[0].conceptId='unknown';}]){
  const b=structuredClone(apExpansionBanks);mutation(b);assert.throws(()=>extendApBank(baseline,cross,b));
 }
});
