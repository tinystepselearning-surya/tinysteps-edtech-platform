import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {projectId,collections,assertEmulatorEnvironment,openStaffEmulator,createStaffService} from './staff-service.mjs';
const scope={tenant:'tenant-a',organisation:'org-a'},foreign={tenant:'tenant-b',organisation:'org-b'};
async function signIn(auth,email,password){
 const resp=await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password,returnSecureToken:true})});
 assert.equal(resp.status,200);return (await resp.json()).idToken;
}
test('live target and non-loopback hosts denied',()=>{assert.throws(()=>assertEmulatorEnvironment({FIREBASE_AUTH_EMULATOR_HOST:'127.0.0.1:9099',FIRESTORE_EMULATOR_HOST:'127.0.0.1:8080',GCLOUD_PROJECT:'tiny-steps-admissions'}));assert.throws(()=>assertEmulatorEnvironment({}));});
test('actual Auth/Firestore emulator provisioning, CRUD, recovery and scope denial',async()=>{
 const env=openStaffEmulator();const {auth,db}=env;
 const doc=(k,id)=>db.collection(collections[k]).doc(id);
 let n=0;const cmd=(action,fields={})=>({version:1,key:'request-'+(++n),action,...fields});
 const target=r=>({personId:r.personId,expectedRevision:r.revision});
 const makeAdmin=async(s,withGrant=true)=>{
  const email='sample-admin-'+randomUUID()+'@example.invalid',password=randomUUID();
  const u=await auth.createUser({email,password,emailVerified:true});
  if(withGrant)await doc('admins',u.uid).create({...s,active:true,revision:1,permission:'staff-administration'});
  return {uid:u.uid,token:await signIn(auth,email,password)};
 };
 try{
  const a=await makeAdmin(scope),b=await makeAdmin(foreign),no=await makeAdmin(scope,false);
  await doc('campuses','campus-a').create({...scope,active:true});
  await doc('campuses','campus-b').create({...foreign,active:true});
  let crash=true;
  const interrupted=createStaffService({...env,afterProviderCreated:async()=>{if(crash){crash=false;throw Error('simulated crash after Auth create');}}});
  const svc=createStaffService(env);
  const create=cmd('create',{displayName:'Sample Staff Alpha',email:'sample-staff-alpha@example.invalid'});
  await assert.rejects(()=>svc.execute(no.token,create));
  await assert.rejects(()=>svc.execute('',create));
  await assert.rejects(()=>interrupted.execute(a.token,create),/simulated crash/);
  const user=await auth.getUserByEmail(create.email);assert.equal(user.disabled,true);
  const pending=(await svc.list(a.token)).people;assert.equal(pending.length,1);
  assert.equal((await svc.detail(a.token,pending[0].personId)).loginStatus,'pending');
  const r=await svc.execute(a.token,create);assert.equal(r.provisioning,'disabled');assert.equal(r.personId,pending[0].personId);
  assert.deepEqual(await svc.execute(a.token,create),r);
  assert.equal((await auth.getUserByEmail(create.email)).uid,user.uid);
  assert.equal((await svc.detail(a.token,r.personId)).loginStatus,'disabled');
  assert.equal((await doc('intents',r.personId).get()).data().email,undefined);
  assert.equal((await svc.list(b.token)).people.length,0);
  await assert.rejects(()=>svc.detail(b.token,r.personId));
  await assert.rejects(()=>svc.execute(a.token,{...create,displayName:'Sample Staff Beta'}));
  await assert.rejects(()=>svc.execute(a.token,cmd('map',{...target(r),role:'branch-manager',funnel:'physical',campus:'campus-b'})));
  await assert.rejects(()=>svc.execute(a.token,cmd('map',{...target(r),role:'platform-admin',funnel:'physical',campus:null})));
  await assert.rejects(()=>svc.execute(a.token,cmd('create',{displayName:'Real Person',email:'real@example.com'})));
  const edited=await svc.execute(a.token,cmd('rename',{...target(r),displayName:'Sample Staff Beta'}));
  await assert.rejects(()=>svc.execute(a.token,cmd('rename',{...target(r),displayName:'Sample Staff Gamma'})));
  const mapped=await svc.execute(a.token,cmd('map',{...target(edited),role:'branch-manager',funnel:'physical',campus:'campus-a'}));
  const mapped2=await svc.execute(a.token,cmd('map',{...target(mapped),role:'central-admissions',funnel:'physical',campus:null}));
  let d=await svc.detail(a.token,r.personId);assert.equal(d.mappings.length,2);
  const removed=await svc.execute(a.token,cmd('unmap',{...target(mapped2),assignmentId:d.mappings[0].assignmentId}));
  const suspended=await svc.execute(a.token,cmd('suspend',target(removed)));
  assert.equal((await svc.detail(a.token,r.personId)).status,'suspended');
  const restored=await svc.execute(a.token,cmd('restore',target(suspended)));
  assert.equal((await svc.detail(a.token,r.personId)).loginStatus,'disabled');
  const archived=await svc.execute(a.token,cmd('archive',target(restored)));
  d=await svc.detail(a.token,r.personId);assert.equal(d.status,'archived');assert.equal(d.membershipStatus,'inactive');assert.equal(d.loginStatus,'archived');assert.ok(d.mappings.every(x=>x.effectiveEndAt!==null));
  assert.equal((await auth.getUser(user.uid)).disabled,true);
  assert.doesNotMatch(JSON.stringify(d),/example\.invalid|providerSubject|staff-[0-9a-f]{8}/);
  await assert.rejects(()=>svc.execute(a.token,cmd('restore',target(archived))));
  await assert.rejects(()=>svc.execute(a.token,cmd('delete',target(archived))));
  await doc('admins',a.uid).update({active:false,revision:2});
  await assert.rejects(()=>svc.execute(a.token,create));
  await assert.rejects(()=>svc.list(a.token));
  const audit=await db.collection(collections.audit).where('organisation','==',scope.organisation).get();assert.ok(audit.docs.every(d=>d.data().tenant===scope.tenant));assert.equal(audit.size,11);assert.doesNotMatch(JSON.stringify(audit.docs.map(x=>x.data())),/example\.invalid/);
 }finally{await env.close();}
});

test('verified staff activation, deny-first revocation and raw Firestore rule isolation',async()=>{
 const env=openStaffEmulator(),{auth,db}=env;
 const doc=(k,id)=>db.collection(collections[k]).doc(id);
 const s={tenant:'tenant-lifecycle',organisation:'org-lifecycle'};
 let n=0;const cmd=(action,fields={})=>({version:1,key:'request-life-'+(++n),action,...fields});
 const target=r=>({personId:r.personId,expectedRevision:r.revision});
 const waitFresh=()=>new Promise(resolve=>setTimeout(resolve,1150));
 async function login(email,password){return signIn(auth,email,password);}
 async function denied(path,method,token,body){
  const response=await fetch('http://127.0.0.1:8080/v1/projects/'+projectId+'/databases/(default)/documents'+path,{method,headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
  assert.equal(response.status,403,method+' '+path+' direct access must be denied');
 }
 try{
  const email='sample-admin-life@example.invalid',password=randomUUID(),admin=await auth.createUser({email,password,emailVerified:true});
  await doc('admins',admin.uid).create({...s,active:true,revision:1,permission:'staff-administration'});
  await doc('campuses','campus-life').create({...s,active:true});
  const token=await login(email,password),svc=createStaffService(env);
  const staffEmail='sample-staff-life@example.invalid',staffPassword=randomUUID();
  let r=await svc.execute(token,cmd('create',{displayName:'Sample Staff Life',email:staffEmail}));
  const provider=await auth.getUserByEmail(staffEmail);
  await assert.rejects(()=>svc.execute(token,cmd('activate',target(r))),/Verified disabled/);
  // Test fixture simulates completed verification and password setup. Not an invitation flow.
  await auth.updateUser(provider.uid,{password:staffPassword,emailVerified:true});
  await assert.rejects(()=>svc.execute(token,cmd('activate',target(r))),/mapping required/);
  r=await svc.execute(token,cmd('map',{...target(r),role:'branch-counsellor',funnel:'physical',campus:'campus-life'}));
  let crashEnable=true;
  const interruptEnable=createStaffService({...env,afterLifecycleProvider:async action=>{if(action==='activate'&&crashEnable){crashEnable=false;throw Error('activation interruption');}}});
  const activation=cmd('activate',target(r));
  await assert.rejects(()=>interruptEnable.execute(token,activation),/activation interruption/);
  assert.equal((await auth.getUser(provider.uid)).disabled,false);
  assert.equal((await svc.detail(token,r.personId)).loginStatus,'activation-pending');
  const pendingToken=await login(staffEmail,staffPassword);
  await assert.rejects(()=>svc.myAccess(pendingToken));
  await assert.rejects(()=>svc.execute(token,cmd('rename',{personId:r.personId,expectedRevision:r.revision+1,displayName:'Sample Staff Other'})));
  r=await svc.execute(token,activation);assert.equal(r.provisioning,'enabled');
  assert.deepEqual(await svc.execute(token,activation),r);
  await waitFresh();
  const staffToken=await login(staffEmail,staffPassword);
  assert.deepEqual(await svc.myAccess(staffToken),{mappings:[{role:'branch-counsellor',funnel:'physical',campus:'campus-life'}],productionAuthorized:false});
  await assert.rejects(()=>svc.list(staffToken));
  await assert.rejects(()=>svc.execute(staffToken,cmd('create',{displayName:'Sample Staff Other',email:'sample-staff-other@example.invalid'})));
  const path='/'+collections.people+'/'+r.personId;
  for(const credential of [null,token,staffToken]){
   await denied(path,'GET',credential);
   await denied('/'+collections.people,'GET',credential);
   await denied(path,'PATCH',credential,{fields:{displayName:{stringValue:'Sample Staff Tamper'}}});
   await denied('/'+collections.admins+'/'+admin.uid,'DELETE',credential);
   await denied('/'+collections.people,'POST',credential,{fields:{displayName:{stringValue:'Sample Staff Tamper'}}});
  }
  assert.equal((await svc.detail(token,r.personId)).displayName,'Sample Staff Life');
  await doc('campuses','campus-life').update({active:false});
  await assert.rejects(()=>svc.myAccess(staffToken));
  await doc('campuses','campus-life').update({active:true});
  let crashDisable=true;
  const interruptDisable=createStaffService({...env,afterLifecycleProvider:async action=>{if(action==='suspend'&&crashDisable){crashDisable=false;throw Error('disable interruption');}}});
  const suspend=cmd('suspend',target(r));
  await assert.rejects(()=>interruptDisable.execute(token,suspend),/disable interruption/);
  assert.equal((await svc.detail(token,r.personId)).loginStatus,'disable-pending');
  assert.equal((await auth.getUser(provider.uid)).disabled,true);
  await assert.rejects(()=>svc.myAccess(staffToken));
  r=await svc.execute(token,suspend);assert.equal(r.provisioning,'disabled');
  r=await svc.execute(token,cmd('restore',target(r)));
  assert.equal((await svc.detail(token,r.personId)).loginStatus,'disabled');
  assert.equal((await auth.getUser(provider.uid)).disabled,true);
  await assert.rejects(()=>svc.myAccess(staffToken));
  r=await svc.execute(token,cmd('activate',target(r)));await waitFresh();
  const freshToken=await login(staffEmail,staffPassword);
  assert.equal((await svc.myAccess(freshToken)).mappings.length,1);
  await assert.rejects(()=>svc.myAccess(staffToken));
  // Completed older activation replay is read-only; it must not re-enable anything.
  const archive=cmd('archive',target(r));r=await svc.execute(token,archive);
  assert.equal(r.provisioning,'archived');assert.equal((await auth.getUser(provider.uid)).disabled,true);
  await assert.rejects(()=>svc.myAccess(freshToken));
  await svc.execute(token,activation);assert.equal((await auth.getUser(provider.uid)).disabled,true);
  const final=await svc.detail(token,r.personId);assert.equal(final.membershipStatus,'inactive');assert.ok(final.mappings.every(x=>x.effectiveEndAt!==null));
 }finally{await env.close();}
});

test('one-time owner bootstrap, scoped delegation, protected accounts and paginated directory',async()=>{
 const env=openStaffEmulator(),{auth,db}=env,scope={tenant:'tenant-owner',organisation:'org-owner'};
 const doc=(k,id)=>db.collection(collections[k]).doc(id);
 let seq=0;const cmd=(action,fields={})=>({version:1,key:'request-owner-'+(++seq),action,...fields});
 const target=r=>({personId:r.personId,expectedRevision:r.revision});
 async function verifiedUser(email){const password=randomUUID(),user=await auth.createUser({email,password,emailVerified:true});return {uid:user.uid,token:await signIn(auth,email,password)};}
 try{
  const owner=await verifiedUser('sample-owner@example.invalid'),stranger=await verifiedUser('sample-stranger@example.invalid');
  const svc=createStaffService({...env,bootstrapPolicy:{uid:owner.uid,...scope}});
  await assert.rejects(()=>svc.bootstrapOwner(stranger.token));await assert.rejects(()=>svc.list(owner.token));
  assert.equal((await svc.bootstrapOwner(owner.token)).state,'owner-established');await svc.bootstrapOwner(owner.token);
  const ownerRows=(await svc.list(owner.token)).people;assert.equal(ownerRows.length,1);const ownerPerson=ownerRows[0];assert.notEqual(ownerPerson.personId,owner.uid);
  const linked=(await doc('identities',ownerPerson.personId).get()).data();assert.equal(linked.providerSubject,owner.uid);assert.equal((await doc('members',ownerPerson.personId).get()).data().status,'active');
  await assert.rejects(()=>svc.execute(owner.token,cmd('archive',target(ownerPerson))),/Owner identity is protected/);
  await assert.rejects(()=>svc.delegate(owner.token,cmd('grant',{personId:ownerPerson.personId,expectedRevision:1})),/Delegation target unavailable/);
  const wrong=createStaffService({...env,bootstrapPolicy:{uid:stranger.uid,...scope}});
  await assert.rejects(()=>wrong.bootstrapOwner(stranger.token),/consumed/);
  await doc('campuses','campus-owner').create({...scope,active:true});
  async function staff(n){
   const email='sample-delegate-'+n.toLowerCase()+'@example.invalid',password=randomUUID();
   let r=await svc.execute(owner.token,cmd('create',{displayName:'Sample Staff '+n,email}));
   const u=await auth.getUserByEmail(email);await auth.updateUser(u.uid,{password,emailVerified:true});
   r=await svc.execute(owner.token,cmd('map',{...target(r),role:'central-admissions',funnel:'physical',campus:null}));
   r=await svc.execute(owner.token,cmd('activate',target(r)));
   return {r,email,password,uid:u.uid};
  }
  const a=await staff('Alpha'),b=await staff('Beta');
  await new Promise(r=>setTimeout(r,1150));
  const at=await signIn(auth,a.email,a.password),bt=await signIn(auth,b.email,b.password);
  assert.deepEqual(await svc.delegationState(owner.token,ownerPerson.personId),{available:false,productionAuthorized:false});
  assert.deepEqual(await svc.delegationState(owner.token,a.r.personId),{available:true,revision:0,active:false,current:false,canGrant:true,canRevoke:false,productionAuthorized:false});
  await assert.rejects(()=>svc.delegationState(stranger.token,a.r.personId));
  await assert.rejects(()=>svc.auditHistory(stranger.token,{personId:a.r.personId,limit:1,after:null}));
  await assert.rejects(()=>svc.auditHistory(owner.token,{personId:a.r.personId,limit:26,after:null}));
  const auditFirst=await svc.auditHistory(owner.token,{personId:a.r.personId,limit:1,after:null});
  assert.equal(auditFirst.events.length,1);assert.ok(auditFirst.nextCursor);
  assert.doesNotMatch(JSON.stringify(auditFirst),/providerSubject|example\\.invalid|actor/);
  const auditSecond=await svc.auditHistory(owner.token,{personId:a.r.personId,limit:1,after:auditFirst.nextCursor});
  assert.equal(auditSecond.events.length,1);assert.notEqual(auditSecond.nextCursor,auditFirst.nextCursor);
  await assert.rejects(()=>svc.auditHistory(owner.token,{personId:b.r.personId,limit:1,after:auditFirst.nextCursor}),/cursor unavailable/);
  const grantA=cmd('grant',{personId:a.r.personId,expectedRevision:0});
  await assert.rejects(()=>svc.delegate(at,grantA));
  const g=await svc.delegate(owner.token,grantA);assert.equal(g.active,true);
  assert.deepEqual(await svc.delegate(owner.token,grantA),g);
  assert.deepEqual(await svc.delegationState(owner.token,a.r.personId),{available:true,revision:1,active:true,current:true,canGrant:false,canRevoke:true,productionAuthorized:false});
  assert.deepEqual(await svc.delegationState(at,b.r.personId),{available:false,productionAuthorized:false});
  await assert.rejects(()=>svc.auditHistory(at,{personId:b.r.personId,limit:1,after:null}),/Owner authority/);
  const history=await svc.auditHistory(owner.token,{personId:a.r.personId,limit:25,after:null});
  assert.ok(history.events.some(e=>e.action==='admin-grant'));assert.equal(history.nextCursor,null);
  assert.equal((await svc.list(at)).people.length,3);
  const page=await svc.list(at,{limit:1,after:null});assert.equal(page.people.length,1);assert.ok(page.nextCursor);
  const next=await svc.list(at,{limit:1,after:page.nextCursor});assert.equal(next.people.length,1);assert.notEqual(next.people[0].personId,page.people[0].personId);assert.ok(next.nextCursor);const last=await svc.list(at,{limit:1,after:next.nextCursor});assert.equal(last.people.length,1);assert.equal(last.nextCursor,null);assert.equal(new Set([page.people[0].personId,next.people[0].personId,last.people[0].personId]).size,3);
  await assert.rejects(()=>svc.list(at,{limit:26,after:null}));await assert.rejects(()=>svc.list(at,{limit:1,after:'person-unknown'}));
  await assert.rejects(()=>svc.delegate(at,cmd('grant',{personId:b.r.personId,expectedRevision:0})));
  await assert.rejects(()=>svc.execute(at,cmd('suspend',target(a.r))),/privileged/);
  const gb=await svc.delegate(owner.token,cmd('grant',{personId:b.r.personId,expectedRevision:0}));assert.equal(gb.revision,1);
  await assert.rejects(()=>svc.execute(at,cmd('suspend',target(b.r))),/privileged/);
  assert.equal((await svc.list(bt)).people.length,3);
  const revoke=cmd('revoke',{personId:a.r.personId,expectedRevision:1});assert.equal((await svc.delegate(owner.token,revoke)).active,false);
  await assert.rejects(()=>svc.list(at));await assert.rejects(()=>svc.delegate(owner.token,cmd('grant',{personId:a.r.personId,expectedRevision:1})),/Stale/);
  assert.equal((await svc.delegate(owner.token,cmd('grant',{personId:a.r.personId,expectedRevision:2}))).revision,3);
  assert.equal((await svc.list(at)).people.length,3);
  let suspended=await svc.execute(owner.token,cmd('suspend',target(a.r)));await assert.rejects(()=>svc.list(at));
  suspended=await svc.execute(owner.token,cmd('restore',target(suspended)));
  await svc.execute(owner.token,cmd('activate',target(suspended)));
  await new Promise(r=>setTimeout(r,1150));const fresh=await signIn(auth,a.email,a.password);
  await assert.rejects(()=>svc.list(fresh),/Delegated administration unavailable/);
  const staleGrant=await svc.delegationState(owner.token,a.r.personId);assert.equal(staleGrant.active,true);assert.equal(staleGrant.current,false);assert.equal(staleGrant.canGrant,false);assert.equal(staleGrant.canRevoke,true);
  // Old grant is tied to the prior activation epoch; explicit revoke and new grant required.
  await svc.delegate(owner.token,cmd('revoke',{personId:a.r.personId,expectedRevision:3}));
  await svc.delegate(owner.token,cmd('grant',{personId:a.r.personId,expectedRevision:4}));assert.equal((await svc.list(fresh)).people.length,3);
  // P05.2: synthetic mailbox; no real email or public redemption endpoint.
  const mailbox=[];let interrupt=true;
  const inviteSvc=createStaffService({...env,deliverInvitation:async message=>mailbox.push(message),afterInvitationProvider:async()=>{if(interrupt){interrupt=false;throw Error('invitation provider interruption');}}});
  const invitedEmail='sample-invited-staff@example.invalid',invitedPassword=randomUUID();
  let invited=await svc.execute(owner.token,cmd('create',{displayName:'Sample Staff Invited',email:invitedEmail}));
  invited=await svc.execute(owner.token,cmd('map',{...target(invited),role:'central-admissions',funnel:'physical',campus:null}));
  const inviteTarget=target(invited);
  await assert.rejects(()=>svc.issueInvitation(owner.token,inviteTarget),/delivery unavailable/);
  await assert.rejects(()=>inviteSvc.issueInvitation(fresh,inviteTarget),/Owner authority/);
  await assert.rejects(()=>inviteSvc.issueInvitation(owner.token,{...inviteTarget,expectedRevision:1}),/target unavailable/);
  const issued=await inviteSvc.issueInvitation(owner.token,inviteTarget);
  assert.equal(issued.state,'issued');assert.equal(issued.productionAuthorized,false);
  assert.equal(mailbox[0].email,invitedEmail);assert.doesNotMatch(JSON.stringify(issued),new RegExp(mailbox[0].secret));
  const old=mailbox[0].secret;
  const stored=await doc('invitations',invited.personId).get();assert.equal(stored.data().secretDigest.length,64);
  assert.notEqual(stored.data().secretDigest,old);assert.doesNotMatch(JSON.stringify(stored.data()),new RegExp(old));
  const redeem=secret=>({personId:invited.personId,secret,password:invitedPassword});
  await assert.rejects(()=>inviteSvc.redeemInvitation(redeem('0'.repeat(64))),/Invitation unavailable/);
  await doc('invitations',invited.personId).update({expiresAt:Date.now()-1});
  await assert.rejects(()=>inviteSvc.redeemInvitation(redeem(old)),/Invitation unavailable/);
  await inviteSvc.issueInvitation(owner.token,inviteTarget);
  const secret=mailbox[1].secret;assert.notEqual(secret,old);
  await assert.rejects(()=>inviteSvc.redeemInvitation(redeem(old)),/Invitation unavailable/);
  await assert.rejects(()=>svc.execute(owner.token,cmd('activate',inviteTarget)),/Activation unavailable/);
  await assert.rejects(()=>inviteSvc.redeemInvitation(redeem(secret)),/invitation provider interruption/);
  const provider=await auth.getUserByEmail(invitedEmail);assert.equal(provider.disabled,true);assert.equal(provider.emailVerified,true);
  assert.equal((await doc('identities',invited.personId).get()).data().invitationState,'redeeming');
  await assert.rejects(()=>svc.execute(owner.token,cmd('activate',inviteTarget)),/Activation unavailable/);
  const complete=await inviteSvc.redeemInvitation(redeem(secret));assert.deepEqual(complete,{personId:invited.personId,state:'completed',loginStatus:'disabled',productionAuthorized:false});
  const finalInvite=(await doc('invitations',invited.personId).get()).data();assert.equal(finalInvite.secretDigest,undefined);assert.equal(finalInvite.emailDigest,undefined);assert.equal(finalInvite.providerSubject,undefined);assert.doesNotMatch(JSON.stringify(finalInvite),new RegExp(invitedPassword));
  await assert.rejects(()=>inviteSvc.redeemInvitation(redeem(secret)),/Invitation unavailable/);
  await assert.rejects(()=>inviteSvc.issueInvitation(owner.token,inviteTarget),/cannot be replaced/);
  invited=await svc.execute(owner.token,cmd('activate',inviteTarget));assert.equal(invited.provisioning,'enabled');
  await new Promise(r=>setTimeout(r,1150));
  const invitedToken=await signIn(auth,invitedEmail,invitedPassword);
  assert.equal((await svc.myAccess(invitedToken)).mappings.length,1);
  await assert.rejects(()=>svc.list(invitedToken));
  const inviteHistory=await svc.auditHistory(owner.token,{personId:invited.personId,limit:25,after:null});
  assert.ok(inviteHistory.events.some(e=>e.action==='invitation-completed'));
  assert.doesNotMatch(JSON.stringify(inviteHistory),/secretDigest|password|example\\.invalid/);
  await doc('members',ownerPerson.personId).update({status:'inactive'});await assert.rejects(()=>svc.list(owner.token),/Owner identity unavailable/);await assert.rejects(()=>svc.bootstrapOwner(owner.token),/Owner identity unavailable/);
 }finally{await env.close();}
});
