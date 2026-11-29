import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registry,lookupRecord,lookupItem,authorityReview,buildRegistryProjection} from '../scripts/admissions-review/enterprise-registry.mjs';
const json=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const source=()=>json('../docs/architecture/EDX_ADMISSIONS_A05_G1_OS_RECORD_CROSSWALK.json');
const relations=()=>json('../docs/architecture/EDX_ADMISSIONS_A05_G1E_RELATIONSHIP_MANIFEST.json');
const binding=()=>json('../infrastructure/admissions/production/owner-bootstrap-binding.proposed.json');
test('projection reuses the pinned 45 records and 316 items without allocation',()=>{
 assert.equal(registry.records.length,45);assert.equal(registry.items.length,316);
 assert.equal(registry.productionAuthorized,false);assert.equal(registry.status,'design-only');
 assert.equal(lookupRecord('TEN').name,'Tenant');
 assert.equal(lookupRecord('ARQ').name,'AdmissionRecommendation');
 assert.equal(lookupItem('CAM-1003').semanticName,'organisationId');
 assert.equal(lookupRecord('TNT'),null);assert.equal(lookupItem('CAM-9999'),null);
 assert.deepEqual(registry.records,source().records);
});
test('no promotion of review gaps or bootstrap exception',()=>{
 assert.equal(Object.keys(registry.bootstrapOnly).length,9);
 assert.equal(registry.bootstrapOnly.ownerGrant,'admissionsAdministrationGrants');
 assert.equal(registry.relationships.length,19);assert.equal(registry.gaps.length,10);
 assert.ok(registry.gaps.every(x=>x.recordCode===null&&x.storageBinding===null&&x.fieldIds.length===0));
 assert.ok(registry.relationships.every(x=>x.availability==='held'));
});
test('all six existing review roles and eleven commands remain held',()=>{
 assert.equal(authorityReview.existingBusinessRoles.length,6);
 assert.equal(authorityReview.existingCommands.length,11);
 assert.ok(authorityReview.existingCommands.every(x=>x.availability==='held'));
 assert.equal(authorityReview.proposedWorkspaceTemplates.length,12);
 assert.ok(authorityReview.proposedWorkspaceTemplates.every(x=>x.grantEnabled===false));
 assert.equal(authorityReview.productionAuthorized,false);
 assert.equal(authorityReview.ownerSessionOnly,true);
});
test('metadata cannot be changed by consumers',()=>{
 assert.throws(()=>{registry.records[0].items[0].semanticName='forged';},TypeError);
 assert.throws(()=>{authorityReview.proposedWorkspaceTemplates[0].grantEnabled=true;},TypeError);
});
test('fails closed on changed lineage, duplicate item, incompatible relationship or new binding',()=>{
 const a=source();a.source.commit='different';assert.throws(()=>buildRegistryProjection(a),/lineage/);
 const b=source();b.records[0].items[1].itemId=b.records[0].items[0].itemId;assert.throws(()=>buildRegistryProjection(b),/Invalid item/);
 const r=relations();r.relationships[0].field='incorrect';assert.throws(()=>buildRegistryProjection(source(),r),/Relationship mismatch/);
 const g=relations();g.gaps[0].recordCode='NEW';assert.throws(()=>buildRegistryProjection(source(),g),/gap allocation/);
 const p=binding();p.storageCandidates.CAM='campuses';assert.throws(()=>buildRegistryProjection(source(),relations(),p),/Bootstrap mapping/);
 const q=relations();q.productionEnabled=true;assert.throws(()=>buildRegistryProjection(source(),q),/gate changed/);
});
test('six reporting contracts retain current authority, bounded pages and T-1 projections',()=>{
 assert.equal(registry.queries.length,6);
 assert.ok(registry.queries.every(q=>q.pageLimit<=25&&q.currentAuthorityRequired===true&&q.rawFallback===false&&q.readBudget==='unmeasured'));
 assert.ok(registry.queries.filter(q=>q.tier===2).every(q=>q.cutoff==='prior-local-day'));
});
