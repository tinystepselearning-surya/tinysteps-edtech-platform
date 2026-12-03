// Actual isolated canonical CRM delivery test. All inputs fictional and no public endpoint.
import assert from 'node:assert/strict';
import {createHmac,randomUUID} from 'node:crypto';
import {createEnquiryService,familyNoticeVersion,campusNoticeVersion} from '../infrastructure/admissions/public-enquiry/functions/contract.mjs';
import {createFirestoreEnquiryStore,collection,rateCollection} from '../infrastructure/admissions/public-enquiry/functions/firestore-store.mjs';
import {validatePersistedCrmSource} from '../infrastructure/admissions/public-enquiry/functions/crm-source.mjs';
import {bindingPath,physicalBindingPath,createProductionCrmIntake} from '../infrastructure/admissions/public-enquiry/functions/crm-production-intake.mjs';
import {createSyntheticIntakeQueue,noticeVersion,centralNoticeVersion} from './admissions-public-intake-review.mjs';
export async function verifyPublicIntakeReview({post,handle,physical}){
 const scope={organisationId:physical.organisationId,channel:'physical'},refs={familyReference:randomUUID(),prospectReference:randomUUID()};
 let authorized=false,lost=true,writeAttempts=0,firstCommand=null;
 const call=async(op,input)=>{
  const r=await post(op,input,authorized?handle:null);assert.equal(r.status,authorized?200:401);
  if(!authorized)throw Error('No operator authority');
  const result=await r.json();
  if(op==='crm-intake'){writeAttempts++;if(lost){lost=false;firstCommand=structuredClone(input);throw Error('Fictional lost response after commit');}if(writeAttempts===2)assert.deepEqual(input,firstCommand);}
  return result;
 };
 const q=createSyntheticIntakeQueue({scope,call});
 const req=(extra={})=>({version:1,requestId:randomUUID(),fixtureTicket:q.issueFixtureTicket(refs),landingPath:'/sri-rama/apply/',campus:null,programme:'mpc',intent:'counselling',adultAttested:true,noticeVersion,callbackRequested:true,marketingOptIn:false,...extra});
 const newLead={action:'new',leadId:null,expectedRevision:null};
 try{
  const first=req();assert.deepEqual(q.submit(first),q.submit(first));await assert.rejects(()=>q.review(first.requestId,newLead),/authority/);assert.equal(writeAttempts,0);
  authorized=true;await assert.rejects(()=>q.review(first.requestId,newLead),/lost response/);
  const duplicates=await call('crm-duplicates',{...scope,...refs,limit:10,after:null});assert.equal(duplicates.candidates.length,1);
  const candidate=duplicates.candidates[0];assert.equal(candidate.match,'same-synthetic-prospect');assert.equal(candidate.revision,1);
  const result=await q.review(first.requestId,newLead);assert.equal(result.state,'DELIVERED_FOR_SYNTHETIC_REVIEW');
  const repeat=req();q.submit(repeat);await assert.rejects(()=>q.review(repeat.requestId,newLead));assert.equal(writeAttempts,2);
  await q.review(repeat.requestId,{action:'link',leadId:candidate.leadId,expectedRevision:candidate.revision});
  const profile=await call('crm-profile',{...scope,leadId:candidate.leadId});assert.equal(profile.inquiryCount,2);assert.equal(profile.marketingAuthorized,false);assert.equal(profile.contactVerified,false);assert.equal(profile.consentVerified,false);
  for(const extra of [{campus:'kukatpally'},{programme:'mec'}]){const held=req(extra);q.submit(held);await assert.rejects(()=>q.review(held.requestId,newLead));}
  assert.equal(writeAttempts,3);
  return {mode:'EMULATOR_ONLY',reviewQueueVerified:true,operatorAuthorityRequired:true,exactRetryVerified:true,duplicateRequiresExplicitLink:true,unmappedPreferencesHeld:true,contactVerified:false,consentVerified:false,marketingAuthorized:false,publicIntakeEnabled:false,productionAuthorized:false};
 }finally{q.clear();}
}

// The same protected Admissions CRM, now exercising the Academy-origin fixture path.
// No public HTTP endpoint or contact capture: post is the existing authenticated local adapter.
export async function verifyCentralOnlineIntakeReview({post,handle,physical,online}){
 const scope={organisationId:online.organisationId,channel:'online'},other={organisationId:physical.organisationId,channel:'physical'};
 const refs={familyReference:randomUUID(),prospectReference:randomUUID()};
 let authorised=false,lost=true,writes=0,command=null;
 const call=async(op,input)=>{
  assert.equal(input.channel,'online');assert.equal(input.organisationId,scope.organisationId);
  const response=await post(op,input,authorised?handle:null);
  assert.equal(response.status,authorised?200:401);
  if(!authorised)throw Error('No operator authority');
  const result=await response.json();
  if(op==='crm-intake'){writes++;if(lost){lost=false;command=structuredClone(input);throw Error('Synthetic response lost after commit');}assert.deepEqual(input,command);}
  return result;
 };
 const q=createSyntheticIntakeQueue({scope,call}),p=createSyntheticIntakeQueue({scope:other,call:async()=>{throw Error('Wrong scope');}});
 const request=(queue,extra={})=>({version:2,requestId:randomUUID(),fixtureTicket:queue.issueFixtureTicket(refs),origin:'https://academy.tinystepslearning.com',landingPath:'/online-coaching/neet-ug/',programme:'neet-ug',preparationNeed:'revision-practice',adultAttested:true,noticeVersion:centralNoticeVersion,callbackRequested:true,marketingOptIn:false,...extra});
 const decision={action:'new',leadId:null,expectedRevision:null};
 try{
  const first=request(q);assert.deepEqual(q.submit(first),q.submit(first));
  assert.throws(()=>p.submit(request(p)));
  assert.throws(()=>q.submit({...first,preparationNeed:'strengthen-topics'}));
  await assert.rejects(()=>q.review(first.requestId,decision),/operator authority/);assert.equal(writes,0);
  authorised=true;await assert.rejects(()=>q.review(first.requestId,decision),/response lost/);
  const matches=await call('crm-duplicates',{...scope,...refs,limit:10,after:null});assert.equal(matches.candidates.length,1);
  const lead=matches.candidates[0];assert.equal(lead.interestTrack,'neet');assert.equal(lead.revision,1);
  assert.equal((await q.review(first.requestId,decision)).state,'DELIVERED_FOR_SYNTHETIC_REVIEW');
  const profile=await call('crm-profile',{...scope,leadId:lead.leadId});assert.equal(profile.inquiryCount,1);
  assert.equal(profile.contactVerified,false);assert.equal(profile.consentVerified,false);assert.equal(profile.marketingAuthorized,false);
  const denied=await post('crm-profile',{...other,leadId:lead.leadId},handle);assert.equal(denied.status,403);
  const otherMatches=await (await post('crm-duplicates',{...other,...refs,limit:10,after:null},handle)).json();assert.equal(otherMatches.candidates.length,0);
  const held=request(q,{landingPath:'/online-coaching/ap-eapcet/',programme:'ap-eapcet'});q.submit(held);await assert.rejects(()=>q.review(held.requestId,decision));assert.equal(writes,2);
  return {mode:'EMULATOR_ONLY',channel:'online',academyOriginFixture:true,centralAdmissionsCrmVerified:true,operatorAuthorityRequired:true,exactRetryVerified:true,physicalScopeDenied:true,unmappedPreferencesHeld:true,contactVerified:false,consentVerified:false,marketingAuthorized:false,publicIntakeEnabled:false,productionAuthorized:false};
 }finally{q.clear();p.clear();}
}

// CRM-01E: persisted source-to-review rehearsal. Never a public route or live delivery
// worker. The operator scope and all identity references below are fictional fixtures.
// No new collection, no PII copy, no claim of cross-scope delivery reservation.
export async function verifyPersistedOnlineIntakeReview({db,post,handle,physical,online}){
 const project='demo-tiny-steps-admissions';
 assert.equal(db.projectId,project);assert.equal(process.env.GCLOUD_PROJECT,project);
 assert.equal(process.env.FIRESTORE_EMULATOR_HOST,'127.0.0.1:8080');
 assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST,'127.0.0.1:9099');
 for(const k of ['GOOGLE_APPLICATION_CREDENTIALS','FIREBASE_TOKEN'])assert.ok(!process.env[k]);
 const scope=Object.freeze({organisationId:online.organisationId,channel:'online'}),other={organisationId:physical.organisationId,channel:'physical'};
 const time=Date.now(),rateSecret=randomUUID()+randomUUID(),subject='persisted-crm-review-'+randomUUID(),mobile='+919999999998';
 const client={verified:true,appId:'synthetic-review-app',rateSubject:subject};
 const submit=createEnquiryService({enabled:true,store:createFirestoreEnquiryStore(db),retentionDays:30,rateSecret,now:()=>time});
 const ids=[randomUUID(),randomUUID(),randomUUID()];
 const request=(requestId,programme)=>({version:3,requestId,landingPath:'/jee/',programme,adultName:'Synthetic Review Parent',studentName:'Synthetic Review Learner',mobile,level:'class-12',adultAttested:true,callbackRequested:true,noticeVersion:familyNoticeVersion});
 const doc=id=>db.collection(collection).doc(id);
 const key=x=>createHmac('sha256',rateSecret).update(x).digest('hex');
 const window=Math.floor(time/3600000),counterIds=[key('contact:'+mobile+':'+window),key('client:'+subject+':'+window)];
 // Exact point read of an accepted v3 source. Validate the selected programme,
 // never infer it from the landing path. Only the NEET review mapping is exercised;
 // unsupported or ambiguous mappings remain held. No raw contact leaves this read.
 async function commandFor(id,asOf=Date.now()){
  const snap=await doc(id).get(),r=validatePersistedCrmSource({id,record:snap.data(),rateSecret,asOf});
  assert.equal(r.programme,'neet-ug','Programme mapping held');
  // Stable request and submission references from existing source; synthetic
  // family/prospect references are deliberately per submission, NOT identity matching.
  // Existing CRM receipt is scoped to this exact actor, scope and grant revision.
  return Object.freeze({version:2,requestId:id,...scope,expectedGrantRevision:1,submissionReference:r.receipt,source:'website',interestTrack:'neet',familyReference:id,prospectReference:r.receipt,campusPreference:null,campaignReference:null,consentScenario:'sample-affirmed',leadId:null,expectedRevision:null,separateReason:null});
 }
 try{
  const accepted=await submit(request(ids[0],'neet-ug'),client);
  await submit(request(ids[1],'ap-eapcet'),client);
  const command=await commandFor(ids[0]);
  await doc(ids[0]).update({studentName:'Altered Synthetic Learner'});await assert.rejects(()=>commandFor(ids[0]),/Source fingerprint mismatch/);await doc(ids[0]).update({studentName:'Synthetic Review Learner'});assert.deepEqual(await commandFor(ids[0]),command);
  assert.equal(command.submissionReference,accepted.receipt);
  assert.ok(!JSON.stringify(command).includes(mobile)&&!JSON.stringify(command).includes('Synthetic Review'));
  await assert.rejects(()=>commandFor(ids[1]),/Programme mapping held/);
  await assert.rejects(()=>commandFor(randomUUID()),/Source unavailable/);
  await assert.rejects(()=>commandFor(ids[0],time+30*86400000),/Source unavailable/);
  assert.equal((await post('crm-intake',command)).status,401);
  const before=await (await post('crm-duplicates',{...scope,familyReference:command.familyReference,prospectReference:command.prospectReference,limit:10,after:null},handle)).json();
  assert.equal(before.productionAuthorized,false);assert.equal(before.grantRevision,1);assert.equal(before.nextCursor,null);assert.equal(before.candidates.length,0);
  const response=await post('crm-intake',command,handle);assert.equal(response.status,200);
  // Simulate the caller losing the response. Re-read the persisted source rather
  // than recover an in-memory queue object. Existing Firestore CRM receipt resolves retry.
  const rebuilt=await commandFor(ids[0]);assert.deepEqual(rebuilt,command);
  const replay=await post('crm-intake',rebuilt,handle);assert.equal(replay.status,200);
  const result=await replay.json();assert.equal(result.productionAuthorized,false);assert.equal(result.revision,1);
  assert.deepEqual(await response.json(),result);
  assert.equal((await post('crm-intake',{...rebuilt,requestId:randomUUID()},handle)).status,403);
  assert.equal((await post('crm-intake',{...rebuilt,interestTrack:'jee'},handle)).status,403);
  const profileResponse=await post('crm-profile',{...scope,leadId:result.leadId},handle);assert.equal(profileResponse.status,200);
  const profile=await profileResponse.json();assert.equal(profile.inquiryCount,1);assert.equal(profile.contactVerified,false);assert.equal(profile.consentVerified,false);assert.equal(profile.marketingAuthorized,false);
  assert.equal((await post('crm-profile',{...other,leadId:result.leadId},handle)).status,403);
  const retained=(await doc(ids[0]).get()).data();assert.equal(retained.receipt,accepted.receipt);assert.equal(retained.state,'new');assert.equal(retained.programme,'neet-ug');assert.equal(retained.landingPath,'/jee/');assert.equal(retained.studentName,'Synthetic Review Learner');
  // Exercise the production-shaped transaction against actual Firestore, with a
  // fictional binding/authority only. Remove all exact test-owned paths afterwards.
  await submit(request(ids[2],'neet-ug'),client);
  await verifyProductionIntakeTransaction({db,sourceRequestId:ids[2],rateSecret});
  await verifyPhysicalProductionTransaction({db,rateSecret});
  return {mode:'EMULATOR_ONLY',productionIntakeTransactionVerified:true,productionQualificationTransactionVerified:true,productionCaseTransactionVerified:true,adminWorkflowTransactionVerified:true,adminDashboardQueriesVerified:true,physicalProductionTransactionVerified:true,transactionLocalReadReuseVerified:true,persistedSourceRead:true,sourceFingerprintVerified:true,alteredSourceDenied:true,exactSelectedProgrammePreserved:true,sourceReplayRebuilt:true,duplicateSubmissionDenied:true,conflictingReplayDenied:true,expiredAndUnmappedHeld:true,operatorAuthorityRequired:true,foreignRecordReadDenied:true,rawContactCopied:false,sourceMarkedDelivered:false,productionAuthorized:false};
 }finally{
  // Delete only the three test-owned submissions and their HMAC-derived counters;
  // subsequent browser fixture starts with the original empty public source store.
  const batch=db.batch();for(const id of ids)batch.delete(doc(id));for(const id of counterIds)batch.delete(db.collection(rateCollection).doc(id));await batch.commit();
 }
}

async function verifyProductionIntakeTransaction({db,sourceRequestId,rateSecret}){
 assert.equal(db.projectId,'demo-tiny-steps-admissions');
 assert.equal(process.env.GCLOUD_PROJECT,'demo-tiny-steps-admissions');
 assert.equal(process.env.FIRESTORE_EMULATOR_HOST,'127.0.0.1:8080');
 const principal={personId:randomUUID(),authIdentityId:randomUUID(),tenantId:randomUUID(),organisationId:randomUUID(),grantId:randomUUID(),grantRevision:1};
 const scope={tenantId:principal.tenantId,organisationId:randomUUID(),channel:'online',campusId:null};
 const programmeId=randomUUID(),otherOrganisationId=randomUUID(),id=bindingPath.split('/')[1];
 const marker={configurationEntryId:id,configurationKey:id,scopeType:'platform',tenantId:null,revision:1,value:{status:'approved',registryCommit:'a'.repeat(40),storageApproved:true,privacyApproved:true,retentionVerified:true,principal,scope,programmeBindings:{'neet-ug':programmeId}}};
 const fixture=[
  [bindingPath,marker],['organisations/'+scope.organisationId,{organisationId:scope.organisationId,tenantId:scope.tenantId,status:'active'}],
  ['organisations/'+otherOrganisationId,{organisationId:otherOrganisationId,tenantId:scope.tenantId,status:'active'}],
  ['programmes/'+programmeId,{programmeId,ownerTenantId:scope.tenantId,status:'active'}]
 ];
 const ids=Array.from({length:12},()=>randomUUID()),cleanup=[],qualificationRequestId=randomUUID(),caseRequestId=randomUUID(),workflowRequestId=randomUUID(),closeRequestId=randomUUID();
 let allocated=0,active=true;
 const sourceRef=db.doc(collection+'/'+sourceRequestId);
 const create=async(path,value)=>{await db.doc(path).create(value);cleanup.push(path);};
 try{
  for(const [path,value] of fixture)await create(path,value);
  const service=createProductionCrmIntake({db,enabled:true,rateSecret,registryCommit:'a'.repeat(40),authorize:async({token})=>{assert.equal(token,'fictional-test-authority');if(!active)throw Error('Held');return principal;},newId:()=>{const v=ids[allocated++];assert.ok(v);return v;}});
  const input={sourceRequestId,expectedBindingRevision:1};
  const inbox=await service.listInbox('fictional-test-authority',{expectedBindingRevision:1,limit:10,after:null});assert.ok(inbox.records.some(x=>x.sourceRequestId===sourceRequestId));assert.ok(inbox.records.every(x=>!Object.hasOwn(x,'mobile')));
  const [a,b]=await Promise.all([service.deliver('fictional-test-authority',input),service.deliver('fictional-test-authority',input)]);
  assert.equal([a,b].filter(x=>x.replayed===false).length,1);
  assert.deepEqual({...a,replayed:false},{...b,replayed:false});
  const created=ids.includes(a.leadId)&&ids.includes(a.inquiryId);assert.ok(created);
  const leadPath='leads/'+a.leadId,inquiryPath=leadPath+'/inquiries/'+a.inquiryId;
  const [lead,inquiry,source]=await Promise.all([db.doc(leadPath).get(),db.doc(inquiryPath).get(),sourceRef.get()]);
  assert.equal(lead.data().interestTrack,'neet-ug');assert.equal(inquiry.data().leadId,a.leadId);assert.equal(source.data().crmDelivery.leadId,a.leadId);
  assert.equal(lead.data().expiresAt.toMillis(),source.data().expiresAt.toMillis());
  for(const x of [lead.data(),inquiry.data(),source.data().crmDelivery])for(const k of ['adultName','studentName','mobile','fingerprint'])assert.equal(Object.hasOwn(x,k),false);
  assert.ok(!(await service.listInbox('fictional-test-authority',{expectedBindingRevision:1,limit:10,after:null})).records.some(x=>x.sourceRequestId===sourceRequestId));
  const pageInput={expectedBindingRevision:1,status:'received',limit:10,after:null};
  const page=await service.listLeads('fictional-test-authority',pageInput);assert.equal(page.records.length,1);assert.equal(page.records[0].leadId,a.leadId);assert.equal(page.records[0].interestTrack,'neet-ug');assert.equal(page.pageOnly,true);assert.equal(page.nextCursor,null);assert.equal(page.excluded,0);assert.equal(Object.hasOwn(page.records[0],'mobile'),false);
  assert.equal((await service.listLeads('fictional-test-authority',{...pageInput,status:'qualified'})).records.length,0);
  assert.equal((await service.listLeads('fictional-test-authority',{...pageInput,after:a.leadId})).records.length,0);
  await assert.rejects(()=>service.listLeads('fictional-test-authority',{...pageInput,status:'qualified',after:a.leadId}));
  const counts=new Map();let queryReads=0;
  const measuredDb={doc:path=>db.doc(path),collection:path=>db.collection(path),runTransaction:(fn,options)=>db.runTransaction(tx=>fn({get:async ref=>{const snap=await tx.get(ref);if(typeof ref.path==='string'&&typeof snap.data==='function')counts.set(ref.path,(counts.get(ref.path)??0)+1);else queryReads+=snap.size??0;return snap;}}),options)};
  const measured=createProductionCrmIntake({db:measuredDb,enabled:true,rateSecret,registryCommit:'a'.repeat(40),authorize:async({token})=>{assert.equal(token,'fictional-test-authority');return principal;}});
  const measuredPage=await measured.listLeads('fictional-test-authority',pageInput);assert.equal(measuredPage.records.length,1);assert.equal(queryReads,1);
  assert.equal(counts.get(collection+'/'+sourceRequestId),1);assert.equal(counts.has(leadPath),false);assert.equal(counts.get(inquiryPath),1);assert.equal(counts.get('programmes/'+programmeId),1);assert.equal([...counts.values()].reduce((a,b)=>a+b,0),5);
  console.log('CRM bounded directory read rehearsal',JSON.stringify({pageRows:1,pointReads:5,queryDocumentReads:queryReads,authority:'injected fixture',billingVerified:false}));
  const qualification={requestId:qualificationRequestId,leadId:a.leadId,expectedBindingRevision:1,expectedRevision:1,decision:'qualified',reason:'ready-for-counselling'};
  await assert.rejects(()=>service.qualify('fictional-test-authority',qualification));
  await db.doc(bindingPath).update({'value.qualificationApproved':true});
  const [qa,qb]=await Promise.all([service.qualify('fictional-test-authority',qualification),service.qualify('fictional-test-authority',qualification)]);
  assert.equal([qa,qb].filter(x=>!x.replayed).length,1);assert.deepEqual({...qa,replayed:false},{...qb,replayed:false});assert.equal(qa.status,'qualified');assert.equal(qa.revision,2);
  assert.equal((await db.doc('auditLogs/'+qualificationRequestId).get()).data().entityReference,a.leadId);
  assert.equal((await service.listLeads('fictional-test-authority',pageInput)).records.length,0);
  const qualified=await service.listLeads('fictional-test-authority',{...pageInput,status:'qualified'});assert.equal(qualified.records.length,1);assert.equal(qualified.records[0].leadId,a.leadId);
  await assert.rejects(()=>service.qualify('fictional-test-authority',{...qualification,decision:'closed',reason:'not-proceeding'}));
  const courseId=randomUUID(),offeringId=randomUUID(),cycleId=randomUUID(),time=Date.now();
  await create('courses/'+courseId,{courseId,ownerTenantId:scope.tenantId,status:'active'});
  await create('deliveryOfferings/'+offeringId,{deliveryOfferingId:offeringId,courseId,tenantId:scope.tenantId,organisationId:scope.organisationId,campusId:null,deliveryChannel:'online',status:'active'});
  await db.doc(bindingPath).update({'value.casePolicy':{openApproved:true,offerings:{'neet-ug':{programmeId,courseId,offeringId,cycleId,startsAt:new Date(time-1000).toISOString(),endsAt:new Date(time+86400000).toISOString()}}}});
  const opening={requestId:caseRequestId,leadId:a.leadId,expectedBindingRevision:1,expectedRevision:2,offeringId,cycleId};
  const [ca,cb]=await Promise.all([service.openCase('fictional-test-authority',opening),service.openCase('fictional-test-authority',opening)]);
  assert.equal([ca,cb].filter(x=>!x.replayed).length,1);assert.deepEqual({...ca,replayed:false},{...cb,replayed:false});
  assert.equal(ca.managedBy,'admin');
  const move={requestId:workflowRequestId,leadId:a.leadId,expectedBindingRevision:1,expectedWorkflowRevision:0,bucket:'follow-up',nextFollowUpAt:new Date(time+3600000).toISOString(),closureReason:null};
  const [wa,wb]=await Promise.all([service.updateWorkflow('fictional-test-authority',move),service.updateWorkflow('fictional-test-authority',move)]);
  assert.equal([wa,wb].filter(x=>!x.replayed).length,1);assert.deepEqual({...wa,replayed:false},{...wb,replayed:false});
  const detail=await service.getCase('fictional-test-authority',{admissionCaseId:ca.admissionCaseId,expectedBindingRevision:1});
  assert.equal(detail.workflow.bucket,'follow-up');assert.equal(detail.workflow.nextFollowUpAt,move.nextFollowUpAt);
  assert.equal((await service.listLeads('fictional-test-authority',{...pageInput,status:'all'})).records[0].workflow.bucket,'follow-up');
  const queue= Math.floor((Date.parse(move.nextFollowUpAt)+19800000)/86400000)===Math.floor((Date.now()+19800000)/86400000)?'today':'upcoming';
  const queueInput={expectedBindingRevision:1,queue,limit:10,after:null};
  const queuePage=await service.listFollowUps('fictional-test-authority',queueInput);assert.equal(queuePage.records.length,1);assert.equal(queuePage.records[0].leadId,a.leadId);assert.equal(queuePage.nextCursor,null);
  assert.equal((await service.listFollowUps('fictional-test-authority',{...queueInput,after:a.leadId})).records.length,0);
  assert.equal((await service.listFollowUps('fictional-test-authority',{...queueInput,queue:'overdue'})).records.length,0);
  const history=await service.listLeadHistory('fictional-test-authority',{leadId:a.leadId,expectedBindingRevision:1,limit:10,after:null});assert.ok(history.records.some(e=>e.bucket==='follow-up'));assert.ok(history.records.some(e=>e.eventType==='qualification'&&e.decision==='qualified'&&e.eventId===qualificationRequestId));
  await db.doc(bindingPath).update({'value.contactAccessApproved':true});
  assert.equal((await service.getLeadContact('fictional-test-authority',{leadId:a.leadId,expectedBindingRevision:1})).callbackRequested,true);
  const close={...move,requestId:closeRequestId,expectedWorkflowRevision:1,bucket:'closed',nextFollowUpAt:null,closureReason:'not-interested'};
  await service.updateWorkflow('fictional-test-authority',close);
  assert.equal((await service.getLead('fictional-test-authority',{leadId:a.leadId,expectedBindingRevision:1})).workflow.bucket,'closed');
  assert.equal((await service.updateWorkflow('fictional-test-authority',move)).replayed,true);
  await assert.rejects(()=>service.getLeadContact('fictional-test-authority',{leadId:a.leadId,expectedBindingRevision:1}));
  assert.equal((await service.listFollowUps('fictional-test-authority',queueInput)).records.length,0);
  assert.equal((await db.collection('admissionCases').where('leadId','==',a.leadId).get()).size,1);
  active=false;await assert.rejects(()=>service.qualify('fictional-test-authority',qualification));await assert.rejects(()=>service.deliver('fictional-test-authority',input));await assert.rejects(()=>service.listLeads('fictional-test-authority',pageInput));active=true;
  await db.doc(bindingPath).update({'value.scope.organisationId':otherOrganisationId});
  await assert.rejects(()=>service.deliver('fictional-test-authority',input));
  assert.equal((await service.listLeads('fictional-test-authority',pageInput)).records.length,0);
  await assert.rejects(()=>service.listLeads('fictional-test-authority',{...pageInput,after:a.leadId}));
  assert.equal((await db.collection('leads').where('sourceRequestId','==',sourceRequestId).get()).size,1);
 }finally{
  // Only delete records reserved by this test's generated identifiers and source.
  // Leave any unrelated or preexisting record untouched, even after a test failure.
  const source=(await sourceRef.get()).data(),d=source?.crmDelivery;
  if(d&&ids.includes(d.leadId)&&ids.includes(d.inquiryId)&&d.sourceRequestId===sourceRequestId){
   const linked=(await db.doc('leads/'+d.leadId).get()).data()?.admissionCaseId;
   if(ids.includes(linked)){
    const caseRef=db.doc('admissionCases/'+linked),c=(await caseRef.get()).data();
    if(c?.leadId===d.leadId&&c.openEvidence?.requestId===caseRequestId){
     for(const id of [caseRequestId]){const ref=db.doc('auditLogs/'+id),v=(await ref.get()).data();if(v?.auditEventId===id&&v.entityReference===linked&&v.actorPersonId===principal.personId)await ref.delete();}
     await caseRef.delete();
    }
   }
   for(const id of [workflowRequestId,closeRequestId]){const ref=db.doc('auditLogs/'+id),v=(await ref.get()).data();if(v?.auditEventId===id&&v.entityReference===d.leadId&&v.actorPersonId===principal.personId)await ref.delete();}
   const auditRef=db.doc('auditLogs/'+qualificationRequestId),audit=(await auditRef.get()).data();
   if(audit?.auditEventId===qualificationRequestId&&audit.entityReference===d.leadId&&audit.actorPersonId===principal.personId)await auditRef.delete();
   await db.doc('leads/'+d.leadId+'/inquiries/'+d.inquiryId).delete();
   await db.doc('leads/'+d.leadId).delete();
  }
  for(const path of cleanup.reverse())await db.doc(path).delete();
 }
}

async function verifyPhysicalProductionTransaction({db,rateSecret}){
 assert.equal(db.projectId,'demo-tiny-steps-admissions');
 assert.equal(process.env.GCLOUD_PROJECT,'demo-tiny-steps-admissions');
 assert.equal(process.env.FIRESTORE_EMULATOR_HOST,'127.0.0.1:8080');
 const principal={personId:randomUUID(),authIdentityId:randomUUID(),tenantId:randomUUID(),organisationId:randomUUID(),grantId:randomUUID(),grantRevision:1};
 const scope={tenantId:principal.tenantId,organisationId:randomUUID(),channel:'physical',campusId:null};
 const programmeId=randomUUID(),requestId=randomUUID(),workflowId=randomUUID(),qualificationId=randomUUID(),id=physicalBindingPath.split('/')[1];
 const marker={configurationEntryId:id,configurationKey:id,scopeType:'platform',tenantId:null,revision:1,value:{status:'approved',registryCommit:'a'.repeat(40),storageApproved:true,privacyApproved:true,retentionVerified:true,principal,scope,programmeBindings:{mpc:programmeId},contactAccessApproved:true,qualificationApproved:true}};
 const fixture=[[physicalBindingPath,marker],['organisations/'+scope.organisationId,{organisationId:scope.organisationId,tenantId:scope.tenantId,status:'active'}],['programmes/'+programmeId,{programmeId,ownerTenantId:scope.tenantId,status:'active'}]];
 const created=[],ids=Array.from({length:24},()=>randomUUID());let allocated=0,active=true;
 const sourceRef=db.doc(collection+'/'+requestId);
 const input={expectedBindingRevision:1,requestId,programme:'mpc',adultName:'Fictional Parent',studentName:'Fictional Learner',mobile:'+919999999998',level:'class-10',campusPreference:'kukatpally',captureMethod:'telephone',callbackRequested:true};
 const args={db,enabled:true,rateSecret,registryCommit:'a'.repeat(40),authorize:async({token})=>{assert.equal(token,'fictional-physical-authority');if(!active)throw Error('Held');return principal;},newId:()=>{const v=ids[allocated++];assert.ok(v);return v;}};
 const t='fictional-physical-authority',base={expectedBindingRevision:1},svc=createProductionCrmIntake({...args,channel:'physical',physicalRetentionDays:30});
 try{
  for(const [path,value] of fixture){await db.doc(path).create(value);created.push(path);}
  assert.equal((await svc.inspect(t,{...base,sourceRequestId:requestId})).deliveryState,'not-found');
  const [a,b]=await Promise.all([svc.createPhysicalLead(t,input),svc.createPhysicalLead(t,input)]);
  assert.equal([a,b].filter(v=>!v.replayed).length,1);assert.deepEqual({...a,replayed:false},{...b,replayed:false});
  const recovered=await svc.inspect(t,{...base,sourceRequestId:requestId});assert.equal(recovered.deliveryState,'delivered');assert.equal(recovered.lead.leadId,a.leadId);
  const leadRef=db.doc('leads/'+a.leadId),inquiryRef=db.doc('leads/'+a.leadId+'/inquiries/'+a.inquiryId),[lead,inq,source]=await Promise.all([leadRef.get(),inquiryRef.get(),sourceRef.get()]);
  assert.equal(source.data().channel,'physical');assert.equal(lead.data().channel,'physical');assert.equal(inq.data().source,'telephone');assert.equal(lead.data().expiresAt.toMillis(),source.data().expiresAt.toMillis());
  for(const v of [lead.data(),inq.data(),source.data().crmDelivery])for(const k of ['adultName','studentName','mobile'])assert.equal(Object.hasOwn(v,k),false);
  assert.equal((await db.collection('leads').where('sourceRequestId','==',requestId).get()).size,1);
  const page={...base,status:'all',limit:10,after:null};
  assert.equal((await svc.listLeads(t,page)).records[0].leadId,a.leadId);
  assert.equal((await svc.getLeadContact(t,{...base,leadId:a.leadId})).mobile,input.mobile);
  await assert.rejects(()=>svc.createPhysicalLead(t,{...input,studentName:'Different Learner'}));
  const q={...base,requestId:qualificationId,leadId:a.leadId,expectedRevision:1,decision:'qualified',reason:'ready-for-counselling'};
  await svc.qualify(t,q);
  const move={...base,requestId:workflowId,leadId:a.leadId,expectedWorkflowRevision:0,bucket:'follow-up',nextFollowUpAt:new Date(Date.now()+3600000).toISOString(),closureReason:null};
  await svc.updateWorkflow(t,move);
  const physicalHistory=await svc.listLeadHistory(t,{...base,leadId:a.leadId,limit:10,after:null});assert.ok(physicalHistory.records.some(e=>e.bucket==='follow-up'));assert.ok(physicalHistory.records.some(e=>e.eventType==='qualification'&&e.eventId===qualificationId));
  await assert.rejects(()=>svc.updateWorkflow(t,{...move,requestId:randomUUID()}),e=>e.code==='CRM_COMMAND_REJECTED');
  assert.equal((await svc.updateWorkflow(t,move)).replayed,true);
  const webRequest=randomUUID(),webTime=Date.now(),webSubject='synthetic-campus-'+webRequest;
  const webSubmit=createEnquiryService({enabled:true,channel:'physical',store:createFirestoreEnquiryStore(db),retentionDays:30,rateSecret,now:()=>webTime});
  const webInput={version:5,requestId:webRequest,landingPath:'/sri-raama/apply/',programme:'mpc',campusPreference:'kukatpally',adultName:'Synthetic Campus Parent',studentName:'Synthetic Learner',mobile:'9999999997',level:'class-10',adultAttested:true,callbackRequested:true,noticeVersion:campusNoticeVersion};
  await webSubmit(webInput,{verified:true,appId:'synthetic-campus',rateSubject:webSubject});created.push(collection+'/'+webRequest);const webWindow=Math.floor(webTime/3600000);for(const k of ['contact:+919999999997:'+webWindow,'client:'+webSubject+':'+webWindow])created.push(rateCollection+'/'+createHmac('sha256',rateSecret).update(k).digest('hex'));
  await assert.rejects(()=>svc.listInbox(t,{...base,limit:10,after:null}));
  await db.doc(physicalBindingPath).update({'value.campusWebApproved':true});
  const beforeImport=await svc.summarizeLeads(t,{...base,programme:'mpc'});assert.equal(beforeImport.total,1);assert.equal(beforeImport.incoming.total,1);
  const inbox=await svc.listInbox(t,{...base,limit:10,after:null,programme:'mpc'});assert.equal(inbox.records.length,1);assert.equal(inbox.records[0].sourceRequestId,webRequest);assert.equal(inbox.records[0].campusPreference,'kukatpally');
  const imported=await svc.deliver(t,{...base,sourceRequestId:webRequest});created.push('leads/'+imported.leadId,'leads/'+imported.leadId+'/inquiries/'+imported.inquiryId);
  assert.equal((await svc.deliver(t,{...base,sourceRequestId:webRequest})).replayed,true);assert.equal((await svc.listInbox(t,{...base,limit:10,after:null})).records.length,0);
  const webDetail=await svc.getLead(t,{...base,leadId:imported.leadId});assert.equal(webDetail.captureMethod,'website');assert.equal(webDetail.campusPreference,'kukatpally');
  const report=await svc.summarizeLeads(t,{...base,programme:'mpc'});assert.equal(report.complete,true);assert.equal(report.incoming.total,0);assert.equal(report.incoming.complete,true);assert.equal(report.total,2);assert.equal(report.metrics.new,1);assert.equal(report.metrics['follow-up'],1);assert.equal(report.programmes.mpc,2);
  assert.equal((await svc.listLeads(t,{...page,programme:'mpc'})).records.length,2);await assert.rejects(()=>svc.listLeads(t,{...page,programme:'foreign'}));
  const onlineMarker={...marker,configurationEntryId:bindingPath.split('/')[1],configurationKey:bindingPath.split('/')[1],value:{...marker.value,scope:{...scope,channel:'online'}}};
  await db.doc(bindingPath).create(onlineMarker);created.push(bindingPath);
  const online=createProductionCrmIntake(args);await assert.rejects(()=>online.getLead(t,{...base,leadId:a.leadId}));
  assert.equal((await online.listLeads(t,page)).records.length,0);
  active=false;await assert.rejects(()=>svc.inspect(t,{...base,sourceRequestId:requestId}));await assert.rejects(()=>svc.createPhysicalLead(t,input));
 }finally{
  const raw=(await sourceRef.get()).data(),d=raw?.crmDelivery;
  if(d&&ids.includes(d.leadId)&&ids.includes(d.inquiryId)&&d.sourceRequestId===requestId&&raw.actorPersonId===principal.personId){
   for(const id of [qualificationId,workflowId]){const ref=db.doc('auditLogs/'+id),v=(await ref.get()).data();if(v?.entityReference===d.leadId&&v.actorPersonId===principal.personId)await ref.delete();}
   await db.doc('leads/'+d.leadId+'/inquiries/'+d.inquiryId).delete();await db.doc('leads/'+d.leadId).delete();await sourceRef.delete();
  }
  for(const path of created.reverse())await db.doc(path).delete();
 }
}
