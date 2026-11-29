import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID,createHash} from 'node:crypto';
import {openStaffEmulator} from './staff-service.mjs';
import {createCanonicalStaffService,reviewCollections,reviewGrantKey} from './canonical-staff-service.mjs';
import {seedInstitutionPilot} from './seed-institution-pilot.mjs';
test('commercial configuration: independent grants, exact annual amounts, immutable fee versions and no financial writes',async()=>{
 const env=openStaffEmulator(),{db,auth}=env;
 try{
  const {organisationId,actorPersonId,idToken}=await seedInstitutionPilot(env,{password:randomUUID()});
  const a=(await db.collection(reviewCollections.grant).doc(reviewGrantKey((await auth.getUserByEmail('sample-canonical-owner@example.invalid')).uid)).get()).data();
  const svc=createCanonicalStaffService(env),physical={organisationId,channel:'physical'},online={organisationId:a.organisationId,channel:'online'};
  async function grant(scope,kind){
   const prefix=kind==='commercial'?'commercial-configuration':'academic-'+kind,permission=prefix+'-'+scope.channel+'-review';
   const collection={catalogue:'reviewAcademicCatalogueGrants',planning:'reviewAcademicPlanningGrants',commercial:'reviewCommercialConfigurationGrants'}[kind];
   const key=createHash('sha256').update(JSON.stringify([actorPersonId,a.tenantId,scope.organisationId,permission])).digest('hex'),r=db.collection(collection).doc(key);
   await r.create({kind:prefix+'-review',permission,status:'active',actorPersonId,staffGrantRevision:a.revision,tenantId:a.tenantId,organisationId:scope.organisationId,revision:1,...(kind==='planning'?{catalogueGrantRevision:1}:kind==='commercial'?{planningGrantRevision:1}:{})});return r;
  }
  const cmd=(scope,kind,data)=>({...scope,version:1,requestId:randomUUID(),expectedGrantRevision:1,kind,data});
  const create=(scope,kind,data)=>svc.createCommercialDraft(idToken,cmd(scope,kind,data));
  const list=(scope,kind,limit=10,after=null)=>svc.commercialOverview(idToken,{...scope,kind,limit,after});
  const life=(scope,kind,draftId,expectedRevision,action)=>({...scope,version:1,requestId:randomUUID(),expectedGrantRevision:1,kind,draftId,expectedRevision,action});
  const campus=(await svc.institutionOverview(idToken,{organisationId,limit:10,after:null})).campuses[0];
  async function setup(scope){
   await grant(scope,'catalogue');const planningGrant=await grant(scope,'planning');
   const mk=(kind,name,programmeDraftId)=>svc.createAcademicDraft(idToken,{...scope,version:1,requestId:randomUUID(),expectedGrantRevision:1,kind,name,programmeDraftId});
   const p=await mk('programme','Sample Programme Commercial',null),c=await mk('course','Sample Course Commercial',p.draftId);
   const y=await svc.createPlanningDraft(idToken,cmd(scope,'year',{startYear:2027,endYear:2028,startDay:'2027-06-01',endDay:'2028-05-31'}));
   const d={yearDraftId:y.draftId,courseDraftId:c.draftId,campusId:scope.channel==='physical'?campus.campusId:null,studyFormat:scope.channel==='physical'?'residential-ac':'online',durationMinutes:60,maxStudentsPerSession:40};
   const o=await svc.createPlanningDraft(idToken,cmd(scope,'offering',d));return {o,d,planningGrant};
  }
  const phys=await setup(physical);
  const pd={offeringDraftId:phys.o.draftId,name:'Sample Product Annual',productType:'annual-education'};
  await assert.rejects(()=>create(physical,'product',pd),/unavailable/);
  const commercialGrant=await grant(physical,'commercial');
  await assert.rejects(()=>create(physical,'product',{...pd,productType:'online-crash'}),/unavailable/);
  const pc=cmd(physical,'product',pd),p=await svc.createCommercialDraft(idToken,pc);
  assert.deepEqual(await svc.createCommercialDraft(idToken,pc),p);
  await assert.rejects(()=>create(physical,'product',pd),/unavailable/);
  await assert.rejects(()=>svc.createCommercialDraft(idToken,{...pc,data:{...pd,name:'Sample Product Changed'}}),/unavailable/);
  const t={productDraftId:p.draftId,startDay:'2027-01-01',endDay:'2027-05-31',currency:'INR',tuitionMinor:9000000,accommodationMinor:3000000,additionalMinor:500000,concessionMinor:500000,concessionReason:'scholarship',installments:[{dueDay:'2027-06-01',amountMinor:4000000},{dueDay:'2027-08-01',amountMinor:3000000},{dueDay:'2027-12-01',amountMinor:5000000}]};
  for(const bad of [{currency:'USD'},{tuitionMinor:1.1},{concessionMinor:9000001},{concessionReason:null},{installments:[{dueDay:'2027-06-01',amountMinor:11999999}]},{installments:[{dueDay:'2027-06-01',amountMinor:6000000},{dueDay:'2027-06-01',amountMinor:6000000}]},{startDay:'2027-02-30'},{endDay:'2028-06-01'},{installments:[{dueDay:'2028-06-01',amountMinor:12000000}]}])await assert.rejects(()=>create(physical,'offer',{...t,...bad}),/unavailable/);
  const request=cmd(physical,'offer',t),offer=await svc.createCommercialDraft(idToken,request);
  assert.deepEqual(await svc.createCommercialDraft(idToken,{...request,data:{...t,installments:t.installments.map(x=>({amountMinor:x.amountMinor,dueDay:x.dueDay}))}}),offer);
  const result=(await list(physical,'offer')).drafts[0];assert.equal(result.grossMinor,12500000);assert.equal(result.netMinor,12000000);assert.equal(result.billingBasis,'annual-obligation');assert.equal(result.approved,false);assert.equal(result.chargeCreated,false);
  await assert.rejects(()=>create(physical,'offer',{...t,startDay:'2027-05-31',endDay:'2027-06-30'}),/unavailable/);
  const next={...t,startDay:'2027-06-01',endDay:'2027-06-30',tuitionMinor:10000000,installments:[{dueDay:'2027-07-01',amountMinor:13000000}]};
  const race=await Promise.allSettled([create(physical,'offer',next),create(physical,'offer',next)]);
  assert.equal(race.filter(x=>x.status==='fulfilled').length,1);
  const first=await list(physical,'offer',1);assert.ok(first.nextCursor);assert.equal((await list(physical,'offer',1,first.nextCursor)).drafts.length,1);
  const product=(await list(physical,'product')).drafts[0];assert.equal(product.offerCount,2);assert.equal(product.revision,3);
  await assert.rejects(()=>svc.reviewCommercialDraft(idToken,life(physical,'product',p.draftId,3,'archive')),/unavailable/);
  const held=await svc.reviewCommercialDraft(idToken,life(physical,'offer',offer.draftId,1,'review-readiness'));assert.equal(held.state,'review-held');
  await assert.rejects(()=>svc.reviewCommercialDraft(idToken,life(physical,'offer',offer.draftId,1,'archive')),/unavailable/);
  const archive=life(physical,'offer',offer.draftId,2,'archive');const archived=await svc.reviewCommercialDraft(idToken,archive);assert.equal(archived.state,'archived');assert.deepEqual(await svc.reviewCommercialDraft(idToken,archive),archived);
  await assert.rejects(()=>create(physical,'offer',t),/unavailable/);
  await assert.rejects(()=>svc.reviewPlanningDraft(idToken,{...life(physical,'offering',phys.o.draftId,1,'archive'),proposedCapacity:null}),/unavailable/);
  const day=await svc.createPlanningDraft(idToken,cmd(physical,'offering',{...phys.d,studyFormat:'day'}));
  const dayProduct=await create(physical,'product',{...pd,offeringDraftId:day.draftId});
  await assert.rejects(()=>create(physical,'offer',{...t,productDraftId:dayProduct.draftId}),/unavailable/);
  const on=await setup(online);await grant(online,'commercial');
  await assert.rejects(()=>create(online,'product',pd),/unavailable/);
  const op=await create(online,'product',{offeringDraftId:on.o.draftId,name:'Sample Product Crash',productType:'online-crash'});
  await assert.rejects(()=>create(online,'offer',{...t,productDraftId:op.draftId}),/unavailable/);
  const ot={...t,productDraftId:op.draftId,tuitionMinor:300000,accommodationMinor:0,additionalMinor:0,concessionMinor:0,concessionReason:null,installments:[{dueDay:'2027-01-01',amountMinor:300000}]};
  await create(online,'offer',ot);assert.equal((await list(online,'offer')).drafts[0].billingBasis,'programme-obligation');
  await assert.rejects(()=>list(online,'offer',1,offer.draftId),/unavailable/);
  for(const collection of ['products','commercialOffers','commercialAgreements','billingAccounts','billingCharges','payments','paymentAllocations','enrollments','roleAssignments'])assert.equal((await db.collection(collection).get()).size,0);
  await commercialGrant.update({status:'inactive',revision:2});await assert.rejects(()=>list(physical,'offer'),/unavailable/);assert.equal((await list(online,'offer')).drafts.length,1);
 }finally{await env.close();}
});
