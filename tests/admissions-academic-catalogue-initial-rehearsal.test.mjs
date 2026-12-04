import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {catalogueDraftCandidate,rehearseInitialCatalogue} from '../infrastructure/admissions/production/academic-catalogue-initial-rehearsal.mjs';
const spec=JSON.parse(readFileSync(new URL('../infrastructure/admissions/production/academic-catalogue-foundation-v1.proposed.json',import.meta.url),'utf8'));
const tenantId='00000000-0000-4000-8000-000000000001';
const families=['programmes','courses','programmeCourseLinks','deliveryOfferings'];
const candidate=catalogueDraftCandidate(tenantId);
const empty=()=>({...spec.target,tenantId,coverage:Object.fromEntries(families.map(x=>[x,'complete-all-statuses'])),records:Object.fromEntries(families.map(x=>[x,[]])),pointReads:Object.fromEntries([...candidate.records.map(x=>x.path),...candidate.alternativePaths].map(p=>[p,{state:'absent'}]))});
const present=(x,entry)=>{
 const [collection,documentId]=entry.path.split('/');
 const record=structuredClone(entry.record);
 x.records[collection].push({documentId,record});x.pointReads[entry.path]={state:'present',record:structuredClone(record)};
};
test('fixed initial candidate has 41 draft records, stable IDs, and all 14 direct acquisition keys',()=>{
 assert.deepEqual(candidate,catalogueDraftCandidate(tenantId));
 assert.equal(candidate.records.length,41);assert.equal(candidate.alternativePaths.length,3);
 assert.equal(new Set([...candidate.records.map(x=>x.path),...candidate.alternativePaths]).size,44);
 assert.deepEqual(families.map(f=>candidate.records.filter(x=>x.path.startsWith(f+'/')).length),[11,15,15,0]);
 assert.ok(candidate.records.every(x=>x.record.status==='draft'));
 assert.equal(Object.keys(candidate.acquisition.online.direct).length,6);
 assert.equal(Object.keys(candidate.acquisition.physical.direct).length,8);
 assert.equal(candidate.acquisition.online.direct['neet-ug'],candidate.acquisition.physical.direct.neet);
 for(const k of ['tg-eapcet','ap-eapcet'])assert.equal(candidate.acquisition.online.direct[k],candidate.acquisition.physical.direct[k]);
 assert.deepEqual(candidate.acquisition.physical.pending,['eapcet','undecided']);
});
test('empty inventory produces exact create-only proposals without production authority',()=>{
 const plan=rehearseInitialCatalogue(empty());
 assert.deepEqual(plan.counts,{create:41,unchanged:0,delete:0,update:0});
 assert.equal(plan.productionAuthorized,false);assert.equal(plan.registryAdopted,false);
 assert.equal(plan.liveEvidenceIndependentlyVerified,false);assert.equal(plan.sha256,candidate.sha256);
 assert.ok(plan.proposedDraftCreates.every(x=>x.precondition==='document-must-not-exist'));
});
test('exact replay after simulated complete creation is a zero-change plan',()=>{
 const x=empty();for(const entry of candidate.records)present(x,entry);
 const plan=rehearseInitialCatalogue(x);
 assert.deepEqual(plan.counts,{create:0,unchanged:41,delete:0,update:0});
 assert.deepEqual(plan.proposedDraftCreates,[]);
});
test('partial inventory or incomplete point evidence is rejected rather than repaired',()=>{
 let x=empty();present(x,candidate.records[0]);
 assert.throws(()=>rehearseInitialCatalogue(x),/CATALOGUE_REHEARSAL_PARTIAL_CATALOGUE/);
 x=empty();delete x.pointReads[candidate.records[1].path];
 assert.throws(()=>rehearseInitialCatalogue(x),/CATALOGUE_REHEARSAL_MISSING_POINT_READ/);
 x=empty();delete x.coverage.deliveryOfferings;
 assert.throws(()=>rehearseInitialCatalogue(x),/CATALOGUE_REHEARSAL_COVERAGE/);
});
test('new IDs and alternative physical IDs must be collision-free across tenants',()=>{
 for(const path of [candidate.records.find(x=>x.path.startsWith('courses/')).path,candidate.records.find(x=>x.path.startsWith('programmeCourseLinks/')).path,candidate.alternativePaths[0]]){
  const x=empty();x.pointReads[path]={state:'present',record:{ownerTenantId:'other'}};
  assert.throws(()=>rehearseInitialCatalogue(x),/CATALOGUE_REHEARSAL_POINT_COLLISION_OR_UNVERIFIED/);
 }
});
test('changed records or inconsistent point observations cannot be overwritten',()=>{
 const x=empty();for(const entry of candidate.records)present(x,entry);
 x.records.programmes[0].record.status='active';
 assert.throws(()=>rehearseInitialCatalogue(x),/CATALOGUE_REHEARSAL_UNEXPECTED_OR_CHANGED_RECORD/);
 const y=empty();for(const entry of candidate.records)present(y,entry);
 y.pointReads[candidate.records[0].path]={state:'absent'};
 assert.throws(()=>rehearseInitialCatalogue(y),/CATALOGUE_REHEARSAL_POINT_MISMATCH/);
});
test('wrong target or foreign tenant records fail closed',()=>{
 assert.throws(()=>rehearseInitialCatalogue({...empty(),project:'wrong'}),/CATALOGUE_REHEARSAL_TARGET/);
 const x=empty();present(x,candidate.records[0]);x.records.programmes[0].record.ownerTenantId='00000000-0000-4000-8000-000000000002';
 assert.throws(()=>rehearseInitialCatalogue(x),/CATALOGUE_REHEARSAL_UNEXPECTED_OR_CHANGED_RECORD/);
});
