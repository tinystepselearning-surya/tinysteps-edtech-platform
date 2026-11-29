import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const json=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
test('P05.7 canonical binding candidate retains exact registry fields and held extensions',()=>{
 const m=json('../infrastructure/admissions/production/staff-canonical-binding.proposed.json');
 const crosswalk=json('../docs/architecture/EDX_ADMISSIONS_A05_G1_OS_RECORD_CROSSWALK.json');
 const release=json('../infrastructure/admissions/production/staff-release-preparation.json');
 assert.equal(m.osCommit,crosswalk.source.commit);
 assert.equal(m.registryManifestBlob,crosswalk.source.manifestBlob);
 assert.equal(m.status,'review-only');assert.equal(m.productionAuthorized,false);assert.equal(m.storageBindingApproved,false);
 assert.equal(m.productionEndpoint,null);assert.equal(release.productionAuthorized,false);
 assert.equal(m.canonicalCandidates.length,14);
 assert.equal(new Set(m.canonicalCandidates.map(x=>x.code)).size,14);
 for(const row of m.canonicalCandidates){
  const record=crosswalk.records.find(x=>x.code===row.code);assert.ok(record);
  assert.equal(row.name,record.name);assert.equal(row.ownerDomain,record.ownerDomain);
  assert.equal(row.collectionCandidate,record.storageCandidate.collectionCandidate);
  assert.deepEqual(row.itemRefs,record.items.map(i=>i.itemId));assert.equal(row.approved,false);
 }
 assert.equal(m.unallocatedExtensions.length,6);
 assert.ok(m.unallocatedExtensions.every(x=>x.collectionCandidate===null&&x.recordCode===null&&x.itemIds.length===0));
 assert.deepEqual(m.reviewOperations.filter(x=>x.availability==='emulator-only').map(x=>x.name),['staff.detail','staff.rename']);
 assert.equal(m.reviewOperations.filter(x=>x.availability==='held').length,8);
 const role=crosswalk.records.find(x=>x.code==='ROL');
 assert.equal(role.items.find(i=>i.semanticName==='scopeId').reference,'polymorphic:ORG|HOU|null');
});
