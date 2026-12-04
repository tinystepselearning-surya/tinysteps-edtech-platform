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
