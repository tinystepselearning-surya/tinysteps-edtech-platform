// End-to-end storage acceptance on the already isolated demo Firestore only.
// Uses real source and CRM transactions; owner identity is a synthetic adapter.
// No production reads, writes, credentials, claims, messaging or activation.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createProductionCrmIntake,bindingPath,physicalBindingPath} from '../infrastructure/admissions/public-enquiry/functions/crm-production-intake.mjs';
export async function verifyPublicSourceCrmJourney({db,rateSecret,online,physical}){
 const project='demo-tiny-steps-admissions';
 assert.equal(db.projectId,project);assert.equal(process.env.GCLOUD_PROJECT,project);assert.equal(process.env.FIRESTORE_EMULATOR_HOST,'127.0.0.1:8080');assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST,'127.0.0.1:9099');
 for(const k of ['GOOGLE_APPLICATION_CREDENTIALS','FIREBASE_TOKEN'])assert.ok(!process.env[k]);
 const principal={personId:randomUUID(),authIdentityId:randomUUID(),tenantId:randomUUID(),organisationId:randomUUID(),grantId:randomUUID(),grantRevision:1};
 const registryCommit='a'.repeat(40),grantPath='admissionsAdministrationGrants/'+principal.grantId;
 const scopes=[{channel:'online',source:online,path:bindingPath},{channel:'physical',source:physical,path:physicalBindingPath}].map(x=>({...x,organisationId:randomUUID(),programmeId:randomUUID()}));
 const created=[],ids=[],updates=[],imports=[];
 const fixtures=[[grantPath,{fixtureEnabled:true}]];
 for(const x of scopes){
  const id=x.path.split('/')[1];
  fixtures.push(['organisations/'+x.organisationId,{organisationId:x.organisationId,tenantId:principal.tenantId,status:'active'}],['programmes/'+x.programmeId,{programmeId:x.programmeId,ownerTenantId:principal.tenantId,status:'active'}],[x.path,{configurationEntryId:id,configurationKey:id,scopeType:'platform',tenantId:null,revision:1,value:{status:'approved',registryCommit,storageApproved:true,privacyApproved:true,retentionVerified:true,principal,scope:{tenantId:principal.tenantId,organisationId:x.organisationId,channel:x.channel,campusId:null},programmeBindings:{[x.source.programme]:x.programmeId},contactAccessApproved:true}}]);
 }
 const authorize=async({token,read})=>{assert.equal(token,'synthetic-crm-owner');assert.equal((await read(grantPath))?.fixtureEnabled,true);return principal;};
 const services=Object.fromEntries(scopes.map(x=>[x.channel,createProductionCrmIntake({db,authorize,rateSecret,registryCommit,channel:x.channel,enabled:true,physicalRetentionDays:30,newId:()=>{const id=randomUUID();ids.push(id);return id;}})]));
 const token='synthetic-crm-owner',base={expectedBindingRevision:1},page={...base,limit:10,after:null};
 try{
  // create, never set/overwrite an existing fixture or configuration.
  const batch=db.batch();for(const [path,value] of fixtures)batch.create(db.doc(path),value);await batch.commit();created.push(...fixtures.map(([path])=>path));
  for(const x of scopes){
   const svc=services[x.channel],other=services[x.channel==='online'?'physical':'online'],input={...base,sourceRequestId:x.source.id};
   const raw=(await db.doc('publicEnquiries/'+x.source.id).get()).data();assert.equal(raw.receipt,x.source.receipt);
   const inbox=await svc.listInbox(token,page),row=inbox.records.find(v=>v.sourceRequestId===x.source.id);assert.ok(row,'Accepted source missing from its own inbox');
   for(const k of ['adultName','studentName','mobile','fingerprint'])assert.equal(Object.hasOwn(row,k),false);
   assert.ok(!(await other.listInbox(token,page)).records.some(v=>v.sourceRequestId===x.source.id));
   await assert.rejects(()=>svc.listInbox('invalid',page));await assert.rejects(()=>other.deliver(token,input));
   const filter={...base,programme:x.source.programme};
   const before=await svc.summarizeLeads(token,filter);assert.equal(before.total,0);assert.equal(before.incoming.total,1);assert.equal(before.countType,'validated-leads');assert.equal(before.complete,true);
   await assert.rejects(()=>svc.summarizeLeads('invalid',filter));await assert.rejects(()=>svc.summarizeLeads(token,{...base,programme:'not-an-approved-programme'}));
   assert.ok((await svc.listInbox(token,{...page,programme:x.source.programme})).records.some(v=>v.sourceRequestId===x.source.id));
   const pair=await Promise.all([svc.deliver(token,input),svc.deliver(token,input)]);
   assert.equal(pair[0].leadId,pair[1].leadId);assert.equal(pair[0].inquiryId,pair[1].inquiryId);assert.deepEqual(pair.map(v=>v.replayed).sort(),[false,true]);
   const lead=pair[0];imports.push(lead);
   const ref={...base,leadId:lead.leadId};
   const storedLead=(await db.doc('leads/'+lead.leadId).get()).data(),storedInquiry=(await db.doc('leads/'+lead.leadId+'/inquiries/'+lead.inquiryId).get()).data();
   for(const v of [storedLead,storedInquiry])for(const k of ['adultName','studentName','mobile','fingerprint'])assert.equal(Object.hasOwn(v,k),false);
   assert.equal(storedLead.sourceReceipt,raw.receipt);assert.equal(storedInquiry.sourceReceipt,raw.receipt);
   assert.ok(!(await svc.listInbox(token,page)).records.some(v=>v.sourceRequestId===x.source.id));
   const contact=await svc.getLeadContact(token,ref);assert.equal(contact.mobile,raw.mobile);assert.equal(contact.studentName,raw.studentName);assert.equal(contact.contactVerified,false);
   await assert.rejects(()=>other.getLeadContact(token,ref));
   await db.doc(grantPath).update({fixtureEnabled:false});await assert.rejects(()=>svc.getLeadContact(token,ref));await db.doc(grantPath).update({fixtureEnabled:true});
   const requestId=randomUUID();updates.push(requestId);
   const command={...ref,requestId,expectedWorkflowRevision:0,bucket:'follow-up',nextFollowUpAt:new Date(Date.now()+3600000).toISOString(),closureReason:null};
   const move=await svc.updateWorkflow(token,command),retry=await svc.updateWorkflow(token,command);assert.equal(move.replayed,false);assert.equal(retry.replayed,true);
   const report=await svc.summarizeLeads(token,filter);assert.equal(report.total,1);assert.equal(report.incoming.total,0);assert.equal(report.metrics['follow-up'],1);assert.equal(report.programmes[x.source.programme],1);
   assert.ok((await svc.listLeads(token,{...page,programme:x.source.programme,status:'all'})).records.some(r=>r.leadId===lead.leadId));
   const detail=await svc.getLead(token,ref);assert.equal(detail.workflow.bucket,'follow-up');assert.equal(detail.workflow.nextFollowUpAt,command.nextFollowUpAt);
   const history=await svc.listLeadHistory(token,{...ref,limit:10,after:null});assert.equal(history.records.length,1);assert.equal(history.records[0].eventId,requestId);
   if(x.channel==='physical'){assert.equal(detail.campusPreference,raw.campusPreference);assert.equal(detail.stream,raw.stream);}
  }
  return {mode:'REAL_DEMO_FIRESTORE_SYNTHETIC_OWNER_ADAPTER',channels:['online','physical'],incomingInboxVerified:true,concurrentImportExactlyOnce:true,scopeIsolationVerified:true,privateContactVerified:true,revokedFixtureAccessDenied:true,followUpAndAuditVerified:true,scopedCountsAndProgrammeFiltersVerified:true,productionAuthorized:false};
 }finally{
  // Remove only exact synthetic fixtures and generated records; the enclosing
  // public-intake emulator test owns and removes the two original source rows.
  if(created.length){
   const cleanup=db.batch();for(const path of created)cleanup.delete(db.doc(path));
   for(const x of imports){cleanup.delete(db.doc('leads/'+x.leadId+'/inquiries/'+x.inquiryId));cleanup.delete(db.doc('leads/'+x.leadId));}
   // On failed response, discover only our source-owned committed reservation.
   for(const x of scopes){const d=(await db.doc('publicEnquiries/'+x.source.id).get()).data()?.crmDelivery;if(d&&ids.includes(d.leadId)&&ids.includes(d.inquiryId)&&!imports.some(v=>v.leadId===d.leadId)){cleanup.delete(db.doc('leads/'+d.leadId+'/inquiries/'+d.inquiryId));cleanup.delete(db.doc('leads/'+d.leadId));}}
   for(const id of updates)cleanup.delete(db.doc('auditLogs/'+id));await cleanup.commit();
  }
 }
}
