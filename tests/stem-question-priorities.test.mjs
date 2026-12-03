import test from 'node:test';
import assert from 'node:assert/strict';
import {lessonsFor} from '../packages/academy/content/school-stem.ts';
import {stemLessonFromHash,stemLessonHref,searchStemLessons} from '../packages/academy/content/school-stem-student-navigation.ts';
import {stemPath,stemResearch,stemGroups,stemPrioritySummary,renderStemPriorities,attachStemPriorities,enrichStemPayload} from '../packages/academy/site/stem-question-priorities.mjs';
import {priorityCssPath} from '../packages/academy/site/programme-question-priorities.mjs';
test('R04 links 20 distinct source application items across only available classes',()=>{
 assert.deepEqual(stemGroups.map(g=>g.grade),[6,7]);assert.equal(stemResearch.measuredSearchDemand,false);assert.equal(stemResearch.independentFacultyApproved,false);
 const rows=stemGroups.flatMap(g=>g.rows);
 for(const key of ['id','lessonId','query','href'])assert.equal(new Set(rows.map(r=>r[key])).size,20,key);
 for(const g of stemGroups){
  assert.equal(g.rows.length,10);
  assert.equal(new Set(g.rows.map(r=>r.subject)).size,6);
  for(const r of g.rows){
   const l=lessonsFor(g.grade).find(x=>x.id===r.lessonId),q=l.questions.find(x=>x.id===r.id);
   assert.equal(q.level,'apply');assert.equal(q.prompt,r.question);assert.equal(q.choices[q.correct],r.answer);assert.equal(q.explanation,r.explanation);
   assert.deepEqual(stemLessonFromHash(r.href),{grade:g.grade,lessonId:l.id});
   assert.ok(searchStemLessons(g.grade,{strand:'all',chapter:'all',query:''}).some(x=>x.id===l.id));
  }
 }
 assert.deepEqual(stemPrioritySummary.plannedGrades,[8,9,10]);
});
test('STEM fragment resolution accepts only existing available lessons',()=>{
 for(const g of [6,7])for(const l of lessonsFor(g))assert.deepEqual(stemLessonFromHash(stemLessonHref(l.id)),{grade:g,lessonId:l.id});
 for(const hash of ['', '#stem-learning','#stem-lesson=unknown','#stem-lesson=stem-fractions&grade=10','#stem-lesson=%73tem-fractions','#stem-lesson=../../private','#stem-lesson=stem-fractions#extra'])assert.equal(stemLessonFromHash(hash),null,hash);
 assert.throws(()=>stemLessonHref('unknown'));
});
test('R04 static page and shell payload carry identical grade sections and no new scripts',()=>{
 const html=renderStemPriorities();assert.equal((html.match(/data-r04-question=/g)||[]).length,20);
 assert.doesNotMatch(html,/<script|<h1\b|style=/);
 assert.match(html,/Classes 8–10 are planned/);
 assert.equal((html.match(/<details><summary>Reveal answer and explanation<\/summary>/g)||[]).length,20);assert.doesNotMatch(html,/<details\s+open/);
 const old='<html><head><link rel="stylesheet" href="'+priorityCssPath+'"></head><body><h1>Existing</h1></body></html>';
 assert.equal(attachStemPriorities(old),old.replace('</body>',html+'</body>'));
 const payload={path:stemPath,body:'<main>Existing</main>',styles:[],scripts:[]};
 assert.deepEqual(JSON.parse(enrichStemPayload('export default '+JSON.stringify(payload)+';\n').slice('export default '.length,-2)),{...payload,body:payload.body+html});
});
