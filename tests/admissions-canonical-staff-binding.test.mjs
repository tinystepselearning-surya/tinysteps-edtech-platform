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

test('P05.8 extension review does not allocate or enable any production contract',()=>{
 const e=json('../infrastructure/admissions/production/staff-extension-review.proposed.json');
 const b=json('../infrastructure/admissions/production/staff-canonical-binding.proposed.json');
 assert.equal(e.source.osCommit,b.osCommit);assert.equal(e.source.registryManifestBlob,b.registryManifestBlob);
 assert.equal(e.status,'review-only');assert.equal(e.productionAuthorized,false);
 assert.deepEqual(e.extensions.map(x=>x.purpose),b.unallocatedExtensions.map(x=>x.purpose));
 assert.ok(e.extensions.every(x=>x.approval==='held'&&x.recordCode===null&&x.collectionCandidate===null&&x.itemIds.length===0&&x.relatedRecords.every(code=>b.canonicalCandidates.some(r=>r.code===code))));
 assert.deepEqual(e.experiment.operations,['staff.reserve','staff.recoverDisabled']);
 assert.equal(e.experiment.providerMutation,'create-disabled-only');assert.equal(e.experiment.automaticActivation,false);assert.equal(e.experiment.automaticWorker,false);assert.equal(e.experiment.productionEndpoint,null);
});

test('P05.9 invitation review cannot authorize provider or membership activation',()=>{
 const m=json('../infrastructure/admissions/production/staff-lifecycle-review.proposed.json');
 const b=json('../infrastructure/admissions/production/staff-canonical-binding.proposed.json');
 assert.equal(m.source.osCommit,b.osCommit);assert.equal(m.status,'review-only');assert.equal(m.productionAuthorized,false);assert.equal(m.extensionAllocation,null);assert.equal(m.productionEndpoint,null);
 assert.ok(m.records.every(code=>b.canonicalCandidates.some(r=>r.code===code)));
 assert.equal(m.experiment.providerMutation,false);assert.equal(m.experiment.loginEnable,false);assert.equal(m.experiment.membershipActivation,false);
 assert.equal(m.experiment.proof,'synthetic-recipient-challenge-possession-only');
 assert.ok(m.experiment.transitions.every(([a,z])=>m.experiment.states.includes(a)&&m.experiment.states.includes(z)));
 assert.ok(!m.experiment.states.includes('active'));
});

test('P05.10 provider experiment holds production and all business authority',()=>{
 const m=json('../infrastructure/admissions/production/staff-provider-lifecycle-review.proposed.json');
 const b=json('../infrastructure/admissions/production/staff-canonical-binding.proposed.json');
 assert.equal(m.source.osCommit,b.osCommit);assert.equal(m.status,'review-only');assert.equal(m.productionAuthorized,false);assert.equal(m.productionEndpoint,null);assert.equal(m.extensionAllocation,null);
 assert.equal(m.target,'demo-tiny-steps-admissions');assert.equal(m.businessAccess,false);assert.equal(m.administrativeGrant,false);assert.equal(m.restoreEnabled,false);assert.equal(m.archiveEnabled,false);
 assert.equal(m.recipientVerification,'trusted-fictional-provider-fixture-only');assert.equal(m.enablePolicy,'single-reserved-attempt-observation-only-recovery');
 assert.deepEqual(m.states,['activation-held','enable-pending','active-no-role','revoke-pending','revoked']);
});

test('P05.11 retained lifecycle does not reactivate provider or allocate permission',()=>{
 const m=json('../infrastructure/admissions/production/staff-reconciliation-review.proposed.json');
 const b=json('../infrastructure/admissions/production/staff-canonical-binding.proposed.json');
 assert.equal(m.source.osCommit,b.osCommit);assert.equal(m.source.registryManifestBlob,b.registryManifestBlob);assert.equal(m.status,'review-only');assert.equal(m.productionAuthorized,false);
 assert.equal(m.productionEndpoint,null);assert.equal(m.extensionAllocation,null);
 for(const key of ['providerMutation','providerReenable','emailReservationRelease','businessAccess','roleWrite','administrativeGrant'])assert.equal(m[key],false);
 assert.equal(m.recordsRetained,true);assert.equal(m.endedMembershipsRetained,true);
 assert.deepEqual(m.transitions,[['revoked','restored-disabled'],['revoked','archived'],['restored-disabled','archived']]);
 assert.equal(m.operations.find(x=>x.name==='staff.responsibilityPreview').assignmentStatus,'held');
 assert.equal(m.operations.find(x=>x.name==='staff.cancelUnclaimedProvisioning').condition,'reserved-and-never-claimed');
});
