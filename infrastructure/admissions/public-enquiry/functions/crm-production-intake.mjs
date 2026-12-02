// Production-shaped online acquisition candidate. No HTTP export or live activation.
// The binding and extension fields remain proposals until registry/privacy approval.
// Existing publicEnquiries is the unique source reservation; no parallel raw-contact store.
import {createHash,randomUUID} from 'node:crypto';
import {validatePersistedCrmSource} from './crm-source.mjs';
import {collection as sourceCollection} from './firestore-store.mjs';
import {expiryMillis} from './lifecycle.mjs';
export const bindingPath='config/admissions-crm-online-acquisition-v1';
const bindingId=bindingPath.split('/')[1];
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v);
const rev=v=>Number.isSafeInteger(v)&&v>=1;
const exact=(o,k)=>o&&Object.getPrototypeOf(o)===Object.prototype&&Object.keys(o).length===k.length&&k.every(x=>Object.hasOwn(o,x));
const need=(ok,message='CRM intake unavailable')=>{if(!ok)throw Error(message);};
const scopeHash=s=>createHash('sha256').update(JSON.stringify([1,s.tenantId,s.organisationId,'online',null])).digest('hex');
const principalFields=['personId','authIdentityId','tenantId','organisationId','grantId','grantRevision'];
function approvedBinding(doc,principal,expectedRevision,registryCommit){
 need(doc?.configurationEntryId===bindingId&&doc.configurationKey===bindingId&&doc.scopeType==='platform'&&doc.tenantId===null&&rev(doc.revision)&&doc.revision===expectedRevision);
 const v=doc.value;
 const keys=['status','registryCommit','storageApproved','privacyApproved','retentionVerified','principal','scope','programmeBindings'];
 if(v&&Object.hasOwn(v,'qualificationApproved'))keys.push('qualificationApproved');
 if(v&&Object.hasOwn(v,'casePolicy'))keys.push('casePolicy');
 need(exact(v,keys)&&(!Object.hasOwn(v,'qualificationApproved')||typeof v.qualificationApproved==='boolean'));
 need(v.status==='approved'&&typeof registryCommit==='string'&&/^[a-f0-9]{40}$/.test(registryCommit)&&v.registryCommit===registryCommit&&v.storageApproved===true&&v.privacyApproved===true&&v.retentionVerified===true);
 need(exact(v.principal,principalFields)&&principal&&principalFields.every(k=>v.principal[k]===principal[k]));
 need(principalFields.every(k=>k==='grantRevision'?rev(principal[k]):uuid(principal[k])));
 const s=v.scope;
 need(exact(s,['tenantId','organisationId','channel','campusId'])&&s.tenantId===principal.tenantId&&uuid(s.organisationId)&&s.channel==='online'&&s.campusId===null);
 need(v.programmeBindings&&Object.getPrototypeOf(v.programmeBindings)===Object.prototype);
 return {scope:{...s,scopeKey:scopeHash(s)},programmes:v.programmeBindings,revision:doc.revision,principal:v.principal,qualificationApproved:v.qualificationApproved===true,casePolicy:v.casePolicy??null};
}
const inputKeys=['sourceRequestId','expectedBindingRevision'];
const leadStatuses=['received','qualified','closed'];
const instant=v=>typeof v==='string'&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString()===v;
const qualificationReasons=Object.freeze({qualified:['ready-for-counselling'],closed:['not-proceeding','unsuitable-for-counselling']});
const sameScope=(r,s)=>r&&['tenantId','organisationId','channel','campusId','scopeKey'].every(k=>r[k]===s[k]);
const sourceLink=(r,source)=>r?.sourceRequestId===source.requestId&&r.sourceReceipt===source.receipt&&r.sourceExpiresAt===source.expiresAt;
const validDelivery=d=>exact(d,['version','tenantId','organisationId','channel','campusId','scopeKey','sourceRequestId','sourceReceipt','sourceExpiresAt','leadId','inquiryId','programmeId','interestTrack'])&&d.version===1&&uuid(d.leadId)&&uuid(d.inquiryId)&&d.leadId!==d.inquiryId;
function checkExisting({delivery:d,source:s,scope,programmeId,lead,inquiry}){
 need(validDelivery(d)&&sameScope(d,scope)&&sourceLink(d,s)&&d.programmeId===programmeId&&d.interestTrack===s.programme);
 need(sameScope(lead,scope)&&sourceLink(lead,s)&&lead.leadId===d.leadId&&lead.programmeId===programmeId&&lead.interestTrack===s.programme&&rev(lead.revision));
 need(sameScope(inquiry,scope)&&sourceLink(inquiry,s)&&inquiry.inquiryId===d.inquiryId&&inquiry.leadId===d.leadId&&inquiry.programmeId===programmeId&&inquiry.interestTrack===s.programme);
 need(leadStatuses.includes(lead.status)&&lead.inquiryCount===1&&expiryMillis(lead.expiresAt)===Date.parse(s.expiresAt)&&expiryMillis(inquiry.expiresAt)===Date.parse(s.expiresAt)&&expiryMillis(lead.firstInquiryAt)===Date.parse(s.receivedAt)&&expiryMillis(lead.lastInquiryAt)===Date.parse(s.receivedAt)&&expiryMillis(inquiry.receivedAt)===Date.parse(s.receivedAt));
 return {leadId:d.leadId,inquiryId:d.inquiryId,revision:lead.revision,status:lead.status,sourceReceipt:s.receipt};
}
export function createProductionCrmIntake({db,authorize,rateSecret,registryCommit,enabled=false,now=Date.now,newId=randomUUID}={}){
 // authorize is a server-owned port: verify revoked Firebase ID token and all current
 // owner links in this same transaction, not a client-provided principal or cached grant.
 const guard=token=>need(enabled===true&&typeof authorize==='function'&&db&&typeof db.runTransaction==='function'&&typeof token==='string'&&token.length>0&&token.length<=8192);
 const readFrom=tx=>async path=>(await tx.get(db.doc(path))).data();
 async function currentBinding(tx,token,expectedRevision){
  const read=readFrom(tx),principal=await authorize({token,read}),marker=await read(bindingPath);
  const b=approvedBinding(marker,principal,expectedRevision??marker?.revision,registryCommit);
  const org=await read('organisations/'+b.scope.organisationId);
  need(org?.organisationId===b.scope.organisationId&&org.tenantId===b.scope.tenantId&&org.status==='active');
  return b;
 }
 async function resolve(tx,token,input,binding=null){
  const read=readFrom(tx),b=binding??await currentBinding(tx,token,input.expectedBindingRevision);
  const sourceRef=db.doc(sourceCollection+'/'+input.sourceRequestId),raw=(await tx.get(sourceRef)).data();
  const source=validatePersistedCrmSource({id:input.sourceRequestId,record:raw,rateSecret,asOf:now()});
  need(Object.hasOwn(b.programmes,source.programme));
  const programmeId=b.programmes[source.programme];need(uuid(programmeId));
  const programme=await read('programmes/'+programmeId);
  need(programme?.programmeId===programmeId&&programme.ownerTenantId===b.scope.tenantId&&programme.status==='active');
  let existing=null,leadRecord=null;
  if(Object.hasOwn(raw,'crmDelivery')){
   const delivery=raw.crmDelivery;
   need(validDelivery(delivery)&&sameScope(delivery,b.scope)&&sourceLink(delivery,source)&&delivery.programmeId===programmeId&&delivery.interestTrack===source.programme);
   const [lead,inquiry]=await Promise.all([read('leads/'+delivery.leadId),read('leads/'+delivery.leadId+'/inquiries/'+delivery.inquiryId)]);
   existing=checkExisting({delivery,source,scope:b.scope,programmeId,lead,inquiry});leadRecord=lead;
  }
  return {b,sourceRef,source,programmeId,existing,leadRecord};
 }
 // Case authority is distinct from acquisition, and assignment is separately approved.
 // Cycle and programme-course relationship remain explicit configuration proposals.
 function casePolicy(b){
  const p=b.casePolicy;
  need(exact(p,['openApproved','assignmentApproved','offerings','counsellors'])&&p.openApproved===true&&typeof p.assignmentApproved==='boolean'&&p.offerings&&Object.getPrototypeOf(p.offerings)===Object.prototype&&p.counsellors&&Object.getPrototypeOf(p.counsellors)===Object.prototype);
  return p;
 }
 async function qualifiedLead(tx,token,b,leadId){
  const read=readFrom(tx),row=await read('leads/'+leadId);
  need(sameScope(row,b.scope)&&row.leadId===leadId&&uuid(row.sourceRequestId)&&row.status==='qualified');
  const resolved=await resolve(tx,token,{sourceRequestId:row.sourceRequestId,expectedBindingRevision:b.revision},b);
  need(resolved.existing?.leadId===leadId&&resolved.leadRecord.revision===row.revision);
  const q=row.qualification,t=now();
  need(q&&uuid(q.decisionId)&&q.decision==='qualified'&&q.reason==='ready-for-counselling'&&q.resultRevision===row.revision&&q.sourceRevision===row.revision-1&&uuid(q.actorPersonId)&&/^[a-f0-9]{64}$/.test(q.fingerprint??'')&&expiryMillis(q.recordedAt)>=Date.parse(resolved.source.receivedAt)&&expiryMillis(q.recordedAt)<=t);
  const audit=await read('auditLogs/'+q.decisionId);
  need(audit?.auditEventId===q.decisionId&&audit.scopeType==='tenant'&&audit.tenantId===b.scope.tenantId&&audit.actorPersonId===q.actorPersonId&&audit.action==='crm-lead-qualified'&&audit.entityReference===leadId&&expiryMillis(audit.occurredAt)===expiryMillis(q.recordedAt));
  return {...resolved,row};
 }
 async function mappedOffering(tx,b,lead,offeringId,cycleId){
  const p=casePolicy(b),m=Object.hasOwn(p.offerings,lead.source.programme)?p.offerings[lead.source.programme]:null;
  need(exact(m,['programmeId','courseId','offeringId','cycleId','startsAt','endsAt'])&&m.programmeId===lead.programmeId&&uuid(m.courseId)&&uuid(m.offeringId)&&uuid(m.cycleId)&&m.offeringId===offeringId&&m.cycleId===cycleId&&instant(m.startsAt)&&instant(m.endsAt));
  const t=now();need(Date.parse(m.startsAt)<=t&&t<Date.parse(m.endsAt));
  const read=readFrom(tx),[course,offering]=await Promise.all([read('courses/'+m.courseId),read('deliveryOfferings/'+m.offeringId)]);
  need(course?.courseId===m.courseId&&course.ownerTenantId===b.scope.tenantId&&course.status==='active');
  need(offering?.deliveryOfferingId===m.offeringId&&offering.courseId===m.courseId&&offering.tenantId===b.scope.tenantId&&offering.organisationId===b.scope.organisationId&&offering.campusId===null&&offering.deliveryChannel==='online'&&offering.status==='active');
  return m;
 }
 function auditMatches(a,id,b,actor,action,entity,recordedAt){
  return a?.auditEventId===id&&a.scopeType==='tenant'&&a.tenantId===b.scope.tenantId&&a.actorPersonId===actor&&a.action===action&&a.entityReference===entity&&expiryMillis(a.occurredAt)===expiryMillis(recordedAt);
 }
 function auditRecord(id,b,action,entity,at){return {auditEventId:id,scopeType:'tenant',tenantId:b.scope.tenantId,actorPersonId:b.principal.personId,action,entityReference:entity,occurredAt:at};}
 function fingerprint(b,action,input,source){return createHash('sha256').update(JSON.stringify([1,b.scope.scopeKey,b.revision,b.principal.grantId,b.principal.grantRevision,b.principal.personId,action,input,source.receipt])).digest('hex');}
 function caseView(c){return {admissionCaseId:c.admissionCaseId,leadId:c.leadId,offeringId:c.offeringId,cycleId:c.cycleId,status:c.status,revision:c.revision,counsellorId:c.assignedPersonId,admissionConfirmed:false,enrollmentConfirmed:false};}
 async function loadCase(tx,token,b,id){
  const read=readFrom(tx),c=await read('admissionCases/'+id);
  need(sameScope(c,b.scope)&&c.admissionCaseId===id&&uuid(c.leadId)&&uuid(c.offeringId)&&uuid(c.cycleId)&&rev(c.revision)&&['opened','assigned'].includes(c.status)&&c.learnerProfileId===null&&c.actualAdmission===false);
  const lead=await qualifiedLead(tx,token,b,c.leadId);
  need(lead.row.admissionCaseId===id&&c.qualificationDecisionId===lead.row.qualification.decisionId&&c.leadRevision===lead.row.revision&&sourceLink(c,lead.source)&&expiryMillis(c.expiresAt)===Date.parse(lead.source.expiresAt));
  need(c.openEvidence&&uuid(c.openEvidence.requestId)&&uuid(c.openEvidence.actorPersonId)&&/^[a-f0-9]{64}$/.test(c.openEvidence.fingerprint??'')&&expiryMillis(c.openedAt)===expiryMillis(c.openEvidence.recordedAt));
  need(auditMatches(await read('auditLogs/'+c.openEvidence.requestId),c.openEvidence.requestId,b,c.openEvidence.actorPersonId,'crm-case-opened',id,c.openedAt));
  need(c.status==='opened'?c.revision===1&&c.assignedPersonId===null&&!Object.hasOwn(c,'assignment'):c.revision===2&&uuid(c.assignedPersonId)&&c.assignment?.counsellorId===c.assignedPersonId&&uuid(c.assignment.requestId)&&uuid(c.assignment.actorPersonId)&&/^[a-f0-9]{64}$/.test(c.assignment.fingerprint??''));
  if(c.status==='assigned')need(auditMatches(await read('auditLogs/'+c.assignment.requestId),c.assignment.requestId,b,c.assignment.actorPersonId,'crm-case-assigned',id,c.assignment.recordedAt));
  await mappedOffering(tx,b,lead,c.offeringId,c.cycleId);
  return {c,lead};
 }
 async function eligibleCounsellor(tx,b,id){
  const p=casePolicy(b);need(p.assignmentApproved&&Object.hasOwn(p.counsellors,id));
  const m=p.counsellors[id];need(exact(m,['roleAssignmentId','organisationMembershipId','tenantMembershipId'])&&Object.values(m).every(uuid));
  const read=readFrom(tx),[person,role,org,tenant]=await Promise.all([read('people/'+id),read('roleAssignments/'+m.roleAssignmentId),read('organisationMemberships/'+m.organisationMembershipId),read('tenantMemberships/'+m.tenantMembershipId)]);
  const t=now(),current=x=>x?.status==='active'&&Number.isFinite(expiryMillis(x.effectiveStartAt))&&expiryMillis(x.effectiveStartAt)<=t&&(x.effectiveEndAt===null||expiryMillis(x.effectiveEndAt)>t);
  need(person?.personId===id&&person.kind==='adult'&&person.status==='active'&&role?.roleAssignmentId===m.roleAssignmentId&&role.personId===id&&role.role==='academy-counsellor'&&role.scopeType==='organisation'&&role.scopeId===b.scope.organisationId&&role.status==='active');
  need(org?.organisationMembershipId===m.organisationMembershipId&&org.personId===id&&org.organisationId===b.scope.organisationId&&current(org));
  need(tenant?.tenantMembershipId===m.tenantMembershipId&&tenant.personId===id&&tenant.tenantId===b.scope.tenantId&&current(tenant));
  return m;
 }
 const validateInput=input=>need(exact(input,inputKeys)&&uuid(input.sourceRequestId)&&rev(input.expectedBindingRevision));
 return Object.freeze({
  async context(token,input){
   guard(token);need(exact(input,[]));
   return db.runTransaction(async tx=>{
    const b=await currentBinding(tx,token,null);
    return {bindingRevision:b.revision,scope:{organisationId:b.scope.organisationId,channel:b.scope.channel},programmes:Object.keys(b.programmes),operations:['inspect-online-source','deliver-online-source','list-online-leads',...(b.qualificationApproved?['qualify-online-lead']:[]),...(b.casePolicy?.openApproved===true?['open-online-case','get-online-case']:[]),...(b.casePolicy?.openApproved===true&&b.casePolicy.assignmentApproved===true?['assign-online-case']:[])]};
   },{readOnly:true});
  },
  // Production directory uses the same canonical candidates and authority as intake.
  // No unscoped fallback, cross-scope aggregation or contact data. Composite index
  // scopeKey/status/lastInquiryAt DESC remains subject to storage approval.
  async listLeads(token,input){
   guard(token);need(exact(input,['expectedBindingRevision','status','limit','after'])&&rev(input.expectedBindingRevision)&&leadStatuses.includes(input.status)&&Number.isSafeInteger(input.limit)&&input.limit>=1&&input.limit<=10&&(input.after===null||uuid(input.after)));
   return db.runTransaction(async tx=>{
    const b=await currentBinding(tx,token,input.expectedBindingRevision),asOf=now();
    need(Number.isSafeInteger(asOf)&&asOf>=0);
    let query=db.collection('leads').where('scopeKey','==',b.scope.scopeKey).where('status','==',input.status).orderBy('lastInquiryAt','desc').orderBy('__name__','desc');
    const validateRow=(row,id)=>need(sameScope(row,b.scope)&&row.leadId===id&&uuid(id)&&row.status===input.status&&Number.isFinite(expiryMillis(row.lastInquiryAt))&&rev(row.revision));
    if(input.after!==null){
     const cursor=await tx.get(db.doc('leads/'+input.after));validateRow(cursor.data(),input.after);
     query=query.startAfter(cursor);
    }
    const page=await tx.get(query.limit(input.limit+1));
    need(Array.isArray(page.docs)&&page.docs.length<=input.limit+1);
    const window=page.docs.slice(0,input.limit),records=[];let excluded=0;
    for(const doc of window){
     const row=doc.data();validateRow(row,doc.id);
     // TTL cleanup is eventual; expired rows must not be returned. A missing,
     // revoked or altered source cannot authorize contact or lead visibility.
     if(!Number.isFinite(expiryMillis(row.expiresAt))||expiryMillis(row.expiresAt)<=asOf){excluded++;continue;}
     need(uuid(row.sourceRequestId));
     const raw=(await tx.get(db.doc(sourceCollection+'/'+row.sourceRequestId))).data();
     if(!raw||!Number.isFinite(expiryMillis(raw.expiresAt))||expiryMillis(raw.expiresAt)<=asOf||raw.consent?.callbackRequested!==true||raw.state!=='new'){excluded++;continue;}
     const resolved=await resolve(tx,token,{sourceRequestId:row.sourceRequestId,expectedBindingRevision:b.revision},b);
     need(resolved.existing?.leadId===doc.id&&resolved.existing.status===input.status&&resolved.existing.revision===row.revision&&row.inquiryCount===1&&expiryMillis(row.expiresAt)===Date.parse(resolved.source.expiresAt));
     const first=expiryMillis(row.firstInquiryAt),last=expiryMillis(row.lastInquiryAt);
     need(Number.isFinite(first)&&first<=last&&last<=asOf);
     records.push({leadId:doc.id,status:row.status,revision:row.revision,interestTrack:row.interestTrack,inquiryCount:row.inquiryCount,firstInquiryAt:new Date(first).toISOString(),lastInquiryAt:new Date(last).toISOString(),level:resolved.source.level,contactVerified:false,marketingAuthorized:false});
    }
    return {bindingRevision:b.revision,status:input.status,records,nextCursor:page.docs.length>input.limit?window.at(-1).id:null,scanned:window.length,excluded,pageOnly:true};
   },{readOnly:true});
  },
  // One terminal qualification decision for the first online acquisition slice.
  // The embedded evidence and existing audit collection are proposed bindings.
  // No assertion of verified contact, admission, enrollment or marketing consent.
  async qualify(token,input){
   guard(token);need(exact(input,['requestId','leadId','expectedBindingRevision','expectedRevision','decision','reason'])&&uuid(input.requestId)&&uuid(input.leadId)&&rev(input.expectedBindingRevision)&&rev(input.expectedRevision)&&input.expectedRevision<Number.MAX_SAFE_INTEGER&&Object.hasOwn(qualificationReasons,input.decision)&&qualificationReasons[input.decision].includes(input.reason));
   return db.runTransaction(async tx=>{
    const b=await currentBinding(tx,token,input.expectedBindingRevision);
    need(b.qualificationApproved);
    const read=readFrom(tx),leadRef=db.doc('leads/'+input.leadId),row=await read('leads/'+input.leadId);
    need(sameScope(row,b.scope)&&row.leadId===input.leadId&&uuid(row.sourceRequestId));
    const {existing,source,leadRecord}=await resolve(tx,token,{sourceRequestId:row.sourceRequestId,expectedBindingRevision:b.revision},b);
    need(existing?.leadId===input.leadId&&leadRecord.revision===row.revision);
    const actor=b.principal.personId,auditRef=db.doc('auditLogs/'+input.requestId),oldAudit=await read('auditLogs/'+input.requestId);
    const action='crm-lead-'+input.decision;
    const fingerprint=createHash('sha256').update(JSON.stringify([1,b.scope.scopeKey,b.revision,b.principal.grantId,b.principal.grantRevision,actor,input.leadId,input.expectedRevision,input.decision,input.reason,source.receipt])).digest('hex');
    const evidence=row.qualification;
    const result={leadId:input.leadId,decisionId:input.requestId,status:input.decision,revision:input.expectedRevision+1,contactVerified:false,admissionConfirmed:false,marketingAuthorized:false};
    if(oldAudit!==undefined||Object.hasOwn(row,'qualification')){
     // The request UUID is globally reserved in auditLogs; changed actor, scope,
     // decision, reason or revision cannot replay or overwrite that reservation.
     need(evidence&&evidence.decisionId===input.requestId&&evidence.fingerprint===fingerprint&&evidence.actorPersonId===actor&&evidence.decision===input.decision&&evidence.reason===input.reason&&evidence.sourceRevision===input.expectedRevision&&evidence.resultRevision===result.revision&&row.status===result.status&&row.revision===result.revision);
     need(oldAudit?.auditEventId===input.requestId&&oldAudit.scopeType==='tenant'&&oldAudit.tenantId===b.scope.tenantId&&oldAudit.actorPersonId===actor&&oldAudit.action===action&&oldAudit.entityReference===input.leadId&&expiryMillis(oldAudit.occurredAt)===expiryMillis(evidence.recordedAt));
     return {...result,replayed:true};
    }
    need(row.status==='received'&&row.revision===input.expectedRevision&&source.callbackRequested===true);
    const asOf=now();need(Number.isSafeInteger(asOf)&&asOf>=Date.parse(source.receivedAt)&&asOf<Date.parse(source.expiresAt));
    const recordedAt=new Date(asOf);
    const qualification={decisionId:input.requestId,decision:input.decision,reason:input.reason,sourceRevision:row.revision,resultRevision:result.revision,actorPersonId:actor,recordedAt,fingerprint};
    tx.create(auditRef,{auditEventId:input.requestId,scopeType:'tenant',tenantId:b.scope.tenantId,actorPersonId:actor,action,entityReference:input.leadId,occurredAt:recordedAt});
    tx.update(leadRef,{status:result.status,revision:result.revision,qualification});
    return {...result,replayed:false};
   });
  },
  async openCase(token,input){
   guard(token);need(exact(input,['requestId','leadId','expectedBindingRevision','expectedRevision','offeringId','cycleId'])&&[input.requestId,input.leadId,input.offeringId,input.cycleId].every(uuid)&&rev(input.expectedBindingRevision)&&rev(input.expectedRevision));
   const id=newId();need(uuid(id)&&id!==input.requestId&&id!==input.leadId);
   return db.runTransaction(async tx=>{
    const b=await currentBinding(tx,token,input.expectedBindingRevision);casePolicy(b);
    const lead=await qualifiedLead(tx,token,b,input.leadId);need(lead.row.revision===input.expectedRevision);
    await mappedOffering(tx,b,lead,input.offeringId,input.cycleId);
    const read=readFrom(tx),old=await read('auditLogs/'+input.requestId),actor=b.principal.personId;
    const fp=fingerprint(b,'open-case',[input.requestId,input.leadId,input.expectedRevision,input.offeringId,input.cycleId],lead.source);
    if(Object.hasOwn(lead.row,'admissionCaseId')||old!==undefined){
     need(uuid(lead.row.admissionCaseId));const {c}=await loadCase(tx,token,b,lead.row.admissionCaseId);
     need(c.openEvidence.requestId===input.requestId&&c.openEvidence.actorPersonId===actor&&c.openEvidence.fingerprint===fp&&auditMatches(old,input.requestId,b,actor,'crm-case-opened',c.admissionCaseId,c.openedAt));
     return {...caseView(c),status:'opened',revision:1,counsellorId:null,replayed:true};
    }
    const at=new Date(now());need(at.getTime()<Date.parse(lead.source.expiresAt)&&at.getTime()>=expiryMillis(lead.row.qualification.recordedAt));
    const c={...b.scope,admissionCaseId:id,leadId:input.leadId,programmeId:lead.programmeId,offeringId:input.offeringId,cycleId:input.cycleId,qualificationDecisionId:lead.row.qualification.decisionId,leadRevision:lead.row.revision,sourceRequestId:lead.source.requestId,sourceReceipt:lead.source.receipt,sourceExpiresAt:lead.source.expiresAt,expiresAt:new Date(lead.source.expiresAt),openedAt:at,learnerProfileId:null,assignedPersonId:null,actualAdmission:false,status:'opened',revision:1,openEvidence:{requestId:input.requestId,actorPersonId:actor,fingerprint:fp,recordedAt:at}};
    tx.create(db.doc('admissionCases/'+id),c);tx.create(db.doc('auditLogs/'+input.requestId),auditRecord(input.requestId,b,'crm-case-opened',id,at));
    // Immutable one-case reservation. Qualification revision is independent of case revision.
    tx.update(db.doc('leads/'+input.leadId),{admissionCaseId:id});
    return {...caseView(c),replayed:false};
   });
  },
  async getCase(token,input){
   guard(token);need(exact(input,['admissionCaseId','expectedBindingRevision'])&&uuid(input.admissionCaseId)&&rev(input.expectedBindingRevision));
   return db.runTransaction(async tx=>{const b=await currentBinding(tx,token,input.expectedBindingRevision);casePolicy(b);const {c}=await loadCase(tx,token,b,input.admissionCaseId);return caseView(c);},{readOnly:true});
  },
  async assignCase(token,input){
   guard(token);need(exact(input,['requestId','admissionCaseId','expectedBindingRevision','expectedRevision','counsellorId'])&&[input.requestId,input.admissionCaseId,input.counsellorId].every(uuid)&&rev(input.expectedBindingRevision)&&input.expectedRevision===1);
   return db.runTransaction(async tx=>{
    const b=await currentBinding(tx,token,input.expectedBindingRevision);need(casePolicy(b).assignmentApproved);
    const {c,lead}=await loadCase(tx,token,b,input.admissionCaseId),m=await eligibleCounsellor(tx,b,input.counsellorId),old=await readFrom(tx)('auditLogs/'+input.requestId),actor=b.principal.personId;
    const fp=fingerprint(b,'assign-case',[input.requestId,input.admissionCaseId,input.expectedRevision,input.counsellorId,m.roleAssignmentId,m.organisationMembershipId,m.tenantMembershipId],lead.source);
    if(c.status==='assigned'||old!==undefined){
     need(c.status==='assigned'&&c.assignment.requestId===input.requestId&&c.assignment.actorPersonId===actor&&c.assignment.fingerprint===fp&&c.assignedPersonId===input.counsellorId&&auditMatches(old,input.requestId,b,actor,'crm-case-assigned',c.admissionCaseId,c.assignment.recordedAt));
     return {...caseView(c),replayed:true};
    }
    need(c.status==='opened'&&c.revision===1&&c.assignedPersonId===null);
    const at=new Date(now());need(at.getTime()>=expiryMillis(c.openedAt)&&at.getTime()<Date.parse(lead.source.expiresAt));
    const patch={status:'assigned',revision:2,assignedPersonId:input.counsellorId,assignment:{requestId:input.requestId,counsellorId:input.counsellorId,actorPersonId:actor,roleAssignmentId:m.roleAssignmentId,organisationMembershipId:m.organisationMembershipId,tenantMembershipId:m.tenantMembershipId,recordedAt:at,fingerprint:fp}};
    // Allocation is operational metadata, never a grant of access or admission.
    tx.create(db.doc('auditLogs/'+input.requestId),auditRecord(input.requestId,b,'crm-case-assigned',c.admissionCaseId,at));tx.update(db.doc('admissionCases/'+c.admissionCaseId),patch);
    return {...caseView({...c,...patch}),replayed:false};
   });
  },
  async inspect(token,input){
   guard(token);validateInput(input);
   return db.runTransaction(async tx=>{
    const {source,existing}=await resolve(tx,token,input);
    return {...source,deliveryState:existing?'delivered':'pending',lead:existing};
   },{readOnly:true});
  },
  async deliver(token,input){
   guard(token);validateInput(input);
   const leadId=newId(),inquiryId=newId();
   need(uuid(leadId)&&uuid(inquiryId)&&leadId!==inquiryId);
   return db.runTransaction(async tx=>{
    const {b,sourceRef,source,programmeId,existing}=await resolve(tx,token,input);
    if(existing)return {...existing,replayed:true};
    need(![source.requestId,source.receipt].includes(leadId)&&![source.requestId,source.receipt].includes(inquiryId));
    const link={sourceRequestId:source.requestId,sourceReceipt:source.receipt,sourceExpiresAt:source.expiresAt};
    const partition={...b.scope,...link,programmeId,interestTrack:source.programme};
    const receivedAt=new Date(source.receivedAt),expiresAt=new Date(source.expiresAt);
    // Never copy names/mobile, infer family identity, grant marketing, or create an admission.
    const lead={...partition,leadId,status:'received',revision:1,firstInquiryAt:receivedAt,lastInquiryAt:receivedAt,inquiryCount:1,expiresAt};
    const inquiry={...partition,inquiryId,leadId,source:'website',campaignId:null,receivedAt,expiresAt};
    const marker={version:1,...partition,leadId,inquiryId};
    // Firestore transaction: both creates and source reservation commit together.
    // A competing delivery retries on the source document and returns the existing result.
    tx.create(db.doc('leads/'+leadId),lead);
    tx.create(db.doc('leads/'+leadId+'/inquiries/'+inquiryId),inquiry);
    tx.update(sourceRef,{crmDelivery:marker});
    return {leadId,inquiryId,revision:1,status:'received',sourceReceipt:source.receipt,replayed:false};
   });
  }
 });
}
