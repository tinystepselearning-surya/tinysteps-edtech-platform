import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {validateLiveProviderEvidence} from '../scripts/full-family-intake-readiness.mjs';
test('live full provider evidence binds exact artifacts, source, disabled revision, CSP and freshness',()=>{
 const now=Date.parse('2027-02-01T12:00:00Z'),context={sourceHead:'a'.repeat(40),providerCsp:'exact candidate policy',stageManifestSha256:'b'.repeat(64),familyManifestSha256:'c'.repeat(64),functionRevision:'revision-1',now};
 const probe={mode:'OWNER_LIVE_FULL_PROVIDER_STAGE_PROBE',sourceHead:context.sourceHead,verifiedAt:new Date(now-1000).toISOString(),providerCspSha256:createHash('sha256').update(context.providerCsp).digest('hex'),stageManifestSha256:context.stageManifestSha256,familyManifestSha256:context.familyManifestSha256,functionRevision:context.functionRevision,realLimitedUseTokenAcquired:true,browserCorsVerified:true,liveHostingCspVerified:true,exactStageBytesVerified:true,whatsappFallbackPreserved:true,publicRoutesVerified:787,canonicalHeadersVerified:7,publicIntakeEnabled:false,customerRecordsCreated:0,trustedIngressVerified:false};
 assert.equal(validateLiveProviderEvidence(probe,context),true);
 for(const [key,value] of Object.entries({mode:'OWNER_LOCAL_PROVIDER_CSP_PROBE',sourceHead:'d'.repeat(40),verifiedAt:new Date(now-86400001).toISOString(),providerCspSha256:'wrong',stageManifestSha256:'wrong',familyManifestSha256:'wrong',functionRevision:'revision-2',realLimitedUseTokenAcquired:false,browserCorsVerified:false,liveHostingCspVerified:false,exactStageBytesVerified:false,whatsappFallbackPreserved:false,publicRoutesVerified:786,canonicalHeadersVerified:6,publicIntakeEnabled:true,customerRecordsCreated:1,trustedIngressVerified:true}))assert.throws(()=>validateLiveProviderEvidence({...probe,[key]:value},context),key);
});
