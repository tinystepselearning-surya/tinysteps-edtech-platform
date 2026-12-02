// Actual isolated canonical CRM delivery test. All inputs fictional and no public endpoint.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createSyntheticIntakeQueue,noticeVersion,centralNoticeVersion} from './admissions-public-intake-review.mjs';
import {campusReviewEnvelope} from './admissions-campus-enquiry-form-review.mjs';
export async function verifyPublicIntakeReview({post,handle,physical}){
 const scope={organisationId:physical.organisationId,channel:'physical'},refs={familyReference:randomUUID(),prospectReference:randomUUID()};
 let authorized=false,lost=true,writeAttempts=0,firstCommand=null;
 const call=async(op,input)=>{
  const r=await post(op,input,authorized?handle:null);assert.equal(r.status,authorized?200:401);
  if(!authorized)throw Error('No operator authority');
  const result=await r.json();
  if(op==='crm-intake'){writeAttempts++;if(lost){lost=false;firstCommand=structuredClone(input);throw Error('Fictional lost response after commit');}if(writeAttempts===2)assert.deepEqual(input,firstCommand);}
  return result;
 };
 const q=createSyntheticIntakeQueue({scope,call});
 const req=(extra={})=>campusReviewEnvelope({version:1,requestId:randomUUID(),landingPath:'/sri-raama/apply/',adultName:'Synthetic Review',mobile:'9999999999',campus:'undecided',programme:'mpc',intent:'counselling',adultAttested:true,callbackRequested:true,...extra},q.issueFixtureTicket(refs));
 const newLead={action:'new',leadId:null,expectedRevision:null};
 try{
  const first=req();assert.deepEqual(q.submit(first),q.submit(first));await assert.rejects(()=>q.review(first.requestId,newLead),/authority/);assert.equal(writeAttempts,0);
  authorized=true;await assert.rejects(()=>q.review(first.requestId,newLead),/lost response/);
  const duplicates=await call('crm-duplicates',{...scope,...refs,limit:10,after:null});assert.equal(duplicates.candidates.length,1);
  const candidate=duplicates.candidates[0];assert.equal(candidate.match,'same-synthetic-prospect');assert.equal(candidate.revision,1);
  const result=await q.review(first.requestId,newLead);assert.equal(result.state,'DELIVERED_FOR_SYNTHETIC_REVIEW');
  const repeat=req();q.submit(repeat);await assert.rejects(()=>q.review(repeat.requestId,newLead));assert.equal(writeAttempts,2);
  await q.review(repeat.requestId,{action:'link',leadId:candidate.leadId,expectedRevision:candidate.revision});
  const profile=await call('crm-profile',{...scope,leadId:candidate.leadId});assert.equal(profile.inquiryCount,2);assert.equal(profile.marketingAuthorized,false);assert.equal(profile.contactVerified,false);assert.equal(profile.consentVerified,false);
  for(const extra of [{campus:'kukatpally'},{programme:'mec'}]){const held=req(extra);q.submit(held);await assert.rejects(()=>q.review(held.requestId,newLead));}
  assert.equal(writeAttempts,3);
  return {mode:'EMULATOR_ONLY',reviewQueueVerified:true,campusFormEnvelopeVerified:true,operatorAuthorityRequired:true,exactRetryVerified:true,duplicateRequiresExplicitLink:true,unmappedPreferencesHeld:true,contactVerified:false,consentVerified:false,marketingAuthorized:false,publicIntakeEnabled:false,productionAuthorized:false};
 }finally{q.clear();}
}

// The same protected Admissions CRM, now exercising the Academy-origin fixture path.
// No public HTTP endpoint or contact capture: post is the existing authenticated local adapter.
export async function verifyCentralOnlineIntakeReview({post,handle,physical,online}){
 const scope={organisationId:online.organisationId,channel:'online'},other={organisationId:physical.organisationId,channel:'physical'};
 const refs={familyReference:randomUUID(),prospectReference:randomUUID()};
 let authorised=false,lost=true,writes=0,command=null;
 const call=async(op,input)=>{
  assert.equal(input.channel,'online');assert.equal(input.organisationId,scope.organisationId);
  const response=await post(op,input,authorised?handle:null);
  assert.equal(response.status,authorised?200:401);
  if(!authorised)throw Error('No operator authority');
  const result=await response.json();
  if(op==='crm-intake'){writes++;if(lost){lost=false;command=structuredClone(input);throw Error('Synthetic response lost after commit');}assert.deepEqual(input,command);}
  return result;
 };
 const q=createSyntheticIntakeQueue({scope,call}),p=createSyntheticIntakeQueue({scope:other,call:async()=>{throw Error('Wrong scope');}});
 const request=(queue,extra={})=>({version:2,requestId:randomUUID(),fixtureTicket:queue.issueFixtureTicket(refs),origin:'https://academy.tinystepslearning.com',landingPath:'/online-coaching/neet-ug/',programme:'neet-ug',preparationNeed:'revision-practice',adultAttested:true,noticeVersion:centralNoticeVersion,callbackRequested:true,marketingOptIn:false,...extra});
 const decision={action:'new',leadId:null,expectedRevision:null};
 try{
  const first=request(q);assert.deepEqual(q.submit(first),q.submit(first));
  assert.throws(()=>p.submit(request(p)));
  assert.throws(()=>q.submit({...first,preparationNeed:'strengthen-topics'}));
  await assert.rejects(()=>q.review(first.requestId,decision),/operator authority/);assert.equal(writes,0);
  authorised=true;await assert.rejects(()=>q.review(first.requestId,decision),/response lost/);
  const matches=await call('crm-duplicates',{...scope,...refs,limit:10,after:null});assert.equal(matches.candidates.length,1);
  const lead=matches.candidates[0];assert.equal(lead.interestTrack,'neet');assert.equal(lead.revision,1);
  assert.equal((await q.review(first.requestId,decision)).state,'DELIVERED_FOR_SYNTHETIC_REVIEW');
  const profile=await call('crm-profile',{...scope,leadId:lead.leadId});assert.equal(profile.inquiryCount,1);
  assert.equal(profile.contactVerified,false);assert.equal(profile.consentVerified,false);assert.equal(profile.marketingAuthorized,false);
  const denied=await post('crm-profile',{...other,leadId:lead.leadId},handle);assert.equal(denied.status,403);
  const otherMatches=await (await post('crm-duplicates',{...other,...refs,limit:10,after:null},handle)).json();assert.equal(otherMatches.candidates.length,0);
  const held=request(q,{landingPath:'/online-coaching/ap-eapcet/',programme:'ap-eapcet'});q.submit(held);await assert.rejects(()=>q.review(held.requestId,decision));assert.equal(writes,2);
  return {mode:'EMULATOR_ONLY',channel:'online',academyOriginFixture:true,centralAdmissionsCrmVerified:true,operatorAuthorityRequired:true,exactRetryVerified:true,physicalScopeDenied:true,unmappedPreferencesHeld:true,contactVerified:false,consentVerified:false,marketingAuthorized:false,publicIntakeEnabled:false,productionAuthorized:false};
 }finally{q.clear();p.clear();}
}
