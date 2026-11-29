// Actual isolated canonical CRM delivery test. All inputs fictional and no public endpoint.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createSyntheticIntakeQueue,noticeVersion} from './admissions-public-intake-review.mjs';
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
 const req=(extra={})=>({version:1,requestId:randomUUID(),fixtureTicket:q.issueFixtureTicket(refs),landingPath:'/sri-rama/apply/',campus:null,programme:'mpc',intent:'counselling',adultAttested:true,noticeVersion,callbackRequested:true,marketingOptIn:false,...extra});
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
  return {mode:'EMULATOR_ONLY',reviewQueueVerified:true,operatorAuthorityRequired:true,exactRetryVerified:true,duplicateRequiresExplicitLink:true,unmappedPreferencesHeld:true,contactVerified:false,consentVerified:false,marketingAuthorized:false,publicIntakeEnabled:false,productionAuthorized:false};
 }finally{q.clear();}
}
