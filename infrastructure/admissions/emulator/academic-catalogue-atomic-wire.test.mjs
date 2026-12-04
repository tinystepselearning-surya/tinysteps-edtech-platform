// Actual loopback Auth and Firestore SDK protocol test, isolated from production.
 // Only temporary TEST copies of the two held manifests are approved. The
 // deployed/source manifests remain HOLD; no production credentials or target.
import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdtemp, mkdir, copyFile, readFile, writeFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {openStaffEmulator,assertEmulatorEnvironment,projectId} from './staff-service.mjs';
import {buildOwnerRecords} from '../production/owner-bootstrap-plan.mjs';
import {previewInitialCatalogueAtomicTransaction,applyInitialCatalogueAtomicTransaction} from '../production/academic-catalogue-atomic-provisioning.mjs';
const prod='tiny-steps-admissions';
const companyId='e675bef8-412f-4f7d-b781-6c763b14bb2d';
const confirm='CREATE INITIAL CATALOGUE ONLY IN tiny-steps-admissions; NO COMPETING WRITES';
const sourceFiles=['academic-catalogue-atomic-provisioning.mjs','academic-catalogue-read-transaction.mjs','academic-catalogue-initial-rehearsal.mjs','academic-catalogue-contract-candidate.mjs','academic-catalogue-foundation-v1.proposed.json','academic-catalogue-provisioning-release.json'];
async function approvedTestCopy(dir,sha256){
 const production=join(dir,'production'),ownerPortal=join(dir,'owner-portal','functions');
 await mkdir(production,{recursive:true});await mkdir(ownerPortal,{recursive:true});
 for(const name of sourceFiles)await copyFile(new URL('../production/'+name,import.meta.url),join(production,name));
 await copyFile(new URL('../owner-portal/functions/owner-session.mjs',import.meta.url),join(ownerPortal,'owner-session.mjs'));
 const specFile=join(production,'academic-catalogue-foundation-v1.proposed.json'),releaseFile=join(production,'academic-catalogue-provisioning-release.json');
 const spec=JSON.parse(await readFile(specFile,'utf8')),release=JSON.parse(await readFile(releaseFile,'utf8'));
 assert.equal(spec.productionAuthorized,false);assert.equal(release.status,'HOLD');
 await writeFile(specFile,JSON.stringify({...spec,productionAuthorized:true,registryAdopted:true}));
 await writeFile(releaseFile,JSON.stringify({...release,status:'APPROVED_INITIAL_CATALOGUE_ONLY',productionAuthorized:true,registryAdopted:true,approvedRegistryCommit:'a'.repeat(40),approval:{partnerStorage:true,stableIdentifiers:true,iamAndExclusiveWriter:true,exactHeadRelease:true,productionWrite:true,atomicPlanSha256:sha256,ownerGrantRevision:1}}));
 return import(pathToFileURL(join(production,'academic-catalogue-atomic-provisioning.mjs')).href);
}
test('actual isolated SDK: initial catalogue atomic create, conflict hold and exact replay',async()=>{
 assertEmulatorEnvironment();
 const env=openStaffEmulator(),{auth,db}=env,dir=await mkdtemp(join(tmpdir(),'admissions-catalogue-emulator-'));
 try{
  assert.equal(db.projectId,projectId);assert.equal(auth.app.options.projectId,projectId);
  assert.equal((await db.listCollections()).length,0,'Fresh isolated emulator required');
  const email='sample-catalogue-owner@example.invalid',password=randomUUID();
  const user=await auth.createUser({email,password,emailVerified:true});
  const signed=await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password,returnSecureToken:true})});
  assert.equal(signed.status,200);
  const {idToken:token}=await signed.json();
  const ids=Object.fromEntries(['tenantId','organisationId','personId','authIdentityId','organisationMembershipId','tenantMembershipId','auditEventId','grantId'].map(k=>[k,k==='organisationId'?companyId:randomUUID()]));
  const seed=buildOwnerRecords({uid:user.uid,displayName:'Sample Catalogue Owner',at:new Date(),ids});
  const batch=db.batch();for(const row of seed)batch.create(db.doc(row.path),row.data);await batch.commit();
  // Only a test adapter translates the exact production-target guard to the
  // demo project. Actual token verification and all reads/writes use loopback.
  const input={token,db:{projectId:prod,databaseId:'(default)',doc:path=>db.doc(path),collection:name=>db.collection(name),runTransaction:(fn,opts)=>{assertEmulatorEnvironment();return opts===undefined?db.runTransaction(fn):db.runTransaction(fn,opts);}},auth:{app:{options:{projectId:prod}},async verifyIdToken(t,revoke){assertEmulatorEnvironment();assert.equal(revoke,true);const claims=await auth.verifyIdToken(t,true);assert.equal(claims.aud,projectId);return {...claims,aud:prod};}}};
  const preview=await previewInitialCatalogueAtomicTransaction(input);
  assert.equal(preview.proposedCreateCount,43);
  await assert.rejects(applyInitialCatalogueAtomicTransaction({...input,confirmation:confirm}),/CATALOGUE_ATOMIC_RELEASE_HOLD/);
  const held=await db.collection('programmes').get();assert.equal(held.size,0);
  const approved=await approvedTestCopy(dir,preview.sha256);
  // The actual application transaction must re-read the candidate paths and
  // reject an intervening collision without creating the remaining documents.
  const collision=preview.paths.find(p=>p.startsWith('courses/'));
  await db.doc(collision).create({name:'Synthetic collision'});
  await assert.rejects(approved.applyInitialCatalogueAtomicTransaction({...input,confirmation:confirm}),/CATALOGUE_REHEARSAL_UNEXPECTED_OR_CHANGED_RECORD/);
  assert.equal((await db.collection('programmes').get()).size,0);
  assert.equal((await db.collection('organisations').get()).size,1);
  assert.equal((await db.collection('auditLogs').get()).size,1);
  await db.doc(collision).delete();
  const applied=await approved.applyInitialCatalogueAtomicTransaction({...input,confirmation:confirm});
  assert.equal(applied.writeCount,43);assert.equal(applied.sha256,preview.sha256);
  for(const [collection,count] of [['programmes',11],['courses',15],['programmeCourseLinks',15],['deliveryOfferings',0],['organisations',2],['auditLogs',2],['leads',0],['publicEnquiries',0]]){
   assert.equal((await db.collection(collection).get()).size,count,collection);
  }
  assert.ok((await db.collection('programmes').get()).docs.every(d=>d.data().status==='draft'));
  const replay=await approved.applyInitialCatalogueAtomicTransaction({...input,confirmation:confirm});
  assert.equal(replay.writeCount,0);assert.equal(replay.state,'EXACT_REPLAY');
  assert.equal((await db.collection('auditLogs').get()).size,2);
  await db.doc('admissionsAdministrationGrants/'+ids.grantId).update({status:'revoked'});
  await assert.rejects(approved.applyInitialCatalogueAtomicTransaction({...input,confirmation:confirm}),/Access unavailable/);
  assert.equal((await db.collection('programmes').get()).size,11);
 }finally{await env.close();await rm(dir,{recursive:true,force:true});}
});
