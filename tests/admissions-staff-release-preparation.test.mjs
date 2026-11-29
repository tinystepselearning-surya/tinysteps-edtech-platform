import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {evaluateStaffRelease} from '../infrastructure/admissions/production/verify-staff-release-preparation.mjs';
const source=()=>JSON.parse(readFileSync(new URL('../infrastructure/admissions/production/staff-release-preparation.json',import.meta.url),'utf8'));
test('staff release stays blocked even with successful P05.5 engineering evidence',()=>{
 const result=evaluateStaffRelease();
 assert.equal(result.status,'BLOCKED');assert.equal(result.productionAuthorized,false);
 assert.equal(result.heldGateCount,12);assert.equal(new Set(result.heldGates).size,12);
 assert.equal(result.target.projectId,'tiny-steps-admissions');
});
test('bootstrap exception never confers staff write authority',()=>{
 const m=source();m.productionAuthorized=true;assert.throws(()=>evaluateStaffRelease(m));
 const a=source();a.ownerSession.staffManagementEnabled=true;assert.throws(()=>evaluateStaffRelease(a));
 const b=source();b.physicalBindingsApproved=true;assert.throws(()=>evaluateStaffRelease(b));
 const c=source();c.productionWriteEndpoint='/surya/api/staff';assert.throws(()=>evaluateStaffRelease(c));
});
test('manual gate toggling, duplicate or absent gate, and automatic promotion denied',()=>{
 const a=source();a.gates[0].status='approved';a.gates[0].evidenceRef='unverified';assert.throws(()=>evaluateStaffRelease(a));
 const b=source();b.gates.pop();assert.throws(()=>evaluateStaffRelease(b));
 const c=source();c.gates[1]=c.gates[0];assert.throws(()=>evaluateStaffRelease(c));
 const d=source();d.automaticPromotion=true;assert.throws(()=>evaluateStaffRelease(d));
});
test('wrong project, unallocated record and changed OS lineage denied',()=>{
 const a=source();a.target.projectId='tiny-steps-academy-7a886';assert.throws(()=>evaluateStaffRelease(a));
 const b=source();b.domains[0].records.push('NEW');assert.throws(()=>evaluateStaffRelease(b));
 const c=source();c.source.osCommit='different';assert.throws(()=>evaluateStaffRelease(c));
 const d=source();d.newRegistryIdsAllocated=true;assert.throws(()=>evaluateStaffRelease(d));
});
