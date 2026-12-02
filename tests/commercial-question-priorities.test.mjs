import test from 'node:test';
import assert from 'node:assert/strict';
import {commercialResearch,commercialGroups,commercialPaths,commercialPanels,enrichCommercialCatalogue,enrichCommercialPayload,commercialPrioritySummary} from '../packages/academy/site/commercial-question-priorities.mjs';
import {canonicalEnquiryEntries,renderCanonicalCourses,renderCanonicalEnquiry} from '../packages/academy/site/canonical-enquiry-experience.mjs';
import {academyCourseCatalogue} from '../packages/academy/site/online-coaching-routes.mjs';
import {stemLessonFromHash} from '../packages/academy/content/school-stem-student-navigation.ts';
test('R05 covers seven canonical course entry intents with 70 distinct decisions and local resources',()=>{
 assert.deepEqual(commercialPaths,[...canonicalEnquiryEntries]);assert.equal(commercialResearch.measuredSearchDemand,false);
 const rows=commercialGroups.flatMap(g=>g.rows);assert.equal(rows.length,70);
 for(const key of ['id','query','question'])assert.equal(new Set(rows.map(r=>r[key])).size,70,key);
 assert.equal(commercialPrioritySummary.cataloguePathways,academyCourseCatalogue.length);
 assert.equal(commercialPrioritySummary.approvedOffers,academyCourseCatalogue.filter(c=>c.offer).length);
 for(const g of commercialGroups){
  assert.equal(g.rows.length,10);
  for(const r of g.rows){
   assert.ok(r.answer&&r.label);assert.doesNotMatch(r.answer,/₹|guaranteed admission|guaranteed rank/i);
   const url=new URL(r.href,'https://academy.tinystepslearning.com'+g.path);
   assert.equal(url.origin,'https://academy.tinystepslearning.com');
   if(url.hash.startsWith('#stem-lesson='))assert.ok(url.pathname==='/classes-6-10/'&&stemLessonFromHash(url.hash));
  }
 }
});
test('R05 extends the existing view rather than changing cards, modal, or route lifecycle',()=>{
 for(const path of commercialPaths){
  const old=renderCanonicalCourses(path),dialog=renderCanonicalEnquiry(path).dialog;
  const panels=commercialPanels(path),input=old+dialog,after=enrichCommercialCatalogue(input,path);
  assert.equal(after.replace(panels,''),input);
  assert.equal((panels.match(/data-r05-question=/g)||[]).length,path==='/'||path==='/jee/'?20:10);
  assert.equal((panels.match(/data-r05-view="[^"]+" data-course-view="[^"]+" aria-labelledby=/g)||[]).length,1);
  assert.doesNotMatch(panels,/<script|<form|<input|<button|<h1\b/);
  const payload={path,body:input,styles:[],scripts:[]};
  assert.deepEqual(JSON.parse(enrichCommercialPayload('export default '+JSON.stringify(payload)+';\n',path).slice('export default '.length,-2)),{...payload,body:after});
 }
});
