import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {authorizeOwner,withVerifiedOwnerRead,markerPath,project} from '../infrastructure/admissions/owner-portal/functions/owner-session.mjs';
function fixture(){
 const ids=Object.fromEntries(['tenantId','organisationId','personId','authIdentityId','organisationMembershipId','tenantMembershipId','grantId'].map(k=>[k,randomUUID()]));
 const {tenantId,organisationId,personId,authIdentityId,organisationMembershipId,tenantMembershipId,grantId}=ids,uid='fictional-owner';
 const records=new Map([
  [markerPath,{configurationEntryId:'admissions-owner-bootstrap-v1',configurationKey:'admissions-owner-bootstrap-v1',scopeType:'platform',tenantId:null,revision:1,value:ids}],
  ['tenants/'+tenantId,{tenantId,status:'active'}],
  ['organisations/'+organisationId,{organisationId,tenantId,type:'company',status:'active'}],
  ['people/'+personId,{personId,kind:'adult',status:'active',displayName:'Fictional Owner'}],
  ['authIdentities/'+authIdentityId,{authIdentityId,personId,provider:'firebase',providerSubject:uid,status:'active'}],
  ['organisationMemberships/'+organisationMembershipId,{organisationMembershipId,personId,organisationId,role:'member',status:'active',effectiveEndAt:null}],
  ['tenantMemberships/'+tenantMembershipId,{tenantMembershipId,personId,tenantId,status:'active',effectiveEndAt:null}],
  ['admissionsAdministrationGrants/'+grantId,{grantId,personId,authIdentityId,tenantId,organisationId,kind:'owner',permission:'staff-administration',status:'active',revision:1}]
 ]);
 let inside=false;
 const claims={aud:project,email_verified:true,uid,firebase:{sign_in_provider:'password'}};
 const input={token:'fictional-token',verify:async token=>{assert.equal(token,'fictional-token');return claims;},readTransaction:async fn=>{inside=true;try{return await fn(async path=>{assert.equal(inside,true);return records.get(path);});}finally{inside=false;}}};
 return {ids,records,input,claims,inside:()=>inside};
}
test('production owner authority remains server-side and existing session DTO is unchanged',async()=>{
 const f=fixture();
 const principal=await withVerifiedOwnerRead(f.input,async(p,read)=>{
  assert.equal(f.inside(),true);assert.equal(Object.isFrozen(p),true);
  assert.equal((await read(markerPath)).revision,1);
  return p;
 });
 const {personId,authIdentityId,tenantId,organisationId,grantId}=f.ids;
 assert.deepEqual(principal,{personId,authIdentityId,tenantId,organisationId,grantId,grantRevision:1,displayName:'Fictional Owner'});
 assert.deepEqual(await authorizeOwner(f.input),{displayName:'Fictional Owner',role:'Platform owner',capabilities:['owner-session'],staffManagementEnabled:false});
});
test('production owner boundary rechecks authority and never invokes callback on denial',async()=>{
 const f=fixture();let calls=0;const use=()=>{calls++;};
 await withVerifiedOwnerRead(f.input,use);assert.equal(calls,1);
 const grant=f.records.get('admissionsAdministrationGrants/'+f.ids.grantId);grant.status='inactive';
 await assert.rejects(()=>withVerifiedOwnerRead(f.input,use));assert.equal(calls,1);
 grant.status='active';grant.permission='crm-administration';
 await assert.rejects(()=>withVerifiedOwnerRead(f.input,use));assert.equal(calls,1);
 grant.permission='staff-administration';f.claims.email_verified=false;
 await assert.rejects(()=>withVerifiedOwnerRead(f.input,use));assert.equal(calls,1);
 f.claims.email_verified=true;f.claims.aud='demo-tiny-steps-admissions';
 await assert.rejects(()=>withVerifiedOwnerRead(f.input,use));assert.equal(calls,1);
 f.claims.aud=project;f.records.delete(markerPath);
 await assert.rejects(()=>withVerifiedOwnerRead(f.input,use));assert.equal(calls,1);
});
