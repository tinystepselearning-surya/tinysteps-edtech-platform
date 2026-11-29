import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
test('P07A academic and commercial review preserves source pathways, registry and billing boundary',()=>{
 const m=JSON.parse(read('../infrastructure/admissions/production/academic-commercial-binding.proposed.json'));
 const c=JSON.parse(read('../docs/architecture/EDX_ADMISSIONS_A05_G1_OS_RECORD_CROSSWALK.json'));
 const catalogue=read('../apps/admissions-review/src/catalogue.ts');
 const pathways=[...catalogue.matchAll(/\{slug:'([^']+)',name:'([^']+)',description:'([^']+)'\}/g)].map(x=>({sourceKey:x[1],name:x[2],description:x[3],programmeId:null,courseId:null,availabilityVerified:false}));
 assert.equal(m.source.osCommit,c.source.commit);assert.equal(m.source.registryManifestBlob,c.source.manifestBlob);assert.equal(m.status,'review-only');assert.equal(m.productionAuthorized,false);assert.equal(m.productionEndpoint,null);assert.equal(m.extensionAllocation,null);
 assert.deepEqual(m.pathways,pathways);assert.equal(pathways.length,5);
 assert.deepEqual(new Set(m.canonicalFamilies.map(x=>x.code)),new Set(['PRG','CRS','DLV','AYR','PDT','COF','CAG','CHG','PAY','PAL']));
 assert.equal(m.canonicalFamilies.reduce((n,x)=>n+x.itemRefs.length,0),91);
 for(const x of m.canonicalFamilies){const r=c.records.find(v=>v.code===x.code);assert.deepEqual(x.itemRefs,r.items.map(i=>i.itemId));assert.equal(x.collectionCandidate,r.storageCandidate.collectionCandidate);assert.equal(x.approved,false);}
 assert.notEqual(m.authority.physical,m.authority.online);assert.equal(m.authority.grantIssuerEnabled,false);
 assert.equal(m.programmeCourseRelationship.canonicalFieldAllocated,false);assert.equal(m.programmeCourseRelationship.reviewStorageOnly,true);
 assert.deepEqual(m.commercialPolicy,{physicalBillingBasis:'annual-obligation',collectionReporting:'monthwise-payment-receipts',monthlyRecurringBilling:false,feeAmountsApproved:false,financeWrites:false,onlinePricing:'separate-unapproved'});
});

test('P07B planning never approves capacity, allocates seats or publishes offerings',()=>{
 const m=JSON.parse(read('../infrastructure/admissions/production/academic-planning-review.proposed.json'));
 const b=JSON.parse(read('../infrastructure/admissions/production/academic-commercial-binding.proposed.json'));
 const c=JSON.parse(read('../docs/architecture/EDX_ADMISSIONS_A05_G1_OS_RECORD_CROSSWALK.json'));
 assert.equal(m.source.osCommit,b.source.osCommit);assert.equal(m.status,'review-only');assert.equal(m.productionAuthorized,false);assert.equal(m.productionEndpoint,null);assert.equal(m.extensionAllocation,null);
 assert.ok(m.canonicalFamilies.every(code=>c.records.some(r=>r.code===code)));assert.deepEqual(m.reviewKinds,['year','offering','intake']);
 assert.equal(m.authority.requiresCurrentCatalogueGrant,true);assert.equal(m.authority.grantIssuerEnabled,false);assert.notEqual(m.authority.physical,b.authority.physical);assert.notEqual(m.authority.online,b.authority.online);
 assert.equal(m.yearPolicy.overlapAllowed,false);assert.equal(m.yearPolicy.archiveReleasesDates,false);assert.equal(m.deliveryPolicy.onlineCampusAllowed,false);assert.equal(m.deliveryPolicy.physicalCampusRequired,true);assert.equal(m.deliveryPolicy.sessionSizeIsIntakeCapacity,false);assert.equal(m.deliveryPolicy.formatAvailabilityVerified,false);
 assert.equal(m.intakePolicy.capacityHistoryRetained,true);assert.equal(m.intakePolicy.proposedCapacityOnly,true);assert.equal(m.intakePolicy.confirmedCapacity,null);assert.equal(m.intakePolicy.availableSeats,null);assert.equal(m.intakePolicy.admissionsOpen,false);assert.equal(m.intakePolicy.aggregateCapacityApproved,false);assert.equal(m.intakePolicy.seatReservationsEnabled,false);assert.equal(m.canonicalWrites,false);assert.equal(m.financeWrites,false);
});

test('P07C commercial configuration is immutable, scoped and nonbilling',()=>{
 const m=JSON.parse(read('../infrastructure/admissions/production/commercial-configuration-review.proposed.json'));
 const b=JSON.parse(read('../infrastructure/admissions/production/academic-commercial-binding.proposed.json'));
 const c=JSON.parse(read('../docs/architecture/EDX_ADMISSIONS_A05_G1_OS_RECORD_CROSSWALK.json'));
 assert.equal(m.source.osCommit,b.source.osCommit);assert.ok(m.canonicalFamilies.every(code=>c.records.some(r=>r.code===code)));assert.equal(m.status,'review-only');assert.equal(m.productionAuthorized,false);assert.equal(m.extensionAllocation,null);assert.equal(m.productionEndpoint,null);
 assert.equal(m.currency,'INR');assert.equal(m.moneyUnit,'integer-minor-units');assert.equal(m.physicalBillingBasis,b.commercialPolicy.physicalBillingBasis);assert.equal(m.collectionReporting,b.commercialPolicy.collectionReporting);assert.equal(m.monthlyRecurringBilling,false);assert.equal(m.onlineBillingBasis,'programme-obligation');
 assert.equal(m.authority.requiresCurrentPlanningAndCatalogueGrants,true);assert.equal(m.authority.grantIssuerEnabled,false);assert.notEqual(m.authority.physical,m.authority.online);
 assert.equal(m.concessions.individualApproval,false);assert.equal(m.concessions.stackingEnabled,false);assert.equal(m.installments.totalEqualsNetFee,true);assert.equal(m.installments.createsCharges,false);
 assert.equal(m.versionPolicy.immutableTerms,true);assert.equal(m.versionPolicy.overlapAllowed,false);assert.equal(m.versionPolicy.archiveReleasesPeriod,false);
 for(const k of ['approvedPrices','actualPaymentPolicyApproved','canonicalWrites','financialWrites'])assert.equal(m[k],false);
});
