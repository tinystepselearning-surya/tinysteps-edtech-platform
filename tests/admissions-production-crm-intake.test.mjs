import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createPublicPhysicalService,physicalPublicNotice,physicalPublicActivationApproved,validatePublicPhysicalSource} from '../infrastructure/admissions/public-enquiry/functions/physical-public-source.mjs';
import {createEnquiryService,familyNoticeVersion} from '../infrastructure/admissions/public-enquiry/functions/contract.mjs';
import {bindingPath,physicalBindingPath,createProductionCrmIntake} from '../infrastructure/admissions/public-enquiry/functions/crm-production-intake.mjs';
import {withVerifiedOwnerRead,markerPath,project} from '../infrastructure/admissions/owner-portal/functions/owner-session.mjs';
async function fixture({mode='app-check'}={}){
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
 const submit=createEnquiryService({enabled:true,mode,retentionDays:30,rateSecret,now:()=>now,receiptId:()=>receipt,store:{async accept(x){rows.set('publicEnquiries/'+x.id,{...x.record,fingerprint:x.fingerprint});return {receipt};}}});
 await submit({version:3,requestId:sourceRequestId,landingPath:'/jee/',programme:'neet-ug',adultName:'Fictional Parent',studentName:'Fictional Learner',mobile:'+919999999998',level:'class-12',adultAttested:true,callbackRequested:true,noticeVersion:familyNoticeVersion},mode==='basic'?undefined:{verified:true,appId:'test',rateSubject:'test'});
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
 const ctx=await service.context('valid',{});assert.deepEqual(ctx,{bindingRevision:1,scope:{organisationId:f.scope.organisationId,channel:'online'},programmes:['neet-ug'],operations:['inspect-online-source','deliver-online-source','list-online-leads','get-online-lead','update-online-lead-workflow','list-online-inbox','list-online-lead-history','list-online-follow-ups','summarize-online-leads']});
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

test('basic public family enquiry is importable once and supports authorized callback and follow-up in existing CRM',async()=>{
 const f=await fixture({mode:'basic'}),svc=f.service();
 assert.equal((await svc.inspect('valid',f.input)).deliveryState,'pending');
 await assert.rejects(()=>svc.deliver('invalid',f.input));
 const first=await svc.deliver('valid',f.input),second=await svc.deliver('valid',f.input);assert.equal(first.leadId,second.leadId);assert.equal(second.replayed,true);
 const base={leadId:first.leadId,expectedBindingRevision:1};await assert.rejects(()=>svc.getLeadContact('valid',base));
 f.rows.get(bindingPath).value.contactAccessApproved=true;
 const contact=await svc.getLeadContact('valid',base);assert.equal(contact.adultName,'Fictional Parent');assert.equal(contact.studentName,'Fictional Learner');assert.equal(contact.contactVerified,false);assert.equal(contact.marketingAuthorized,false);
 await assert.rejects(()=>svc.getLeadContact('invalid',base));
 const update={...base,requestId:randomUUID(),expectedWorkflowRevision:0,bucket:'follow-up',nextFollowUpAt:new Date(f.now+86400000).toISOString(),closureReason:null};
 await svc.updateWorkflow('valid',update);assert.equal((await svc.getLead('valid',base)).workflow.bucket,'follow-up');assert.equal((await svc.inspect('valid',f.input)).deliveryState,'delivered');
});

test('public Sri Raama source remains separate from manual physical and online sources, imports once with campus and stream',async()=>{
 const f=await fixture(),binding=structuredClone(f.rows.get(bindingPath));binding.configurationEntryId=binding.configurationKey=physicalBindingPath.split('/')[1];binding.value.scope.channel='physical';binding.value.programmeBindings={jee:f.programmeId};binding.value.contactAccessApproved=true;f.rows.set(physicalBindingPath,binding);
 const requestId=randomUUID(),x={version:5,requestId,landingPath:'/sri-raama/campuses/kukatpally/',programme:'jee',stream:'mpc',adultName:'Fictional Parent',studentName:'Fictional Learner',mobile:'+919999999998',level:'class-10',campusPreference:'kukatpally',adultAttested:true,callbackRequested:true,noticeVersion:physicalPublicNotice};
 // Use the same fixture secret as the real CRM service; synthetic fixture adapter only.
 const rateSecret=f.rateSecret,store={async accept(a){const path='publicEnquiries/'+a.id,old=f.rows.get(path);if(old){assert.equal(old.fingerprint,a.fingerprint);return {receipt:old.receipt};}f.rows.set(path,{...a.record,fingerprint:a.fingerprint});return {receipt:a.record.receipt};}};
 const submit=createPublicPhysicalService({enabled:true,store,retentionDays:30,rateSecret,now:()=>f.now});
 await assert.rejects(()=>submit({...x,callbackRequested:false}));await assert.rejects(()=>submit({...x,campusPreference:'unknown'}));await assert.rejects(()=>submit({...x,actorPersonId:randomUUID()}));
 const receipt=await submit(x);assert.deepEqual(await submit(x),receipt);
 const raw=f.rows.get('publicEnquiries/'+requestId);assert.equal(raw.source,'sri-raama-website');assert.equal(raw.captureMethod,'website');assert.equal(raw.actorPersonId,undefined);assert.equal(raw.tenantId,undefined);
 assert.equal(validatePublicPhysicalSource({id:requestId,record:raw,rateSecret,asOf:f.now}).stream,'mpc');
 const p=f.service({channel:'physical',physicalRetentionDays:30}),input={sourceRequestId:requestId,expectedBindingRevision:1};
 await assert.rejects(()=>f.service().deliver('valid',input));await assert.rejects(()=>p.deliver('invalid',input));
 const first=await p.deliver('valid',input),retry=await p.deliver('valid',input);assert.equal(first.leadId,retry.leadId);assert.equal(retry.replayed,true);
 const detail=await p.getLead('valid',{leadId:first.leadId,expectedBindingRevision:1});assert.equal(detail.campusPreference,'kukatpally');assert.equal(detail.captureMethod,'website');assert.equal(detail.stream,'mpc');
 const contact=await p.getLeadContact('valid',{leadId:first.leadId,expectedBindingRevision:1});assert.equal(contact.studentName,'Fictional Learner');assert.equal(contact.contactVerified,false);
 const flags={ADMISSIONS_PUBLIC_ENQUIRY_MODE:'basic',ADMISSIONS_PUBLIC_ENQUIRY_ENABLED:'true',ADMISSIONS_PUBLIC_PHYSICAL_ENABLED:'true',ADMISSIONS_PUBLIC_PHYSICAL_PRIVACY_APPROVED:'true',ADMISSIONS_PUBLIC_PHYSICAL_FAMILY_CONSENT_VERIFIED:'true',ADMISSIONS_PUBLIC_PHYSICAL_APPROVED_NOTICE_VERSION:physicalPublicNotice,ADMISSIONS_PUBLIC_ENQUIRY_CUSTOMER_TTL_VERIFIED:'true'};
 assert.equal(physicalPublicActivationApproved(flags,{production:true,retentionDays:30}),true);for(const k of Object.keys(flags))assert.equal(physicalPublicActivationApproved({...flags,[k]:undefined},{production:true,retentionDays:30}),false);
});
