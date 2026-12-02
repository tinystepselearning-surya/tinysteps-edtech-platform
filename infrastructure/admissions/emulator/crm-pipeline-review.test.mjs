import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID,createHash} from 'node:crypto';
import {openStaffEmulator} from './staff-service.mjs';
import {createCanonicalStaffService,reviewCollections,reviewGrantKey} from './canonical-staff-service.mjs';
import {seedAcademicPilot} from './seed-academic-pilot.mjs';
test('P08C review pipeline: independent scope, accountable assignment, task revisions and controlled transitions',async()=>{
 const env=openStaffEmulator(),{db,auth}=env;
 try{
  const fixture=await seedAcademicPilot(env,{password:randomUUID()}),svc=createCanonicalStaffService(env),token=fixture.idToken;
  const a=(await db.collection(reviewCollections.grant).doc(reviewGrantKey((await auth.getUserByEmail('sample-canonical-owner@example.invalid')).uid)).get()).data();
  const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
  const scope=channel=>({organisationId:fixture.scopes.find(s=>s.channel===channel).organisationId,channel});
  const physical=scope('physical'),online=scope('online');
  const grant=async(s,domain)=>{
   const permission='crm-'+domain+'-'+s.channel+'-review',r=db.collection('reviewCrmGrants').doc(hash([a.personId,a.tenantId,s.organisationId,permission]));
   await r.create({kind:'crm-'+domain+'-review',permission,status:'active',actorPersonId:a.personId,staffGrantRevision:a.revision,tenantId:a.tenantId,organisationId:s.organisationId,revision:1,...(domain==='pipeline'?{caseGrantRevision:1}:{})});return r;
  };
  const envelope=(s,extra)=>({...s,version:1,requestId:randomUUID(),expectedGrantRevision:1,...extra});
  async function createCase(s){
   const l=await svc.receiveReviewInquiry(token,envelope(s,{submissionReference:randomUUID(),leadId:null,expectedRevision:null,interestTrack:'mpc'}));
   const q=await svc.reviewLeadQualification(token,envelope(s,{leadId:l.leadId,expectedRevision:1,decision:'ready-for-case-review'}));
   return svc.openReviewAdmissionCase(token,envelope(s,{leadId:l.leadId,expectedRevision:q.revision}));
  }
  for(const s of [physical,online]){await grant(s,'acquisition');await grant(s,'case');}
  const p=await createCase(physical),o=await createCase(online),p2=await createCase(physical);
  const list=(s,kind,id=null,limit=10,after=null)=>svc.pipelineOverview(token,{...s,kind,admissionCaseId:id,limit,after});
  const command=(s,id,rev,extra)=>envelope(s,{admissionCaseId:id,expectedRevision:rev,...extra});
  const pc=(rev,extra)=>command(physical,p.admissionCaseId,rev,extra);
  const queue=(s,taskState='scheduled',limit=10,after=null,extra={})=>svc.pipelineOverview(token,{...s,kind:'task-queue',admissionCaseId:null,taskState,limit,after,...extra});
  await assert.rejects(()=>queue(physical),/unavailable/);
  await assert.rejects(()=>list(physical,'tasks',p.admissionCaseId),/unavailable/);
  const pg=await grant(physical,'pipeline');await grant(online,'pipeline');
  const campuses=(await svc.institutionOverview(token,{organisationId:physical.organisationId,limit:10,after:null})).campuses;
  async function roster(s,name,campusId){
   const counsellorId=randomUUID(),scopeKey=hash([a.tenantId,s.organisationId,s.channel]);
   await db.collection('reviewCrmCounsellorRoster').doc(counsellorId).create({...s,tenantId:a.tenantId,scopeKey,counsellorId,name,campusId,status:'active',syntheticOnly:true,personId:null});
   return counsellorId;
  }
  const c1=await roster(physical,'Sample Counsellor Alpha',campuses[0].campusId),c2=await roster(physical,'Sample Counsellor Beta',campuses[1].campusId),c3=await roster(online,'Sample Counsellor Online',null);
  const rpage=await list(physical,'roster',null,1);assert.ok(rpage.nextCursor);assert.equal((await list(physical,'roster',null,1,rpage.nextCursor)).records.length,1);
  assert.equal((await list(physical,'tasks',p.admissionCaseId)).workflow.stage,'unassigned');
  await assert.rejects(()=>svc.assignReviewCase(token,pc(0,{counsellorId:c3})),/unavailable/);
  await assert.rejects(()=>list(online,'tasks',p.admissionCaseId),/unavailable/);
  const ass=pc(0,{counsellorId:c1}),assigned=await svc.assignReviewCase(token,ass);assert.equal(assigned.stage,'assigned');assert.equal(assigned.businessAccess,false);assert.deepEqual(await svc.assignReviewCase(token,ass),assigned);
  await assert.rejects(()=>svc.assignReviewCase(token,{...ass,counsellorId:c2}),/unavailable/);
  const dueAt=new Date(Math.floor(Date.now()/1000)*1000+86400000).toISOString();
  await assert.rejects(()=>svc.scheduleReviewTask(token,pc(1,{taskType:'contact-review',dueAt:'2001-01-01T00:00:00.000Z'})),/unavailable/);
  const schedule=pc(1,{taskType:'contact-review',dueAt}),t=await svc.scheduleReviewTask(token,schedule);assert.equal(t.openTaskCount,1);assert.deepEqual(await svc.scheduleReviewTask(token,schedule),t);
  await assert.rejects(()=>svc.assignReviewCase(token,pc(2,{counsellorId:c2})),/unavailable/);
  await assert.rejects(()=>svc.transitionReviewCase(token,pc(2,{destination:'closed-review',reason:'sample-withdrawn'})),/unavailable/);
  await assert.rejects(()=>svc.completeReviewTask(token,pc(2,{taskId:t.taskId,expectedTaskRevision:2,outcome:'sample-completed'})),/unavailable/);
  const pending=await queue(physical);assert.equal(pending.records.length,1);assert.equal(pending.records[0].taskId,t.taskId);assert.equal(pending.records[0].admissionCaseId,p.admissionCaseId);assert.equal(pending.countsArePageOnly,true);
  assert.deepEqual((await queue(online)).records,[]);await assert.rejects(()=>queue(online,'scheduled',1,t.taskId),/unavailable/);
  await assert.rejects(()=>queue(physical,'completed',1,t.taskId),/unavailable/);await assert.rejects(()=>queue(physical,'unknown'),/unavailable/);await assert.rejects(()=>queue(physical,'scheduled',11),/unavailable/);await assert.rejects(()=>queue(physical,'scheduled',1,null,{admissionCaseId:p.admissionCaseId}),/unavailable/);
  const complete=pc(2,{taskId:t.taskId,expectedTaskRevision:1,outcome:'sample-no-response'}),done=await svc.completeReviewTask(token,complete);assert.equal(done.openTaskCount,0);assert.deepEqual(await svc.completeReviewTask(token,complete),done);
  await assert.rejects(()=>svc.completeReviewTask(token,{...complete,requestId:randomUUID(),expectedRevision:3}),/unavailable/);
  assert.deepEqual((await queue(physical)).records,[]);assert.equal((await queue(physical,'completed')).records[0].taskId,t.taskId);
  const reassigned=await svc.assignReviewCase(token,pc(3,{counsellorId:c2}));assert.equal(reassigned.revision,4);
  const history=(await list(physical,'assignments',p.admissionCaseId)).records;assert.equal(history.length,2);assert.ok(history.find(x=>x.counsellorId===c1).endedAt);assert.equal(history.find(x=>x.counsellorId===c2).endedAt,null);
  await assert.rejects(()=>svc.transitionReviewCase(token,pc(4,{destination:'recommendation-review',reason:'counselling-reviewed'})),/unavailable/);
  const started=await svc.transitionReviewCase(token,pc(4,{destination:'counselling-review',reason:'begin-review'}));assert.equal(started.revision,5);
  await assert.rejects(()=>svc.transitionReviewCase(token,pc(5,{destination:'recommendation-review',reason:'counselling-reviewed'})),/unavailable/);
  const follow=await svc.transitionReviewCase(token,pc(5,{destination:'follow-up-review',reason:'follow-up-needed'}));assert.equal(follow.stage,'follow-up-review');
  const counsel=await svc.scheduleReviewTask(token,pc(6,{taskType:'counselling-review',dueAt}));
  const finished=await svc.completeReviewTask(token,pc(7,{taskId:counsel.taskId,expectedTaskRevision:1,outcome:'sample-completed'}));assert.equal(finished.counsellingCompleted,true);
  const advance=pc(8,{destination:'recommendation-review',reason:'counselling-reviewed'}),advanced=await svc.transitionReviewCase(token,advance);assert.equal(advanced.stage,'recommendation-review');assert.deepEqual(await svc.transitionReviewCase(token,advance),advanced);
  await assert.rejects(()=>svc.scheduleReviewTask(token,pc(9,{taskType:'contact-review',dueAt})),/unavailable/);
  const closed=await svc.transitionReviewCase(token,pc(9,{destination:'closed-review',reason:'sample-not-proceeding'}));assert.equal(closed.stage,'closed-review');
  await assert.rejects(()=>svc.assignReviewCase(token,pc(10,{counsellorId:c1})),/unavailable/);
  const tasks=await list(physical,'tasks',p.admissionCaseId,1);assert.ok(tasks.nextCursor);assert.equal((await list(physical,'tasks',p.admissionCaseId,1,tasks.nextCursor)).records.length,1);
  await assert.rejects(()=>list(physical,'tasks',p2.admissionCaseId,1,tasks.nextCursor),/unavailable/);
  assert.equal((await list(physical,'transitions',p.admissionCaseId)).records.length,4);
  assert.equal((await svc.crmOverview(token,{...physical,kind:'case',leadId:null,limit:10,after:null})).records.every(x=>x.state==='review-held'&&x.actualAdmission===false),true);
  assert.ok((await list(physical,'assignments',p.admissionCaseId)).records.every(x=>x.endedAt!==null));
  const otherCase=(rev,extra)=>command(physical,p2.admissionCaseId,rev,extra);
  await svc.assignReviewCase(token,otherCase(0,{counsellorId:c1}));
  const st=await svc.scheduleReviewTask(token,otherCase(1,{taskType:'follow-up-review',dueAt}));
  const later=new Date(Date.parse(dueAt)+86400000).toISOString();
  const move=otherCase(2,{taskId:st.taskId,expectedTaskRevision:1,dueAt:later});
  await assert.rejects(()=>svc.rescheduleReviewTask(token,{...move,dueAt}),/unavailable/);
  const moved=await svc.rescheduleReviewTask(token,move);assert.equal(moved.taskRevision,2);assert.equal(moved.openTaskCount,1);assert.deepEqual(await svc.rescheduleReviewTask(token,move),moved);
  await assert.rejects(()=>svc.completeReviewTask(token,otherCase(3,{taskId:st.taskId,expectedTaskRevision:1,outcome:'sample-completed'})),/unavailable/);
  assert.equal((await list(physical,'tasks',p2.admissionCaseId)).records[0].dueAt,later);
  assert.equal((await queue(physical)).records[0].dueAt,later);
  const secondTask=await svc.scheduleReviewTask(token,otherCase(3,{taskType:'contact-review',dueAt}));
  const firstTaskPage=await queue(physical,'scheduled',1);assert.equal(firstTaskPage.records[0].taskId,secondTask.taskId);assert.ok(firstTaskPage.nextCursor);
  const secondTaskPage=await queue(physical,'scheduled',1,firstTaskPage.nextCursor);assert.equal(secondTaskPage.records[0].taskId,st.taskId);assert.equal(secondTaskPage.nextCursor,null);
  const changes=await db.collection('reviewCrmTaskRevisionEvidence').where('taskId','==',st.taskId).get();assert.equal(changes.size,1);assert.equal(changes.docs[0].data().previousDueAt.toDate().toISOString(),dueAt);
  await svc.completeReviewTask(token,otherCase(4,{taskId:st.taskId,expectedTaskRevision:2,outcome:'sample-reschedule-needed'}));
  await svc.completeReviewTask(token,otherCase(5,{taskId:secondTask.taskId,expectedTaskRevision:1,outcome:'sample-completed'}));
  await assert.rejects(()=>svc.campusLifecycle(token,{version:1,requestId:randomUUID(),organisationId:physical.organisationId,campusId:campuses[0].campusId,expectedGrantRevision:1,expectedRevision:1,action:'archive',name:null}),/unavailable/);
  const onlineAssigned=await svc.assignReviewCase(token,command(online,o.admissionCaseId,0,{counsellorId:c3}));assert.equal(onlineAssigned.campusId,null);
  await pg.update({status:'inactive',revision:2});await assert.rejects(()=>queue(physical),/unavailable/);await assert.rejects(()=>list(physical,'tasks',p.admissionCaseId),/unavailable/);assert.equal((await list(online,'tasks',o.admissionCaseId)).workflow.stage,'assigned');
  for(const collection of ['admissionCases','roleAssignments','enrollments','commercialAgreements','payments','outboxEvents','notificationIntents'])assert.equal((await db.collection(collection).get()).size,0);
 }finally{await env.close();}
});
