import test from 'node:test';
import assert from 'node:assert/strict';
import {readInitialCatalogueTransaction} from '../infrastructure/admissions/production/academic-catalogue-read-transaction.mjs';
import {catalogueDraftCandidate} from '../infrastructure/admissions/production/academic-catalogue-initial-rehearsal.mjs';
const project='tiny-steps-admissions';
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const tenantId=id(1),organisationId='e675bef8-412f-4f7d-b781-6c763b14bb2d',personId=id(2),authIdentityId=id(3),organisationMembershipId=id(4),tenantMembershipId=id(5),grantId=id(6);
const partnerId='248242c5-5de5-49c2-9afa-bb492fec45e5';
const marker='config/admissions-owner-bootstrap-v1';
const fixture=()=>{
 const docs=new Map(Object.entries({
  [marker]:{configurationEntryId:'admissions-owner-bootstrap-v1',configurationKey:'admissions-owner-bootstrap-v1',scopeType:'platform',tenantId:null,revision:1,value:{tenantId,organisationId,personId,authIdentityId,organisationMembershipId,tenantMembershipId,grantId}},
  ['tenants/'+tenantId]:{tenantId,status:'active'},
  ['organisations/'+organisationId]:{organisationId,tenantId,type:'company',name:'Tiny Steps',status:'active'},
  ['people/'+personId]:{personId,kind:'adult',status:'active',displayName:'Synthetic Owner'},
  ['authIdentities/'+authIdentityId]:{authIdentityId,provider:'firebase',providerSubject:'synthetic-uid',personId,status:'active'},
  ['organisationMemberships/'+organisationMembershipId]:{organisationMembershipId,personId,organisationId,role:'member',status:'active',effectiveEndAt:null},
  ['tenantMemberships/'+tenantMembershipId]:{tenantMembershipId,personId,tenantId,status:'active',effectiveEndAt:null},
  ['admissionsAdministrationGrants/'+grantId]:{grantId,kind:'owner',permission:'staff-administration',status:'active',personId,authIdentityId,tenantId,organisationId,revision:1}
 }));
 const reads=[],state={transactions:0,verifyCalls:0};
 const snap=(path,record)=>({id:path.split('/')[1],data:()=>structuredClone(record)});
 const db={projectId:project,databaseId:'(default)',doc:path=>({path}),collection:family=>({limit:n=>({family,n})}),
  async runTransaction(fn,options){
   assert.deepEqual(options,{readOnly:true});state.transactions++;
   return fn({async get(ref){
    if(ref.path){reads.push(ref.path);return snap(ref.path,docs.get(ref.path));}
    reads.push('query:'+ref.family);assert.equal(ref.n,501);
    return {docs:[...docs].filter(([path])=>path.startsWith(ref.family+'/')).slice(0,ref.n).map(([path,record])=>snap(path,record))};
   }});
  }};
 const auth={app:{options:{projectId:project}},async verifyIdToken(token,revocation){state.verifyCalls++;assert.equal(revocation,true);assert.equal(token,'synthetic');return {aud:project,email_verified:true,uid:'synthetic-uid',firebase:{sign_in_provider:'password'}};}};
 const input={db,auth,token:'synthetic'};
 return {input,docs,reads,state};
};
test('owner session and every catalogue point/query are read within a single read-only transaction',async()=>{
 const f=fixture(),out=await readInitialCatalogueTransaction(f.input);
 assert.equal(f.state.transactions,1);assert.equal(f.state.verifyCalls,1);assert.equal(out.ownerGrantRevision,1);
 assert.deepEqual(out.plan.counts,{create:41,unchanged:0,delete:0,update:0});
 assert.equal(out.partner.state,'REVIEW_CREATE_PARTNER');
 assert.deepEqual(out.bindings,[{channel:'online',present:false},{channel:'physical',present:false}]);
 assert.equal(out.productionAuthorized,false);assert.equal(out.registryAdopted,false);
 const candidate=catalogueDraftCandidate(tenantId);
 for(const path of [...candidate.records.map(x=>x.path),...candidate.alternativePaths])assert.ok(f.reads.includes(path));
 for(const family of ['programmes','courses','programmeCourseLinks','deliveryOfferings','organisations'])assert.ok(f.reads.includes('query:'+family));
 assert.ok(!JSON.stringify(out).includes('synthetic-uid'));assert.ok(!JSON.stringify(out).includes('Synthetic Owner'));
});
test('exact complete draft replay is read-only and requires zero creates',async()=>{
 const f=fixture();for(const row of catalogueDraftCandidate(tenantId).records)f.docs.set(row.path,row.record);
 const out=await readInitialCatalogueTransaction(f.input);
 assert.deepEqual(out.plan.counts,{create:0,unchanged:41,delete:0,update:0});
});
test('revoked or substituted owner authority is rejected',async()=>{
 const f=fixture();f.docs.get('admissionsAdministrationGrants/'+grantId).status='revoked';
 await assert.rejects(readInitialCatalogueTransaction(f.input),/Access unavailable/);
 assert.ok(!f.reads.includes('query:programmes'));
 const g=fixture();g.input.auth.verifyIdToken=async()=>{throw Error('revoked');};
 await assert.rejects(readInitialCatalogueTransaction(g.input),/revoked/);
});
test('wrong Firebase project or database is rejected before a transaction',async()=>{
 for(const [key,value] of [['projectId','other'],['databaseId','other']]){
  const f=fixture();f.input.db[key]=value;
  await assert.rejects(readInitialCatalogueTransaction(f.input),/CATALOGUE_TRANSACTION_TARGET/);
  assert.equal(f.state.transactions,0);
 }
});
test('partner identity is reviewed without silently granting ownership or provisioning',async()=>{
 const f=fixture();
 f.docs.set('organisations/'+partnerId,{organisationId:partnerId,tenantId,type:'partner',name:'Sri Raama',status:'active'});
 assert.equal((await readInitialCatalogueTransaction(f.input)).partner.state,'REVIEW_EXISTING_PARTNER');
 f.docs.get('organisations/'+partnerId).tenantId=id(9);
 assert.equal((await readInitialCatalogueTransaction(f.input)).partner.state,'HOLD_PARTNER_CONFLICT');
 f.docs.set('organisations/'+id(10),{organisationId:id(10),tenantId,name:'Sri Rama Educational Institutions',type:'partner',status:'active'});
 assert.equal((await readInitialCatalogueTransaction(f.input)).partner.state,'HOLD_AMBIGUOUS_PARTNER');
});
test('bounded inventory rejects truncation, foreign or partial academic records',async()=>{
 const f=fixture();
 for(let i=100;i<601;i++)f.docs.set('programmes/'+id(i),{programmeId:id(i)});
 await assert.rejects(readInitialCatalogueTransaction(f.input),/CATALOGUE_TRANSACTION_INVENTORY_BOUND/);
 const g=fixture(),row=catalogueDraftCandidate(tenantId).records[0];g.docs.set(row.path,row.record);
 await assert.rejects(readInitialCatalogueTransaction(g.input),/CATALOGUE_REHEARSAL_PARTIAL_CATALOGUE/);
});
test('existing acquisition bindings are reported, not modified or automatically accepted',async()=>{
 const f=fixture();f.docs.set('config/admissions-crm-online-acquisition-v1',{value:{status:'approved',secret:'synthetic-not-output'}});
 const out=await readInitialCatalogueTransaction(f.input);
 assert.equal(out.bindings[0].present,true);assert.equal(out.productionAuthorized,false);
 assert.ok(!JSON.stringify(out).includes('synthetic-not-output'));
});

import {buildInitialAtomicPlan,previewInitialCatalogueAtomicTransaction,applyInitialCatalogueAtomicTransaction} from '../infrastructure/admissions/production/academic-catalogue-atomic-provisioning.mjs';
const actor={tenantId,organisationId,personId,grantId,grantRevision:1};
const at=new Date('2026-12-04T03:57:58.000Z');
async function atomicFixture(){
 const f=fixture(),review=await readInitialCatalogueTransaction(f.input);
 return {f,review,plan:buildInitialAtomicPlan({review,principal:actor,partnerPoint:null,auditPoint:null,at})};
}
test('atomic preview rechecks owner and all candidate paths without staging writes',async()=>{
 const f=fixture(),before=f.docs.size;
 const out=await previewInitialCatalogueAtomicTransaction(f.input);
 assert.equal(out.mode,'ATOMIC_READ_ONLY_PREVIEW');assert.equal(out.state,'CREATE_CANDIDATE');
 assert.equal(out.proposedCreateCount,43);assert.equal(new Set(out.paths).size,43);
 assert.equal(out.productionAuthorized,false);assert.equal(f.docs.size,before);
 assert.equal(f.state.transactions,1);assert.ok(f.reads.some(x=>x.startsWith('auditLogs/')));
 assert.ok(!JSON.stringify(out).includes(personId));assert.ok(!JSON.stringify(out).includes('synthetic-uid'));
});
test('exact atomic set includes only draft academic masters, active partner and tenant audit',async()=>{
 const {review,plan}=await atomicFixture();
 assert.equal(plan.creates.length,43);
 const partner=plan.creates.find(x=>x.path.startsWith('organisations/'));
 const audit=plan.creates.find(x=>x.path.startsWith('auditLogs/'));
 assert.deepEqual(partner.data,{organisationId:partnerId,type:'partner',name:'Sri Raama',status:'active',tenantId,schemaVersion:1,createdAt:at,updatedAt:at,createdBy:personId,updatedBy:personId});
 assert.equal(audit.data.actorPersonId,personId);assert.equal(audit.data.entityReference,partnerId);
 assert.equal(audit.data.tenantId,tenantId);assert.equal(audit.data.occurredAt,at);
 assert.ok(plan.creates.filter(x=>x!==partner&&x!==audit).every(x=>x.data.status==='draft'));
 assert.ok(plan.creates.every(x=>/^(programmes|courses|programmeCourseLinks|organisations|auditLogs)\//.test(x.path)));
 const later=buildInitialAtomicPlan({review,principal:actor,partnerPoint:null,auditPoint:null,at:new Date(at.getTime()+1000)});
 assert.equal(later.sha256,plan.sha256);
});
test('exact complete replay includes partner and audit; a missing or modified audit is held',async()=>{
 const {f,plan}=await atomicFixture();
 for(const row of plan.creates)f.docs.set(row.path,structuredClone(row.data));
 const replay=await previewInitialCatalogueAtomicTransaction(f.input);
 assert.equal(replay.state,'EXACT_REPLAY');assert.equal(replay.proposedCreateCount,0);assert.equal(replay.sha256,plan.sha256);
 const audit=plan.creates.find(x=>x.path.startsWith('auditLogs/'));
 f.docs.get(audit.path).action='different';
 await assert.rejects(previewInitialCatalogueAtomicTransaction(f.input),/CATALOGUE_ATOMIC_REPLAY_CONFLICT/);
 f.docs.delete(audit.path);
 await assert.rejects(previewInitialCatalogueAtomicTransaction(f.input),/CATALOGUE_ATOMIC_PARTIAL_OR_CHANGED_INSTALL/);
});
test('partial or independently created partner and pre-existing CRM bindings fail closed',async()=>{
 const {f,plan}=await atomicFixture(),partner=plan.creates.find(x=>x.path.startsWith('organisations/'));
 f.docs.set(partner.path,partner.data);
 await assert.rejects(previewInitialCatalogueAtomicTransaction(f.input),/CATALOGUE_ATOMIC_PARTNER_OR_AUDIT_EXISTS/);
 const g=fixture();g.docs.set('config/admissions-crm-physical-acquisition-v1',{value:{status:'review'}});
 await assert.rejects(previewInitialCatalogueAtomicTransaction(g.input),/CATALOGUE_ATOMIC_BINDINGS_EXIST/);
});
test('changed plan or grant revision cannot match the proposed atomic set',async()=>{
 const {review}=await atomicFixture();
 const input={review,principal:actor,partnerPoint:null,auditPoint:null,at};
 const changed=structuredClone(review);changed.plan.proposedDraftCreates[0].draftRecord.status='active';
 assert.throws(()=>buildInitialAtomicPlan({...input,review:changed}),/CATALOGUE_ATOMIC_WRITE_SET/);
 assert.throws(()=>buildInitialAtomicPlan({...input,principal:{...actor,grantRevision:2}}),/CATALOGUE_ATOMIC_REVIEW_MISMATCH/);
});
test('committed production hold rejects apply before contacting authentication or Firestore',async()=>{
 const f=fixture();
 await assert.rejects(applyInitialCatalogueAtomicTransaction({...f.input,confirmation:'CREATE INITIAL CATALOGUE ONLY IN tiny-steps-admissions; NO COMPETING WRITES'}),/CATALOGUE_ATOMIC_RELEASE_HOLD/);
 assert.equal(f.state.transactions,0);assert.equal(f.state.verifyCalls,0);assert.deepEqual(f.reads,[]);
});
