import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createCampusEnquiryService} from '../infrastructure/admissions/public-enquiry/functions/campus-enquiry-service.mjs';
import {createEnquiryService,campusNoticeVersion,familyNoticeVersion} from '../infrastructure/admissions/public-enquiry/functions/contract.mjs';
import {createFirestoreEnquiryStore,collection,rateCollection} from '../infrastructure/admissions/public-enquiry/functions/firestore-store.mjs';
const appId='1:123456:web:abcdef',client={verified:true,appId,rateSubject:'fixture-client'};
const policy={enabled:true,allowedAppId:appId,retentionDays:30,rateSecret:'synthetic-test-secret-not-used-in-production',now:()=>1800000000000};
const fixture=(extra={})=>({version:5,requestId:randomUUID(),landingPath:'/sri-raama/programmes/eapcet/',programme:'tg-eapcet',campusPreference:null,adultName:'Synthetic Adult',studentName:'Synthetic Student',mobile:'9999999999',level:'class-10',adultAttested:true,callbackRequested:true,noticeVersion:campusNoticeVersion,...extra});
const online=(requestId)=>({version:3,requestId,landingPath:'/jee/',programme:'jee-main',adultName:'Synthetic Adult',studentName:'Synthetic Student',mobile:'9999999999',level:'class-11',adultAttested:true,callbackRequested:true,noticeVersion:familyNoticeVersion});
function fakeFirestore(){
 const records=new Map();let writes=0;
 const db={collection:n=>({doc:id=>n+'/'+id}),async runTransaction(fn){const staged=new Map(),tx={get:async p=>({exists:records.has(p),data:()=>records.get(p)}),create:(p,v)=>{assert.ok(!records.has(p));staged.set(p,v);},set:(p,v)=>staged.set(p,v)};const result=await fn(tx);for(const [p,v] of staged){records.set(p,v);writes++;}return result;}};
 return {records,store:createFirestoreEnquiryStore(db),writes:()=>writes};
}
test('campus service defaults off and rejects absent or mismatched verified app before any write',async()=>{
 const f=fakeFirestore(),x=fixture();
 await assert.rejects(()=>createCampusEnquiryService({store:f.store})(x,client),/INTAKE_UNAVAILABLE/);
 await assert.rejects(()=>createCampusEnquiryService({...policy,allowedAppId:undefined,store:f.store})(x,client),/INTAKE_UNAVAILABLE/);
 const submit=createCampusEnquiryService({...policy,store:f.store});
 for(const c of [undefined,{...client,verified:false},{...client,appId:'1:123456:web:012345'},{...client,rateSubject:''}])await assert.rejects(()=>submit(x,c),/VERIFICATION_REQUIRED/);
 await assert.rejects(()=>submit(online(x.requestId),client),/INVALID_ENQUIRY/);
 await assert.rejects(()=>submit({...x,canonicalOrganisationId:randomUUID()},client),/INVALID_ENQUIRY/);
 assert.equal(f.writes(),0);
});
test('campus receipt replay and conflict preserve physical channel and unresolved canonical scope',async()=>{
 const f=fakeFirestore(),submit=createCampusEnquiryService({...policy,store:f.store}),x=fixture();
 const receipt=await submit(x,client),writes=f.writes();
 assert.deepEqual(Object.keys(receipt).sort(),['receipt','state']);assert.equal(receipt.state,'received');
 assert.deepEqual(await submit(x,client),receipt);assert.equal(f.writes(),writes);
 const record=f.records.get(collection+'/'+x.requestId);
 assert.equal(record.channel,'physical');assert.equal(record.funnel,'campus');assert.equal(record.source,'sri-raama-website');assert.equal(record.contactVerified,false);assert.equal(record.consent.marketingAuthorized,false);
 assert.ok(Object.values(record.scope).every(v=>v===null));assert.equal(record.expiresAt.getTime()-record.receivedAt.getTime(),30*86400000);
 await assert.rejects(()=>submit({...x,adultName:'Other Fixture'},client),/REQUEST_CONFLICT/);
 assert.equal(f.writes(),writes);
});
test('shared transactional store rejects cross-channel request ID collisions and enforces contact rate cap',async()=>{
 const f=fakeFirestore(),submit=createCampusEnquiryService({...policy,store:f.store}),academy=createEnquiryService({...policy,store:f.store}),x=fixture();
 await submit(x,client);const writes=f.writes();
 await assert.rejects(()=>academy(online(x.requestId),client),/REQUEST_CONFLICT/);assert.equal(f.writes(),writes);
 await academy(online(randomUUID()),client);
 await submit(fixture(),client);await submit(fixture(),client);
 await assert.rejects(()=>submit(fixture(),client),/TRY_LATER/);
 assert.equal([...f.records.keys()].filter(k=>k.startsWith(collection+'/')).length,4);
 assert.ok([...f.records.keys()].filter(k=>k.startsWith(rateCollection+'/')).every(k=>/\/[0-9a-f]{64}$/.test(k)&&!k.includes('9999999999')));
});
