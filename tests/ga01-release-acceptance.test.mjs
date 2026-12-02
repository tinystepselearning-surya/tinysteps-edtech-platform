import test from 'node:test';
import assert from 'node:assert/strict';
import {assertExactHead,verifyBrowserMatrix,releaseExternalGates} from '../scripts/ga01-release-acceptance.mjs';
const head='a'.repeat(40);
const report=()=>({mode:'INTEGRATED_ARTIFACT_EMULATOR_BROWSER_NO_DEPLOYMENT',sourceHead:head,deployAuthorized:false,actualEmulatorHeadersVerified:true,actualVendorVerified:false,eligiblePages:1,cases:['decline','accept-withdraw','query-excluded'].map(choice=>({path:'/',choice,passed:true,actualVendorRequests:0,mockedTagRequests:choice==='accept-withdraw'?1:0}))});
test('exact source and full integrated route matrix',()=>{
 assertExactHead(head,{sourceHead:head});verifyBrowserMatrix(head,report(),['/']);
 assert.throws(()=>assertExactHead(head,{sourceHead:'b'.repeat(40)}),/revision mismatch/);
 for(const mutate of [r=>r.cases.pop(),r=>r.cases[2]=r.cases[1],r=>r.cases[0].actualVendorRequests=1,r=>r.cases[0].passed=false,r=>r.cases[1].mockedTagRequests=0,r=>r.deployAuthorized=true,r=>r.actualEmulatorHeadersVerified=false,r=>r.actualVendorVerified=true]){
  const r=report();mutate(r);assert.throws(()=>verifyBrowserMatrix(head,r,['/']));
 }
});
test('offline evidence cannot remove external release gates',()=>{
 const a=releaseExternalGates('admissions');
 assert.ok(a.includes('AUTHENTICATED_CONTROLLED_PREVIEW_REAL_GOOGLE_REQUESTS_AND_COOKIES'));
 assert.ok(a.includes('EXPLICIT_OWNER_RELEASE_APPROVAL_FOR_EXACT_ARTIFACT_AND_GTM_VERSION'));
 assert.deepEqual(releaseExternalGates('academy'),['ACADEMY_GOOGLE_ANALYTICS_DISABLED_BY_DESIGN']);
 assert.ok(releaseExternalGates('family').includes('LIVE_APPCHECK_INGRESS_RETENTION_AND_TTL_GATES'));
 assert.throws(()=>releaseExternalGates('constructor'));
});
