import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID,createHash} from 'node:crypto';
import {openStaffEmulator} from './staff-service.mjs';
import {createCanonicalStaffService,reviewCollections,reviewGrantKey} from './canonical-staff-service.mjs';
import {seedInstitutionPilot} from './seed-institution-pilot.mjs';
test('P07A separate academic authority, draft linkage and retained history',async()=>{
 const env=openStaffEmulator(),{db,auth}=env;
 try{
  const {organisationId,actorPersonId,idToken}=await seedInstitutionPilot(env,{password:randomUUID()});
  const a=(await db.collection(reviewCollections.grant).doc(reviewGrantKey((await auth.getUserByEmail('sample-canonical-owner@example.invalid')).uid)).get()).data();
  const svc=createCanonicalStaffService(env),physical={organisationId,channel:'physical'},online={organisationId:a.organisationId,channel:'online'};
  const overview=(scope=physical,limit=10,after=null)=>svc.academicCatalogueOverview(idToken,{...scope,limit,after});
  const programme={...physical,version:1,requestId:randomUUID(),expectedGrantRevision:1,kind:'programme',name:'Sample Programme MPC',programmeDraftId:null};
  await assert.rejects(()=>overview(),/unavailable/);await assert.rejects(()=>svc.createAcademicDraft(idToken,programme),/unavailable/);
  const grant=async scope=>{
   const permission='academic-catalogue-'+scope.channel+'-review',key=createHash('sha256').update(JSON.stringify([actorPersonId,a.tenantId,scope.organisationId,permission])).digest('hex');
   const ref=db.collection('reviewAcademicCatalogueGrants').doc(key);
   await ref.create({kind:'academic-catalogue-review',permission,status:'active',actorPersonId,staffGrantRevision:a.revision,tenantId:a.tenantId,organisationId:scope.organisationId,revision:1});return ref;
  };
  const physicalGrant=await grant(physical);
  await assert.rejects(()=>overview(online),/unavailable/);
  const p=await svc.createAcademicDraft(idToken,programme);assert.deepEqual(await svc.createAcademicDraft(idToken,programme),p);
  await assert.rejects(()=>svc.createAcademicDraft(idToken,{...programme,name:'Sample Programme Different'}),/unavailable/);
  await assert.rejects(()=>svc.createAcademicDraft(idToken,{...programme,requestId:randomUUID(),name:'Sample Programme mpc'}),/unavailable/);
  const course={...programme,requestId:randomUUID(),kind:'course',name:'Sample Course Mathematics',programmeDraftId:p.draftId};
  await assert.rejects(()=>svc.createAcademicDraft(idToken,{...course,programmeDraftId:randomUUID()}),/unavailable/);
  const c=await svc.createAcademicDraft(idToken,course);assert.equal(c.state,'draft');
  const onlineGrant=await grant(online);
  await assert.rejects(()=>svc.createAcademicDraft(idToken,{...course,...online,requestId:randomUUID()}),/unavailable/);
  const op=await svc.createAcademicDraft(idToken,{...programme,...online,requestId:randomUUID()});
  assert.notEqual(op.draftId,p.draftId);assert.equal((await overview(online)).drafts.length,1);
  await assert.rejects(()=>overview(physical,1,op.draftId),/unavailable/);
  const first=await overview(physical,1);assert.ok(first.nextCursor);assert.equal((await overview(physical,1,first.nextCursor)).drafts.length,1);
  const life={...physical,version:1,requestId:randomUUID(),expectedGrantRevision:1,draftId:p.draftId,expectedRevision:1,action:'archive'};
  await assert.rejects(()=>svc.reviewAcademicDraft(idToken,life),/unavailable/);
  const ready=await svc.reviewAcademicDraft(idToken,{...life,requestId:randomUUID(),action:'review-readiness'});assert.equal(ready.state,'review-held');
  await assert.rejects(()=>svc.createAcademicDraft(idToken,{...course,requestId:randomUUID(),name:'Sample Course Chemistry'}),/unavailable/);
  await assert.rejects(()=>svc.reviewAcademicDraft(idToken,{...life,requestId:randomUUID(),action:'review-readiness'}),/unavailable/);
  const archive=await svc.reviewAcademicDraft(idToken,{...life,requestId:randomUUID(),draftId:c.draftId});assert.equal(archive.state,'archived');
  assert.equal((await db.collection('reviewAcademicCatalogueDrafts').doc(c.draftId).get()).exists,true);
  for(const collection of ['programmes','courses','deliveryOfferings','products','commercialOffers','billingCharges','payments','roleAssignments'])assert.equal((await db.collection(collection).get()).size,0);
  await physicalGrant.update({status:'inactive',revision:2});await assert.rejects(()=>overview(),/unavailable/);await assert.rejects(()=>svc.createAcademicDraft(idToken,programme),/unavailable/);
  assert.equal((await overview(online)).drafts.length,1);await onlineGrant.update({status:'inactive',revision:2});
  await assert.rejects(()=>overview(online),/unavailable/);
 }finally{await env.close();}
});
