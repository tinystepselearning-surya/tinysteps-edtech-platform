import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createSyntheticIntakeQueue,validateReviewEnquiry,noticeVersion,enableLiveEnquiry} from './admissions-public-intake-review.mjs';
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
