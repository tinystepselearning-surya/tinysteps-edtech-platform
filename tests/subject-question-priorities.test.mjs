import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {research,subjectGroups,subjectRoots,subjectAnswerPaths,subjectMarkupPaths,subjectPrioritySummary,renderSubjectPriorities,attachSubjectPriorities,enrichSubjectPayload,subjectFragmentModule,enrichSubjectRouter} from '../packages/academy/site/subject-question-priorities.mjs';
import {priorityCssPath,enrichPriorityRouter} from '../packages/academy/site/programme-question-priorities.mjs';
test('R02 selects exactly 150 distinct existing bank associations across fifteen subject groups, with preserved provenance',()=>{
 assert.equal(research.volumeStatus,'unavailable');assert.equal(research.keywordDifficultyStatus,'unavailable');assert.equal(research.facultyReview,'pending');
 assert.equal(subjectGroups.length,15);assert.equal(subjectRoots.length,5);assert.equal(subjectAnswerPaths.length,13);assert.equal(subjectMarkupPaths.length,17);
 const all=subjectGroups.flatMap(g=>g.rows);assert.equal(all.length,150);assert.equal(new Set(all.map(r=>r.bankId)).size,150);assert.equal(new Set(all.map(r=>r.query)).size,150);
 for(const root of subjectRoots)assert.equal(subjectGroups.filter(g=>g.root===root).length,3);
 for(const g of subjectGroups){
  assert.equal(g.rows.length,10);assert.equal(new Set(g.rows.map(r=>r.lab)).size,10);assert.match(g.selectionBasis,/not a measured search ranking/);
  assert.ok(g.source.url.startsWith('https://'));assert.ok(g.source.year>=2026);
  for(const r of g.rows){
   assert.equal(r.review,'pending');assert.equal(r.mapping,'topic-linked');assert.ok(r.prompt&&r.explanation&&r.choices.includes(r.answer));
   assert.equal(new URL(r.href,'https://academy.tinystepslearning.com').searchParams.get('pathway'),g.programme);
  }
 }
 assert.equal(subjectGroups.filter(g=>g.programme==='NEET UG').length,3);
 assert.equal(subjectPrioritySummary.questionAssociations,150);
});
test('R02 writes complete static answers only to canonical answer pages and matching root payloads',()=>{
 for(const path of subjectMarkupPaths){
  const markup=renderSubjectPriorities(path);assert.ok(markup.includes('data-r02-path="'+path+'"'));
  assert.equal((markup.match(/data-r02-question=/g)||[]).length,subjectGroups.filter(g=>g.path===path).length*10);
  assert.doesNotMatch(markup,/<script|<h1\b|style=/);
  const html='<html><head><link rel="stylesheet" href="'+priorityCssPath+'"></head><body><h1>Existing</h1></body></html>';
  assert.ok(attachSubjectPriorities(html,path).includes(markup));
  if(subjectRoots.includes(path)){
   const payload={path,body:'<main>Existing</main>',styles:[],scripts:[]};
   const next=JSON.parse(enrichSubjectPayload('export default '+JSON.stringify(payload)+';\n',path).slice('export default '.length,-2));
   assert.equal(next.body,payload.body+markup);assert.deepEqual(next.styles,payload.styles);
  }
 }
 const fragments=JSON.parse(subjectFragmentModule().slice('export default '.length,-2));assert.equal(Object.keys(fragments).length,4);
 for(const [path,markup] of Object.entries(fragments))assert.equal(markup,renderSubjectPriorities(path));
 const source=readFileSync(new URL('../scripts/academy-shell-router.js',import.meta.url),'utf8');
 const router=enrichSubjectRouter(enrichPriorityRouter(source));assert.ok(router.includes('syncPriorityView(path);\n    syncSubjectView(path);')&&router.includes("location.pathname!==path"));
});
