import test from 'node:test';
import assert from 'node:assert/strict';
import {reconcileHeldEditorialEvidence,acceptanceChecks,heldGateIds} from '../scripts/admissions-dal-l1-acceptance.mjs';
const sourceHead='a'.repeat(40),sourceTree='b'.repeat(40),held={sourceHead,productionAuthorized:false,deployAuthorized:false};
const runtime={...held,sourceTree,mode:'ISOLATED_FIREBASE_REHEARSAL',result:'PASS',checks:[...acceptanceChecks.runtime]};
const hosting={...held,sourceTree,mode:'HELD_PRIVATE_WORKSPACE_ACCEPTANCE',result:'PASS',checks:[...acceptanceChecks.hosting],productionBrowserVerified:false,externalRequests:0,publicManifestDigest:'a'.repeat(64),overlayReportDigest:'b'.repeat(64)};
const academy={...held,mode:'DAL_R10C_CANDIDATE_LINK_ACCEPTANCE_ONLY',articles:20,mappings:37,actualLiveReachabilityVerified:false,publicationAuthorized:false,approvedCandidateAcceptance:{status:'LOCAL_ACADEMY_CANDIDATE_VERIFIED',sourceHead,classification:'SYNTHETIC_APPROVAL_FIXTURES_ONLY',selectedLinks:37},teluguResourceRehearsal:{classification:'SYNTHETIC_TRANSLATION_APPROVAL_ONLY',independentTeluguReview:false}};
const preparation={...held,tree:sourceTree,status:'BLOCKED',liveCloudVerified:false,heldGates:[...heldGateIds]};
const input={sourceHead,sourceTree,runtime,hosting,academy,preparation};
test('all four same-source reports reconcile but never authorize publication or deployment',()=>{
 const result=reconcileHeldEditorialEvidence(input);assert.equal(result.status,'REHEARSAL_REPORTS_RECONCILED');assert.equal(result.liveProductionAcceptance,'BLOCKED');assert.equal(result.productionAuthorized,false);assert.equal(result.publicationAuthorized,false);assert.equal(result.deployAuthorized,false);
});
test('missing evidence stays incomplete; stale, incomplete, failed or falsely live reports are rejected',()=>{
 for(const key of ['runtime','hosting','academy','preparation']){const result=reconcileHeldEditorialEvidence({...input,[key]:undefined});assert.equal(result.status,'REHEARSAL_EVIDENCE_INCOMPLETE');assert.equal(result.results.filter(x=>x.status==='MISSING').length,1);}
 for(const [key,change] of [['runtime',{sourceHead:'c'.repeat(40)}],['runtime',{result:'FAIL'}],['runtime',{checks:[]}],['hosting',{sourceTree:'c'.repeat(40)}],['hosting',{externalRequests:1}],['hosting',{productionBrowserVerified:true}],['academy',{publicationAuthorized:true}],['preparation',{liveCloudVerified:true}],['preparation',{heldGates:[]}],['preparation',{heldGates:Array(10).fill('fixture')}]])assert.throws(()=>reconcileHeldEditorialEvidence({...input,[key]:{...input[key],...change}}));
});
