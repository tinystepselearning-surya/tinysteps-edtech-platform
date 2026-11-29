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
  // P05.8: persisted reservation, provider interruption, lease expiry and recovery.
  const reservation={version:1,requestId:randomUUID(),displayName:'Sample Staff Pending',email:'sample-canonical-pending@example.invalid'};
  const reserved=await svc.reserveStaff(a.token,reservation);
  assert.equal(reserved.state,'reserved');assert.deepEqual(await svc.reserveStaff(a.token,reservation),reserved);
  await assert.rejects(()=>svc.reserveStaff(a.token,{...reservation,displayName:'Sample Staff Different'}),/unavailable/);
  await assert.rejects(()=>svc.reserveStaff(c.token,{...reservation,requestId:randomUUID()}),/unavailable/);
  await assert.rejects(()=>svc.reserveStaff(b.token,{...reservation,requestId:randomUUID()}),/unavailable/);
  await assert.rejects(()=>svc.recoverStaff(c.token,{requestId:reservation.requestId}),/unavailable/);
  let intent=(await db.collection(reviewCollections.provisioning).where('personId','==',reserved.personId).get()).docs[0];
  assert.equal((await doc('people',reserved.personId).get()).exists,false);
  const interrupted=createCanonicalStaffService({...env,afterProviderCreated:async()=>{throw Error('synthetic interruption');}});
  await assert.rejects(()=>interrupted.recoverStaff(a.token,{requestId:reservation.requestId}),/synthetic interruption/);
  const pendingUser=await auth.getUserByEmail(reservation.email);assert.equal(pendingUser.disabled,true);assert.equal(pendingUser.emailVerified,false);
  await assert.rejects(()=>svc.recoverStaff(a.token,{requestId:reservation.requestId}),/unavailable/);
  await intent.ref.update({leaseUntil:Date.now()-1}); // fixture-controlled expiry, not a public operation.
  const recovered=await svc.recoverStaff(a.token,{requestId:reservation.requestId});
  assert.deepEqual(recovered,{personId:reserved.personId,state:'completed',productionAuthorized:false});
  assert.deepEqual(await svc.recoverStaff(a.token,{requestId:reservation.requestId}),recovered);
  assert.deepEqual(await svc.reserveStaff(a.token,reservation),recovered);
  intent=await intent.ref.get();
  assert.equal(intent.data().fence,2);assert.equal(intent.data().email,undefined);
  const identity=(await doc('authIdentities',intent.data().authIdentityId).get()).data();
  assert.equal(identity.status,'disabled');assert.equal(identity.providerSubject,pendingUser.uid);
  assert.equal((await doc('organisationMemberships',intent.data().organisationMembershipId).get()).data().status,'inactive');
  assert.equal((await doc('tenantMemberships',intent.data().tenantMembershipId).get()).data().status,'inactive');
  assert.equal((await doc('outboxEvents',intent.data().outboxEventId).get()).data().status,'completed');
  assert.equal((await db.collection('auditLogs').where('entityReference','==',reserved.personId).get()).size,2);
  await assert.rejects(()=>svc.detail(a.token,{personId:reserved.personId}),/unavailable/);
  const conflict={...reservation,requestId:randomUUID(),email:'sample-canonical-target@example.invalid'};
  const conflictRecord=await svc.reserveStaff(a.token,conflict);
  await assert.rejects(()=>svc.recoverStaff(a.token,{requestId:conflict.requestId}),/unavailable/);
  assert.equal((await auth.getUser(b.uid)).disabled,false);
  assert.equal((await doc('people',conflictRecord.personId).get()).exists,false);
  // Stale lease holder cannot commit after a second worker completes the same intent.
  const racing={...reservation,requestId:randomUUID(),email:'sample-canonical-race@example.invalid'};
  const racingRecord=await svc.reserveStaff(a.token,racing);
  let reached,release;
  const reachedProvider=new Promise(ok=>{reached=ok;}),resume=new Promise(ok=>{release=ok;});
  const stale=createCanonicalStaffService({...env,afterProviderCreated:async()=>{reached();await resume;}});
  const staleResult=stale.recoverStaff(a.token,{requestId:racing.requestId}).then(()=>false,()=>true);
  try{
   await Promise.race([reachedProvider,staleResult.then(()=>{throw Error('stale worker failed before provider hook');})]);
   const row=(await db.collection(reviewCollections.provisioning).where('personId','==',racingRecord.personId).get()).docs[0];
   await row.ref.update({leaseUntil:Date.now()-1});
   assert.equal((await svc.recoverStaff(a.token,{requestId:racing.requestId})).state,'completed');
  }finally{release();}
  assert.equal(await staleResult,true);
  assert.equal((await db.collection('auditLogs').where('entityReference','==',racingRecord.personId).get()).size,2);
  assert.equal((await auth.getUserByEmail(racing.email)).disabled,true);
  // P05.9 canonical synthetic proof never enables provider or memberships.
  const mail=[];let uncertainDelivery=true;
  const lifecycle=createCanonicalStaffService({...env,deliverInvitation:async message=>{mail.push(message);if(uncertainDelivery){uncertainDelivery=false;throw Error('synthetic delivery failure');}}});
  const personId=reserved.personId;
  assert.equal((await lifecycle.lifecycleStatus(a.token,{personId})).state,'provisioned-disabled');
  await assert.rejects(()=>lifecycle.lifecycleStatus(c.token,{personId}),/unavailable/);
  await assert.rejects(()=>lifecycle.issueCanonicalInvitation(b.token,{personId,expectedRevision:1}),/unavailable/);
  await assert.rejects(()=>svc.issueCanonicalInvitation(a.token,{personId,expectedRevision:1}),/unavailable/);
  const first=await lifecycle.issueCanonicalInvitation(a.token,{personId,expectedRevision:1});
  assert.equal(first.deliveryState,'uncertain');assert.equal(first.revision,2);
  assert.doesNotMatch(JSON.stringify(first),/secret|example\\.invalid|providerSubject/);
  assert.equal(mail[0].email,reservation.email);
  await assert.rejects(()=>lifecycle.reviewLifecycle(a.token,{personId,expectedRevision:2,action:'review-activation'}),/unavailable/);
  await assert.rejects(()=>lifecycle.proveCanonicalInvitation({personId,secret:'0'.repeat(64)}),/unavailable/);
  await doc(reviewCollections.lifecycle,personId).update({expiresAt:Date.now()-1});
  await assert.rejects(()=>lifecycle.proveCanonicalInvitation({personId,secret:mail[0].secret}),/unavailable/);
  const second=await lifecycle.issueCanonicalInvitation(a.token,{personId,expectedRevision:2});
  assert.equal(second.deliveryState,'adapter-accepted');assert.equal(second.revision,3);
  await assert.rejects(()=>lifecycle.proveCanonicalInvitation({personId,secret:mail[0].secret}),/unavailable/);
  const proof=await lifecycle.proveCanonicalInvitation({personId,secret:mail[1].secret});
  assert.equal(proof.state,'proof-recorded');assert.equal(proof.revision,4);
  await assert.rejects(()=>lifecycle.proveCanonicalInvitation({personId,secret:mail[1].secret}),/unavailable/);
  assert.equal((await doc(reviewCollections.lifecycle,personId).get()).data().secretDigest,undefined);
  const held=await lifecycle.reviewLifecycle(a.token,{personId,expectedRevision:4,action:'review-activation'});
  assert.equal(held.state,'activation-held');assert.equal(held.loginEnabled,false);assert.equal(held.revision,5);
  const stillDisabled=await auth.getUser(pendingUser.uid);
  assert.equal(stillDisabled.disabled,true);assert.equal(stillDisabled.emailVerified,false);
  assert.equal((await doc('organisationMemberships',intent.data().organisationMembershipId).get()).data().status,'inactive');
  assert.equal((await doc('tenantMemberships',intent.data().tenantMembershipId).get()).data().status,'inactive');
  await assert.rejects(()=>lifecycle.reviewLifecycle(a.token,{personId,expectedRevision:4,action:'cancel-invitation'}),/unavailable/);
  const cancelled=await lifecycle.reviewLifecycle(a.token,{personId,expectedRevision:5,action:'cancel-invitation'});
  assert.equal(cancelled.state,'cancelled');assert.equal(cancelled.revision,6);
  const replacement=await lifecycle.issueCanonicalInvitation(a.token,{personId,expectedRevision:6});
  assert.equal(replacement.revision,7);
  const notifications=await db.collection('notificationIntents').where('recipientPersonId','==',personId).get();
  assert.deepEqual(notifications.docs.map(d=>d.data().status).sort(),['adapter-accepted','cancelled','superseded']);
  assert.doesNotMatch(JSON.stringify(notifications.docs.map(d=>d.data())),/secretDigest|providerSubject|example\\.invalid/);
  await doc(reviewCollections.grant,reviewGrantKey(a.uid)).update({status:'inactive',revision:2});
  await assert.rejects(()=>lifecycle.proveCanonicalInvitation({personId,secret:mail[2].secret}),/unavailable/);
  await assert.rejects(()=>svc.rename(a.token,request),/unavailable/);
  await assert.rejects(()=>svc.detail(a.token,{personId:b.personId}),/unavailable/);
  // A client token has no direct access to candidate storage.
  const direct=await fetch('http://127.0.0.1:8080/v1/projects/'+projectId+'/databases/(default)/documents/people/'+b.personId,{headers:{Authorization:'Bearer '+a.token}});
  assert.equal(direct.status,403);
 }finally{await env.close();}
});
