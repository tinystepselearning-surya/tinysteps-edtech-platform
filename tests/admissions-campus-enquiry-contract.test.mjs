import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {validateCampusEnquiry,validateEnquiry,campusNoticeVersion,campusOrigin,createEnquiryService} from '../infrastructure/admissions/public-enquiry/functions/contract.mjs';
const fixture=(extra={})=>({version:5,requestId:randomUUID(),landingPath:'/sri-raama/programmes/eapcet/',programme:'tg-eapcet',campusPreference:null,adultName:'Synthetic Adult',studentName:'Synthetic Student',mobile:'9999999999',level:'class-10',adultAttested:true,callbackRequested:true,noticeVersion:campusNoticeVersion,...extra});
test('isolated campus candidate validates canonical EAPCET URL without changing internal programme key',()=>{
 const x=validateCampusEnquiry(fixture());assert.equal(x.programme,'tg-eapcet');assert.equal(x.origin,campusOrigin);assert.equal(x.channel,'physical');assert.equal(x.funnel,'campus');assert.equal(x.marketingAuthorized,false);assert.ok(Object.isFrozen(x));
 assert.equal(validateCampusEnquiry(fixture({landingPath:'/sri-raama/campuses/miyapur-ac/',campusPreference:'miyapur-ac'})).campusPreference,'miyapur-ac');
});
test('campus candidate fails closed for aliases, mismatches, unknown fields and incompatible notices',()=>{
 for(const extra of [{landingPath:'/sri-raama/programmes/tg-eapcet/'},{landingPath:'/sri-raama/programmes/ap-eapcet/'},{landingPath:'/sri-rama/programmes/tg-eapcet/'},{programme:'eapcet'},{programme:'neet'},{landingPath:'/sri-raama/campuses/miyapur-ac/',campusPreference:'miyapur-girls'},{campusPreference:'gokul-ac'},{landingPath:'/surya/'},{landingPath:'/sri-raama/?x=1'},{noticeVersion:'other'},{adultAttested:false},{callbackRequested:false},{marketingAuthorized:true},{stream:'mpc'},{version:4}])assert.throws(()=>validateCampusEnquiry(fixture(extra)),/INVALID_ENQUIRY/);
 assert.throws(()=>validateEnquiry(fixture()),/INVALID_ENQUIRY/);
});
test('candidate validator does not activate existing intake service',async()=>{
 let writes=0;const store={accept:async()=>{writes++;throw Error('unexpected write');}};
 await assert.rejects(()=>createEnquiryService({enabled:true,store,retentionDays:30,rateSecret:'synthetic-test-secret-not-used-in-production'})(fixture(),{verified:true,appId:'fixture',rateSubject:'fixture'}),/INVALID_ENQUIRY/);
 assert.equal(writes,0);
});
