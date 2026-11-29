import test from 'node:test';
import assert from 'node:assert/strict';
import {buildChapterPathways,chapterPracticeBatch} from '../packages/academy/resources/chapter-pathways.ts';
import {buildResourceDirectory} from '../packages/academy/resources/directory.ts';
import {allDrafts} from '../packages/academy/content/draft-inventory.ts';
import {academicReference} from '../packages/academy/site/academic-pages.ts';
const plans=buildChapterPathways(academicReference,allDrafts),directory=buildResourceDirectory(academicReference,allDrafts),byId=new Map(allDrafts.map(d=>[d.id,d]));
test('all 54 chapter pathways cover exactly the mapped concepts in prerequisite-first order',()=>{
 assert.equal(plans.length,54);assert.deepEqual(plans,buildChapterPathways(academicReference,allDrafts));
 for(const p of plans){
  const u=directory.find(u=>u.unitId===p.unitId);assert.deepEqual(p.steps.map(s=>s.conceptId).sort(),u.conceptIds.slice().sort());
  const scope=new Map(p.steps.map((s,i)=>[s.conceptId,i])),external=new Set(p.steps.flatMap(s=>s.prerequisites).filter(id=>!scope.has(id)));
  assert.deepEqual(p.foundations.map(c=>c.conceptId).sort(),[...external].sort());
  for(const [i,s] of p.steps.entries())for(const id of s.prerequisites)if(scope.has(id))assert.ok(scope.get(id)<i,p.unitId+': '+id);
  for(const s of p.steps){assert.ok(s.lessons.length,s.conceptId);assert.ok(s.practice.some(g=>g.questionIds.length),s.conceptId);}
 }
});
test('every chapter and concept uses exactly its linked lessons and questions at their recorded difficulty',()=>{
 for(const p of plans){
  const u=directory.find(u=>u.unitId===p.unitId);
  const ids=p.practice.flatMap(g=>g.questionIds);assert.equal(ids.length,new Set(ids).size);assert.deepEqual(ids.slice().sort(),u.questions.map(q=>q.id).sort());
  assert.equal(p.questionCount,u.questions.length);assert.equal(p.lessonCount,u.lessons.length);
  for(const s of p.steps){
   assert.deepEqual(s.lessons.map(l=>l.id).sort(),u.lessons.filter(l=>l.conceptIds.includes(s.conceptId)).map(l=>l.id).sort());
   assert.deepEqual(s.practice.flatMap(g=>g.questionIds).sort(),u.questions.filter(q=>q.conceptIds.includes(s.conceptId)).map(q=>q.id).sort());
  }
  for(const group of [...p.practice,...p.steps.flatMap(s=>s.practice)])for(const id of group.questionIds){const q=byId.get(id);assert.equal(q.body.kind,'question');assert.equal(q.body.difficulty,group.difficulty);}
  for(const f of p.foundations)for(const l of f.lessons){assert.equal(byId.get(l.id).body.kind,'lesson');assert.ok(byId.get(l.id).conceptIds.includes(f.conceptId));}
 }
});
test('practice batches are unique, bounded, lossless and never pad a shortfall',()=>{
 const ids=Array.from({length:65},(_,i)=>'q-'+i);const duplicated=[...ids.slice(0,5),...ids];
 assert.deepEqual([0,30,60].flatMap(i=>chapterPracticeBatch(duplicated,i)),ids);
 assert.deepEqual(chapterPracticeBatch([],0),[]);assert.deepEqual(chapterPracticeBatch(ids,90),[]);
 assert.throws(()=>chapterPracticeBatch(ids,1));assert.throws(()=>chapterPracticeBatch(ids,-30));
});
