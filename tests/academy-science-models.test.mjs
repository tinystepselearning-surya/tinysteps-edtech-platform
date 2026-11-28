import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {additionalVisuals,integralArea,isothermalExpansion,reactionConcentration} from '../packages/academy/content/science-models.ts';import {chapterPages} from '../packages/academy/site/knowledge-pages.ts';
test('model boundaries and analytic reference values',()=>{assert.equal(integralArea(3),9);assert.equal(integralArea(0),0);assert.deepEqual(isothermalExpansion(1),{volume:1,pressure:100,work:0});assert.equal(isothermalExpansion(4).pressure,25);assert.ok(Math.abs(isothermalExpansion(2).work-100*Math.log(2))<1e-10);assert.deepEqual(reactionConcentration(10),{zero:0.5,first:0.5});assert.deepEqual(reactionConcentration(20),{zero:0,first:0.25});for(const f of [()=>integralArea(-1),()=>isothermalExpansion(0),()=>reactionConcentration(41),()=>reactionConcentration(NaN)])assert.throws(f);});
test('each model links an actual lesson, chapter and historical unit concept',()=>{
 const read=p=>JSON.parse(readFileSync(new URL('../packages/academy/'+p,import.meta.url),'utf8'));
 const drafts=['sample-drafts','jee-opening-units-drafts','jee-second-units-drafts','jee-third-units-drafts','jee-fourth-units-drafts','jee-fifth-units-drafts','jee-sixth-units-drafts','jee-seventh-units-drafts','jee-eighth-units-drafts','jee-ninth-units-drafts','jee-tenth-units-drafts','jee-eleventh-units-drafts','jee-twelfth-units-drafts','jee-thirteenth-units-drafts','jee-fourteenth-units-drafts','jee-fifteenth-units-drafts','jee-sixteenth-units-drafts','jee-seventeenth-units-drafts','jee-eighteenth-units-drafts','jee-nineteenth-units-drafts','jee-twentieth-units-drafts'].flatMap(f=>read('content/'+f+'.json'));
 const reference=read('knowledge/jee-main-2026-reference.json');
 assert.equal(new Set(additionalVisuals.map(v=>v.id)).size,additionalVisuals.length,'Duplicate model ID');
 assert.equal(new Set(additionalVisuals.map(v=>v.lessonId)).size,additionalVisuals.length,'Duplicate model lesson');
 for(const v of additionalVisuals){
  assert.equal(chapterPages.filter(c=>c.unitId===v.unitId).length,1,v.id+' chapter');
  const lessons=drafts.filter(l=>l.id===v.lessonId&&l.body.kind==='lesson');
  assert.equal(lessons.length,1,v.id+' lesson');
  const concepts=lessons[0].conceptIds;
  assert.ok(concepts.length>0&&concepts.every(id=>reference.mappings.some(m=>m.unitId===v.unitId&&m.conceptId===id)),v.id+' concept mapping');
 }
});
