import test from 'node:test';import assert from 'node:assert/strict';import {randomUUID} from 'node:crypto';
import {openStaffEmulator,createStaffService,collections} from './staff-service.mjs';
import {createPortalServer} from './portal-server.mjs';
const base='http://127.0.0.1:4177',scope={tenant:'tenant-portaltest',organisation:'org-portaltest'};
test('dedicated /surya/ HTTP portal connects to actual emulator and denies unauthorised operations',async()=>{
 const env=openStaffEmulator(),{auth,db}=env,service=createStaffService(env),server=createPortalServer(service);
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(4177,'127.0.0.1',resolve);});
 try{
  const email='sample-portal-admin@example.invalid',password=randomUUID(),u=await auth.createUser({email,password,emailVerified:true});
  await db.collection(collections.admins).doc(u.uid).create({...scope,active:true,revision:1,permission:'staff-administration'});
  await db.collection(collections.campuses).doc('campus-portaltest').create({...scope,active:true});
  const page=await fetch(base+'/surya/');assert.equal(page.status,200);assert.match(page.headers.get('x-robots-tag'),/noindex/);assert.match(await page.text(),/Administration workspace/);assert.equal((await fetch(base+'/admin/')).status,404);assert.equal((await fetch(base+'/surya/portal.js')).status,200);assert.equal((await fetch(base+'/surya/portal.css')).status,200);
  const post=(path,input,token,origin=base)=>fetch(base+'/surya/api/'+path,{method:'POST',headers:{origin,'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},body:JSON.stringify(input)});
  assert.equal((await post('list',{limit:25,after:null})).status,403);
  assert.equal((await post('accept',{email:'sample-unavailable@example.invalid',mailboxKey:'fictional-not-configured',password:'fictional-password'})).status,403);
  assert.equal((await post('invitation-status',{personId:'person-unknown'})).status,403);
  assert.equal((await post('login',{email,password},null,'https://example.test')).status,403);
  assert.equal((await post('login',{email,password:'incorrect-password'})).status,403);
  const login=await post('login',{email,password});assert.equal(login.status,200);const {token}=await login.json();
  const create={version:1,key:'request-portal-create',action:'create',displayName:'Sample Staff Portal',email:'sample-portal-staff@example.invalid'};
  const response=await post('command',create,token);assert.equal(response.status,200);const r=await response.json();assert.equal(r.provisioning,'disabled');
  assert.deepEqual(await (await post('command',create,token)).json(),r);
  const list=await (await post('list',{limit:25,after:null},token)).json();assert.equal(list.people.length,1);
  const map=await post('command',{version:1,key:'request-portal-map',action:'map',personId:r.personId,expectedRevision:r.revision,role:'branch-counsellor',funnel:'physical',campus:'campus-portaltest'},token);assert.equal(map.status,200);
  const detail=await (await post('detail',{personId:r.personId},token)).json();assert.equal(detail.mappings.length,1);assert.equal(detail.loginStatus,'disabled');
  assert.deepEqual(await (await post('delegation-state',{personId:r.personId},token)).json(),{available:false,productionAuthorized:false});
  assert.equal((await post('invitation-status',{personId:r.personId},token)).status,403);
  assert.equal((await post('invitation-issue',{personId:r.personId,expectedRevision:r.revision},token)).status,403);
  assert.equal((await post('invitation-revoke',{personId:r.personId,expectedRevision:r.revision,inviteId:'invite-unknown'},token)).status,403);
  const delegation={version:1,key:'request-portal-grant',action:'grant',personId:r.personId,expectedRevision:0};
  assert.equal((await post('delegate',delegation,token)).status,403);
  assert.equal((await post('audit',{personId:r.personId,limit:1,after:null},token)).status,403);
  assert.equal((await post('delegation-state',{personId:r.personId})).status,403);
  assert.equal((await post('delegate',delegation,token,'https://example.test')).status,403);
  await db.collection(collections.admins).doc(u.uid).update({active:false,revision:2});
  assert.equal((await post('list',{limit:25,after:null},token)).status,403);
 }finally{await new Promise(resolve=>server.close(resolve));await env.close();}
});
