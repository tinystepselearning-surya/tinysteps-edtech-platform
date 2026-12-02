import test from 'node:test';
import assert from 'node:assert/strict';
import {coachingHub,coachingRoutes,coachingPageCount,renderCoachingHub,renderCoachingGuide,enquiryHref,coachingContext,academyContact} from '../packages/academy/site/online-coaching-routes.mjs';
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
