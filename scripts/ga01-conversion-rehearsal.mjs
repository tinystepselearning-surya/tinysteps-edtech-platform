// Synthetic service and receipt exercise. Never submits to a real endpoint or loads Google.
import assert from 'node:assert/strict';
import {createEnquiryService,academyOrigin,noticeVersion,simplifiedNoticeVersion} from '../infrastructure/admissions/public-enquiry/functions/contract.mjs';
import {createEnquiryHandler} from '../infrastructure/admissions/public-enquiry/functions/handler.mjs';
import {createConversionReview,onlineEndpoint} from '../packages/analytics/ga01-conversion-review.mjs';
import {randomUUID} from 'node:crypto';
export async function rehearseConversion(){
 const records=new Map();
 const submit=createEnquiryService({enabled:true,retentionDays:7,rateSecret:'synthetic-fixture-only-not-a-production-secret',store:{async accept({id,record}){if(!records.has(id))records.set(id,{receipt:record.receipt});return records.get(id);}}});
 const handler=createEnquiryHandler({enabled:true,submit,verifyClient:async()=>({verified:true,appId:'synthetic-app',rateSubject:'synthetic-client'})});
 const landingPath='/online-coaching/jee-main/',currentPage=academyOrigin+landingPath;
 const request={version:1,requestId:randomUUID(),landingPath,programme:'jee-main',adultName:'Synthetic Example',mobile:'+919000000000',level:'class-12',stream:null,preparationNeed:'undecided',adultAttested:true,callbackRequested:true,noticeVersion};
 // Match the real Express request contract; negative cases may deliberately omit the target.
 async function invoke(body,originalUrl='/api/public-enquiry'){
  const headers={Origin:academyOrigin,'Content-Type':'application/json','X-Firebase-AppCheck':'synthetic-fixture'};
  const req={method:'POST',...(originalUrl===null?{}:{originalUrl}),rawBody:Buffer.from(JSON.stringify(body)),get:key=>headers[key]};
  const result={};const res={set(){return res;},status(code){result.status=code;return res;},json(value){result.body=value;return res;},end(){return res;}};
  await handler(req,res);return result;
 }
 const model=createConversionReview({mode:'isolated-rehearsal',platform:'academy',href:currentPage});
 const envelope=result=>({endpoint:onlineEndpoint,status:result.status,body:result.body,currentPage,programme:'jee-main',adultAtSubmission:true,analyticsAtSubmission:true});
 // A missing or noncanonical target cannot create a receipt or an analytics candidate.
 for(const target of [null,'/','/api/public-enquiry/','/api/public-enquiry?x=1']){
  const denied=await invoke(request,target);assert.deepEqual(denied,{status:404,body:{error:'PATH_DENIED'}});
  assert.equal(model.review(envelope(denied)),null);assert.equal(records.size,0);
 }
 const first=await invoke(request);assert.equal(first.status,201);
 assert.equal(model.review(envelope(first)),null,'No analytics consent');
 assert.equal(model.consent(true,true),true);
 const accepted=model.review(envelope(first));assert.equal(accepted.event,'generate_lead');assert.equal(accepted.deliveryAuthorized,false);
 const retry=await invoke(request);assert.deepEqual(retry,first);assert.equal(model.review(envelope(retry)),null);assert.equal(records.size,1);
 const invalid=await invoke({...request,adultAttested:false});assert.equal(invalid.status,400);assert.equal(model.review(envelope(invalid)),null);
 // The simplified v2 form deliberately has no adult attestation field.
 // Callback permission alone must not create analytics permission.
 const simple={version:2,requestId:randomUUID(),landingPath,programme:'jee-main',adultName:'Synthetic Example',mobile:'+919000000000',level:'class-12',callbackRequested:true,noticeVersion:simplifiedNoticeVersion};
 const second=await invoke(simple);assert.equal(second.status,201);
 const v2=createConversionReview({mode:'isolated-rehearsal',platform:'academy',href:currentPage});
 assert.equal(v2.review(envelope(second)),null);
 assert.equal(v2.consent(true,true),true);
 assert.equal(v2.review({...envelope(second),adultAtSubmission:false}),null);
 assert.equal(v2.review({...envelope(second),analyticsAtSubmission:false}),null);
 const v2candidate=v2.review(envelope(second));assert.equal(v2candidate.event,'generate_lead');assert.equal(v2candidate.deliveryAuthorized,false);
 const simpleRetry=await invoke(simple);assert.deepEqual(simpleRetry,second);assert.equal(v2.review(envelope(simpleRetry)),null);
 assert.equal(records.size,2);
 model.revoke();assert.equal(model.review(envelope(first)),null);
 assert.doesNotMatch(JSON.stringify(accepted),/Synthetic Example|9000000000|receipt|requestId|class-12/);
 return {mode:'SYNTHETIC_CONVERSION_REHEARSAL_ONLY',acceptedCandidates:2,v2CallbackConsentNotAnalyticsConsent:true,replaySuppressed:true,invalidSuppressed:true,noConsentSuppressed:true,withdrawalSuppressed:true,actualDelivery:false};
}
