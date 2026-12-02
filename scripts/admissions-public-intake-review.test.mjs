import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createEnquiryService,familyNoticeVersion} from '../infrastructure/admissions/public-enquiry/functions/contract.mjs';
import {validatePersistedCrmSource} from '../infrastructure/admissions/public-enquiry/functions/crm-source.mjs';
import {createSyntheticIntakeQueue,validateReviewEnquiry,noticeVersion,enableLiveEnquiry,centralNoticeVersion} from './admissions-public-intake-review.mjs';
const request=(ticket,extra={})=>({version:1,requestId:randomUUID(),fixtureTicket:ticket,landingPath:'/sri-rama/apply/',campus:null,programme:'mpc',intent:'counselling',adultAttested:true,noticeVersion,callbackRequested:true,marketingOptIn:false,...extra});
const fresh=()=>({familyReference:randomUUID(),prospectReference:randomUUID()});
const decision={action:'new',leadId:null,expectedRevision:null};
test('strict schema, adult attestation and enquiry-only consent; no raw contact',()=>{
 const x=request(randomUUID());assert.equal(validateReviewEnquiry(x).routeState,'CENTRAL_REVIEW_ONLY');
 for(const extra of [{phone:'fictional'},{name:'Sample'},{organisationId:randomUUID()},{marketingOptIn:true},{adultAttested:false},{callbackRequested:false},{noticeVersion:'stale'},{landingPath:'/surya/crm/'},{landingPath:'/sri-rama/programmes/jee/',programme:'mpc'}])assert.throws(()=>validateReviewEnquiry({...x,...extra}));
 assert.equal(validateReviewEnquiry({...x,programme:'mec'}).routeState,'PROGRAMME_MAPPING_HELD');
 assert.equal(validateReviewEnquiry({...x,campus:'kukatpally'}).routeState,'CAMPUS_MAPPING_HELD');
 assert.throws(()=>enableLiveEnquiry());
});
test('bounded tickets, exact public retries, altered replay and expiry',async()=>{
 let t=0;const q=createSyntheticIntakeQueue({scope:{organisationId:randomUUID(),channel:'physical'},call:async()=>{throw Error('Not authorised');},now:()=>t,max:1,ttlMs:1000});
 const ticket=q.issueFixtureTicket(fresh()),x=request(ticket);assert.deepEqual(q.submit(x),q.submit(x));assert.throws(()=>q.submit({...x,programme:'jee'}));assert.throws(()=>q.submit(request(ticket)));assert.throws(()=>q.issueFixtureTicket(fresh()));
 await assert.rejects(()=>q.review(x.requestId,decision));t=1000;q.sweep();assert.throws(()=>q.submit(x));await assert.rejects(()=>q.review(x.requestId,decision));assert.ok(q.issueFixtureTicket(fresh()));q.clear();
});
test('operator decision, held mapping and exact retry after uncertain delivery',async()=>{
 const commands=[];let fail=true,duplicates=0;
 const result={leadId:randomUUID(),inquiryId:randomUUID(),revision:1,productionAuthorized:false};
 const q=createSyntheticIntakeQueue({scope:{organisationId:randomUUID(),channel:'physical'},call:async(op,input)=>{if(op==='crm-duplicates'){duplicates++;return {productionAuthorized:false,automaticMerge:false,nextCursor:null,grantRevision:1,candidates:[]};}commands.push(input);if(fail){fail=false;throw Error('Response lost');}return result;}});
 const x=request(q.issueFixtureTicket(fresh()));q.submit(x);await assert.rejects(()=>q.review(x.requestId,decision));assert.equal((await q.review(x.requestId,decision)).state,'DELIVERED_FOR_SYNTHETIC_REVIEW');assert.deepEqual(commands[0],commands[1]);assert.equal(duplicates,1);
 await assert.rejects(()=>q.review(x.requestId,{action:'link',leadId:result.leadId,expectedRevision:1}));
 for(const extra of [{campus:'kukatpally'},{programme:'mec'}]){const held=request(q.issueFixtureTicket(fresh()),extra);q.submit(held);await assert.rejects(()=>q.review(held.requestId,decision));}
 assert.equal(commands.length,2);q.clear();
});

const centralRequest=(ticket,extra={})=>({version:2,requestId:randomUUID(),fixtureTicket:ticket,origin:'https://academy.tinystepslearning.com',landingPath:'/online-coaching/jee-main/',programme:'jee-main',preparationNeed:'strengthen-topics',adultAttested:true,noticeVersion:centralNoticeVersion,callbackRequested:true,marketingOptIn:false,...extra});
test('CF08 central fixture validation preserves precise interest and denies contact, authority and route spoofing',()=>{
 const x=centralRequest(randomUUID()),c=validateReviewEnquiry(x);
 assert.equal(c.channel,'online');assert.equal(c.funnel,'online');assert.equal(c.interestKey,'jee-main');assert.equal(c.programme,'jee');assert.equal(c.preparationNeed,'strengthen-topics');assert.equal(c.deliveryEnabled,false);assert.equal(c.targetProject,'tiny-steps-admissions');
 const advanced=validateReviewEnquiry({...x,landingPath:'/online-coaching/jee-advanced/',programme:'jee-advanced'});
 assert.equal(advanced.programme,'jee');assert.notEqual(advanced.interestKey,c.interestKey);
 for(const extra of [{phone:'sample'},{email:'sample@example.invalid'},{name:'Sample'},{organisationId:randomUUID()},{channel:'physical'},{funnel:'campus'},{campus:'kukatpally'},{marketingOptIn:true},{adultAttested:false},{callbackRequested:false},{noticeVersion:noticeVersion},{origin:'https://example.invalid'},{landingPath:'/surya/crm/'},{programme:'neet-ug'},{preparationNeed:'confirmed-course'}])assert.throws(()=>validateReviewEnquiry({...x,...extra}));
 for(const programme of ['ap-eapcet','school-stem','bitsat-preparation'])assert.equal(validateReviewEnquiry({...x,landingPath:'/online-coaching/'+programme+'/',programme}).routeState,'PROGRAMME_MAPPING_HELD');
 const y=validateReviewEnquiry({...x,origin:'https://admissions.tinystepslearning.com',landingPath:'/sri-raama/programmes/neet/',programme:'neet',preparationNeed:null});
 assert.equal(y.channel,'physical');assert.equal(y.funnel,'campus');assert.equal(y.programme,'neet');
 assert.throws(()=>validateReviewEnquiry({...x,origin:'https://admissions.tinystepslearning.com',landingPath:'/sri-raama/programmes/neet/',programme:'neet'}));
});
test('CF08 scoped online queue, conflict-safe exact replay and held mappings',async()=>{
 const commands=[],onlineScope={organisationId:randomUUID(),channel:'online'};
 const result={leadId:randomUUID(),inquiryId:randomUUID(),revision:1,productionAuthorized:false};
 let lost=true;
 const call=async(op,input)=>{assert.equal(input.channel,'online');assert.equal(input.organisationId,onlineScope.organisationId);if(op==='crm-duplicates')return {productionAuthorized:false,automaticMerge:false,nextCursor:null,grantRevision:1,candidates:[]};commands.push(input);if(lost){lost=false;throw Error('Response lost');}return result;};
 const q=createSyntheticIntakeQueue({scope:onlineScope,call}),x=centralRequest(q.issueFixtureTicket(fresh()));
 const p=createSyntheticIntakeQueue({scope:{organisationId:randomUUID(),channel:'physical'},call:async()=>{throw Error('must not deliver');}});
 try{
  const receipt=q.submit(x);assert.deepEqual(q.submit(x),receipt);
  assert.throws(()=>q.submit({...x,landingPath:'/online-coaching/jee-advanced/',programme:'jee-advanced'}));
  assert.throws(()=>q.submit({...x,preparationNeed:'revision-practice'}));
  assert.throws(()=>p.submit({...x,fixtureTicket:p.issueFixtureTicket(fresh())}));
  assert.throws(()=>q.submit(request(q.issueFixtureTicket(fresh()))));
  await assert.rejects(()=>q.review(x.requestId,decision),/Response lost/);
  const delivered=await q.review(x.requestId,decision);assert.equal(delivered.state,'DELIVERED_FOR_SYNTHETIC_REVIEW');
  assert.deepEqual(commands[0],commands[1]);assert.equal(commands[0].interestTrack,'jee');assert.equal(commands[0].campusPreference,null);
  const held=centralRequest(q.issueFixtureTicket(fresh()),{landingPath:'/online-coaching/ap-eapcet/',programme:'ap-eapcet'});
  q.submit(held);await assert.rejects(()=>q.review(held.requestId,decision));assert.equal(commands.length,2);
 }finally{q.clear();p.clear();}
});

test('persisted CRM source boundary validates actual v3 accepted record and emits no contact data',async()=>{
 const now=Date.UTC(2026,11,3,0),rateSecret=randomUUID()+randomUUID(),id=randomUUID(),receipt=randomUUID();
 let record;
 const submit=createEnquiryService({enabled:true,retentionDays:30,rateSecret,now:()=>now,receiptId:()=>receipt,store:{async accept(x){record={...x.record,fingerprint:x.fingerprint};return {receipt};}}});
 await submit({version:3,requestId:id,landingPath:'/jee/',programme:'neet-ug',adultName:'Fictional Parent',studentName:'Fictional Learner',mobile:'+919999999998',level:'class-12',adultAttested:true,callbackRequested:true,noticeVersion:familyNoticeVersion},{verified:true,appId:'test-app',rateSubject:'test-subject'});
 const check=(r=record,extra={})=>validatePersistedCrmSource({id,record:r,rateSecret,asOf:now,...extra});
 const result=check();
 assert.deepEqual(result,{requestId:id,receipt,programme:'neet-ug',level:'class-12',landingPath:'/jee/',receivedAt:new Date(now).toISOString(),expiresAt:new Date(now+30*86400000).toISOString(),callbackRequested:true,contactVerified:false,marketingAuthorized:false});
 assert.ok(Object.isFrozen(result));
 for(const forbidden of ['adultName','studentName','mobile','fingerprint','consent','scope'])assert.equal(Object.hasOwn(result,forbidden),false);
 for(const patch of [{studentName:'Changed Learner'},{programme:'jee-main'},{mobile:'+919999999997'},{version:2},{state:'delivered'},{marketingAuthorized:true},{contactVerified:true},{source:'other'},{channel:'physical'},{fingerprint:'0'.repeat(64)},{receipt:'invalid'},{consent:{...record.consent,callbackRequested:false}},{scope:{...record.scope,canonicalOrganisationId:randomUUID()}},{receivedAt:new Date(now+1)}])assert.throws(()=>check({...record,...patch}));
 assert.throws(()=>check(record,{id:randomUUID()}));
 assert.throws(()=>check(record,{rateSecret:randomUUID()+randomUUID()}));
 assert.throws(()=>check(record,{asOf:now+30*86400000}));
 assert.throws(()=>check(null));
});

import {planFamilyInboxPage} from './admissions-family-inbox-review.mjs';
test('family inbox preserves exact programme and holds canonical delivery; no contact data or false authority',async()=>{
 const now=Date.parse('2027-02-01T12:00:00Z'),rows=[],scope={mode:'AUTHORIZED_SYNTHETIC_REVIEW',channel:'online',organisationId:randomUUID()};
 const submit=createEnquiryService({enabled:true,store:{accept:async({record})=>{rows.push(record);return {receipt:record.receipt};}},retentionDays:30,rateSecret:'synthetic-review-rate-secret-32-characters',now:()=>now-1000});
 for(const programme of ['jee-main','jee-advanced','neet-ug','tg-eapcet','ap-eapcet','school-stem'])await submit({version:3,requestId:randomUUID(),landingPath:'/jee/',programme,adultName:'Sample Parent',studentName:'Sample Student',mobile:'9999999999',level:'class-11',adultAttested:true,callbackRequested:true,noticeVersion:familyNoticeVersion},{verified:true,appId:'fixture',rateSubject:'fixture'});
 const result=planFamilyInboxPage(rows,{scope,now});assert.equal(result.received,6);assert.equal(result.excluded,0);assert.equal(result.productionAuthorized,false);assert.equal(result.deliveryEnabled,false);
 assert.equal(result.records.filter(x=>x.reviewInterest==='jee').length,2);assert.equal(result.records.filter(x=>x.routeState==='PROGRAMME_MAPPING_HELD').length,2);assert.ok(result.records.every(x=>x.canonicalLeadId===null&&!x.contactVerified&&!x.consentVerified&&!x.marketingAuthorized));
 assert.doesNotMatch(JSON.stringify(result),/Sample Parent|Sample Student|9999999999|fingerprint/);
 const invalid=[...rows,rows[0],{...rows[0],requestId:randomUUID(),expiresAt:new Date(now-1)},{...rows[0],requestId:randomUUID(),channel:'physical'},{...rows[0],requestId:randomUUID(),consent:{...rows[0].consent,callbackRequested:false}},{...rows[0],requestId:randomUUID(),scope:{...rows[0].scope,canonicalOrganisationId:randomUUID()}}];
 assert.equal(planFamilyInboxPage(invalid,{scope,now}).excluded,5);assert.throws(()=>planFamilyInboxPage(rows,{scope:{...scope,channel:'physical'},now}));assert.throws(()=>planFamilyInboxPage(rows,{scope:{...scope,mode:'PRODUCTION'},now}));assert.throws(()=>planFamilyInboxPage(Array(51).fill(rows[0]),{scope,now}));
});
