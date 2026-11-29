import test from 'node:test';import assert from 'node:assert/strict';
import {runBootstrap,requireApplyApproval,requiredPermissions,encode,decode} from '../infrastructure/admissions/production/owner-bootstrap-operator.mjs';
import {readFileSync} from 'node:fs';
const binding=JSON.parse(readFileSync(new URL('../infrastructure/admissions/production/owner-bootstrap-binding.proposed.json',import.meta.url),'utf8')),release=JSON.parse(readFileSync(new URL('../infrastructure/admissions/production/owner-bootstrap-release.json',import.meta.url),'utf8'));
const approvedBinding={...binding,status:'APPROVED_ADMISSIONS_BINDING',productionAuthorized:true,approval:{ownerScope:true,registryStorageBinding:true,productionWrite:true}},approvedRelease={...release,status:'APPROVED_BOOTSTRAP_ONLY',productionAuthorized:true,approval:{ownerScope:true,registryStorageBinding:true,iamAndExclusiveWriter:true,releaseApproval:true}};
function fixture({nonempty=false,missing=false,uncertain=false,verified=true}={}){
 const docs=new Map(),calls=[],root='projects/tiny-steps-admissions/databases/(default)/documents/';
 const request=async(url,body,opt={})=>{calls.push(url);
  if(url.endsWith(':listCollectionIds'))return {collectionIds:nonempty?['existing']:[]};
  if(url.endsWith(':testIamPermissions'))return {permissions:missing?[]:requiredPermissions};
  if(url.endsWith(':commit')){assert.equal(body.writes.length,9);assert.ok(body.writes.every(w=>w.currentDocument.exists===false&&w.update.name.startsWith(root)&&!docs.has(w.update.name)));for(const w of body.writes)docs.set(w.update.name,w.update);if(uncertain)throw Error('network');return {writeResults:body.writes.map(()=>({}))};}
  const key=url.split('/v1/')[1];if(!docs.has(key)&&opt.allow404)return null;assert.ok(docs.has(key));return docs.get(key);
 };
 return {docs,calls,input:{request,uid:'sample-owner',displayName:'Sample Owner',binding:approvedBinding,release:approvedRelease,preflight:async()=>({projectActive:true,billingEnabled:true,owner:{uidMatches:true,emailMatches:true,enabled:true,emailVerified:verified,signInObserved:true},rules:{matchesRepositoryDenyAll:true}})}};
}
test('approved narrow exception is explicit; held, altered and one-sided release denied before network',async()=>{
 assert.doesNotThrow(()=>requireApplyApproval(binding,release));
 assert.equal(binding.approval.registryStorageBinding,false);assert.equal(release.approval.iamAndExclusiveWriter,false);
 const f=fixture(),held={...release,status:'HOLD',productionAuthorized:false};
 await assert.rejects(()=>runBootstrap({...f.input,apply:true,binding,release:held}),/not approved/);assert.equal(f.calls.length,0);
 assert.throws(()=>requireApplyApproval({...binding,localBootstrapException:null},release),/not approved/);
 assert.throws(()=>requireApplyApproval(binding,{...release,localBootstrapException:{...release.localBootstrapException,scope:'other'}}),/not approved/);
});
test('preview never writes and reports missing operator permissions',async()=>{const f=fixture({missing:true});const r=await runBootstrap(f.input);assert.equal(r.writeCount,0);assert.equal(r.proposedWriteCount,9);assert.deepEqual(r.missingPermissions,requiredPermissions);assert.equal(f.docs.size,0);});
test('approved test fixture atomic create-only commit, linked readback and replay',async()=>{const f=fixture();assert.equal((await runBootstrap({...f.input,apply:true})).writeCount,9);assert.equal(f.docs.size,9);assert.equal((await runBootstrap({...f.input,apply:true})).writeCount,0);assert.equal(f.calls.filter(x=>x.endsWith(':commit')).length,1);await assert.rejects(()=>runBootstrap({...f.input,uid:'other',apply:true}),/authority unavailable/);});
test('conflicts and current preflight failure never commit',async()=>{for(const opts of [{nonempty:true},{missing:true},{verified:false}]){const f=fixture(opts);await assert.rejects(()=>runBootstrap({...f.input,apply:true}));assert.equal(f.calls.filter(x=>x.endsWith(':commit')).length,0);}});
test('ambiguous result reconciles without repeating commit',async()=>{const f=fixture({uncertain:true});await assert.rejects(()=>runBootstrap({...f.input,apply:true}),/outcome uncertain/);assert.equal((await runBootstrap(f.input)).state,'already-established');assert.equal(f.calls.filter(x=>x.endsWith(':commit')).length,1);});
test('Firestore wire value round trip preserves types',()=>{const x={at:new Date('2026-11-29T00:00:00Z'),n:1,active:true,end:null,nested:{id:'a'}};assert.deepEqual(decode(encode(x)),x);});
