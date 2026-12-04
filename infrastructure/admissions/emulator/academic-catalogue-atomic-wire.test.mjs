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
import {buildCrmPublicationCandidate,previewCrmPublication,applyCrmPublication} from '../production/academic-catalogue-crm-publication.mjs';
import {createProductionCrmIntake} from '../public-enquiry/functions/crm-production-intake.mjs';
import {createEnquiryService,campusNoticeVersion,familyNoticeVersion} from '../public-enquiry/functions/contract.mjs';
import {withVerifiedOwnerRead} from '../owner-portal/functions/owner-session.mjs';
const prod='tiny-steps-admissions';
const companyId='e675bef8-412f-4f7d-b781-6c763b14bb2d';
const confirm='CREATE INITIAL CATALOGUE ONLY IN tiny-steps-admissions; NO COMPETING WRITES';
const sourceFiles=['academic-catalogue-atomic-provisioning.mjs','academic-catalogue-read-transaction.mjs','academic-catalogue-initial-rehearsal.mjs','academic-catalogue-contract-candidate.mjs','academic-catalogue-foundation-v1.proposed.json','academic-catalogue-provisioning-release.json','academic-catalogue-crm-publication.mjs'];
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
test('actual isolated SDK: catalogue bootstrap, CRM publication, scoped pending sources and exact replay',async()=>{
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
  const publication=await previewCrmPublication(input);
  assert.equal(publication.programmesToActivate,11);assert.equal(publication.bindingsToCreate,2);assert.equal(publication.auditEventsToCreate,1);
  const publicationConfirm='PUBLISH CRM PROGRAMME MAPPINGS ONLY IN tiny-steps-admissions';
  await assert.rejects(applyCrmPublication({...input,confirmation:publicationConfirm}),/CATALOGUE_PUBLICATION_RELEASE_HOLD/);
  const registryCommit='a'.repeat(40);
  const principal={tenantId:ids.tenantId,organisationId:ids.organisationId,personId:ids.personId,authIdentityId:ids.authIdentityId,grantId:ids.grantId,grantRevision:1};
  const proposed=buildCrmPublicationCandidate(principal,{registryCommit,approved:true});
  const releasePath=join(dir,'production','academic-catalogue-provisioning-release.json');
  const fixtureRelease=JSON.parse(await readFile(releasePath,'utf8'));
  await writeFile(releasePath,JSON.stringify({...fixtureRelease,crmPublicationApproval:{productionWrite:true,storageApproved:true,privacyApproved:true,retentionVerified:true,contactAccessApproved:true,campusWebApproved:true,runtimeIamVerified:true,exactHeadAccepted:true,exclusiveWriter:true,approvedPlanSha256:proposed.sha256,ownerGrantRevision:1}}));
  const publisher=await import(pathToFileURL(join(dir,'production','academic-catalogue-crm-publication.mjs')).href);
  const publicationResult=await publisher.applyCrmPublication({...input,confirmation:publicationConfirm});
  assert.equal(publicationResult.writeCount,14);assert.equal(publicationResult.publicIntakeActivated,false);
  assert.equal((await publisher.applyCrmPublication({...input,confirmation:publicationConfirm})).writeCount,0);
  assert.ok((await db.collection('programmes').get()).docs.every(d=>d.data().status==='active'));
  assert.ok((await db.collection('courses').get()).docs.every(d=>d.data().status==='draft'));
  assert.equal((await db.collection('auditLogs').get()).size,3);
  const rateSecret=randomUUID()+randomUUID();
  const authorize=({token,read})=>withVerifiedOwnerRead({token,verify:t=>input.auth.verifyIdToken(t,true),readTransaction:fn=>fn(read)},p=>p);
  const service=channel=>createProductionCrmIntake({db,authorize,rateSecret,registryCommit,enabled:true,channel,physicalRetentionDays:30});
  const physical=service('physical'),online=service('online');
  const base={expectedBindingRevision:1};
  const manual={...base,requestId:randomUUID(),programme:'eapcet',adultName:'Synthetic Parent',studentName:'Synthetic Learner',mobile:'+919999999998',level:'class-10',campusPreference:null,captureMethod:'telephone',callbackRequested:true};
  const pending=await physical.createPhysicalLead(token,manual);
  assert.equal(pending.deliveryState,'pending');assert.equal((await physical.createPhysicalLead(token,manual)).replayed,true);
  const store={async accept(x){await db.doc('publicEnquiries/'+x.id).create({...x.record,fingerprint:x.fingerprint});return {receipt:x.record.receipt};}};
  const verified={verified:true,appId:'synthetic',rateSubject:'synthetic'};
  const campusRequestId=randomUUID(),onlineRequestId=randomUUID();
  const publicInput={requestId:campusRequestId,version:5,landingPath:'/sri-raama/',programme:'undecided',campusPreference:null,adultName:'Synthetic Parent',studentName:'Synthetic Learner',mobile:'+919999999998',level:'class-10',adultAttested:true,callbackRequested:true,noticeVersion:campusNoticeVersion};
  await createEnquiryService({enabled:true,channel:'physical',retentionDays:30,rateSecret,store})(publicInput,verified);
  await createEnquiryService({enabled:true,channel:'online',retentionDays:30,rateSecret,store})({version:3,requestId:onlineRequestId,landingPath:'/neet/',programme:'neet-ug',adultName:'Synthetic Parent',studentName:'Synthetic Learner',mobile:'+919999999998',level:'class-12',adultAttested:true,callbackRequested:true,noticeVersion:familyNoticeVersion},verified);
  const inbox=await physical.listInbox(token,{...base,limit:10,after:null});
  assert.equal(inbox.records.length,2);
  assert.ok(inbox.records.every(row=>row.selectionRequired&&!Object.hasOwn(row,'mobile')));
  assert.deepEqual(inbox.records.find(row=>row.sourceRequestId===manual.requestId).programmeOptions,['tg-eapcet','ap-eapcet']);
  assert.equal((await physical.summarizeLeads(token,base)).incoming.total,2);
  const selection={...base,sourceRequestId:manual.requestId,selectedProgramme:'ap-eapcet',resolutionRequestId:randomUUID()};
  const [first,second]=await Promise.all([physical.deliver(token,selection),physical.deliver(token,selection)]);
  assert.equal(first.leadId,second.leadId);assert.notEqual(first.replayed,second.replayed);
  const campusLead=await physical.deliver(token,{...base,sourceRequestId:campusRequestId,selectedProgramme:'neet',resolutionRequestId:randomUUID()});
  const onlineLead=await online.deliver(token,{...base,sourceRequestId:onlineRequestId});
  assert.equal((await db.doc('leads/'+campusLead.leadId).get()).data().programmeId,(await db.doc('leads/'+onlineLead.leadId).get()).data().programmeId);
  assert.equal((await physical.listInbox(token,{...base,limit:10,after:null})).records.length,0);
  assert.equal((await physical.getLead(token,{...base,leadId:first.leadId})).selectedProgramme,'ap-eapcet');
  await assert.rejects(()=>online.getLead(token,{...base,leadId:first.leadId}));
  await db.doc('admissionsAdministrationGrants/'+ids.grantId).update({status:'revoked'});
  await assert.rejects(publisher.applyCrmPublication({...input,confirmation:publicationConfirm}),/Access unavailable/);
  await assert.rejects(approved.applyInitialCatalogueAtomicTransaction({...input,confirmation:confirm}),/Access unavailable/);
  assert.equal((await db.collection('programmes').get()).size,11);
 }finally{await env.close();await rm(dir,{recursive:true,force:true});}
});
