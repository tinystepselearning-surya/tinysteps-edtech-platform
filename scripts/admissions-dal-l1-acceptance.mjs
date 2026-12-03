// L1-06E: reconcile independently generated held acceptance evidence, never grant production authority.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const hex=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const digest=x=>createHash('sha256').update(x).digest('hex');
export const heldGateIds=Object.freeze(["identity-scope","registry-binding","account-grants","runtime-iam","indexes","runtime-security","operations","hosting","approval-registry","explicit-release"]);
const runtimeChecks=['actual-demo-auth','grant-planning','scoped-firestore-persistence','founder-approval','immutable-revision-history','activation-disable','delegation-revoke','legacy-workspace-regression','telugu-authenticated-browser','telugu-sdk-persistence','telugu-immutable-review','telugu-source-invalidation','academic-faculty-hold'];
const hostingChecks=['public-manifest-byte-parity','private-overlay-byte-parity','publication-hold','private-header-policy','held-browser-desktop','held-browser-mobile','no-signin-network'];
export const acceptanceChecks=Object.freeze({runtime:Object.freeze(runtimeChecks),hosting:Object.freeze(hostingChecks)});
export function reconcileHeldEditorialEvidence({sourceHead,sourceTree,runtime,hosting,academy,preparation}){
 assert.ok(hex(sourceHead)&&hex(sourceTree),'Exact checkout required');
 const results=[];
 const validate=(name,item,check)=>{
  if(item===undefined||item===null){results.push({name,status:'MISSING'});return;}
  assert.equal(item.sourceHead,sourceHead,name+' source mismatch');
  assert.equal(item.productionAuthorized,false,name+' must be held');
  check(item);results.push({name,status:'VERIFIED_REHEARSAL_REPORT',reportDigest:digest(JSON.stringify(item))});
 };
 validate('firebase-runtime',runtime,x=>{assert.equal(x.sourceTree,sourceTree);assert.equal(x.mode,'ISOLATED_FIREBASE_REHEARSAL');assert.equal(x.result,'PASS');assert.equal(x.deployAuthorized,false);assert.deepEqual(x.checks,runtimeChecks);});
 validate('private-hosting',hosting,x=>{assert.equal(x.sourceTree,sourceTree);assert.equal(x.mode,'HELD_PRIVATE_WORKSPACE_ACCEPTANCE');assert.equal(x.result,'PASS');assert.equal(x.deployAuthorized,false);assert.deepEqual(x.checks,hostingChecks);assert.equal(x.productionBrowserVerified,false);assert.equal(x.externalRequests,0);assert.ok(/^[a-f0-9]{64}$/.test(x.publicManifestDigest)&&/^[a-f0-9]{64}$/.test(x.overlayReportDigest));});
 // Existing Academy verification is exact source and actual artifact-byte based, but synthetic approvals only.
 validate('academy-resource-parity',academy,x=>{assert.equal(x.mode,'DAL_R10C_CANDIDATE_LINK_ACCEPTANCE_ONLY');assert.equal(x.deployAuthorized,false);assert.equal(x.actualLiveReachabilityVerified,false);assert.equal(x.publicationAuthorized,false);assert.equal(x.articles,20);assert.equal(x.approvedCandidateAcceptance.status,'LOCAL_ACADEMY_CANDIDATE_VERIFIED');assert.equal(x.approvedCandidateAcceptance.sourceHead,sourceHead);assert.equal(x.approvedCandidateAcceptance.classification,'SYNTHETIC_APPROVAL_FIXTURES_ONLY');assert.equal(x.approvedCandidateAcceptance.selectedLinks,x.mappings);assert.equal(x.teluguResourceRehearsal.classification,'SYNTHETIC_TRANSLATION_APPROVAL_ONLY');assert.equal(x.teluguResourceRehearsal.independentTeluguReview,false);});
 // Source-preparation report is produced on the exact checkout; no acceptance of claimed live approvals.
 validate('production-preparation',preparation,x=>{assert.equal(x.tree,sourceTree);assert.equal(x.status,'BLOCKED');assert.equal(x.deployAuthorized,false);assert.equal(x.liveCloudVerified,false);assert.deepEqual(x.heldGates,heldGateIds);});
 return {mode:'HELD_EDITORIAL_EVIDENCE_RECONCILIATION',sourceHead,sourceTree,status:results.every(x=>x.status==='VERIFIED_REHEARSAL_REPORT')?'REHEARSAL_REPORTS_RECONCILED':'REHEARSAL_EVIDENCE_INCOMPLETE',results,liveProductionAcceptance:'BLOCKED',productionAuthorized:false,deployAuthorized:false,publicationAuthorized:false,limitations:'Report provenance comparison only; reports are not signed attestations. Review successful exact-head CI jobs and independently approved production gates.'};
}
