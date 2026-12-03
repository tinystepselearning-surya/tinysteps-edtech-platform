import test from 'node:test';
import assert from 'node:assert/strict';
import {planEditorialGrant} from '../infrastructure/admissions/production/editorial-grant-planner.mjs';
import {editorialActivationPath,scopeBindingDigest,verifyEditorialActivation,planEditorialDeactivation} from '../infrastructure/admissions/production/editorial-activation-contract.mjs';
import {productionEditorialCollections as C,proposedScopePath} from '../infrastructure/admissions/production/editorial-production-contract.mjs';
import {founderGrantKey} from '../infrastructure/admissions/emulator/editorial-founder-service.mjs';
const now='2026-12-03T12:00:00.000Z',start='2026-12-01T00:00:00.000Z',end='2026-12-04T00:00:00.000Z';
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
function fixture(){
 const [tenantId,organisationId,platformId,partnershipId,personId,authIdentityId,organisationMembershipId,tenantMembershipId]=Array.from({length:8},(_,i)=>id(i+1)),uid='synthetic-user',active={status:'active',effectiveStartAt:start,effectiveEndAt:null};
 const scope={schemaVersion:1,...active,revision:1,tenantId,institutionOrganisationId:organisationId,platformOrganisationId:platformId,partnershipId,permission:'academic-editorial'};
 const state=new Map([[proposedScopePath,scope],['tenants/'+tenantId,{tenantId,status:'active'}],['organisations/'+organisationId,{tenantId,organisationId,status:'active'}],['organisations/'+platformId,{tenantId,organisationId:platformId,type:'company',status:'active'}],['schoolPartnerships/'+partnershipId,{...active,schoolPartnershipId:partnershipId,tenantId,providerOrganisationId:platformId,customerOrganisationId:organisationId}],['people/'+personId,{personId,kind:'adult',status:'active'}],['authIdentities/'+authIdentityId,{authIdentityId,personId,provider:'firebase',providerSubject:uid,status:'active'}],['organisationMemberships/'+organisationMembershipId,{...active,organisationMembershipId,personId,organisationId,role:'member'}],['tenantMemberships/'+tenantMembershipId,{...active,tenantMembershipId,personId,tenantId}]]);
 const account={uid,disabled:false,emailVerified:true,providerData:[{providerId:'password'}]},input={uid,role:'platform-admin',personId,authIdentityId,organisationMembershipId,tenantMembershipId,author:null,confirmExplicitGrant:true};
 const run=(x=input,a=account)=>planEditorialGrant({input:x,account:a,read:async p=>state.get(p),now});
 const author={id:personId,name:'Synthetic',designation:'Fixture',bio:'Fixture',slug:'synthetic',approved:true,approvedAt:'2026-12-03'};
 return {state,scope,input,account,run,author};
}
test('existing verified account and canonical scope produce only a held grant proposal; founder needs attributed profile',async()=>{
 const f=fixture(),before=structuredClone(f.state),p=await f.run();assert.equal(p.creates.length,1);assert.equal(p.creates[0].path,C.grants+'/'+founderGrantKey(f.input.uid));assert.equal(p.applyAuthorized,false);assert.deepEqual(f.state,before);
 const founder=await f.run({...f.input,role:'founder',author:f.author});assert.equal(founder.creates.length,2);assert.equal(founder.creates[1].path,C.profiles+'/'+f.input.personId);
 await assert.rejects(f.run({...f.input,role:'founder'}));await assert.rejects(f.run({...f.input,author:f.author}));await assert.rejects(f.run({...f.input,role:'founder',author:{...f.author,approvedAt:'2026-02-30'}}));
 f.state.set(p.creates[0].path,p.creates[0].value);await assert.rejects(f.run());await assert.rejects(f.run({...f.input,role:'founder',author:f.author}));
});
test('reject unverified, disabled, wrong-provider, wrong-person, expired membership, missing delegation and unconfirmed grant',async()=>{
 const f=fixture();
 for(const a of [{...f.account,emailVerified:false},{...f.account,disabled:true},{...f.account,uid:'other'},{...f.account,providerData:[]}])await assert.rejects(f.run(f.input,a));
 for(const i of [{...f.input,confirmExplicitGrant:false},{...f.input,role:'owner'},{...f.input,personId:id(100)}])await assert.rejects(f.run(i));
 const m=f.state.get('organisationMemberships/'+f.input.organisationMembershipId);m.effectiveEndAt=start;await assert.rejects(f.run());m.effectiveEndAt=null;
 f.scope.status='revoked';await assert.rejects(f.run());
});
test('activation binds current scope, expires and disables without publication permission or writes',()=>{
 const f=fixture(),active={schemaVersion:1,status:'active',revision:1,scopeDigest:scopeBindingDigest(f.scope),effectiveStartAt:start,effectiveEndAt:end,publicPublicationEnabled:false};
 assert.equal(verifyEditorialActivation(active,f.scope,now),1);
 for(const a of [null,{...active,status:'disabled'},{...active,effectiveEndAt:now},{...active,publicPublicationEnabled:true},{...active,scopeDigest:'a'.repeat(64)}])assert.throws(()=>verifyEditorialActivation(a,f.scope,now));
 const off=planEditorialDeactivation(active,1);assert.equal(off.next.status,'disabled');assert.equal(off.next.revision,2);assert.equal(off.productionAuthorized,false);assert.equal(active.status,'active');assert.throws(()=>verifyEditorialActivation(off.next,f.scope,now));assert.throws(()=>planEditorialDeactivation(active,2));assert.equal(planEditorialDeactivation(off.next,2).changed,false);
 f.scope.revision++;assert.throws(()=>verifyEditorialActivation(active,f.scope,now));
});

test('finite delegation allowed, expired delegation rejected',async()=>{const f=fixture();f.scope.effectiveEndAt=end;f.state.get('schoolPartnerships/'+f.scope.partnershipId).effectiveEndAt=end;assert.equal((await f.run()).applyAuthorized,false);f.scope.effectiveEndAt=now;await assert.rejects(f.run());});
