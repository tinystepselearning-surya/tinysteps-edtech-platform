import test from 'node:test';
import assert from 'node:assert/strict';
import {coachingHub,coachingRoutes,coachingPageCount,renderCoachingHub,renderCoachingGuide,enquiryHref,coachingContext,academyContact,preparationNeeds,preparationOptions} from '../packages/academy/site/online-coaching-routes.mjs';
import {publishStudentPage,verifyIndexablePage} from '../scripts/academy-public-indexing.mjs';
test('CF01 distinct public preparation guidance, not invented course inventory',()=>{
 assert.equal(coachingPageCount,8);assert.equal(new Set(coachingRoutes.map(r=>r.path)).size,7);
 const titles=new Set(),descriptions=new Set();
 for(const r of coachingRoutes){
  assert.equal(r.disposition,'indexable-guidance');assert.equal(r.courseAvailability,'unconfirmed');assert.equal(r.funnel,'online');assert.equal(r.steps.length,3);
  assert.ok(!titles.has(r.title)&&!descriptions.has(r.description));titles.add(r.title);descriptions.add(r.description);
  const html=renderCoachingGuide(r);const result=publishStudentPage(html,r.path);verifyIndexablePage(result.html,r.path);
  assert.equal((html.match(/<h1>/g)||[]).length,1);
  assert.ok(html.includes('href="'+r.entry+'"'));assert.match(html,/Nothing is submitted by this page/);assert.doesNotMatch(html,/<(?:form|input)\b|<script\b/);
  const email=new URL(enquiryHref(r));assert.equal(email.protocol,'mailto:');assert.equal(email.pathname,academyContact);assert.ok(email.searchParams.get('subject').includes(r.name));assert.ok(email.searchParams.get('subject').includes('Online coaching enquiry'));
  if(r.offline){assert.ok(r.offline.startsWith('https://admissions.tinystepslearning.com/sri-raama/'));assert.ok(html.includes('href="'+r.offline+'"'));}
  else assert.doesNotMatch(html,/Explore offline admissions/);
  if(r.id!=='bitsat-preparation')assert.ok(coachingContext(r.entry).includes(r.path));
 }
 const bits=coachingRoutes.find(r=>r.id==='bitsat-preparation');assert.match(renderCoachingGuide(bits),/No dedicated BITSAT course or practice workspace is currently confirmed/);
 const hub=renderCoachingHub();verifyIndexablePage(publishStudentPage(hub,coachingHub).html,coachingHub);
 for(const r of coachingRoutes)assert.ok(hub.includes('href="'+r.path+'"'));
 assert.equal(coachingContext('/tg-eapcet/test-centre/'),'');assert.equal(coachingContext('/ap-eapcet/practice/'),'');
 assert.throws(()=>enquiryHref({name:'arbitrary'}),/Unknown/);
});

test('CF05 need-based guidance is distinct, anonymous and produces contextual email drafts',()=>{
 for(const r of coachingRoutes){
  const opts=preparationOptions(r),html=renderCoachingGuide(r);
  assert.deepEqual(opts.map(o=>o.id),preparationNeeds);
  assert.equal(new Set(opts.map(o=>o.title)).size,3);
  assert.equal((html.match(/<details class="cf-choice">/g)||[]).length,3);
  assert.match(html,/No answers or selections are recorded/);
  for(const o of opts){
   assert.ok(o.advice&&o.nextStep);
   assert.ok(html.includes(o.title));
   const email=new URL(enquiryHref(r,o.id));
   assert.match(email.searchParams.get('body'),/Preparation preference:/);
   assert.ok(email.searchParams.get('body').includes(o.title));
   assert.ok(email.searchParams.get('subject').includes(r.name));
  }
  assert.throws(()=>enquiryHref(r,'unknown'),/Unknown preparation need/);
 }
});
