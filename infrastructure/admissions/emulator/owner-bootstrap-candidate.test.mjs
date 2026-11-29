import test from 'node:test';import assert from 'node:assert/strict';import {randomUUID} from 'node:crypto';
import {openStaffEmulator} from './staff-service.mjs';
import {installCandidate} from './owner-bootstrap-candidate.mjs';
import {collections,markerId} from '../production/owner-bootstrap-plan.mjs';
test('concrete candidate first install atomic, duplicate safe, protected from replacement and broken links',async()=>{
 const env=openStaffEmulator(),{auth,db}=env;
 async function login(email){const password=randomUUID(),u=await auth.createUser({email,password,emailVerified:true});const r=await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password,returnSecureToken:true})});assert.equal(r.status,200);return {uid:u.uid,token:(await r.json()).idToken};}
 try{
  const owner=await login('sample-owner-binding@example.invalid'),other=await login('sample-other-binding@example.invalid');
  const args={...env,token:owner.token,trustedUid:owner.uid,displayName:'Sample Owner'};
  await assert.rejects(()=>installCandidate({...args,token:other.token}),/Trusted/);
  const conflict=db.collection(collections.PER).doc('conflict');await conflict.create({status:'active'});
  await assert.rejects(()=>installCandidate(args),/Existing records/);
  assert.equal((await db.collection(collections.CFG).get()).size,0);await conflict.delete();
  const result=await installCandidate(args);assert.equal(result.writeCount,9);
  const replay=await installCandidate(args);assert.equal(replay.writeCount,0);
  for(const name of Object.values(collections))assert.equal((await db.collection(name).get()).size,1);
  await assert.rejects(()=>installCandidate({...args,token:other.token,trustedUid:other.uid}),/Owner identity conflict/);
  const v=(await db.collection(collections.CFG).doc(markerId).get()).data().value;
  assert.notEqual(v.personId,owner.uid);
  await db.collection(collections.ownerGrant).doc(v.grantId).update({status:'inactive'});
  await assert.rejects(()=>installCandidate(args),/linkage conflict/);
 }finally{await env.close();}
});
