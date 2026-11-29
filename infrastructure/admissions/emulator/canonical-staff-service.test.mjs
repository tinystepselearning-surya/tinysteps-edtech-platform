import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {openStaffEmulator,projectId} from './staff-service.mjs';
import {createCanonicalStaffService,reviewCollections,reviewGrantKey} from './canonical-staff-service.mjs';

test('canonical staff demo adapter: separate authority, scope, revisions, atomic receipts and audit',async()=>{
 const env=openStaffEmulator(),{auth,db}=env;
 const doc=(c,id)=>db.collection(c).doc(id);
 const put=(c,id,value)=>doc(c,id).create(value);
 const scope={tenantId:randomUUID(),organisationId:randomUUID()},foreign={tenantId:randomUUID(),organisationId:randomUUID()};
 const at=new Date();
 async function seedScope(s){
  await put('tenants',s.tenantId,{tenantId:s.tenantId,name:'Sample Tenant',status:'active'});
  await put('organisations',s.organisationId,{organisationId:s.organisationId,tenantId:s.tenantId,type:'company',name:'Sample Organisation',status:'active'});
 }
 async function person(label,s,grant=false){
  const email='sample-canonical-'+label+'@example.invalid',password=randomUUID(),u=await auth.createUser({email,password,emailVerified:true});
  const ids={personId:randomUUID(),authIdentityId:randomUUID(),organisationMembershipId:randomUUID(),tenantMembershipId:randomUUID()};
  await put('people',ids.personId,{personId:ids.personId,kind:'adult',status:'active',displayName:'Sample Staff '+label});
  await put('authIdentities',ids.authIdentityId,{authIdentityId:ids.authIdentityId,personId:ids.personId,provider:'firebase',providerSubject:u.uid,status:'active'});
  await put('organisationMemberships',ids.organisationMembershipId,{organisationMembershipId:ids.organisationMembershipId,personId:ids.personId,organisationId:s.organisationId,role:'member',status:'active',isPrimary:true,effectiveStartAt:at,effectiveEndAt:null});
  await put('tenantMemberships',ids.tenantMembershipId,{tenantMembershipId:ids.tenantMembershipId,personId:ids.personId,tenantId:s.tenantId,status:'active',effectiveStartAt:at,effectiveEndAt:null});
  if(grant)await put(reviewCollections.grant,reviewGrantKey(u.uid),{...ids,...s,kind:'review-pilot',permission:'canonical-staff-review',status:'active',providerSubject:u.uid,revision:1});
  else await put(reviewCollections.link,ids.personId,{...ids,...s,kind:'ordinary-review-staff',revision:1});
  const resp=await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password,returnSecureToken:true})});
  assert.equal(resp.status,200);
  return {...ids,uid:u.uid,token:(await resp.json()).idToken};
 }
 try{
  await seedScope(scope);await seedScope(foreign);
  const svc=createCanonicalStaffService(env),a=await person('owner',scope,true),b=await person('target',scope),c=await person('foreign',foreign,true);
  const extra=await person('protected',scope);
  await put('admissionsAdministrationGrants',randomUUID(),{personId:extra.personId,kind:'owner',status:'active',permission:'staff-administration'});
  // Owner-session/bootstrap-looking grant alone cannot authorize staff commands.
  await put('admissionsAdministrationGrants',randomUUID(),{personId:b.personId,kind:'owner',status:'active',permission:'staff-administration'});
  await assert.rejects(()=>svc.detail(b.token,{personId:extra.personId}),/unavailable/);
  const grants=await db.collection('admissionsAdministrationGrants').where('personId','==',b.personId).get();
  for(const g of grants.docs)await g.ref.delete(); // synthetic fixture only.
  await assert.rejects(()=>svc.detail(a.token,{personId:a.personId}),/unavailable/);
  await assert.rejects(()=>svc.detail(a.token,{personId:extra.personId}),/unavailable/);
  await assert.rejects(()=>svc.detail(c.token,{personId:b.personId}),/unavailable/);
  await assert.rejects(()=>svc.detail(a.token,{personId:b.personId,tenantId:scope.tenantId}),/unavailable/);
  assert.deepEqual(await svc.detail(a.token,{personId:b.personId}),{personId:b.personId,displayName:'Sample Staff target',status:'active',revision:1,productionAuthorized:false});
  await doc('organisationMemberships',b.organisationMembershipId).update({effectiveStartAt:new Date(Date.now()+86400000)});
  await assert.rejects(()=>svc.detail(a.token,{personId:b.personId}),/unavailable/);
  await doc('organisationMemberships',b.organisationMembershipId).update({effectiveStartAt:at});
  const actorAlias=randomUUID();await put('authIdentities',actorAlias,{authIdentityId:actorAlias,personId:extra.personId,provider:'firebase',providerSubject:a.uid,status:'active'});
  await assert.rejects(()=>svc.detail(a.token,{personId:b.personId}),/unavailable/);
  await doc('authIdentities',actorAlias).delete();
  const foreignMembership=randomUUID();
  await put('tenantMemberships',foreignMembership,{tenantMembershipId:foreignMembership,tenantId:foreign.tenantId,personId:b.personId,status:'inactive',effectiveEndAt:at});
  await assert.rejects(()=>svc.detail(a.token,{personId:b.personId}),/unavailable/);
  await doc('tenantMemberships',foreignMembership).delete();
  const alias=randomUUID();await put('authIdentities',alias,{authIdentityId:alias,personId:extra.personId,provider:'firebase',providerSubject:b.uid,status:'active'});
  await assert.rejects(()=>svc.detail(a.token,{personId:b.personId}),/unavailable/);
  await doc('authIdentities',alias).delete();
  const request={version:1,requestId:randomUUID(),personId:b.personId,expectedRevision:1,displayName:'Sample Staff Renamed'};
  const result=await svc.rename(a.token,request);
  assert.equal(result.revision,2);assert.deepEqual(await svc.rename(a.token,request),result);
  await assert.rejects(()=>svc.rename(a.token,{...request,displayName:'Sample Staff Changed'}),/unavailable/);
  await assert.rejects(()=>svc.rename(a.token,{...request,requestId:randomUUID()}),/unavailable/);
  const next={...request,requestId:randomUUID(),expectedRevision:2,displayName:'Sample Staff Second'};
  const outcomes=await Promise.allSettled([svc.rename(a.token,next),svc.rename(a.token,{...next,requestId:randomUUID(),displayName:'Sample Staff Third'})]);
  assert.equal(outcomes.filter(x=>x.status==='fulfilled').length,1);
  assert.equal((await svc.detail(a.token,{personId:b.personId})).revision,3);
  const audits=await db.collection('auditLogs').where('entityReference','==',b.personId).get();
  const receipts=await db.collection(reviewCollections.receipt).where('personId','==',b.personId).get();
  assert.equal(audits.size,2);assert.equal(receipts.size,2);
  assert.ok(audits.docs.every(x=>x.data().actorPersonId===a.personId&&x.data().tenantId===scope.tenantId));
  assert.doesNotMatch(JSON.stringify(audits.docs.map(x=>x.data())),/example\.invalid|providerSubject|password/);
  await doc(reviewCollections.grant,reviewGrantKey(a.uid)).update({status:'inactive',revision:2});
  await assert.rejects(()=>svc.rename(a.token,request),/unavailable/);
  await assert.rejects(()=>svc.detail(a.token,{personId:b.personId}),/unavailable/);
  // A client token has no direct access to candidate storage.
  const direct=await fetch('http://127.0.0.1:8080/v1/projects/'+projectId+'/databases/(default)/documents/people/'+b.personId,{headers:{Authorization:'Bearer '+a.token}});
  assert.equal(direct.status,403);
 }finally{await env.close();}
});
