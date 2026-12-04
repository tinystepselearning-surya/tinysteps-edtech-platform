import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createEnquiryService,familyNoticeVersion,campusNoticeVersion} from '../infrastructure/admissions/public-enquiry/functions/contract.mjs';
import {bindingPath,physicalBindingPath,createProductionCrmIntake} from '../infrastructure/admissions/public-enquiry/functions/crm-production-intake.mjs';
import {withVerifiedOwnerRead,markerPath,project} from '../infrastructure/admissions/owner-portal/functions/owner-session.mjs';
async function fixture(){
 const rows=new Map(),now=Date.UTC(2026,11,3),rateSecret=randomUUID()+randomUUID(),sourceRequestId=randomUUID(),receipt=randomUUID();
 const ids=Object.fromEntries(['tenantId','organisationId','personId','authIdentityId','organisationMembershipId','tenantMembershipId','grantId'].map(k=>[k,randomUUID()]));
 const {tenantId,organisationId,personId,authIdentityId,organisationMembershipId,tenantMembershipId,grantId}=ids;
 const scope={tenantId,organisationId:randomUUID(),channel:'online',campusId:null},programmeId=randomUUID(),uid='fictional-owner';
 const principal={personId,authIdentityId,tenantId,organisationId,grantId,grantRevision:1};
 rows.set(markerPath,{configurationEntryId:'admissions-owner-bootstrap-v1',configurationKey:'admissions-owner-bootstrap-v1',scopeType:'platform',tenantId:null,revision:1,value:ids});
 rows.set('tenants/'+tenantId,{tenantId,status:'active'});
 rows.set('organisations/'+organisationId,{organisationId,tenantId,status:'active',type:'company'});
 rows.set('people/'+personId,{personId,kind:'adult',status:'active',displayName:'Fictional Owner'});
 rows.set('authIdentities/'+authIdentityId,{authIdentityId,personId,provider:'firebase',providerSubject:uid,status:'active'});
 rows.set('organisationMemberships/'+organisationMembershipId,{organisationMembershipId,personId,organisationId,role:'member',status:'active',effectiveEndAt:null});
 rows.set('tenantMemberships/'+tenantMembershipId,{tenantMembershipId,personId,tenantId,status:'active',effectiveEndAt:null});
 const grantPath='admissionsAdministrationGrants/'+grantId;
 rows.set(grantPath,{grantId,personId,authIdentityId,tenantId,organisationId,kind:'owner',permission:'staff-administration',status:'active',revision:1});
 rows.set('organisations/'+scope.organisationId,{organisationId:scope.organisationId,tenantId,status:'active'});
 rows.set('programmes/'+programmeId,{programmeId,ownerTenantId:tenantId,status:'active'});
 const id=bindingPath.split('/')[1];
 rows.set(bindingPath,{configurationEntryId:id,configurationKey:id,scopeType:'platform',tenantId:null,revision:1,value:{status:'approved',registryCommit:'a'.repeat(40),storageApproved:true,privacyApproved:true,retentionVerified:true,principal,scope,programmeBindings:{'neet-ug':programmeId}}});
 const submit=createEnquiryService({enabled:true,retentionDays:30,rateSecret,now:()=>now,receiptId:()=>receipt,store:{async accept(x){rows.set('publicEnquiries/'+x.id,{...x.record,fingerprint:x.fingerprint});return {receipt};}}});
 await submit({version:3,requestId:sourceRequestId,landingPath:'/jee/',programme:'neet-ug',adultName:'Fictional Parent',studentName:'Fictional Learner',mobile:'+919999999998',level:'class-12',adultAttested:true,callbackRequested:true,noticeVersion:familyNoticeVersion},{verified:true,appId:'test',rateSubject:'test'});
 let failWrite=false,tail=Promise.resolve();const readCounts=new Map();
 // Serialized transactional fake: validates read-before-write, rollback and exact write sets.
 // Actual Firestore concurrent transaction coverage is separate from this unit test.
 const db={doc:path=>path,runTransaction(fn){
  const work=tail.then(async()=>{const next=new Map([...rows].map(([k,v])=>[k,structuredClone(v)]));let writing=false;const tx={
   async get(path){assert.equal(writing,false);readCounts.set(path,(readCounts.get(path)??0)+1);return {data:()=>structuredClone(next.get(path))};},
   create(path,v){writing=true;assert.ok(!next.has(path));next.set(path,structuredClone(v));},
   update(path,v){writing=true;assert.ok(next.has(path));if(failWrite)throw Error('Injected write failure');next.set(path,{...next.get(path),...structuredClone(v)});}
  };const result=await fn(tx);rows.clear();for(const [k,v] of next)rows.set(k,v);return result;});tail=work.catch(()=>{});return work;
 }};
 const authorize=({token,read})=>withVerifiedOwnerRead({token,verify:async t=>{if(t!=='valid')throw Error('Denied');return {aud:project,email_verified:true,uid,firebase:{sign_in_provider:'password'}};},readTransaction:fn=>fn(read)},p=>p);
 const service=extra=>createProductionCrmIntake({db,authorize,rateSecret,registryCommit:'a'.repeat(40),now:()=>now,enabled:true,...extra});
 return {rows,service,input:{sourceRequestId,expectedBindingRevision:1},sourcePath:'publicEnquiries/'+sourceRequestId,scope,programmeId,grantPath,now,rateSecret,readCounts,fail:()=>{failWrite=true;}};
}
test('gated production intake creates distinct canonical candidate records and reserves exact source once',async()=>{
 const f=await fixture(),service=f.service(),before=structuredClone(f.rows.get(f.sourcePath));
 const ctx=await service.context('valid',{});assert.deepEqual(ctx,{owner:{displayName:'Fictional Owner'},bindingRevision:1,scope:{organisationId:f.scope.organisationId,channel:'online'},programmes:['neet-ug'],operations:['inspect-online-source','deliver-online-source','list-online-leads','get-online-lead','update-online-lead-workflow','list-online-inbox','list-online-lead-history','list-online-follow-ups','summarize-online-leads']});
 const pending=await service.inspect('valid',f.input);assert.equal(pending.deliveryState,'pending');assert.equal(pending.lead,null);assert.equal(pending.programme,'neet-ug');assert.equal(Object.hasOwn(pending,'mobile'),false);
 const [first,second]=await Promise.all([service.deliver('valid',f.input),service.deliver('valid',f.input)]);
 const delivered=await service.inspect('valid',f.input);assert.equal(delivered.deliveryState,'delivered');assert.equal(delivered.lead.leadId,first.leadId);
 assert.equal(first.replayed,false);assert.equal(second.replayed,true);
 assert.deepEqual({...second,replayed:false},first);
 const lead=f.rows.get('leads/'+first.leadId),inquiry=f.rows.get('leads/'+first.leadId+'/inquiries/'+first.inquiryId),after=f.rows.get(f.sourcePath);
 assert.equal(lead.status,'received');assert.equal(lead.tenantId,f.scope.tenantId);assert.equal(lead.organisationId,f.scope.organisationId);
 assert.equal(lead.interestTrack,'neet-ug');assert.equal(lead.programmeId,f.programmeId);assert.equal(lead.inquiryCount,1);
 assert.equal(inquiry.leadId,lead.leadId);assert.equal(inquiry.source,'website');assert.equal(inquiry.receivedAt.toISOString(),before.receivedAt.toISOString());
 assert.equal(lead.expiresAt.toISOString(),before.expiresAt.toISOString());assert.equal(inquiry.expiresAt.toISOString(),before.expiresAt.toISOString());
 assert.notEqual(first.leadId,first.inquiryId);assert.notEqual(first.leadId,first.sourceReceipt);
 for(const v of [lead,inquiry,after.crmDelivery])for(const k of ['adultName','studentName','mobile','fingerprint'])assert.equal(Object.hasOwn(v,k),false);
 const {crmDelivery,...original}=after;assert.deepEqual(original,before);assert.equal(crmDelivery.leadId,first.leadId);
 assert.equal([...f.rows.keys()].filter(k=>k.startsWith('leads/')).length,2);
});
test('production intake fails closed before writes for missing authority, policy, mapping or expiry',async()=>{
 const f=await fixture(),s=f.service(),binding=f.rows.get(bindingPath);
 await assert.rejects(()=>f.service({enabled:false}).deliver('valid',f.input));
 await assert.rejects(()=>f.service({registryCommit:'b'.repeat(40)}).context('valid',{}));
 await assert.rejects(()=>s.context('invalid',{}));
 await assert.rejects(()=>s.inspect('invalid',f.input));
 await assert.rejects(()=>s.listLeads('invalid',{expectedBindingRevision:1,status:'received',limit:10,after:null}));
 await assert.rejects(()=>s.listLeads('valid',{expectedBindingRevision:1,status:'received',limit:11,after:null}));
 await assert.rejects(()=>s.deliver('invalid',f.input));
 await assert.rejects(()=>s.deliver('valid',{...f.input,organisationId:randomUUID()}));
 await assert.rejects(()=>s.deliver('valid',{...f.input,expectedBindingRevision:2}));
 for(const key of ['storageApproved','privacyApproved','retentionVerified']){
  binding.value[key]=false;await assert.rejects(()=>s.deliver('valid',f.input));binding.value[key]=true;
 }
 const original=binding.value.programmeBindings;binding.value.programmeBindings={};await assert.rejects(()=>s.deliver('valid',f.input));binding.value.programmeBindings=original;
 const grant=f.rows.get(f.grantPath);grant.status='inactive';await assert.rejects(()=>s.deliver('valid',f.input));grant.status='active';
 await assert.rejects(()=>f.service({now:()=>f.now+30*86400000}).deliver('valid',f.input));
 assert.equal([...f.rows.keys()].filter(k=>k.startsWith('leads/')).length,0);
 assert.equal(Object.hasOwn(f.rows.get(f.sourcePath),'crmDelivery'),false);
});
test('atomic failure and changed scope cannot produce a second lead or replay into another scope',async()=>{
 const f=await fixture(),s=f.service();f.fail();await assert.rejects(()=>s.deliver('valid',f.input),/Injected write failure/);
 assert.equal([...f.rows.keys()].filter(k=>k.startsWith('leads/')).length,0);
 assert.equal(Object.hasOwn(f.rows.get(f.sourcePath),'crmDelivery'),false);
 const g=await fixture(),svc=g.service(),result=await svc.deliver('valid',g.input);
 const binding=g.rows.get(bindingPath),foreign=randomUUID();binding.value.scope.organisationId=foreign;
 g.rows.set('organisations/'+foreign,{organisationId:foreign,tenantId:g.scope.tenantId,status:'active'});
 await assert.rejects(()=>svc.deliver('valid',g.input));
 assert.equal([...g.rows.keys()].filter(k=>k.startsWith('leads/')).length,2);
 assert.ok(g.rows.has('leads/'+result.leadId));
});

test('qualification requires explicit permission; records one revision and immutable decision/audit',async()=>{
 const f=await fixture(),svc=f.service(),lead=await svc.deliver('valid',f.input);
 const request={requestId:randomUUID(),leadId:lead.leadId,expectedBindingRevision:1,expectedRevision:1,decision:'qualified',reason:'ready-for-counselling'};
 await assert.rejects(()=>svc.qualify('valid',request));
 const binding=f.rows.get(bindingPath);binding.value.qualificationApproved=true;
 assert.ok((await svc.context('valid',{})).operations.includes('qualify-online-lead'));
 await assert.rejects(()=>svc.qualify('invalid',request));
 await assert.rejects(()=>svc.qualify('valid',{...request,expectedRevision:2}));
 await assert.rejects(()=>svc.qualify('valid',{...request,reason:'contact-verified'}));
 assert.equal(f.rows.get('leads/'+lead.leadId).revision,1);
 assert.equal(f.rows.has('auditLogs/'+request.requestId),false);
 const [a,b]=await Promise.all([svc.qualify('valid',request),svc.qualify('valid',request)]);
 assert.equal(a.replayed,false);assert.equal(b.replayed,true);assert.deepEqual({...b,replayed:false},a);
 assert.deepEqual(a,{leadId:lead.leadId,decisionId:request.requestId,status:'qualified',revision:2,contactVerified:false,admissionConfirmed:false,marketingAuthorized:false,replayed:false});
 const row=f.rows.get('leads/'+lead.leadId),audit=f.rows.get('auditLogs/'+request.requestId);
 assert.equal(row.qualification.reason,'ready-for-counselling');assert.equal(row.qualification.resultRevision,2);assert.equal(row.status,'qualified');assert.equal(audit.entityReference,lead.leadId);assert.equal(audit.action,'crm-lead-qualified');assert.equal(audit.crmExpiresAt.toISOString(),f.rows.get(f.sourcePath).expiresAt.toISOString());
 assert.equal((await svc.inspect('valid',f.input)).lead.status,'qualified');
 await assert.rejects(()=>svc.qualify('valid',{...request,decision:'closed',reason:'not-proceeding'}));
 await assert.rejects(()=>svc.qualify('valid',{...request,requestId:randomUUID(),expectedRevision:2}));
 f.rows.get(f.grantPath).status='inactive';await assert.rejects(()=>svc.qualify('valid',request));
 assert.equal([...f.rows.keys()].filter(k=>k.startsWith('auditLogs/')).length,1);
});
test('closure, withdrawn callback, expired source and write failure fail closed or persist one decision',async()=>{
 const f=await fixture(),svc=f.service(),lead=await svc.deliver('valid',f.input);
 f.rows.get(bindingPath).value.qualificationApproved=true;
 const request={requestId:randomUUID(),leadId:lead.leadId,expectedBindingRevision:1,expectedRevision:1,decision:'closed',reason:'not-proceeding'};
 f.rows.get(f.sourcePath).consent.callbackRequested=false;
 await assert.rejects(()=>svc.qualify('valid',request));
 f.rows.get(f.sourcePath).consent.callbackRequested=true;
 await assert.rejects(()=>f.service({now:()=>f.now+30*86400000}).qualify('valid',request));
 f.rows.set('auditLogs/'+request.requestId,{entityReference:randomUUID()});await assert.rejects(()=>svc.qualify('valid',request));f.rows.delete('auditLogs/'+request.requestId);
 const closed=await svc.qualify('valid',request);assert.equal(closed.status,'closed');assert.equal(closed.revision,2);
 const g=await fixture(),other=g.service(),otherLead=await other.deliver('valid',g.input);
 g.rows.get(bindingPath).value.qualificationApproved=true;g.fail();
 const failed={...request,leadId:otherLead.leadId,requestId:randomUUID()};
 await assert.rejects(()=>other.qualify('valid',failed),/Injected write failure/);
 assert.equal(g.rows.get('leads/'+otherLead.leadId).status,'received');assert.equal(g.rows.has('auditLogs/'+failed.requestId),false);
});

test('administrator opens cases without counsellor roles or allocation',async()=>{
 const f=await fixture(),svc=f.service(),lead=await svc.deliver('valid',f.input);
 f.rows.get(bindingPath).value.qualificationApproved=true;
 const q=await svc.qualify('valid',{requestId:randomUUID(),leadId:lead.leadId,expectedBindingRevision:1,expectedRevision:1,decision:'qualified',reason:'ready-for-counselling'});
 const offeringId=randomUUID(),courseId=randomUUID(),cycleId=randomUUID();
 const open={requestId:randomUUID(),leadId:lead.leadId,expectedBindingRevision:1,expectedRevision:q.revision,offeringId,cycleId};
 await assert.rejects(()=>svc.openCase('valid',open));
 f.rows.get(bindingPath).value.casePolicy={openApproved:true,offerings:{'neet-ug':{programmeId:f.programmeId,courseId,offeringId,cycleId,startsAt:new Date(f.now-1000).toISOString(),endsAt:new Date(f.now+86400000).toISOString()}}};
 f.rows.set('courses/'+courseId,{courseId,ownerTenantId:f.scope.tenantId,status:'active'});
 f.rows.set('deliveryOfferings/'+offeringId,{deliveryOfferingId:offeringId,courseId,tenantId:f.scope.tenantId,organisationId:f.scope.organisationId,campusId:null,deliveryChannel:'online',status:'active'});
 await assert.rejects(()=>svc.openCase('valid',{...open,cycleId:randomUUID()}));
 await assert.rejects(()=>svc.openCase('valid',{...open,expectedRevision:1}));
 const [a,b]=await Promise.all([svc.openCase('valid',open),svc.openCase('valid',open)]);
 assert.equal(a.replayed,false);assert.equal(b.replayed,true);assert.deepEqual({...b,replayed:false},a);
 assert.equal(a.status,'opened');assert.equal(a.managedBy,'admin');assert.equal(a.admissionConfirmed,false);
 assert.equal(f.rows.get('leads/'+lead.leadId).admissionCaseId,a.admissionCaseId);
 assert.equal(f.rows.get('admissionCases/'+a.admissionCaseId).assignedPersonId,null);
 assert.equal([...f.rows.keys()].filter(k=>k.startsWith('roleAssignments/')).length,0);
 assert.equal((await svc.context('valid',{})).operations.includes('assign-online-case'),false);
 await assert.rejects(()=>svc.openCase('valid',{...open,requestId:randomUUID()}));
 const update={requestId:randomUUID(),leadId:lead.leadId,expectedBindingRevision:1,expectedWorkflowRevision:0,bucket:'interested',nextFollowUpAt:null,closureReason:null};
 await svc.updateWorkflow('valid',update);
 assert.equal((await svc.getCase('valid',{admissionCaseId:a.admissionCaseId,expectedBindingRevision:1})).workflow.bucket,'interested');
 assert.deepEqual(await svc.openCase('valid',open),{...a,replayed:true});
 f.rows.get(f.grantPath).status='inactive';await assert.rejects(()=>svc.getCase('valid',{admissionCaseId:a.admissionCaseId,expectedBindingRevision:1}));
 assert.equal([...f.rows.keys()].filter(k=>k.startsWith('admissionCases/')).length,1);
});
test('administrator manages received leads directly, with audited status, scheduled follow-up, exact retry and closure',async()=>{
 const f=await fixture(),svc=f.service(),lead=await svc.deliver('valid',f.input),base={leadId:lead.leadId,expectedBindingRevision:1};
 const detail=await svc.getLead('valid',base);assert.deepEqual(detail.workflow,{bucket:'new',revision:0,nextFollowUpAt:null,closureReason:null,updatedAt:null});
 const contact={...base,requestId:randomUUID(),expectedWorkflowRevision:0,bucket:'contacted',nextFollowUpAt:null,closureReason:null};
 await assert.rejects(()=>svc.updateWorkflow('invalid',contact));
 const [a,b]=await Promise.all([svc.updateWorkflow('valid',contact),svc.updateWorkflow('valid',contact)]);
 assert.equal(a.replayed,false);assert.equal(b.replayed,true);assert.deepEqual({...b,replayed:false},a);
 const follow={...contact,requestId:randomUUID(),expectedWorkflowRevision:1,bucket:'follow-up',nextFollowUpAt:new Date(f.now+3600000).toISOString()};
 await assert.rejects(()=>svc.updateWorkflow('valid',{...follow,nextFollowUpAt:new Date(f.now-1000).toISOString()}));
 await assert.rejects(()=>svc.updateWorkflow('valid',{...follow,nextFollowUpAt:new Date(f.now+30*86400000).toISOString()}));
 const scheduled=await svc.updateWorkflow('valid',follow);assert.equal(scheduled.revision,2);
 const revised={...follow,requestId:randomUUID(),expectedWorkflowRevision:2,nextFollowUpAt:new Date(f.now+7200000).toISOString()};
 await svc.updateWorkflow('valid',revised);
 assert.deepEqual(await svc.updateWorkflow('valid',contact),{...a,replayed:true});
 await assert.rejects(()=>svc.updateWorkflow('valid',{...contact,bucket:'interested'}));
 await assert.rejects(()=>svc.updateWorkflow('valid',{...revised,requestId:randomUUID(),expectedWorkflowRevision:2}));
 const closed={...contact,requestId:randomUUID(),expectedWorkflowRevision:3,bucket:'closed',closureReason:'not-interested'};
 const result=await svc.updateWorkflow('valid',closed);assert.equal(result.revision,4);
 const final=await svc.getLead('valid',base);assert.equal(final.status,'received');assert.equal(final.revision,1);assert.equal(final.workflow.bucket,'closed');assert.equal(final.workflow.nextFollowUpAt,null);
 await assert.rejects(()=>svc.updateWorkflow('valid',{...contact,requestId:randomUUID(),expectedWorkflowRevision:4}));
 f.rows.get(bindingPath).value.qualificationApproved=true;
 await assert.rejects(()=>svc.qualify('valid',{...base,requestId:randomUUID(),expectedRevision:1,decision:'qualified',reason:'ready-for-counselling'}));
 f.rows.get(f.sourcePath).consent.callbackRequested=false;await assert.rejects(()=>svc.getLead('valid',base));await assert.rejects(()=>svc.updateWorkflow('valid',closed));
 assert.equal([...f.rows.keys()].filter(k=>k.startsWith('auditLogs/')).length,4);
 assert.equal([...f.rows.keys()].filter(k=>k.startsWith('admissionCases/')||k.startsWith('roleAssignments/')).length,0);
});

test('contact point read is independently approved, current and never persisted in CRM records',async()=>{
 const f=await fixture(),svc=f.service(),lead=await svc.deliver('valid',f.input),base={leadId:lead.leadId,expectedBindingRevision:1};
 await assert.rejects(()=>svc.getLeadContact('valid',base));
 f.rows.get(bindingPath).value.contactAccessApproved=true;
 const c=await svc.getLeadContact('valid',base);assert.equal(c.adultName,'Fictional Parent');assert.equal(c.studentName,'Fictional Learner');assert.equal(c.mobile,'+919999999998');assert.equal(c.marketingAuthorized,false);
 assert.equal(Object.hasOwn(f.rows.get('leads/'+lead.leadId),'mobile'),false);
 await assert.rejects(()=>svc.getLeadContact('invalid',base));
 await svc.updateWorkflow('valid',{...base,requestId:randomUUID(),expectedWorkflowRevision:0,bucket:'closed',nextFollowUpAt:null,closureReason:'not-interested'});
 await assert.rejects(()=>svc.getLeadContact('valid',base));
});

test('physical admin entry is atomic, separate from online, idempotent and requires approved contact access',async()=>{
 const f=await fixture(),online=f.service(),original=await online.deliver('valid',f.input);
 const b=structuredClone(f.rows.get(bindingPath));b.configurationEntryId=b.configurationKey=physicalBindingPath.split('/')[1];b.value.scope.channel='physical';b.value.programmeBindings={mpc:f.programmeId};b.value.contactAccessApproved=true;b.value.qualificationApproved=true;f.rows.set(physicalBindingPath,b);
 const svc=f.service({channel:'physical',physicalRetentionDays:30}),base={expectedBindingRevision:1};
 const input={...base,requestId:randomUUID(),programme:'mpc',adultName:'Fictional Parent',studentName:'Fictional Learner',mobile:'+919999999998',level:'class-10',campusPreference:'kukatpally',captureMethod:'telephone',callbackRequested:true};
 const ctx=await svc.context('valid',{});assert.equal(ctx.scope.channel,'physical');assert.ok(ctx.operations.includes('create-physical-lead'));
 await assert.rejects(()=>svc.createPhysicalLead('invalid',input));
 await assert.rejects(()=>svc.createPhysicalLead('valid',{...input,callbackRequested:false}));
 await assert.rejects(()=>svc.createPhysicalLead('valid',{...input,requestId:f.input.sourceRequestId}));
 const [a,b2]=await Promise.all([svc.createPhysicalLead('valid',input),svc.createPhysicalLead('valid',input)]);
 assert.equal(a.replayed,false);assert.equal(b2.replayed,true);assert.deepEqual({...b2,replayed:false},a);assert.notEqual(a.leadId,original.leadId);
 const raw=f.rows.get('publicEnquiries/'+input.requestId);assert.equal(raw.channel,'physical');assert.equal(raw.campusPreference,'kukatpally');assert.equal(raw.crmDelivery.channel,'physical');
 const lead=f.rows.get('leads/'+a.leadId);assert.equal(lead.channel,'physical');assert.equal(lead.campusId,null);assert.equal(Object.hasOwn(lead,'mobile'),false);
 assert.equal((await svc.getLead('valid',{...base,leadId:a.leadId})).campusPreference,'kukatpally');
 assert.equal((await svc.getLeadContact('valid',{...base,leadId:a.leadId})).mobile,input.mobile);
 await assert.rejects(()=>online.getLead('valid',{...base,leadId:a.leadId}));await assert.rejects(()=>svc.getLead('valid',{...base,leadId:original.leadId}));
 await assert.rejects(()=>svc.createPhysicalLead('valid',{...input,programme:'bipc'}));
 await assert.rejects(()=>svc.createPhysicalLead('valid',{...input,studentName:'Different Learner'}));
 const update={...base,requestId:randomUUID(),leadId:a.leadId,expectedWorkflowRevision:0,bucket:'follow-up',nextFollowUpAt:new Date(f.now+3600000).toISOString(),closureReason:null};
 await svc.updateWorkflow('valid',update);assert.equal((await svc.getLead('valid',{...base,leadId:a.leadId})).workflow.bucket,'follow-up');
 f.rows.get(physicalBindingPath).value.contactAccessApproved=false;
 await assert.rejects(()=>svc.createPhysicalLead('valid',{...input,requestId:randomUUID()}));await assert.rejects(()=>svc.getLeadContact('valid',{...base,leadId:a.leadId}));
});

test('physical recovery reports only a missing request as absent and rejects stale workflow without ambiguity',async()=>{
 const f=await fixture(),b=structuredClone(f.rows.get(bindingPath));b.configurationEntryId=b.configurationKey=physicalBindingPath.split('/')[1];b.value.scope.channel='physical';b.value.programmeBindings={mpc:f.programmeId};b.value.contactAccessApproved=true;f.rows.set(physicalBindingPath,b);
 const svc=f.service({channel:'physical',physicalRetentionDays:30}),requestId=randomUUID(),base={expectedBindingRevision:1};
 const inspect={...base,sourceRequestId:requestId};assert.equal((await svc.inspect('valid',inspect)).deliveryState,'not-found');
 await assert.rejects(()=>svc.inspect('valid',{...inspect,sourceRequestId:f.input.sourceRequestId}));
 const lead=await svc.createPhysicalLead('valid',{...base,requestId,programme:'mpc',adultName:'Fictional Parent',studentName:'Fictional Learner',mobile:'+919999999998',level:'class-10',campusPreference:null,captureMethod:'telephone',callbackRequested:true});
 assert.equal((await svc.inspect('valid',inspect)).lead.leadId,lead.leadId);
 const move={...base,requestId:randomUUID(),leadId:lead.leadId,expectedWorkflowRevision:0,bucket:'contacted',nextFollowUpAt:null,closureReason:null};await svc.updateWorkflow('valid',move);
 await assert.rejects(()=>svc.updateWorkflow('valid',{...move,requestId:randomUUID()}),e=>e.code==='CRM_COMMAND_REJECTED');
 assert.equal((await svc.updateWorkflow('valid',move)).replayed,true);
 f.rows.get('publicEnquiries/'+requestId).consent.callbackRequested=false;await assert.rejects(()=>svc.inspect('valid',inspect));
});

test('transaction-local reads deduplicate repeated point reads without persisting authority across operations',async()=>{
 const f=await fixture(),svc=f.service(),lead=await svc.deliver('valid',f.input);
 f.readCounts.clear();await svc.getLead('valid',{leadId:lead.leadId,expectedBindingRevision:1});
 assert.equal(f.readCounts.get('leads/'+lead.leadId),1);
 assert.equal(f.readCounts.get(f.sourcePath),1);
 assert.equal(f.readCounts.get(f.grantPath),1);
 assert.equal(f.readCounts.get('programmes/'+f.programmeId),1);
 f.rows.get(f.grantPath).status='inactive';
 await assert.rejects(()=>svc.getLead('valid',{leadId:lead.leadId,expectedBindingRevision:1}));
 assert.equal(f.readCounts.get(f.grantPath),2);
});

test('browser recovery is pinned to original organisation, channel and binding revision',async()=>{
 const {recoveryReference,recoveryMatchesScope}=await import('../infrastructure/admissions/owner-portal/crm/crm.js');const org=randomUUID(),source=randomUUID();
 const p={channel:'physical',organisationId:org,op:'deliver-online-source',data:{expectedBindingRevision:2,sourceRequestId:source,adultName:'Never persisted'}};
 const safe=recoveryReference(p),ctx={scope:{channel:'physical',organisationId:org},bindingRevision:2};assert.equal(safe.organisationId,org);assert.equal(Object.hasOwn(safe.data,'adultName'),false);assert.equal(recoveryMatchesScope(safe,ctx),true);
 assert.equal(recoveryMatchesScope(safe,{...ctx,bindingRevision:3}),false);assert.equal(recoveryMatchesScope(safe,{...ctx,scope:{...ctx.scope,organisationId:randomUUID()}}),false);assert.equal(recoveryMatchesScope(safe,{...ctx,scope:{...ctx.scope,channel:'online'}}),false);const {organisationId,...legacy}=safe;assert.equal(recoveryMatchesScope(legacy,ctx),false);
});

async function pendingCampusFixture(){
 const f=await fixture(),b=structuredClone(f.rows.get(bindingPath));
 b.configurationEntryId=b.configurationKey=physicalBindingPath.split('/')[1];b.value.scope.channel='physical';
 b.value.programmeBindings=Object.fromEntries(['mpc','bipc','jee','neet','tg-eapcet','ap-eapcet','mec','cec'].map(k=>[k,randomUUID()]));
 b.value.preferenceBindings={eapcet:['tg-eapcet','ap-eapcet'],undecided:['mpc','bipc','mec','cec','jee','neet','tg-eapcet','ap-eapcet']};
 b.value.campusWebApproved=true;b.value.contactAccessApproved=true;
 for(const id of Object.values(b.value.programmeBindings))f.rows.set('programmes/'+id,{programmeId:id,ownerTenantId:b.value.scope.tenantId,status:'active'});
 f.rows.set(physicalBindingPath,b);
 const sourceRequestId=randomUUID(),receipt=randomUUID();
 const submit=createEnquiryService({channel:'physical',enabled:true,retentionDays:30,rateSecret:f.rateSecret,now:()=>f.now,receiptId:()=>receipt,store:{async accept(x){f.rows.set('publicEnquiries/'+x.id,{...x.record,fingerprint:x.fingerprint});return {receipt};}}});
 await submit({version:5,requestId:sourceRequestId,landingPath:'/sri-raama/',programme:'undecided',campusPreference:null,adultName:'Fictional Parent',studentName:'Fictional Learner',mobile:'+919999999998',level:'class-10',adultAttested:true,callbackRequested:true,noticeVersion:campusNoticeVersion},{verified:true,appId:'test',rateSubject:'test'});
 return {...f,b,svc:f.service({channel:'physical',physicalRetentionDays:30}),input:{sourceRequestId,expectedBindingRevision:1},sourcePath:'publicEnquiries/'+sourceRequestId};
}
test('unresolved campus website preference remains pending and is atomically resolved with original interest preserved',async()=>{
 const f=await pendingCampusFixture(),before=structuredClone(f.rows.get(f.sourcePath)),p=await f.svc.inspect('valid',f.input);
 assert.equal(p.deliveryState,'pending');assert.equal(p.selectionRequired,true);assert.equal(p.selectedProgramme,null);
 assert.equal(p.programmeOptions.length,8);
 assert.ok((await f.svc.context('valid',{})).manualProgrammes.includes('undecided'));
 await assert.rejects(()=>f.svc.deliver('valid',f.input),e=>e.code==='CRM_COMMAND_REJECTED');
 const command={...f.input,selectedProgramme:'mpc',resolutionRequestId:randomUUID()};
 await assert.rejects(()=>f.svc.deliver('invalid',command));
 await assert.rejects(()=>f.svc.deliver('valid',{...command,selectedProgramme:'unknown'}),e=>e.code==='CRM_COMMAND_REJECTED');
 const [a,b]=await Promise.all([f.svc.deliver('valid',command),f.svc.deliver('valid',command)]);
 assert.equal(a.replayed,false);assert.equal(b.replayed,true);assert.equal(a.leadId,b.leadId);
 const raw=f.rows.get(f.sourcePath),{crmDelivery,crmPreferenceResolution,...original}=raw;
 assert.deepEqual(original,before);assert.equal(crmPreferenceResolution.selectedProgramme,'mpc');
 const lead=f.rows.get('leads/'+a.leadId),audit=f.rows.get('auditLogs/'+command.resolutionRequestId);
 assert.equal(lead.interestTrack,'undecided');assert.equal(lead.programmeId,f.b.value.programmeBindings.mpc);
 assert.equal(audit.action,'crm-preference-resolved');assert.equal(audit.entityReference,a.leadId);
 assert.equal(audit.crmPreferenceReceipt.originalProgramme,'undecided');assert.equal(audit.crmPreferenceReceipt.selectedProgramme,'mpc');
 assert.equal(audit.crmExpiresAt.toISOString(),before.expiresAt.toISOString());
 assert.equal((await f.svc.getLead('valid',{expectedBindingRevision:1,leadId:a.leadId})).selectedProgramme,'mpc');
 await assert.rejects(()=>f.svc.deliver('valid',{...command,selectedProgramme:'bipc'}));
 assert.equal([...f.rows.keys()].filter(k=>k.startsWith('leads/')).length,2);
 f.rows.delete('auditLogs/'+command.resolutionRequestId);
 await assert.rejects(()=>f.svc.inspect('valid',f.input));
});
test('preference mapping fails closed for synthetic programme mapping or inactive selection, and rolls back partial writes',async()=>{
 const f=await pendingCampusFixture(),command={...f.input,selectedProgramme:'mpc',resolutionRequestId:randomUUID()};
 f.rows.get(physicalBindingPath).value.programmeBindings.undecided=randomUUID();
 await assert.rejects(()=>f.svc.inspect('valid',f.input));
 delete f.rows.get(physicalBindingPath).value.programmeBindings.undecided;
 const programme=f.rows.get('programmes/'+f.b.value.programmeBindings.mpc);programme.status='draft';
 assert.ok(!(await f.svc.inspect('valid',f.input)).programmeOptions.includes('mpc'));
 await assert.rejects(()=>f.svc.deliver('valid',command));
 f.rows.get('programmes/'+f.b.value.programmeBindings.mpc).status='active';f.fail();
 await assert.rejects(()=>f.svc.deliver('valid',command),/Injected write failure/);
 assert.equal(f.rows.has('auditLogs/'+command.resolutionRequestId),false);
 assert.equal(Object.hasOwn(f.rows.get(f.sourcePath),'crmPreferenceResolution'),false);
 assert.equal([...f.rows.keys()].filter(k=>k.startsWith('leads/')).length,0);
});
test('preference recovery keeps only non-contact selection and request identity',async()=>{
 const {recoveryReference}=await import('../infrastructure/admissions/owner-portal/crm/crm.js');
 const d={expectedBindingRevision:1,sourceRequestId:randomUUID(),selectedProgramme:'mpc',resolutionRequestId:randomUUID(),mobile:'never persisted'};
 const p={channel:'physical',op:'deliver-online-source',data:d};
 const safe=recoveryReference(p);
 assert.deepEqual(safe.data,{expectedBindingRevision:1,sourceRequestId:d.sourceRequestId,selectedProgramme:d.selectedProgramme,resolutionRequestId:d.resolutionRequestId});
 assert.throws(()=>recoveryReference({...p,channel:'online'}));
 assert.throws(()=>recoveryReference({...p,data:{...d,selectedProgramme:'undecided'}}));
});

test('manual EAPCET is HMAC-bound with null canonical ID, persists once and resolves to selected region',async()=>{
 const f=await pendingCampusFixture(),requestId=randomUUID(),input={expectedBindingRevision:1,requestId,programme:'eapcet',adultName:'Fictional Parent',studentName:'Fictional Learner',mobile:'+919999999998',level:'class-10',campusPreference:null,captureMethod:'telephone',callbackRequested:true};
 const [a,b]=await Promise.all([f.svc.createPhysicalLead('valid',input),f.svc.createPhysicalLead('valid',input)]);
 assert.equal(a.deliveryState,'pending');assert.equal(a.replayed,false);assert.equal(b.replayed,true);assert.equal(a.sourceReceipt,b.sourceReceipt);
 const path='publicEnquiries/'+requestId,original=structuredClone(f.rows.get(path));
 assert.equal(original.programmeId,null);assert.equal(original.programme,'eapcet');assert.equal(Object.hasOwn(original,'crmDelivery'),false);
 const base={expectedBindingRevision:1,sourceRequestId:requestId};
 assert.deepEqual((await f.svc.inspect('valid',base)).programmeOptions,['tg-eapcet','ap-eapcet']);
 await assert.rejects(()=>f.svc.createPhysicalLead('valid',{...input,studentName:'Changed Learner'}));
 await assert.rejects(()=>f.svc.deliver('valid',{...base,selectedProgramme:'mpc',resolutionRequestId:randomUUID()}));
 assert.equal([...f.rows.keys()].filter(k=>k.startsWith('leads/')).length,0);
 const command={...base,selectedProgramme:'ap-eapcet',resolutionRequestId:randomUUID()},lead=await f.svc.deliver('valid',command);
 assert.equal(f.rows.get('leads/'+lead.leadId).programmeId,f.b.value.programmeBindings['ap-eapcet']);
 assert.equal(f.rows.get('leads/'+lead.leadId+'/inquiries/'+lead.inquiryId).source,'telephone');
 const {crmDelivery,crmPreferenceResolution,...unchanged}=f.rows.get(path);assert.deepEqual(unchanged,original);
 assert.equal((await f.svc.createPhysicalLead('valid',input)).leadId,lead.leadId);
 assert.equal((await f.svc.deliver('valid',command)).replayed,true);
});
test('manual pending source requires current contact authority and rejects tampering',async()=>{
 const f=await pendingCampusFixture(),requestId=randomUUID(),input={expectedBindingRevision:1,requestId,programme:'undecided',adultName:'Fictional Parent',studentName:'Fictional Learner',mobile:'+919999999998',level:'class-10',campusPreference:null,captureMethod:'walk-in',callbackRequested:true};
 f.rows.get(physicalBindingPath).value.contactAccessApproved=false;
 await assert.rejects(()=>f.svc.createPhysicalLead('valid',input));
 f.rows.get(physicalBindingPath).value.contactAccessApproved=true;
 await f.svc.createPhysicalLead('valid',input);
 f.rows.get('publicEnquiries/'+requestId).programmeId=f.b.value.programmeBindings.mpc;
 await assert.rejects(()=>f.svc.inspect('valid',{expectedBindingRevision:1,sourceRequestId:requestId}));
});

test('pending preference callback contact is point-only and denied after promotion or consent withdrawal',async()=>{
 const f=await pendingCampusFixture(),source=structuredClone(f.rows.get(f.sourcePath));
 const c=await f.svc.getPendingPreferenceContact('valid',f.input);
 assert.equal(c.sourceRequestId,f.input.sourceRequestId);assert.equal(c.mobile,source.mobile);
 assert.equal(c.contactVerified,false);assert.equal(c.marketingAuthorized,false);
 assert.deepEqual(f.rows.get(f.sourcePath),source);
 await assert.rejects(()=>f.svc.getPendingPreferenceContact('invalid',f.input));
 await assert.rejects(()=>f.service().getPendingPreferenceContact('valid',f.input));
 await assert.rejects(()=>f.svc.getPendingPreferenceContact('valid',{...f.input,expectedBindingRevision:2}));
 f.rows.get(physicalBindingPath).value.contactAccessApproved=false;
 await assert.rejects(()=>f.svc.getPendingPreferenceContact('valid',f.input));
 f.rows.get(physicalBindingPath).value.contactAccessApproved=true;
 f.rows.get(f.sourcePath).consent.callbackRequested=false;
 await assert.rejects(()=>f.svc.getPendingPreferenceContact('valid',f.input));
 f.rows.get(f.sourcePath).consent.callbackRequested=true;
 const lead=await f.svc.deliver('valid',{...f.input,selectedProgramme:'mpc',resolutionRequestId:randomUUID()});
 await assert.rejects(()=>f.svc.getPendingPreferenceContact('valid',f.input));
 assert.equal((await f.svc.getLeadContact('valid',{leadId:lead.leadId,expectedBindingRevision:1})).mobile,source.mobile);
});
