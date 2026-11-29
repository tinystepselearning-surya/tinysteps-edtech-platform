import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
test('P09A preserves application gap, shared registry and independent nonbinding draft authority',()=>{
 const m=read('../infrastructure/admissions/production/application-foundation-review.proposed.json'),c=read('../docs/architecture/EDX_ADMISSIONS_A05_G1_OS_RECORD_CROSSWALK.json'),v=read('../docs/architecture/EDX_ADMISSIONS_A05_G1C_CONTRACT_MANIFEST.json');
 assert.equal(m.source.osCommit,c.source.commit);assert.equal(m.source.registryManifestBlob,c.source.manifestBlob);
 assert.equal(m.status,'review-only');assert.equal(m.productionAuthorized,false);assert.equal(m.extensionAllocation,null);assert.equal(m.productionEndpoint,null);
 assert.equal(m.canonicalFamilies.length,25);assert.equal(m.canonicalFamilies.reduce((n,x)=>n+x.itemRefs.length,0),181);
 for(const x of m.canonicalFamilies){const r=c.records.find(y=>y.code===x.code);assert.equal(x.collectionCandidate,r.storageCandidate.collectionCandidate);assert.deepEqual(x.itemRefs,r.items.map(i=>i.itemId));assert.equal(x.approved,false);}
 assert.deepEqual(m.commandReferences,v.commands.filter(x=>x.name==='submitApplication'));assert.ok(m.commandReferences.every(x=>x.availability==='held'));
 assert.deepEqual(m.heldGaps,v.gaps.filter(x=>['application','prospect-contact','prospect-consent','referral','closure-evidence'].includes(x.id)));
 assert.notEqual(m.authority.physical,m.authority.online);assert.equal(m.authority.requiresCurrentGuidanceGrant,true);assert.equal(m.authority.grantIssuerEnabled,false);assert.equal(m.authority.actualDelegation,false);
 for(const k of ['oneDraftPerCase','currentReadinessRevalidated','syntheticOnly'])assert.equal(m.policy[k],true);
 for(const k of ['actualApplication','actualAdmission','seatReserved','identityCreated','enrollmentCreated','financialObligation','canonicalWrites'])assert.equal(m.policy[k],false);
});
