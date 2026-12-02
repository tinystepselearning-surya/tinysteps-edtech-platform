import test from 'node:test';
import assert from 'node:assert/strict';
import {canonicalEnquiryEntries,coachingRedirects,retiredCoachingRoutes,retiredBitsatPath,renderCanonicalEnquiry} from '../packages/academy/site/canonical-enquiry-experience.mjs';
test('only the seven existing Academy entry pages own the consolidated enquiry experience',()=>{
 assert.deepEqual(new Set(canonicalEnquiryEntries),new Set(['/','/jee/','/jee-advanced/','/neet/','/tg-eapcet/','/ap-eapcet/','/classes-6-10/']));
 assert.equal(coachingRedirects.length,14);assert.equal(new Set(coachingRedirects.map(x=>x.source)).size,14);assert.equal(retiredCoachingRoutes.length,7);
 for(const r of coachingRedirects){assert.equal(r.type,301);assert.ok(canonicalEnquiryEntries.includes(r.destination));assert.ok(r.source.startsWith('/online-coaching'));assert.ok(!r.source.includes('*'));}
 assert.ok(!coachingRedirects.some(r=>r.source===retiredBitsatPath));
 for(const path of canonicalEnquiryEntries){const {band,dialog}=renderCanonicalEnquiry(path);assert.equal((dialog.match(/<dialog /g)||[]).length,1);assert.equal((dialog.match(/data-enquiry-programme="/g)||[]).length,6);assert.equal((dialog.match(/data-enquiry-class="/g)||[]).length,5);assert.equal((dialog.match(/<input [^>]* disabled>/g)||[]).length,2);assert.doesNotMatch(dialog,/<form\b|<script\b|bitsat-preparation/);assert.ok(dialog.includes('https://admissions.tinystepslearning.com/sri-raama/'));if(path==='/'||path==='/jee/')assert.equal(band,'');else assert.match(band,/data-academy-enquiry-open/);}
 assert.throws(()=>renderCanonicalEnquiry('/online-coaching/'));
});
