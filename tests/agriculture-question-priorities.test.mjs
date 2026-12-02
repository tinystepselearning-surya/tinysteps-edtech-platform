import test from 'node:test';
import assert from 'node:assert/strict';
import {agricultureResearch,agricultureGroups,agricultureRoots,agricultureStreams,agriculturePaths,agricultureSummary,renderAgriculturePriorities,attachAgriculturePriorities,enrichAgriculturePayload} from '../packages/academy/site/agriculture-question-priorities.mjs';
import {priorityCssPath,programmeQuestions} from '../packages/academy/site/programme-question-priorities.mjs';
test('R03 four historical agriculture biology groups contain forty distinct original chapter-linked concept questions',()=>{
 assert.equal(agricultureResearch.referenceCycle,2026);assert.equal(agricultureResearch.measuredSearchDemand,false);assert.equal(agricultureResearch.independentFacultyApproved,false);
 assert.equal(agricultureGroups.length,4);assert.equal(agricultureRoots.length,2);assert.equal(agricultureStreams.length,2);assert.equal(agriculturePaths.length,8);
 const all=agricultureGroups.flatMap(g=>g.rows);
 for(const field of ['id','query','question','href'])assert.equal(new Set(all.map(r=>r[field])).size,40,field);
 const prior=new Set(programmeQuestions.flatMap(g=>g.rows.map(r=>r.question)));
 for(const g of agricultureGroups){
  assert.equal(g.rows.length,10);
  for(const r of g.rows){assert.ok(r.href.startsWith(g.path)&&!r.href.includes('learning-lab'));assert.ok(r.answer&&r.explanation&&!prior.has(r.question));}
 }
 assert.equal(agricultureSummary.questionAssociations,40);
});
test('R03 canonical markup preserves existing content and programme payload navigation',()=>{
 for(const path of agriculturePaths){
  const markup=renderAgriculturePriorities(path);assert.ok(markup.includes('data-r03-path="'+path+'"'));
  assert.equal((markup.match(/data-r03-question=/g)||[]).length,agricultureGroups.some(g=>g.path===path)?10:0);
  assert.doesNotMatch(markup,/<script|<h1\b|style=/);
  const original='<html><head><link rel="stylesheet" href="'+priorityCssPath+'"></head><body><h1>Existing</h1></body></html>';
  assert.equal(attachAgriculturePriorities(original,path),original.replace('</body>',markup+'</body>'));
  if(agricultureRoots.includes(path)){
   const payload={path,body:'<main>Existing</main>',styles:[],scripts:[]};
   const next=JSON.parse(enrichAgriculturePayload('export default '+JSON.stringify(payload)+';\n',path).slice('export default '.length,-2));
   assert.deepEqual(next,{...payload,body:payload.body+markup});
  }
 }
});
