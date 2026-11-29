// Wire-level verification of the production REST protocol against an isolated, fresh demo emulator.
import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {openStaffEmulator,assertEmulatorEnvironment,projectId} from './staff-service.mjs';
import {runBootstrap,requiredPermissions,buildCreateWrites} from '../production/owner-bootstrap-operator.mjs';
import {buildOwnerRecords,collections,markerId} from '../production/owner-bootstrap-plan.mjs';
const prod='tiny-steps-admissions',prefix='https://firestore.googleapis.com/v1/projects/'+prod+'/databases/(default)/',local='http://127.0.0.1:8080/v1/projects/'+projectId+'/databases/(default)/';
const binding=JSON.parse(readFileSync(new URL('../production/owner-bootstrap-binding.proposed.json',import.meta.url),'utf8'));
const release=JSON.parse(readFileSync(new URL('../production/owner-bootstrap-release.json',import.meta.url),'utf8'));
const approvedBinding={...binding,status:'APPROVED_ADMISSIONS_BINDING',productionAuthorized:true,approval:{ownerScope:true,registryStorageBinding:true,productionWrite:true}};
const approvedRelease={...release,status:'APPROVED_BOOTSTRAP_ONLY',productionAuthorized:true,approval:{ownerScope:true,registryStorageBinding:true,iamAndExclusiveWriter:true,releaseApproval:true}};
test('real Firestore REST: atomic create-only commit, no duplicate or partial writes, readback and replay',async()=>{
 assertEmulatorEnvironment();
 const env=openStaffEmulator(),{auth,db}=env;
 try{
  assert.equal((await db.listCollections()).length,0,'Fresh isolated emulator required');
  const email='sample-owner-wire@example.invalid',password=randomUUID();
  const user=await auth.createUser({email,password,emailVerified:true});
  const signed=await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password,returnSecureToken:true})});
  assert.equal(signed.status,200);const token=(await signed.json()).idToken;
  const verified=await auth.verifyIdToken(token,true);assert.equal(verified.uid,user.uid);assert.equal(verified.email_verified,true);
  const calls=[];
  async function request(url,body,opt={}){
   assertEmulatorEnvironment();calls.push(url);
   // IAM cannot be emulated; this one response is an explicit fixture.
   if(url==='https://cloudresourcemanager.googleapis.com/v1/projects/'+prod+':testIamPermissions')return {permissions:requiredPermissions};
   assert.ok(url.startsWith(prefix),'Reject every non-Firestore destination');
   let payload=body;
   if(url.endsWith(':commit'))payload={...body,writes:body.writes.map(w=>({...w,update:{...w.update,name:w.update.name.replace('projects/'+prod+'/','projects/'+projectId+'/')}}))};
   const response=await fetch(local+url.slice(prefix.length),{method:body?'POST':'GET',headers:{Authorization:'Bearer owner',...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(payload)}:{}),redirect:'error'});
   if(opt.allow404&&response.status===404)return null;
   const out=await response.json();
   if(!response.ok)throw Error('Emulator HTTP '+response.status+' '+(out.error?.status??''));
   if(typeof out.name==='string')out.name=out.name.replace('projects/'+projectId+'/','projects/'+prod+'/');
   return out;
  }
  const input={request,uid:user.uid,displayName:'Sample Owner',binding:approvedBinding,release:approvedRelease,preflight:async()=>({projectActive:true,billingEnabled:true,owner:{uidMatches:true,emailMatches:true,enabled:true,emailVerified:true,signInObserved:true},rules:{matchesRepositoryDenyAll:true}})};
  assert.equal((await runBootstrap(input)).writeCount,0);assert.equal((await db.listCollections()).length,0);
  const result=await runBootstrap({...input,apply:true});assert.equal(result.writeCount,9);
  assert.equal((await db.listCollections()).length,9);
  for(const name of Object.values(collections))assert.equal((await db.collection(name).get()).size,1);
  assert.equal((await runBootstrap({...input,apply:true})).state,'already-established');
  assert.equal(calls.filter(x=>x.endsWith(':commit')).length,1);
  const conflict=buildCreateWrites(buildOwnerRecords({uid:user.uid,displayName:'Sample Duplicate',at:new Date()}));
  await assert.rejects(()=>request(prefix+'documents:commit',{writes:conflict}),/Emulator HTTP/);
  for(const name of Object.values(collections))assert.equal((await db.collection(name).get()).size,1);
  const marker=(await db.collection(collections.CFG).doc(markerId).get()).data();
  assert.notEqual(marker.value.personId,user.uid);
  await db.collection(collections.ownerGrant).doc(marker.value.grantId).update({status:'inactive'});
  await assert.rejects(()=>runBootstrap(input),/linkage conflict/);
 }finally{await env.close();}
});
