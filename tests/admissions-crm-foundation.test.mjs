import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
test('P08A CRM foundation preserves shared registry, existing roles, metric grain and unresolved privacy gates',()=>{
 const m=read('../infrastructure/admissions/production/crm-foundation-review.proposed.json'),c=read('../docs/architecture/EDX_ADMISSIONS_A05_G1_OS_RECORD_CROSSWALK.json'),v=read('../docs/architecture/EDX_ADMISSIONS_A05_G1C_CONTRACT_MANIFEST.json');
 assert.equal(m.source.osCommit,c.source.commit);assert.equal(m.source.registryManifestBlob,c.source.manifestBlob);
 assert.equal(m.status,'review-only');assert.equal(m.productionAuthorized,false);assert.equal(m.extensionAllocation,null);assert.equal(m.productionEndpoint,null);
 assert.deepEqual(m.coreFamilies,['INQ','LED','ADC']);assert.equal(m.canonicalFamilies.length,15);assert.equal(m.canonicalFamilies.reduce((n,x)=>n+x.itemRefs.length,0),98);
 for(const x of m.canonicalFamilies){const r=c.records.find(y=>y.code===x.code);assert.equal(x.collectionCandidate,r.storageCandidate.collectionCandidate);assert.deepEqual(x.itemRefs,r.items.map(i=>i.itemId));assert.equal(x.approved,false);}
 assert.deepEqual(m.commandReferences,v.commands.filter(x=>['intakeInquiry','qualifyLead','openCase'].includes(x.name)).map(x=>({name:x.name,roleIds:x.roleIds,gapRefs:x.gapRefs,availability:'held'})));
 assert.deepEqual(m.heldGaps,v.gaps.map(x=>x.id));assert.deepEqual(m.metrics,v.metrics);
 assert.equal(new Set([...m.reviewAuthority.acquisition,...m.reviewAuthority.case]).size,4);assert.equal(m.reviewAuthority.grantIssuerEnabled,false);assert.equal(m.reviewAuthority.businessRoleGranted,false);
 for(const k of ['contactCapture','consentCapture','automaticIdentityMerge','actualQualification','actualAdmission','canonicalWrites','financialWrites','publicIntake','appendAfterQualification','conversionMetricEnabled'])assert.equal(m.reviewPolicy[k],false);
 for(const k of ['syntheticOnly','explicitLeadLinkOnly','oneCasePerLead','canonicalAuditEvidence'])assert.equal(m.reviewPolicy[k],true);
});

test('P08B keeps source attribution separate from funnel and never approves prospect identity or consent',()=>{
 const m=read('../infrastructure/admissions/production/crm-intake-review.proposed.json'),b=read('../infrastructure/admissions/production/crm-foundation-review.proposed.json');
 assert.equal(m.source.osCommit,b.source.osCommit);assert.equal(m.status,'review-only');assert.equal(m.productionAuthorized,false);assert.equal(m.productionEndpoint,null);assert.equal(m.extensionAllocation,null);
 assert.deepEqual(m.sources.physical,['website','whatsapp','telephone','walk-in','referral','digital-marketing']);assert.deepEqual(m.sources.online,m.sources.physical.filter(x=>x!=='walk-in'));assert.equal(m.sources.syntheticOnly,true);assert.equal(m.sources.liveConnectors,false);
 assert.deepEqual(m.duplicatePolicy.scope,['tenant','organisation','channel']);assert.equal(m.duplicatePolicy.automaticMerge,false);assert.equal(m.duplicatePolicy.explicitLink,true);assert.equal(m.duplicatePolicy.sharedFamilyNotIdentity,true);
 for(const k of ['rawContactCapture','contactVerified','consentVerified','marketingAuthorized','canonicalCampaignWrite','campusPreferenceIsAssignment'])assert.equal(m.prospectPolicy[k],false);
 for(const k of ['requiresNoCase','retainPriorDecision','requiresNewInquiryForRequalification'])assert.equal(m.reopeningPolicy[k],true);
 assert.equal(m.reopeningPolicy.actualQualification,false);assert.equal(m.reopeningPolicy.actualAdmission,false);assert.ok(m.heldGaps.every(x=>b.heldGaps.includes(x)));assert.equal(m.canonicalCrmWrites,false);assert.equal(m.financialWrites,false);
});

test('P08C pipeline preserves held commands and does not confer business access or admission',()=>{
 const m=read('../infrastructure/admissions/production/crm-pipeline-review.proposed.json'),b=read('../infrastructure/admissions/production/crm-foundation-review.proposed.json'),v=read('../docs/architecture/EDX_ADMISSIONS_A05_G1C_CONTRACT_MANIFEST.json');
 assert.equal(m.source.osCommit,b.source.osCommit);assert.equal(m.status,'review-only');assert.equal(m.productionAuthorized,false);assert.equal(m.productionEndpoint,null);assert.equal(m.extensionAllocation,null);
 assert.deepEqual(m.commandReferences,v.commands.filter(x=>['assignCase','transitionCase','scheduleTask','completeTask'].includes(x.name)).map(x=>({name:x.name,roleIds:x.roleIds,gapRefs:x.gapRefs,availability:'held'})));assert.ok(m.heldGaps.every(x=>b.heldGaps.includes(x)));
 assert.notEqual(m.authority.physical,m.authority.online);assert.equal(m.authority.requiresCurrentCaseGrant,true);assert.equal(m.authority.grantIssuerEnabled,false);assert.equal(m.authority.actualDelegation,false);
 assert.equal(m.assignment.roster,'fictional-only');assert.equal(m.assignment.personBinding,false);assert.equal(m.assignment.physicalCampusRequired,true);assert.equal(m.assignment.onlineCampusAllowed,false);assert.equal(m.assignment.historyRetained,true);assert.equal(m.assignment.endsOnClosure,true);assert.equal(m.assignment.reassignWithPendingTasks,false);assert.equal(m.assignment.businessAccess,false);
 assert.equal(m.tasks.dueDateRevisionHistory,true);assert.equal(m.tasks.communicationSent,false);assert.equal(m.tasks.automaticReminders,false);
 assert.equal(m.pipeline.caseRecordRemainsHeld,true);assert.equal(m.pipeline.recommendationRequiresCounsellingAndNoPendingTasks,true);assert.equal(m.pipeline.closureRequiresNoPendingTasks,true);assert.equal(m.pipeline.actualAdmission,false);assert.equal(m.pipeline.applicationReady,false);assert.equal(m.canonicalCrmWrites,false);assert.equal(m.financialWrites,false);
});

test('P08D retains original held recommendation, visit and application contracts',()=>{
 const m=read('../infrastructure/admissions/production/crm-guidance-review.proposed.json'),b=read('../infrastructure/admissions/production/crm-foundation-review.proposed.json'),v=read('../docs/architecture/EDX_ADMISSIONS_A05_G1C_CONTRACT_MANIFEST.json');
 assert.equal(m.source.osCommit,b.source.osCommit);assert.equal(m.status,'review-only');assert.equal(m.productionAuthorized,false);assert.equal(m.productionEndpoint,null);assert.equal(m.extensionAllocation,null);
 assert.deepEqual(m.commandReferences,v.commands.filter(x=>['recordRecommendation','requestVisit','submitApplication'].includes(x.name)).map(x=>({name:x.name,roleIds:x.roleIds,gapRefs:x.gapRefs,availability:'held'})));assert.ok(m.heldGaps.every(x=>b.heldGaps.includes(x)));
 assert.notEqual(m.authority.physical,m.authority.online);assert.equal(m.authority.requiresCurrentPipelineAndCommercialGrants,true);assert.equal(m.authority.grantIssuerEnabled,false);assert.equal(m.authority.actualDelegation,false);
 assert.equal(m.recommendation.exactOfferingIntakeFeeRevision,true);assert.equal(m.recommendation.immutableSnapshot,true);assert.equal(m.recommendation.approved,false);assert.equal(m.recommendation.availableSeats,null);assert.equal(m.recommendation.actualEligibilityVerified,false);
 assert.equal(m.visit.physicalOnly,true);assert.equal(m.visit.bookingConfirmed,false);assert.equal(m.visit.closureBlockedWhilePending,true);assert.equal(m.visit.outboundMessages,false);
 assert.equal(m.readiness.requiresCurrentRecommendationSnapshot,true);assert.equal(m.readiness.state,'review-held');for(const k of ['actualApplication','actualAdmission','readinessCurrentVerified','seatReservation','financialObligation'])assert.equal(m.readiness[k],false);assert.equal(m.canonicalCrmWrites,false);assert.equal(m.financialWrites,false);
});
