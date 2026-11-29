import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {allDrafts} from '../packages/academy/content/draft-inventory.ts';
import {resolveApResources} from '../packages/academy/assessment/ap-eapcet-resources.mjs';
import {planApPractice,scoreApPractice} from '../packages/academy/assessment/ap-eapcet-draft.mjs';
const read=(dir,name)=>JSON.parse(readFileSync(new URL('../packages/academy/'+dir+'/'+name,import.meta.url),'utf8'));
const cross=read('knowledge','ap-eapcet-2026-crosswalk.json');
const starter=read('knowledge','ap-eapcet-2026-draft.json');
const gaps=read('content','ap-eapcet-gap-drafts.json');
const resolve=()=>resolveApResources(cross,starter,gaps,allDrafts);
test('resolves all historical units against the actual shared inventory without copying assets',()=>{
 const r=resolve(), byId=new Map(allDrafts.map(d=>[d.id,d]));
 assert.equal(r.rows.length,123);assert.equal(r.summary.clusters,329);
 assert.ok(r.summary.uniqueSharedLessons>0&&r.summary.uniqueSharedMcqs>0&&r.summary.uniqueExcludedNumeric>0);
 for(const row of r.rows){
  const unit=cross.units.find(u=>u.id===row.unitId);
  for(const id of [...row.sharedLessonCandidates,...row.sharedMcqCandidates,...row.excludedNumericCandidates]){
   const d=byId.get(id);assert.ok(d.conceptIds.some(c=>unit.jeeConceptCandidates.includes(c)));
  }
  for(const id of row.sharedMcqCandidates)assert.equal(byId.get(id).body.answer.type,'single-choice');
  for(const id of row.excludedNumericCandidates)assert.equal(byId.get(id).body.answer.type,'numeric');
  assert.ok(row.externalStatus==='not-imported'||row.externalStatus==='none');
  assert.equal(row.releaseEligible,false);
 }
 assert.equal(r.rows.flatMap(row=>row.conceptGaps).length,329);
 assert.ok(r.rows.flatMap(row=>row.conceptGaps).every(c=>c.reviewStatus==='clause-review-pending'));
});
test('new lessons and questions cover all five subjects, source anchors and stable cluster identities',()=>{
 const r=resolve();
 assert.equal(gaps.lessons.length,10);assert.equal(gaps.questions.length,20);
 assert.equal(new Set(gaps.lessons.map(l=>l.unitId)).size,8);
 for(const subject of ['mathematics','physics','chemistry','botany','zoology']){
  assert.equal(gaps.lessons.filter(l=>l.subject===subject).length,2);
 }
 assert.equal(r.summary.clustersWithNewLessons,10);
 assert.equal(r.summary.localQuestions,33);
 assert.equal(r.config.questions.length,33);
 assert.ok(r.config.questions.every(q=>q.id.startsWith('ap26-')));
 assert.ok(starter.questions.every(q=>r.config.questions.some(x=>x.id===q.id)));
});
test('expanded draft chapter practice works without admitting unreviewed shared MCQs',()=>{
 const {config}=resolve();
 for(const [stream,available] of [['engineering',20],['agriculture-pharmacy',26]]){
  const p=planApPractice(config,stream);
  assert.equal(p.available,available);assert.equal(p.missing,160-available);
  assert.equal(p.complete,false);assert.deepEqual(p.items,[]);
 }
 const p=planApPractice(config,'engineering',{mode:'chapter',chapterId:'ap26-physics-communications',limit:4});
 assert.equal(p.complete,true);
 assert.deepEqual(scoreApPractice(p.items,p.items.map(q=>q.answer)),{correct:4,incorrect:0,unanswered:0,marks:4,maxMarks:4});
 assert.throws(()=>planApPractice(config,'engineering',{mode:'chapter',chapterId:'ap26-botany-physiology',limit:2}));
});
test('malformed pointers, duplicate questions and wrong source anchors are rejected',()=>{
 const bad=structuredClone(gaps);bad.lessons[0].conceptId='unknown';assert.throws(()=>resolveApResources(cross,starter,bad,allDrafts));
 const duplicate=structuredClone(gaps);duplicate.questions.push(duplicate.questions[0]);assert.throws(()=>resolveApResources(cross,starter,duplicate,allDrafts));
 const badPage=structuredClone(gaps);badPage.lessons[0].sourcePages.engineering=[99];assert.throws(()=>resolveApResources(cross,starter,badPage,allDrafts));
 assert.throws(()=>resolveApResources(cross,starter,gaps,[allDrafts[0],allDrafts[0]]));
});
test('publication gates stay closed independently of resource counts',()=>{
 const r=resolve();
 assert.equal(r.clauseCoverageVerified,false);assert.equal(r.facultyApproved,false);assert.equal(r.publicationReady,false);
 assert.equal(r.config.syllabusComplete,false);assert.equal(r.config.publicationReady,false);
});
