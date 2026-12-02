import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createConversionReview,receiptConfirmed,onlineEndpoint} from '../packages/analytics/ga01-conversion-review.mjs';
import {rehearseConversion} from '../scripts/ga01-conversion-rehearsal.mjs';
const href='https://academy.tinystepslearning.com/online-coaching/jee-main/';
const fixture=()=>({endpoint:onlineEndpoint,status:201,body:{state:'received',receipt:randomUUID()},currentPage:href,programme:'jee-main',adultAtSubmission:true,analyticsAtSubmission:true});
const make=(options={})=>createConversionReview({mode:'isolated-rehearsal',platform:'academy',href,...options});
test('exact HTTP 201 and successful receipt contract required',()=>{
 const e=fixture();assert.equal(receiptConfirmed(201,e.body),true);
 for(const status of [200,202,400,403,409,410,429,503,'201'])assert.equal(receiptConfirmed(status,e.body),false);
 for(const body of [null,undefined,false,0,'',[],{state:'received'},{receipt:e.body.receipt,state:'accepted'},{...e.body,adultName:'private'},{state:'received',receipt:'invalid'},Object.create(e.body)])assert.equal(receiptConfirmed(201,body),false);
 const getter={state:'received',get receipt(){throw Error('Must not read getter');}};assert.equal(receiptConfirmed(201,getter),false);
});
test('review only, explicit adult analytics consent before and after submission, no contact data',()=>{
 assert.throws(()=>createConversionReview({platform:'academy',href}));
 const m=make(),e=fixture();assert.equal(m.review(e),null);assert.equal(m.consent(true,false),false);assert.equal(m.consent(false,true),false);assert.equal(m.review(e),null);assert.equal(m.consent(true,true),true);
 for(const changes of [{analyticsAtSubmission:false},{adultAtSubmission:false},{currentPage:href+'?private=x'},{programme:'neet-ug'},{endpoint:onlineEndpoint+'?x=y'},{adultName:'private'}])assert.equal(m.review({...e,...changes}),null);
 const candidate=m.review(e);assert.deepEqual(candidate,{mode:'REVIEW_ONLY_NOT_DELIVERABLE',destination:'G-9PG73LDPK7',event:'generate_lead',parameters:{ts_funnel:'online',ts_programme_key:'jee-main',ts_page_location:href},deliveryAuthorized:false});
 assert.equal(Object.isFrozen(candidate.parameters),true);assert.ok(!JSON.stringify(candidate).includes(e.body.receipt));
 assert.equal(m.review(e),null);m.revoke();assert.equal(m.consent(true,true),false);assert.equal(m.review(fixture()),null);
});
test('scope limits: no offline receipt authority, no learning pages, no hub-only programme guessing',()=>{
 for(const options of [{platform:'admissions',href:'https://admissions.tinystepslearning.com/sri-raama/'},{href:'https://academy.tinystepslearning.com/online-coaching/'},{href:'https://academy.tinystepslearning.com/online-coaching/school-stem/'},{href:'https://academy.tinystepslearning.com/jee/'},{href:href+'?email=x'}]){
  const m=make(options);assert.equal(m.eligible,false);assert.equal(m.consent(true,true),false);assert.equal(m.review(fixture()),null);
 }
});
test('bounded receipt memory fails closed rather than evicting dedupe keys',()=>{
 const m=make({maxReceipts:1});m.consent(true,true);const e=fixture();assert.ok(m.review(e));assert.equal(m.review(fixture()),null);assert.equal(m.review(e),null);assert.throws(()=>make({maxReceipts:0}));
});
test('synthetic existing service and HTTP handler receipt/replay integration',async()=>{
 const r=await rehearseConversion();assert.equal(r.acceptedCandidates,2);assert.equal(r.v2CallbackConsentNotAnalyticsConsent,true);assert.equal(r.replaySuppressed,true);assert.equal(r.actualDelivery,false);
});
