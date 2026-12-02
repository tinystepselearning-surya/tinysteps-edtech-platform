import test from 'node:test';
import assert from 'node:assert/strict';
import {canonicalEnquiryEntries,coachingRedirects,retiredCoachingRoutes,retiredBitsatPath,renderCanonicalEnquiry} from '../packages/academy/site/canonical-enquiry-experience.mjs';
test('only the seven existing Academy entry pages own the consolidated enquiry experience',()=>{
 assert.deepEqual(new Set(canonicalEnquiryEntries),new Set(['/','/jee/','/jee-advanced/','/neet/','/tg-eapcet/','/ap-eapcet/','/classes-6-10/']));
 assert.equal(coachingRedirects.length,14);assert.equal(new Set(coachingRedirects.map(x=>x.source)).size,14);assert.equal(retiredCoachingRoutes.length,7);
 for(const r of coachingRedirects){assert.equal(r.type,301);assert.ok(canonicalEnquiryEntries.includes(r.destination));assert.ok(r.source.startsWith('/online-coaching'));assert.ok(!r.source.includes('*'));}
 assert.ok(!coachingRedirects.some(r=>r.source===retiredBitsatPath));
 for(const path of canonicalEnquiryEntries){const {band,dialog}=renderCanonicalEnquiry(path);assert.equal((dialog.match(/<dialog /g)||[]).length,1);assert.equal((dialog.match(/data-enquiry-programme="/g)||[]).length,6);assert.equal((dialog.match(/data-enquiry-class="/g)||[]).length,5);assert.equal((dialog.match(/<input /g)||[]).length,0);assert.doesNotMatch(dialog,/data-enquiry-next|academy-enquiry-progress/);assert.match(dialog,/data-enquiry-step="online"/);assert.doesNotMatch(dialog,/<form\b|<script\b|bitsat-preparation/);assert.ok(dialog.includes('https://admissions.tinystepslearning.com/sri-raama/'));if(path==='/'||path==='/jee/')assert.equal(band,'');else assert.match(band,/data-academy-enquiry-open/);}
 assert.throws(()=>renderCanonicalEnquiry('/online-coaching/'));
});

import {academyCourseCatalogue,validateCourseOffer} from '../packages/academy/site/online-coaching-routes.mjs';
import {renderCanonicalCourses} from '../packages/academy/site/canonical-enquiry-experience.mjs';
test('reuse eleven existing pathways; no invented offer, canonical directory and course CTAs',()=>{assert.equal(academyCourseCatalogue.length,11);assert.equal(new Set(academyCourseCatalogue.map(x=>x.id)).size,11);for(const c of academyCourseCatalogue){assert.ok(canonicalEnquiryEntries.includes(c.entry));assert.equal(c.offer,null);}for(const p of canonicalEnquiryEntries){const html=renderCanonicalCourses(p);assert.match(html,/id="online-courses"/);assert.doesNotMatch(html,/\/online-coaching\/|₹|Buy now/);if(p==='/')assert.equal((html.match(/class="academy-course-card academy-course-directory"/g)||[]).length,6);else assert.equal((html.match(/data-course-id=/g)||[]).length,academyCourseCatalogue.filter(c=>c.entry===p).length);}assert.throws(()=>renderCanonicalCourses('/online-coaching/'));});
test('pricing configuration fails closed and strips approval metadata',()=>{const approved={status:'approved',approvalReference:'synthetic review',feeInr:1000,feeUnit:'course',duration:'Synthetic duration',format:'Synthetic format',batchSize:4,schedule:'Synthetic schedule'};assert.equal(validateCourseOffer(undefined),null);assert.deepEqual(validateCourseOffer(approved),{feeInr:1000,feeUnit:'per course',duration:'Synthetic duration',format:'Synthetic format',batchSize:4,schedule:'Synthetic schedule'});for(const bad of [{status:'draft'},{feeInr:0},{feeInr:1.25},{feeUnit:'other'},{approvalReference:''},{batchSize:0},{schedule:'<script>'},{extra:true}])assert.throws(()=>validateCourseOffer({...approved,...bad}));});

import {renderCanonicalEnquiryReview} from '../packages/academy/site/canonical-enquiry-experience.mjs';
test('single-screen secure form candidate on every canonical entry, held by default',()=>{
 for(const path of canonicalEnquiryEntries){
  const html=renderCanonicalEnquiryReview(path);
  assert.match(html,/<dialog [^>]* open>/);assert.match(html,/<header class="academy-enquiry-heading"><div class="academy-enquiry-brand">[^]*?<h2 id="academy-enquiry-title">Online coaching enquiry<\/h2><\/header>/);assert.match(html,/<form id="cf-enquiry-form"/);assert.match(html,/<fieldset disabled>/);
  assert.match(html,/name="adultName" autocomplete="section-parent name"/);assert.match(html,/name="studentName" autocomplete="section-student name" required/);assert.match(html,/name="mobile" type="tel" inputmode="tel" autocomplete="section-parent tel"/);assert.match(html,/data-enquiry-version="3"/);assert.match(html,/<div data-enquiry-whatsapp-slot hidden><\/div>/);assert.doesNotMatch(html,/data-enquiry-whatsapp-after/);
  assert.equal((html.match(/name="programme"/g)||[]).length,6);assert.equal((html.match(/name="level"/g)||[]).length,5);
  assert.match(html,/name="callbackRequested" required/);assert.match(html,/type="submit" disabled>Submit enquiry/);
  assert.ok(html.includes('data-landing-path="'+path+'"'));assert.match(html,/noindex,nofollow/);assert.doesNotMatch(html,/<script|data-enquiry-next|academy-enquiry-progress/);
 }
 assert.throws(()=>renderCanonicalEnquiryReview('/online-coaching/'));
});

test('explicit full-site intake rehearsal uses the same canonical modal and a disabled family form',()=>{for(const path of canonicalEnquiryEntries){const {dialog}=renderCanonicalEnquiry(path,{familyIntakeCandidate:true});assert.match(dialog,/<dialog [^>]*aria-labelledby="academy-enquiry-title"/);assert.doesNotMatch(dialog,/<dialog [^>]*\bopen\b/);assert.equal((dialog.match(/<form id="cf-enquiry-form"/g)||[]).length,1);assert.match(dialog,/data-enquiry-version="3"/);assert.match(dialog,/name="studentName" autocomplete="section-student name" required/);assert.ok(dialog.includes('data-landing-path="'+path+'"'));assert.match(dialog,/<fieldset disabled>/);assert.match(dialog,/type="submit" disabled>Submit enquiry/);assert.match(dialog,/<div data-enquiry-whatsapp-slot hidden><\/div>/);assert.doesNotMatch(dialog,/data-enquiry-whatsapp-after/);assert.doesNotMatch(dialog,/data-enquiry-next|academy-enquiry-progress|<script/);assert.doesNotMatch(renderCanonicalEnquiry(path).dialog,/<form\b|name="studentName"/);}});

import {auditPublicLinks} from '../scripts/search-release.mjs';
test('all seven family intake candidates pass strict static anchor audit without a pre-receipt WhatsApp link',()=>{
 const origin='https://academy.tinystepslearning.com';
 const pages=Object.fromEntries(canonicalEnquiryEntries.map(path=>[origin+path,renderCanonicalEnquiry(path,{familyIntakeCandidate:true}).dialog]));
 assert.deepEqual(auditPublicLinks(pages,[],origin).uncrawlableAnchors,[]);
 const negative={...pages,[origin+'/']:pages[origin+'/']+'<a hidden>Incomplete link</a>'};
 assert.equal(auditPublicLinks(negative,[],origin).uncrawlableAnchors.length,1);
});
