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
  const audit=await db.collection(collections.audit).get();assert.equal(audit.size,9);assert.doesNotMatch(JSON.stringify(audit.docs.map(x=>x.data())),/example\.invalid/);
 }finally{await env.close();}
});
