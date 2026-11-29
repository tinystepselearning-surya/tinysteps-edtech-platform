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
