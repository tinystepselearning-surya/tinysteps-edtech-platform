import test from 'node:test';
import assert from 'node:assert/strict';
import {buildCrmPublicationCandidate,reviewCrmPublication,applyCrmPublication} from '../infrastructure/admissions/production/academic-catalogue-crm-publication.mjs';
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const principal={tenantId:id(1),personId:id(2),authIdentityId:id(3),grantId:id(4),grantRevision:1,organisationId:'e675bef8-412f-4f7d-b781-6c763b14bb2d'};
const partnerId='248242c5-5de5-49c2-9afa-bb492fec45e5';
const initialAuditId='6c340ca7-475e-4b52-bff8-39fd080076c8';
const at=new Date('2026-12-04T08:00:00Z');
function fixture(approved=false){
 const registryCommit=approved?'a'.repeat(40):null;
 const plan=buildCrmPublicationCandidate(principal,{registryCommit,approved});
 const records=Object.fromEntries(['programmes','courses','programmeCourseLinks','deliveryOfferings'].map(f=>[f,[]]));
 for(const row of plan.candidate.records){const [f,documentId]=row.path.split('/');records[f].push({documentId,record:structuredClone(row.record)});}
 return {principal,registryCommit,approved,records,alternativePoints:Object.fromEntries(plan.candidate.alternativePaths.map(p=>[p,null])),company:{organisationId:principal.organisationId,tenantId:principal.tenantId,status:'active',type:'company'},partner:{organisationId:partnerId,tenantId:principal.tenantId,type:'partner',name:'Sri Raama',status:'active',schemaVersion:1,createdBy:principal.personId,updatedBy:principal.personId,createdAt:at,updatedAt:at},initialAudit:{auditEventId:initialAuditId,scopeType:'tenant',tenantId:principal.tenantId,actorPersonId:principal.personId,action:'admissions-academic-catalogue-initial-create',entityReference:partnerId,occurredAt:at},bindingPoints:Object.fromEntries(plan.bindings.map(b=>[b.path,null])),publicationAudit:null,at};
}
test('publication proposal activates only 11 programmes and binds the two exact CRM scopes',()=>{
 const plan=reviewCrmPublication(fixture());
 assert.equal(plan.programmeUpdates.length,11);assert.equal(plan.bindingCreates.length,2);
 assert.ok(plan.programmeUpdates.every(p=>p.before.status==='draft'&&p.after.status==='active'&&p.path.startsWith('programmes/')));
 const [online,physical]=plan.bindingCreates.map(b=>b.data.value);
 assert.equal(online.scope.organisationId,principal.organisationId);assert.equal(physical.scope.organisationId,partnerId);
 assert.equal(Object.keys(online.programmeBindings).length,6);assert.equal(Object.keys(physical.programmeBindings).length,8);
 assert.equal(online.programmeBindings['neet-ug'],physical.programmeBindings.neet);
 for(const k of ['tg-eapcet','ap-eapcet'])assert.equal(online.programmeBindings[k],physical.programmeBindings[k]);
 assert.deepEqual(physical.preferenceBindings.eapcet,['tg-eapcet','ap-eapcet']);
 assert.ok(!Object.hasOwn(physical.programmeBindings,'undecided')&&!Object.hasOwn(physical.programmeBindings,'eapcet'));
 assert.equal(physical.status,'review');assert.equal(physical.storageApproved,false);assert.equal(physical.contactAccessApproved,false);
 assert.equal(physical.qualificationApproved,false);assert.equal(physical.campusWebApproved,false);assert.ok(!Object.hasOwn(physical,'casePolicy'));
 assert.equal(plan.auditCreate.data.action,'admissions-crm-catalogue-published');
});
test('publication holds partial or altered records, alternative collisions and mismatched owner scope',()=>{
 let f=fixture();f.records.programmes[0].record.status='active';
 assert.throws(()=>reviewCrmPublication(f),/CATALOGUE_PUBLICATION_CATALOGUE_CHANGED/);
 f=fixture();f.records.courses.pop();assert.throws(()=>reviewCrmPublication(f),/CATALOGUE_PUBLICATION_EXACT_CATALOGUE_REQUIRED/);
 f=fixture();f.alternativePoints[Object.keys(f.alternativePoints)[0]]={};assert.throws(()=>reviewCrmPublication(f),/CATALOGUE_PUBLICATION_INVENTORY/);
 f=fixture();f.partner.tenantId=id(9);assert.throws(()=>reviewCrmPublication(f),/CATALOGUE_PUBLICATION_PARTNER/);
 f=fixture();f.initialAudit.actorPersonId=id(9);assert.throws(()=>reviewCrmPublication(f),/CATALOGUE_PUBLICATION_INITIAL_AUDIT/);
 f=fixture();f.bindingPoints[Object.keys(f.bindingPoints)[0]]={};assert.throws(()=>reviewCrmPublication(f),/CATALOGUE_PUBLICATION_BINDING_OR_AUDIT_EXISTS/);
});
test('approved fixture has stable digest and exact replay; changed binding or audit fails closed',()=>{
 const f=fixture(true),plan=reviewCrmPublication(f);
 const again=reviewCrmPublication({...f,at:new Date(at.getTime()+500)});
 assert.equal(again.sha256,plan.sha256);
 assert.notEqual(plan.sha256,reviewCrmPublication(fixture()).sha256);
 for(const row of f.records.programmes)row.record.status='active';
 for(const b of plan.bindingCreates)f.bindingPoints[b.path]=structuredClone(b.data);
 f.publicationAudit=plan.auditCreate.data;
 const replay=reviewCrmPublication(f);
 assert.equal(replay.state,'EXACT_REPLAY');assert.equal(replay.programmeUpdates.length,0);assert.equal(replay.bindingCreates.length,0);assert.equal(replay.auditCreate,null);
 f.bindingPoints[plan.bindingCreates[1].path].value.contactAccessApproved=false;
 assert.throws(()=>reviewCrmPublication(f),/CATALOGUE_PUBLICATION_PUBLISHED_REPLAY_CONFLICT/);
});
test('production hold blocks publication even with explicit operator confirmation',async()=>{
 await assert.rejects(applyCrmPublication({confirmation:'PUBLISH CRM PROGRAMME MAPPINGS ONLY IN tiny-steps-admissions',db:{runTransaction(){throw Error('must not run');}}}),/CATALOGUE_PUBLICATION_RELEASE_HOLD/);
});
