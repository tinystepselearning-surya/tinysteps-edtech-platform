import test from 'node:test';
import assert from 'node:assert/strict';
import {coachingHub,coachingRoutes,coachingPageCount,renderCoachingHub,renderCoachingGuide,enquiryHref,coachingContext,academyContact,preparationNeeds,preparationOptions,coachingDecisionContent,coachingPageSchema} from '../packages/academy/site/online-coaching-routes.mjs';
import {publishStudentPage,verifyIndexablePage} from '../scripts/academy-public-indexing.mjs';
const expectedProgrammeLabels=Object.freeze({"jee-main":"JEE Main","jee-advanced":"JEE Advanced","neet-ug":"NEET UG","tg-eapcet":"TG EAPCET","ap-eapcet":"AP EAPCET","school-stem":"School STEM"});
test('CF01 distinct public preparation guidance, not invented course inventory',()=>{
 assert.equal(coachingPageCount,8);assert.equal(new Set(coachingRoutes.map(r=>r.path)).size,7);
 const titles=new Set(),descriptions=new Set();
 for(const r of coachingRoutes){
  assert.equal(r.disposition,'indexable-guidance');assert.equal(r.courseAvailability,'unconfirmed');assert.equal(r.funnel,'online');assert.equal(r.steps.length,3);
  assert.ok(!titles.has(r.title)&&!descriptions.has(r.description));titles.add(r.title);descriptions.add(r.description);
  const html=renderCoachingGuide(r);const result=publishStudentPage(html,r.path);verifyIndexablePage(result.html,r.path);
  assert.equal((html.match(/<h1>/g)||[]).length,1);
  assert.ok(html.includes('href="'+r.entry+'"'));assert.match(html,/Nothing is submitted by this page/);assert.doesNotMatch(html,/<(?:form|input)\b|<script\b/);
  const chat=new URL(enquiryHref(r));assert.equal(chat.origin,'https://wa.me');assert.equal(chat.pathname,'/'+academyContact);const message=chat.searchParams.get('text');if(r.id==='bitsat-preparation'){assert.match(message,/BITSAT preparation guidance/);assert.doesNotMatch(message,/BITSAT online programmes|available courses, class schedules and fees/);}else{assert.ok(message.includes('I would like to know about '+expectedProgrammeLabels[r.id]+' online programmes.'));assert.match(message,/available courses, class schedules and fees/);}assert.doesNotMatch(html,/mailto:/);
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

test('CF05 need-based guidance is distinct, anonymous and produces contextual WhatsApp drafts',()=>{
 for(const r of coachingRoutes){
  const opts=preparationOptions(r),html=renderCoachingGuide(r);
  assert.deepEqual(opts.map(o=>o.id),preparationNeeds);
  assert.equal(new Set(opts.map(o=>o.title)).size,3);
  const support=html.split('id="choose-support"')[1].split('</section>')[0];assert.equal((support.match(/<details class="cf-choice">/g)||[]).length,3);if(r.id!=='bitsat-preparation'){const lab=html.split('id="learning-experience"')[1].split('</section>')[0];assert.equal((lab.match(/<details class="cf-choice">/g)||[]).length,1);assert.match(lab,/Reveal the explanation/);}
  assert.match(html,/No answers or selections are recorded/);
  for(const o of opts){
   assert.ok(o.advice&&o.nextStep);
   assert.ok(html.includes(o.title));
   const chat=new URL(enquiryHref(r,o.id));
   assert.match(chat.searchParams.get('text'),/I am interested in:/);
   assert.ok(chat.searchParams.get('text').includes(o.title));
   assert.ok(chat.searchParams.get('text').includes(expectedProgrammeLabels[r.id]??'BITSAT preparation guidance'));
  }
  assert.throws(()=>enquiryHref(r,'unknown'),/Unknown preparation need/);
 }
});

test('commercial answer coverage, real resource links and truthful page entities',()=>{
 const questions=new Set();
 for(const r of coachingRoutes){
  const html=renderCoachingGuide(r),d=coachingDecisionContent(r);
  assert.equal(d.questions.length,2);assert.ok(d.resources.length>=1);
  for(const [q,a] of d.questions){assert.ok(!questions.has(q));questions.add(q);assert.ok(q.length>20&&a.length>100);assert.ok(html.includes(q));}
  for(const [path] of d.resources){assert.ok(path.startsWith('/'));assert.ok(html.includes('href="'+path+'"'));}
  const schema=coachingPageSchema(r.path),published=publishStudentPage(html,r.path,{schema}).html;verifyIndexablePage(published,r.path);
  assert.equal((published.match(/type="application\/ld\+json"/g)||[]).length,1);
  const graph=schema['@graph'],page=graph.find(n=>n['@type']==='WebPage');
  for(const k of ['isPartOf','publisher','breadcrumb'])assert.ok(graph.some(n=>n['@id']===page[k]['@id']));
  assert.equal(graph.find(n=>n['@type']==='BreadcrumbList').itemListElement.at(-1).item,page.url);
  assert.ok(graph.every(n=>!['Course','Offer','AggregateRating','FAQPage'].includes(n['@type'])));
 }
 assert.equal(questions.size,14);
 assert.ok(coachingPageSchema(coachingHub)['@graph'].some(n=>n['@type']==='BreadcrumbList'));
 assert.throws(()=>coachingPageSchema('/surya/'));
});

test('commercial pages have meaningful visual demonstrations and early genuine enquiry paths',()=>{
 const hub=renderCoachingHub();assert.equal((hub.match(/class="cf-programme-card"/g)||[]).length,6);assert.match(hub,/No dedicated BITSAT course is currently confirmed/);assert.doesNotMatch(hub,/mailto:/);
 for(const r of coachingRoutes){const h=renderCoachingGuide(r);assert.match(h,r.id==='bitsat-preparation'?/<svg class="cf-motif"/:/<svg class="cf-motif cf-admissions-art" data-art="(?:jee|neet|tg-eapcet|mpc)"/);assert.match(h,/<details class="cf-discovery">/);assert.ok(h.includes('href="#online-enquiry"'));assert.ok(h.indexOf('id="online-enquiry"')<h.indexOf('id="free-learning"'));assert.match(h,/Chat with Tiny Steps on WhatsApp/);assert.doesNotMatch(h,/mailto:|<form\b/);}
});

test('commercial catalogue distinguishes six programme enquiry pathways from confirmed paid products',()=>{const hub=renderCoachingHub();assert.equal((hub.match(/class="cf-course-card"/g)||[]).length,11);for(const r of coachingRoutes){const html=renderCoachingGuide(r);if(r.id==='bitsat-preparation'){assert.doesNotMatch(html,/id="online-courses"|id="learning-experience"/);continue;}assert.match(html,/id="online-courses"/);assert.match(html,/Guided course availability, schedule and fees will be confirmed/);assert.match(html,/Request course fees/);assert.match(html,/id="learning-experience"/);assert.doesNotMatch(html,/₹|Buy now|Enroll now/);}});
