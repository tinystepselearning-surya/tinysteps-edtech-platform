// Production-shaped online acquisition candidate. No HTTP export or live activation.
// The binding and extension fields remain proposals until registry/privacy approval.
// Existing publicEnquiries is the unique source reservation; no parallel raw-contact store.
import {createHash,randomUUID} from 'node:crypto';
import {validatePersistedCrmSource,validatePersistedCampusSource} from './crm-source.mjs';
import {physicalNormalized,newPhysicalSource,validatePhysicalSource,physicalProgrammes} from './crm-physical-source.mjs';
import {collection as sourceCollection} from './firestore-store.mjs';
import {expiryMillis,validRetentionDays} from './lifecycle.mjs';
export const bindingPath='config/admissions-crm-online-acquisition-v1';
export const physicalBindingPath='config/admissions-crm-physical-acquisition-v1';
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v);
const rev=v=>Number.isSafeInteger(v)&&v>=1;
const exact=(o,k)=>o&&Object.getPrototypeOf(o)===Object.prototype&&Object.keys(o).length===k.length&&k.every(x=>Object.hasOwn(o,x));
const need=(ok,message='CRM intake unavailable')=>{if(!ok)throw Error(message);};
// Only explicit pre-write command rejection is classified as definitive. SDK,
// authority, source and receipt integrity failures remain unconfirmed.
const rejectCommand=ok=>{if(!ok){const e=Error('Command rejected before write');e.code='CRM_COMMAND_REJECTED';throw e;}};
const scopeHash=s=>createHash('sha256').update(JSON.stringify([1,s.tenantId,s.organisationId,s.channel,null])).digest('hex');
// Explicit opt-in for unresolved physical enquiry preferences; no synthetic programme IDs.
const physicalPreferenceOptions=Object.freeze({eapcet:['tg-eapcet','ap-eapcet'],undecided:['mpc','bipc','mec','cec','jee','neet','tg-eapcet','ap-eapcet']});
const principalFields=['personId','authIdentityId','tenantId','organisationId','grantId','grantRevision'];
function approvedBinding(doc,principal,expectedRevision,registryCommit,channel){
 const bindingId=(channel==='physical'?physicalBindingPath:bindingPath).split('/')[1];
 need(doc?.configurationEntryId===bindingId&&doc.configurationKey===bindingId&&doc.scopeType==='platform'&&doc.tenantId===null&&rev(doc.revision)&&doc.revision===expectedRevision);
 const v=doc.value;
 const keys=['status','registryCommit','storageApproved','privacyApproved','retentionVerified','principal','scope','programmeBindings'];
 if(v&&Object.hasOwn(v,'preferenceBindings'))keys.push('preferenceBindings');
 if(v&&Object.hasOwn(v,'qualificationApproved'))keys.push('qualificationApproved');
 if(v&&Object.hasOwn(v,'casePolicy'))keys.push('casePolicy');
 if(v&&Object.hasOwn(v,'contactAccessApproved'))keys.push('contactAccessApproved');
 if(v&&Object.hasOwn(v,'campusWebApproved'))keys.push('campusWebApproved');
 need(!Object.hasOwn(v??{},'campusWebApproved')||(channel==='physical'&&typeof v.campusWebApproved==='boolean'));
 need(exact(v,keys)&&(!Object.hasOwn(v,'qualificationApproved')||typeof v.qualificationApproved==='boolean')&&(!Object.hasOwn(v,'contactAccessApproved')||typeof v.contactAccessApproved==='boolean'));
 need(v.status==='approved'&&typeof registryCommit==='string'&&/^[a-f0-9]{40}$/.test(registryCommit)&&v.registryCommit===registryCommit&&v.storageApproved===true&&v.privacyApproved===true&&v.retentionVerified===true);
 need(exact(v.principal,principalFields)&&principal&&principalFields.every(k=>v.principal[k]===principal[k]));
 need(principalFields.every(k=>k==='grantRevision'?rev(principal[k]):uuid(principal[k])));
 const s=v.scope;
 need(exact(s,['tenantId','organisationId','channel','campusId'])&&s.tenantId===principal.tenantId&&uuid(s.organisationId)&&s.channel===channel&&s.campusId===null);
 need(v.programmeBindings&&Object.getPrototypeOf(v.programmeBindings)===Object.prototype);
 const preferences=v.preferenceBindings??{};
 if(Object.hasOwn(v,'preferenceBindings')){
  need(channel==='physical'&&exact(preferences,Object.keys(physicalPreferenceOptions)));
  for(const [key,allowed] of Object.entries(physicalPreferenceOptions)){
   need(!Object.hasOwn(v.programmeBindings,key)&&Array.isArray(preferences[key])&&preferences[key].length===allowed.length&&allowed.every((k,i)=>preferences[key][i]===k&&Object.hasOwn(v.programmeBindings,k)&&uuid(v.programmeBindings[k])));
  }
 }
 return {scope:{...s,scopeKey:scopeHash(s)},programmes:v.programmeBindings,preferences,revision:doc.revision,principal:v.principal,qualificationApproved:v.qualificationApproved===true,casePolicy:v.casePolicy??null,contactAccessApproved:v.contactAccessApproved===true,campusWebApproved:v.campusWebApproved===true};
}
const inputKeys=['sourceRequestId','expectedBindingRevision'];
const leadStatuses=['received','qualified','closed'];
const instant=v=>typeof v==='string'&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString()===v;
const workflowBuckets=Object.freeze(['new','contacted','follow-up','interested','closed']);
const closureReasons=Object.freeze(['not-interested','not-proceeding','duplicate-enquiry','other']);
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
export function createProductionCrmIntake({db,authorize,rateSecret,registryCommit,enabled=false,channel='online',physicalRetentionDays,now=Date.now,newId=randomUUID}={}){
 // authorize is a server-owned port: verify revoked Firebase ID token and all current
 // owner links in this same transaction, not a client-provided principal or cached grant.
 const guard=token=>need(['online','physical'].includes(channel)&&enabled===true&&typeof authorize==='function'&&db&&typeof db.runTransaction==='function'&&typeof token==='string'&&token.length>0&&token.length<=8192);
 // A cache belongs to exactly one invocation of a transaction callback. It
 // never survives a retry, request, token change or authority revision.
 const reads=new WeakMap();
 const beginRead=tx=>{reads.set(tx,new Map());};
 const readFrom=tx=>async path=>{
  const cache=reads.get(tx);need(cache);
  if(!cache.has(path))cache.set(path,Promise.resolve().then(()=>tx.get(db.doc(path))).then(s=>s.data()));
  return cache.get(path);
 };
 const seedRead=(tx,path,value)=>{const cache=reads.get(tx);need(cache);if(!cache.has(path))cache.set(path,Promise.resolve(value));};
 const run=(fn,options)=>db.runTransaction(tx=>{beginRead(tx);return fn(tx);},options);
 async function currentBinding(tx,token,expectedRevision){
  const read=readFrom(tx),principal=await authorize({token,read}),marker=await read(channel==='physical'?physicalBindingPath:bindingPath);
  const b=approvedBinding(marker,principal,expectedRevision??marker?.revision,registryCommit,channel);
  const org=await read('organisations/'+b.scope.organisationId);
  need(org?.organisationId===b.scope.organisationId&&org.tenantId===b.scope.tenantId&&org.status==='active');
  return {...b,owner:typeof principal.displayName==='string'&&principal.displayName.trim()&&principal.displayName.length<=100?{displayName:principal.displayName}:null};
 }
 async function resolve(tx,token,input,binding=null){
  const read=readFrom(tx),b=binding??await currentBinding(tx,token,input.expectedBindingRevision);
  const sourceRef=db.doc(sourceCollection+'/'+input.sourceRequestId),raw=await read(sourceCollection+'/'+input.sourceRequestId);
  const key=raw?.programme;need(typeof key==='string');
  const preference=Object.hasOwn(b.preferences,key);
  let programmeId,selection=null;
  if(preference){
   need(channel==='physical'&&(raw.version===5?b.campusWebApproved:raw.version===4&&b.contactAccessApproved&&raw.programmeId===null));
   if(Object.hasOwn(raw,'crmPreferenceResolution')){
    const v=raw.crmPreferenceResolution;
    need(exact(v,['requestId','selectedProgramme','actorPersonId','recordedAt'])&&uuid(v.requestId)&&uuid(v.actorPersonId)&&b.preferences[key].includes(v.selectedProgramme)&&Object.hasOwn(raw,'crmDelivery'));
    const audit=await read('auditLogs/'+v.requestId);
    need(Number.isFinite(expiryMillis(v.recordedAt))&&expiryMillis(v.recordedAt)>=expiryMillis(raw.receivedAt)&&expiryMillis(v.recordedAt)<expiryMillis(raw.expiresAt));
    need(auditMatches(audit,v.requestId,b,v.actorPersonId,'crm-preference-resolved',raw.crmDelivery.leadId,v.recordedAt)&&expiryMillis(audit.crmExpiresAt)===expiryMillis(raw.expiresAt)&&exact(audit.crmPreferenceReceipt,['originalProgramme','selectedProgramme','sourceRequestId','programmeId'])&&audit.crmPreferenceReceipt.originalProgramme===key&&audit.crmPreferenceReceipt.selectedProgramme===v.selectedProgramme&&audit.crmPreferenceReceipt.sourceRequestId===input.sourceRequestId&&audit.crmPreferenceReceipt.programmeId===b.programmes[v.selectedProgramme]);
    if(Object.hasOwn(input,'selectedProgramme'))rejectCommand(input.selectedProgramme===v.selectedProgramme&&input.resolutionRequestId===v.requestId&&v.actorPersonId===b.principal.personId);
    selection=v;programmeId=b.programmes[v.selectedProgramme];
   }else{
    need(!Object.hasOwn(raw,'crmDelivery'));
    if(Object.hasOwn(input,'selectedProgramme')){
     rejectCommand(b.preferences[key].includes(input.selectedProgramme)&&uuid(input.resolutionRequestId));
     programmeId=b.programmes[input.selectedProgramme];
     need(await read('auditLogs/'+input.resolutionRequestId)===undefined);
     selection={requestId:input.resolutionRequestId,selectedProgramme:input.selectedProgramme,actorPersonId:b.principal.personId,recordedAt:new Date(now())};
    }else programmeId=null;
   }
  }else{
   need(Object.hasOwn(b.programmes,key)&&!Object.hasOwn(raw,'crmPreferenceResolution'));
   rejectCommand(!Object.hasOwn(input,'selectedProgramme'));
   programmeId=b.programmes[key];
  }
  if(programmeId!==null)need(uuid(programmeId));
  if(channel==='physical'&&raw?.version===5)need(b.campusWebApproved);
  const source=channel==='physical'&&raw?.version===5?validatePersistedCampusSource({id:input.sourceRequestId,record:raw,rateSecret,asOf:now()}):channel==='physical'?validatePhysicalSource({id:input.sourceRequestId,record:raw,rateSecret,asOf:now(),scope:b.scope,programmeId:preference?null:programmeId,allowPendingPreference:preference}):validatePersistedCrmSource({id:input.sourceRequestId,record:raw,rateSecret,asOf:now()});
  if(programmeId!==null){
   const programme=await read('programmes/'+programmeId);
   need(programme?.programmeId===programmeId&&programme.ownerTenantId===b.scope.tenantId&&programme.status==='active');
  }
  let existing=null,leadRecord=null;
  if(Object.hasOwn(raw,'crmDelivery')){
   const delivery=raw.crmDelivery;
   need(validDelivery(delivery)&&sameScope(delivery,b.scope)&&sourceLink(delivery,source)&&delivery.programmeId===programmeId&&delivery.interestTrack===source.programme);
   const [lead,inquiry]=await Promise.all([read('leads/'+delivery.leadId),read('leads/'+delivery.leadId+'/inquiries/'+delivery.inquiryId)]);
   existing=checkExisting({delivery,source,scope:b.scope,programmeId,lead,inquiry});leadRecord=lead;
  }
  return {b,sourceRef,source,programmeId,existing,leadRecord,raw,selection,preference};
 }
 // First release: the verified administrator manages the whole workflow. No staff assignment.
 // Cycle and programme-course relationship remain explicit configuration proposals.
 function casePolicy(b){
  need(channel==='online');const p=b.casePolicy;
  need(exact(p,['openApproved','offerings'])&&p.openApproved===true&&p.offerings&&Object.getPrototypeOf(p.offerings)===Object.prototype);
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
 function auditRecord(id,b,action,entity,at,source){return {auditEventId:id,scopeType:'tenant',tenantId:b.scope.tenantId,actorPersonId:b.principal.personId,action,entityReference:entity,occurredAt:at,crmExpiresAt:new Date(source.expiresAt)};}
 function fingerprint(b,action,input,source){return createHash('sha256').update(JSON.stringify([1,b.scope.scopeKey,b.revision,b.principal.grantId,b.principal.grantRevision,b.principal.personId,action,input,source.receipt])).digest('hex');}
 function workflowView(row){
  const w=row.workflow;
  if(w!==undefined){
   need(exact(w,['bucket','revision','nextFollowUpAt','closureReason','updatedAt','lastRequestId'])&&workflowBuckets.includes(w.bucket)&&rev(w.revision)&&uuid(w.lastRequestId)&&Number.isFinite(expiryMillis(w.updatedAt))&&(w.nextFollowUpAt===null||instant(w.nextFollowUpAt))&&(w.bucket==='closed'?closureReasons.includes(w.closureReason):w.closureReason===null)&&((w.bucket==='follow-up')===(w.nextFollowUpAt!==null)));
  }
  // Qualification and administrative workflow are independent. A qualification
  // closure is always displayed closed, never as an actionable follow-up.
  return {bucket:row.status==='closed'?'closed':w?.bucket??'new',revision:w?.revision??0,nextFollowUpAt:row.status==='closed'?null:w?.nextFollowUpAt??null,closureReason:row.status==='closed'?'qualification-closed':w?.closureReason??null,updatedAt:w?new Date(expiryMillis(w.updatedAt)).toISOString():null};
 }
 function caseView(c){return {admissionCaseId:c.admissionCaseId,leadId:c.leadId,offeringId:c.offeringId,cycleId:c.cycleId,status:c.status,revision:c.revision,managedBy:'admin',admissionConfirmed:false,enrollmentConfirmed:false};}
 async function operationalLead(tx,token,b,leadId){
  const row=await readFrom(tx)('leads/'+leadId);
  need(sameScope(row,b.scope)&&row.leadId===leadId&&uuid(row.sourceRequestId));
  const resolved=await resolve(tx,token,{sourceRequestId:row.sourceRequestId,expectedBindingRevision:b.revision},b);
  need(resolved.existing?.leadId===leadId&&resolved.leadRecord.revision===row.revision);
  return {...resolved,row,workflow:workflowView(row)};
 }
 async function loadCase(tx,token,b,id){
  const read=readFrom(tx),c=await read('admissionCases/'+id);
  need(sameScope(c,b.scope)&&c.admissionCaseId===id&&uuid(c.leadId)&&uuid(c.offeringId)&&uuid(c.cycleId)&&c.revision===1&&c.status==='opened'&&c.learnerProfileId===null&&c.assignedPersonId===null&&c.actualAdmission===false);
  const lead=await qualifiedLead(tx,token,b,c.leadId);
  need(lead.row.admissionCaseId===id&&c.qualificationDecisionId===lead.row.qualification.decisionId&&c.leadRevision===lead.row.revision&&sourceLink(c,lead.source)&&expiryMillis(c.expiresAt)===Date.parse(lead.source.expiresAt));
  need(c.openEvidence&&uuid(c.openEvidence.requestId)&&uuid(c.openEvidence.actorPersonId)&&/^[a-f0-9]{64}$/.test(c.openEvidence.fingerprint??'')&&expiryMillis(c.openedAt)===expiryMillis(c.openEvidence.recordedAt));
  need(auditMatches(await read('auditLogs/'+c.openEvidence.requestId),c.openEvidence.requestId,b,c.openEvidence.actorPersonId,'crm-case-opened',id,c.openedAt));
  need(!Object.hasOwn(c,'assignment'));
  await mappedOffering(tx,b,lead,c.offeringId,c.cycleId);
  return {c,lead};
 }
 const validateInput=input=>need(exact(input,inputKeys)&&uuid(input.sourceRequestId)&&rev(input.expectedBindingRevision));
 const inboxOrigin=channel==='physical'?'https://admissions.tinystepslearning.com':'https://academy.tinystepslearning.com',inboxVersion=channel==='physical'?5:3;
 const manualPendingEnabled=b=>channel==='physical'&&b.contactAccessApproved&&Object.keys(b.preferences).length>0;
 const inboxEnabled=b=>channel==='online'||b.campusWebApproved||manualPendingEnabled(b);
 const inboxVersions=b=>channel==='online'?[3]:[...(b.campusWebApproved?[5]:[]),...(manualPendingEnabled(b)?[4]:[])];
 const inboxQuery=b=>{
  const versions=inboxVersions(b);need(versions.length>0);
  return db.collection(sourceCollection).where('origin','==',inboxOrigin).where('version',versions.length===1?'==':'in',versions.length===1?versions[0]:versions).where('state','==','new');
 };
 const validateIncoming=(id,raw,asOf,b)=>{
  if(channel==='physical'&&raw?.version===4){
   need(manualPendingEnabled(b)&&Object.hasOwn(b.preferences,raw.programme)&&raw.programmeId===null);
   return validatePhysicalSource({id,record:raw,rateSecret,asOf,scope:b.scope,programmeId:null,allowPendingPreference:true});
  }
  need(channel==='online'||b.campusWebApproved);
  return (channel==='physical'?validatePersistedCampusSource:validatePersistedCrmSource)({id,record:raw,rateSecret,asOf});
 };
 const programmeFilter=(input,b)=>{const p=Object.hasOwn(input,'programme')?input.programme:'all';need(p==='all'||(typeof p==='string'&&(Object.hasOwn(b.programmes,p)||Object.hasOwn(b.preferences,p))));return p;};
 async function availablePreferenceOptions(tx,b,key){
  const options=[];
  for(const k of b.preferences[key]??[]){
   const id=b.programmes[k],programme=await readFrom(tx)('programmes/'+id);
   if(programme?.programmeId===id&&programme.ownerTenantId===b.scope.tenantId&&programme.status==='active')options.push(k);
  }
  return options;
 }
 const queryKeys=(input,keys)=>exact(input,Object.hasOwn(input??{},'programme')?[...keys,'programme']:keys);
 const fitProgramme=(row,p,key='interestTrack')=>p==='all'||row?.[key]===p;
 return Object.freeze({
  async context(token,input){
   guard(token);need(exact(input,[]));
   return run(async tx=>{
    const b=await currentBinding(tx,token,null);
    if(channel==='physical')return {...(b.owner?{owner:b.owner}:{}),bindingRevision:b.revision,scope:{organisationId:b.scope.organisationId,channel:b.scope.channel},programmes:[...Object.keys(b.programmes),...Object.keys(b.preferences)].filter(x=>physicalProgrammes.includes(x)),...(Object.keys(b.preferences).length?{manualProgrammes:[...Object.keys(b.programmes),...(manualPendingEnabled(b)?Object.keys(b.preferences):[])].filter(x=>physicalProgrammes.includes(x))}:{}),operations:['list-physical-leads','get-physical-lead','update-physical-lead-workflow','list-physical-lead-history','list-physical-follow-ups','inspect-physical-source','summarize-physical-leads',...(inboxEnabled(b)?['list-physical-inbox','deliver-physical-source']:[]),...(validRetentionDays(physicalRetentionDays)&&b.contactAccessApproved?['create-physical-lead']:[]),...(b.contactAccessApproved?['get-physical-lead-contact',...(inboxEnabled(b)&&Object.keys(b.preferences).length?['get-physical-pending-preference-contact']:[])]:[]),...(b.qualificationApproved?['qualify-physical-lead']:[])]};
    return {...(b.owner?{owner:b.owner}:{}),bindingRevision:b.revision,scope:{organisationId:b.scope.organisationId,channel:b.scope.channel},programmes:Object.keys(b.programmes),operations:['inspect-online-source','deliver-online-source','list-online-leads','get-online-lead','update-online-lead-workflow','list-online-inbox','list-online-lead-history','list-online-follow-ups','summarize-online-leads',...(b.contactAccessApproved?['get-online-lead-contact']:[]),...(b.qualificationApproved?['qualify-online-lead']:[]),...(b.casePolicy?.openApproved===true?['open-online-case','get-online-case']:[])]};
   },{readOnly:true});
  },
  // Production directory uses the same canonical candidates and authority as intake.
  // No unscoped fallback, cross-scope aggregation or contact data. Composite index
  // scopeKey/status/lastInquiryAt DESC remains subject to storage approval.
  async listLeads(token,input){
   guard(token);need(queryKeys(input,['expectedBindingRevision','status','limit','after'])&&rev(input.expectedBindingRevision)&&['all',...leadStatuses].includes(input.status)&&Number.isSafeInteger(input.limit)&&input.limit>=1&&input.limit<=10&&(input.after===null||uuid(input.after)));
   return run(async tx=>{
    const b=await currentBinding(tx,token,input.expectedBindingRevision),asOf=now();
    need(Number.isSafeInteger(asOf)&&asOf>=0);
    const p=programmeFilter(input,b);
    let query=db.collection('leads').where('scopeKey','==',b.scope.scopeKey);
    if(p!=='all')query=query.where('interestTrack','==',p);
    if(input.status!=='all')query=query.where('status','==',input.status);
    query=query.orderBy('lastInquiryAt','desc').orderBy('__name__','desc');
    const validateRow=(row,id)=>need(fitProgramme(row,p)&&sameScope(row,b.scope)&&row.leadId===id&&uuid(id)&&leadStatuses.includes(row.status)&&(input.status==='all'||row.status===input.status)&&Number.isFinite(expiryMillis(row.lastInquiryAt))&&rev(row.revision));
    if(input.after!==null){
     const cursor=await tx.get(db.doc('leads/'+input.after));validateRow(cursor.data(),input.after);
     query=query.startAfter(cursor);
    }
    const page=await tx.get(query.limit(input.limit+1));
    need(Array.isArray(page.docs)&&page.docs.length<=input.limit+1);
    const window=page.docs.slice(0,input.limit),records=[];let excluded=0;
    for(const doc of window){
     const row=doc.data();validateRow(row,doc.id);seedRead(tx,'leads/'+doc.id,row);
     // TTL cleanup is eventual; expired rows must not be returned. A missing,
     // revoked or altered source cannot authorize contact or lead visibility.
     if(!Number.isFinite(expiryMillis(row.expiresAt))||expiryMillis(row.expiresAt)<=asOf){excluded++;continue;}
     need(uuid(row.sourceRequestId));
     const raw=await readFrom(tx)(sourceCollection+'/'+row.sourceRequestId);
     if(!raw||!Number.isFinite(expiryMillis(raw.expiresAt))||expiryMillis(raw.expiresAt)<=asOf||raw.consent?.callbackRequested!==true||raw.state!=='new'){excluded++;continue;}
     const resolved=await resolve(tx,token,{sourceRequestId:row.sourceRequestId,expectedBindingRevision:b.revision},b);
     need(resolved.existing?.leadId===doc.id&&resolved.existing.status===row.status&&resolved.existing.revision===row.revision&&row.inquiryCount===1&&expiryMillis(row.expiresAt)===Date.parse(resolved.source.expiresAt));
     const first=expiryMillis(row.firstInquiryAt),last=expiryMillis(row.lastInquiryAt);
     need(Number.isFinite(first)&&first<=last&&last<=asOf);
     records.push({leadId:doc.id,status:row.status,revision:row.revision,interestTrack:row.interestTrack,inquiryCount:row.inquiryCount,firstInquiryAt:new Date(first).toISOString(),lastInquiryAt:new Date(last).toISOString(),level:resolved.source.level,...(resolved.selection?{selectedProgramme:resolved.selection.selectedProgramme}:{}),workflow:workflowView(row),admissionCaseId:row.admissionCaseId??null,contactVerified:false,marketingAuthorized:false});
    }
    return {bindingRevision:b.revision,status:input.status,records,nextCursor:page.docs.length>input.limit?window.at(-1).id:null,scanned:window.length,excluded,pageOnly:true};
   },{readOnly:true});
  },
  // Scope-wide due-time ordered queue. Bounded query with stable document tie
  // break; no global counters or client-side scan across the entire directory.
  async listFollowUps(token,input){
   guard(token);need(queryKeys(input,['expectedBindingRevision','queue','limit','after'])&&rev(input.expectedBindingRevision)&&['overdue','today','upcoming'].includes(input.queue)&&Number.isSafeInteger(input.limit)&&input.limit>=1&&input.limit<=10&&(input.after===null||uuid(input.after)));
   return run(async tx=>{
    const b=await currentBinding(tx,token,input.expectedBindingRevision),asOf=now();
    need(Number.isSafeInteger(asOf)&&asOf>=0);
    const offset=19800000,day=86400000,midnight=(Math.floor((asOf+offset)/day)+1)*day-offset,from=new Date(asOf).toISOString(),end=new Date(midnight).toISOString();
    const p=programmeFilter(input,b);
    let q=db.collection('leads').where('scopeKey','==',b.scope.scopeKey).where('workflow.bucket','==','follow-up');
    if(p!=='all')q=q.where('interestTrack','==',p);
    if(input.queue==='overdue')q=q.where('workflow.nextFollowUpAt','<',from);
    else if(input.queue==='today')q=q.where('workflow.nextFollowUpAt','>=',from).where('workflow.nextFollowUpAt','<',end);
    else q=q.where('workflow.nextFollowUpAt','>=',end);
    q=q.orderBy('workflow.nextFollowUpAt','asc').orderBy('__name__','asc');
    const fits=row=>{const d=row?.workflow?.nextFollowUpAt;return fitProgramme(row,p)&&sameScope(row,b.scope)&&row.workflow?.bucket==='follow-up'&&instant(d)&&(input.queue==='overdue'?d<from:input.queue==='today'?d>=from&&d<end:d>=end);};
    if(input.after!==null){const cursor=await tx.get(db.doc('leads/'+input.after));need(fits(cursor.data())&&cursor.data().leadId===input.after);q=q.startAfter(cursor);}
    const page=await tx.get(q.limit(input.limit+1));need(Array.isArray(page.docs)&&page.docs.length<=input.limit+1);
    const window=page.docs.slice(0,input.limit),records=[];let excluded=0;
    for(const doc of window){
     const row=doc.data();need(fits(row)&&row.leadId===doc.id&&uuid(doc.id)&&uuid(row.sourceRequestId));seedRead(tx,'leads/'+doc.id,row);
     if(row.status==='closed'||!Number.isFinite(expiryMillis(row.expiresAt))||expiryMillis(row.expiresAt)<=asOf){excluded++;continue;}
     const raw=await readFrom(tx)(sourceCollection+'/'+row.sourceRequestId);
     if(!raw||!Number.isFinite(expiryMillis(raw.expiresAt))||expiryMillis(raw.expiresAt)<=asOf||raw.consent?.callbackRequested!==true||raw.state!=='new'){excluded++;continue;}
     const lead=await operationalLead(tx,token,b,doc.id);need(lead.workflow.bucket==='follow-up'&&lead.workflow.nextFollowUpAt===row.workflow.nextFollowUpAt);
     records.push({leadId:doc.id,status:row.status,revision:row.revision,interestTrack:row.interestTrack,level:lead.source.level,...(lead.selection?{selectedProgramme:lead.selection.selectedProgramme}:{}),workflow:lead.workflow,admissionCaseId:row.admissionCaseId??null,contactVerified:false,marketingAuthorized:false});
    }
    return {queue:input.queue,records,nextCursor:page.docs.length>input.limit?window.at(-1).id:null,scanned:window.length,excluded,pageOnly:true,asOf:from};
   },{readOnly:true});
  },
  // Incoming v3 Academy sources are unallocated until delivery. The single
  // approved acquisition binding determines eligibility; never expose foreign
  // reservations, unapproved programmes, expired sources or contact data here.
  async listInbox(token,input){
   guard(token);need(queryKeys(input,['expectedBindingRevision','limit','after'])&&rev(input.expectedBindingRevision)&&Number.isSafeInteger(input.limit)&&input.limit>=1&&input.limit<=10&&(input.after===null||uuid(input.after)));
   return run(async tx=>{
    const b=await currentBinding(tx,token,input.expectedBindingRevision),asOf=now();
    need(inboxEnabled(b));const p=programmeFilter(input,b);
    let query=inboxQuery(b);
    if(p!=='all')query=query.where('programme','==',p);
    query=query.orderBy('receivedAt','desc').orderBy('__name__','desc');
    const eligible=raw=>fitProgramme(raw,p,'programme')&&raw?.origin===inboxOrigin&&inboxVersions(b).includes(raw.version)&&raw.state==='new'&&raw.channel===channel&&Number.isFinite(expiryMillis(raw.receivedAt));
    if(input.after!==null){const snap=await tx.get(db.doc(sourceCollection+'/'+input.after));need(eligible(snap.data()));query=query.startAfter(snap);}
    const page=await tx.get(query.limit(input.limit+1));need(Array.isArray(page.docs)&&page.docs.length<=input.limit+1);
    const window=page.docs.slice(0,input.limit),records=[];let excluded=0;
    for(const doc of window){
     const raw=doc.data();let source;
     try{source=validateIncoming(doc.id,raw,asOf,b);}catch{excluded++;continue;}
     if(Object.hasOwn(raw,'crmDelivery')||Object.hasOwn(raw,'crmPreferenceResolution')){excluded++;continue;}
     const preference=Object.hasOwn(b.preferences,source.programme);
     let options=[];
     if(preference)options=await availablePreferenceOptions(tx,b,source.programme);
     else{
      if(!Object.hasOwn(b.programmes,source.programme)){excluded++;continue;}
      const programmeId=b.programmes[source.programme];need(uuid(programmeId));
      const programme=await readFrom(tx)('programmes/'+programmeId);
      if(programme?.programmeId!==programmeId||programme.ownerTenantId!==b.scope.tenantId||programme.status!=='active'){excluded++;continue;}
     }
     records.push({sourceRequestId:source.requestId,programme:source.programme,level:source.level,receivedAt:source.receivedAt,...(channel==='physical'?{campusPreference:source.campusPreference}: {}),...(preference?{selectionRequired:true,programmeOptions:options}:{})});
    }
    return {records,nextCursor:page.docs.length>input.limit?window.at(-1).id:null,scanned:window.length,excluded,pageOnly:true};
   },{readOnly:true});
  },
  async summarizeLeads(token,input){
   guard(token);need(queryKeys(input,['expectedBindingRevision'])&&rev(input.expectedBindingRevision));
   return run(async tx=>{
    const b=await currentBinding(tx,token,input.expectedBindingRevision),p=programmeFilter(input,b),asOf=now(),limit=50;
    need(Number.isSafeInteger(asOf)&&asOf>=0);
    let q=db.collection('leads').where('scopeKey','==',b.scope.scopeKey);
    if(p!=='all')q=q.where('interestTrack','==',p);
    const result=await tx.get(q.orderBy('lastInquiryAt','desc').orderBy('__name__','desc').limit(limit+1));
    need(Array.isArray(result.docs)&&result.docs.length<=limit+1);
    const metrics=Object.fromEntries([...workflowBuckets,'overdue','today','upcoming'].map(k=>[k,0])),programmes=Object.create(null);let total=0,excluded=0;
    const end=(Math.floor((asOf+19800000)/86400000)+1)*86400000-19800000;
    for(const doc of result.docs.slice(0,limit)){
     const row=doc.data();need(sameScope(row,b.scope)&&fitProgramme(row,p)&&row.leadId===doc.id&&uuid(doc.id)&&uuid(row.sourceRequestId));seedRead(tx,'leads/'+doc.id,row);
     if(!Number.isFinite(expiryMillis(row.expiresAt))||expiryMillis(row.expiresAt)<=asOf){excluded++;continue;}
     const raw=await readFrom(tx)(sourceCollection+'/'+row.sourceRequestId);
     if(!raw||!Number.isFinite(expiryMillis(raw.expiresAt))||expiryMillis(raw.expiresAt)<=asOf||raw.consent?.callbackRequested!==true||raw.state!=='new'){excluded++;continue;}
     const {workflow}=await operationalLead(tx,token,b,doc.id);
     total++;metrics[workflow.bucket]++;programmes[row.interestTrack]=(programmes[row.interestTrack]??0)+1;
     if(workflow.bucket==='follow-up'){const due=Date.parse(workflow.nextFollowUpAt);metrics[due<asOf?'overdue':due<end?'today':'upcoming']++;}
    }
    let incoming=null;
    if(inboxEnabled(b)){
     let inbox=inboxQuery(b);
     if(p!=='all')inbox=inbox.where('programme','==',p);
     const sourcePage=await tx.get(inbox.orderBy('receivedAt','desc').orderBy('__name__','desc').limit(limit+1));
     need(Array.isArray(sourcePage.docs)&&sourcePage.docs.length<=limit+1);
     let eligible=0,skipped=0;
     for(const doc of sourcePage.docs.slice(0,limit)){
      const raw=doc.data();let source;
      try{source=validateIncoming(doc.id,raw,asOf,b);}catch{skipped++;continue;}
      if(Object.hasOwn(raw,'crmDelivery')||Object.hasOwn(raw,'crmPreferenceResolution')||!fitProgramme(raw,p,'programme')){skipped++;continue;}
      if(Object.hasOwn(b.preferences,source.programme)){eligible++;continue;}
      if(!Object.hasOwn(b.programmes,source.programme)){skipped++;continue;}
      const id=b.programmes[source.programme];need(uuid(id));const programme=await readFrom(tx)('programmes/'+id);
      if(programme?.programmeId!==id||programme.ownerTenantId!==b.scope.tenantId||programme.status!=='active'){skipped++;continue;}
      eligible++;
     }
     incoming={total:eligible,complete:sourcePage.docs.length<=limit,scanned:Math.min(limit,sourcePage.docs.length),excluded:skipped};
    }
    return {total,metrics,programmes,incoming,scanned:Math.min(limit,result.docs.length),excluded,complete:result.docs.length<=limit,limit,programme:p,asOf:new Date(asOf).toISOString(),countType:'validated-leads'};
   },{readOnly:true});
  },
  // Point-only callback access for unresolved physical enquiries. No contact
  // fields are added to the inbox, lead records, audit, or browser recovery.
  async getPendingPreferenceContact(token,input){
   guard(token);need(channel==='physical');validateInput(input);
   return run(async tx=>{
    const b=await currentBinding(tx,token,input.expectedBindingRevision);
    need(b.contactAccessApproved);
    const {raw,source,preference,selection,existing,programmeId}=await resolve(tx,token,input,b);
    need(preference&&selection===null&&existing===null&&programmeId===null&&source.callbackRequested===true);
    return {sourceRequestId:source.requestId,adultName:raw.adultName,studentName:raw.studentName,mobile:raw.mobile,callbackRequested:true,contactVerified:false,marketingAuthorized:false};
   },{readOnly:true});
  },
  async getLeadContact(token,input){
   guard(token);need(exact(input,['leadId','expectedBindingRevision'])&&uuid(input.leadId)&&rev(input.expectedBindingRevision));
   return run(async tx=>{
    const b=await currentBinding(tx,token,input.expectedBindingRevision);need(b.contactAccessApproved);
    const {raw,workflow,source}=await operationalLead(tx,token,b,input.leadId);
    need(workflow.bucket!=='closed'&&source.callbackRequested===true);
    // No copying to lead records, history, logs, browser storage or marketing.
    return {leadId:input.leadId,adultName:raw.adultName,studentName:raw.studentName,mobile:raw.mobile,callbackRequested:true,contactVerified:false,marketingAuthorized:false};
   },{readOnly:true});
  },
  async listLeadHistory(token,input){
   guard(token);need(exact(input,['leadId','expectedBindingRevision','limit','after'])&&uuid(input.leadId)&&rev(input.expectedBindingRevision)&&Number.isSafeInteger(input.limit)&&input.limit>=1&&input.limit<=10&&(input.after===null||uuid(input.after)));
   return run(async tx=>{
    const b=await currentBinding(tx,token,input.expectedBindingRevision),{row,workflow,source}=await operationalLead(tx,token,b,input.leadId);
    let q=db.collection('auditLogs').where('tenantId','==',b.scope.tenantId).where('entityReference','==',input.leadId).orderBy('occurredAt','desc').orderBy('__name__','desc');
    const eligible=v=>v?.scopeType==='tenant'&&v.tenantId===b.scope.tenantId&&v.entityReference===input.leadId&&Number.isFinite(expiryMillis(v.occurredAt));
    if(input.after!==null){const cursor=await tx.get(db.doc('auditLogs/'+input.after));need(eligible(cursor.data()));q=q.startAfter(cursor);}
    const page=await tx.get(q.limit(input.limit+1));need(Array.isArray(page.docs)&&page.docs.length<=input.limit+1);
    const window=page.docs.slice(0,input.limit),records=[];
    for(const doc of window){
     const v=doc.data(),w=v.crmWorkflowReceipt,qualification=row.qualification;
     if(eligible(v)&&qualification?.decisionId===doc.id&&qualificationReasons[qualification.decision]?.includes(qualification.reason)&&qualification.resultRevision===row.revision&&qualification.sourceRevision===row.revision-1&&row.status===qualification.decision&&uuid(qualification.actorPersonId)&&/^[a-f0-9]{64}$/.test(qualification.fingerprint??'')&&auditMatches(v,doc.id,b,qualification.actorPersonId,'crm-lead-'+qualification.decision,input.leadId,qualification.recordedAt)&&expiryMillis(v.crmExpiresAt)===Date.parse(source.expiresAt)){records.push({eventId:doc.id,eventType:'qualification',decision:qualification.decision,reason:qualification.reason,revision:qualification.resultRevision,occurredAt:new Date(expiryMillis(v.occurredAt)).toISOString()});continue;}
     if(!eligible(v)||v.auditEventId!==doc.id||!w||w.scopeKey!==b.scope.scopeKey||!workflowBuckets.includes(w.bucket)||v.action!=='crm-admin-workflow-'+w.bucket||!rev(w.resultRevision)||w.resultRevision>workflow.revision||expiryMillis(w.recordedAt)!==expiryMillis(v.occurredAt))continue;
     records.push({eventId:doc.id,bucket:w.bucket,revision:w.resultRevision,nextFollowUpAt:w.nextFollowUpAt,closureReason:w.closureReason,occurredAt:new Date(expiryMillis(v.occurredAt)).toISOString()});
    }
    return {records,nextCursor:page.docs.length>input.limit?window.at(-1).id:null,pageOnly:true};
   },{readOnly:true});
  },
  // The same admin can follow up directly from the lead directory, with no
  // qualification, offering, admission case, counsellor or staff-role prerequisite.
  async getLead(token,input){
   guard(token);need(exact(input,['leadId','expectedBindingRevision'])&&uuid(input.leadId)&&rev(input.expectedBindingRevision));
   return run(async tx=>{
    const b=await currentBinding(tx,token,input.expectedBindingRevision),{row,workflow,source,selection}=await operationalLead(tx,token,b,input.leadId);
    return {leadId:row.leadId,status:row.status,revision:row.revision,interestTrack:row.interestTrack,level:source.level,receivedAt:source.receivedAt,...(selection?{selectedProgramme:selection.selectedProgramme}:{}),...(channel==='physical'?{campusPreference:source.campusPreference,captureMethod:source.captureMethod}:{}),workflow,admissionCaseId:row.admissionCaseId??null,contactVerified:false,marketingAuthorized:false};
   },{readOnly:true});
  },
  async updateWorkflow(token,input){
   guard(token);need(exact(input,['requestId','leadId','expectedBindingRevision','expectedWorkflowRevision','bucket','nextFollowUpAt','closureReason'])&&uuid(input.requestId)&&uuid(input.leadId)&&rev(input.expectedBindingRevision)&&Number.isSafeInteger(input.expectedWorkflowRevision)&&input.expectedWorkflowRevision>=0&&input.expectedWorkflowRevision<Number.MAX_SAFE_INTEGER&&workflowBuckets.includes(input.bucket)&&(input.bucket==='follow-up'?instant(input.nextFollowUpAt):input.nextFollowUpAt===null)&&(input.bucket==='closed'?closureReasons.includes(input.closureReason):input.closureReason===null));
   return run(async tx=>{
    const b=await currentBinding(tx,token,input.expectedBindingRevision),{row,workflow,source}=await operationalLead(tx,token,b,input.leadId);
    const read=readFrom(tx),auditRef=db.doc('auditLogs/'+input.requestId),old=await read('auditLogs/'+input.requestId),action='crm-admin-workflow-'+input.bucket;
    const fp=fingerprint(b,'admin-workflow',[input.requestId,input.leadId,input.expectedWorkflowRevision,input.bucket,input.nextFollowUpAt,input.closureReason],source);
    const result={leadId:input.leadId,bucket:input.bucket,revision:input.expectedWorkflowRevision+1,nextFollowUpAt:input.nextFollowUpAt,closureReason:input.closureReason};
    if(old!==undefined){
     const receipt=old.crmWorkflowReceipt;
     need(receipt&&receipt.scopeKey===b.scope.scopeKey&&receipt.fingerprint===fp&&receipt.sourceRevision===input.expectedWorkflowRevision&&receipt.resultRevision===result.revision&&receipt.bucket===result.bucket&&receipt.nextFollowUpAt===result.nextFollowUpAt&&receipt.closureReason===result.closureReason&&auditMatches(old,input.requestId,b,b.principal.personId,action,input.leadId,receipt.recordedAt)&&workflow.revision>=result.revision);
     return {...result,replayed:true};
    }
    // Closure is terminal for this first slice; reopening requires a deliberate
    // later contract. A status change is not proof of communication or admission.
    rejectCommand(row.status!=='closed'&&workflow.bucket!=='closed'&&workflow.revision===input.expectedWorkflowRevision);
    rejectCommand(workflow.bucket!==input.bucket||workflow.nextFollowUpAt!==input.nextFollowUpAt);
    const t=now();need(Number.isSafeInteger(t)&&t>=Date.parse(source.receivedAt)&&t<Date.parse(source.expiresAt));
    if(input.nextFollowUpAt!==null)rejectCommand(Date.parse(input.nextFollowUpAt)>t&&Date.parse(input.nextFollowUpAt)<Date.parse(source.expiresAt));
    const at=new Date(t);
    const next={bucket:result.bucket,revision:result.revision,nextFollowUpAt:result.nextFollowUpAt,closureReason:result.closureReason,updatedAt:at,lastRequestId:input.requestId};
    // Existing audit boundary reserves the request globally and retains a
    // minimal historical receipt, so exact retries survive later bucket moves.
    tx.create(auditRef,{...auditRecord(input.requestId,b,action,input.leadId,at,source),crmWorkflowReceipt:{scopeKey:b.scope.scopeKey,fingerprint:fp,sourceRevision:input.expectedWorkflowRevision,resultRevision:result.revision,bucket:result.bucket,nextFollowUpAt:result.nextFollowUpAt,closureReason:result.closureReason,recordedAt:at}});
    tx.update(db.doc('leads/'+input.leadId),{workflow:next});
    return {...result,replayed:false};
   });
  },
  // One terminal qualification decision for the first online acquisition slice.
  // The embedded evidence and existing audit collection are proposed bindings.
  // No assertion of verified contact, admission, enrollment or marketing consent.
  async qualify(token,input){
   guard(token);need(exact(input,['requestId','leadId','expectedBindingRevision','expectedRevision','decision','reason'])&&uuid(input.requestId)&&uuid(input.leadId)&&rev(input.expectedBindingRevision)&&rev(input.expectedRevision)&&input.expectedRevision<Number.MAX_SAFE_INTEGER&&Object.hasOwn(qualificationReasons,input.decision)&&qualificationReasons[input.decision].includes(input.reason));
   return run(async tx=>{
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
    rejectCommand(row.status==='received'&&row.revision===input.expectedRevision&&workflowView(row).bucket!=='closed'&&source.callbackRequested===true);
    const asOf=now();need(Number.isSafeInteger(asOf)&&asOf>=Date.parse(source.receivedAt)&&asOf<Date.parse(source.expiresAt));
    const recordedAt=new Date(asOf);
    const qualification={decisionId:input.requestId,decision:input.decision,reason:input.reason,sourceRevision:row.revision,resultRevision:result.revision,actorPersonId:actor,recordedAt,fingerprint};
    tx.create(auditRef,auditRecord(input.requestId,b,action,input.leadId,recordedAt,source));
    tx.update(leadRef,{status:result.status,revision:result.revision,qualification});
    return {...result,replayed:false};
   });
  },
  async openCase(token,input){
   guard(token);need(exact(input,['requestId','leadId','expectedBindingRevision','expectedRevision','offeringId','cycleId'])&&[input.requestId,input.leadId,input.offeringId,input.cycleId].every(uuid)&&rev(input.expectedBindingRevision)&&rev(input.expectedRevision));
   const id=newId();need(uuid(id)&&id!==input.requestId&&id!==input.leadId);
   return run(async tx=>{
    const b=await currentBinding(tx,token,input.expectedBindingRevision);casePolicy(b);
    const lead=await qualifiedLead(tx,token,b,input.leadId);need(lead.row.revision===input.expectedRevision);
    await mappedOffering(tx,b,lead,input.offeringId,input.cycleId);
    const read=readFrom(tx),old=await read('auditLogs/'+input.requestId),actor=b.principal.personId;
    const fp=fingerprint(b,'open-case',[input.requestId,input.leadId,input.expectedRevision,input.offeringId,input.cycleId],lead.source);
    if(Object.hasOwn(lead.row,'admissionCaseId')||old!==undefined){
     need(uuid(lead.row.admissionCaseId));const {c}=await loadCase(tx,token,b,lead.row.admissionCaseId);
     need(c.openEvidence.requestId===input.requestId&&c.openEvidence.actorPersonId===actor&&c.openEvidence.fingerprint===fp&&auditMatches(old,input.requestId,b,actor,'crm-case-opened',c.admissionCaseId,c.openedAt));
     return {...caseView(c),replayed:true};
    }
    need(workflowView(lead.row).bucket!=='closed');
    const at=new Date(now());need(at.getTime()<Date.parse(lead.source.expiresAt)&&at.getTime()>=expiryMillis(lead.row.qualification.recordedAt));
    const c={...b.scope,admissionCaseId:id,leadId:input.leadId,programmeId:lead.programmeId,offeringId:input.offeringId,cycleId:input.cycleId,qualificationDecisionId:lead.row.qualification.decisionId,leadRevision:lead.row.revision,sourceRequestId:lead.source.requestId,sourceReceipt:lead.source.receipt,sourceExpiresAt:lead.source.expiresAt,expiresAt:new Date(lead.source.expiresAt),openedAt:at,learnerProfileId:null,assignedPersonId:null,actualAdmission:false,status:'opened',revision:1,openEvidence:{requestId:input.requestId,actorPersonId:actor,fingerprint:fp,recordedAt:at}};
    tx.create(db.doc('admissionCases/'+id),c);tx.create(db.doc('auditLogs/'+input.requestId),auditRecord(input.requestId,b,'crm-case-opened',id,at,lead.source));
    // Immutable one-case reservation. Qualification revision is independent of case revision.
    tx.update(db.doc('leads/'+input.leadId),{admissionCaseId:id});
    return {...caseView(c),replayed:false};
   });
  },
  async getCase(token,input){
   guard(token);need(exact(input,['admissionCaseId','expectedBindingRevision'])&&uuid(input.admissionCaseId)&&rev(input.expectedBindingRevision));
   return run(async tx=>{const b=await currentBinding(tx,token,input.expectedBindingRevision);casePolicy(b);const {c,lead}=await loadCase(tx,token,b,input.admissionCaseId);return {...caseView(c),workflow:workflowView(lead.row)};},{readOnly:true});
  },
  async createPhysicalLead(token,input){
   guard(token);need(channel==='physical'&&validRetentionDays(physicalRetentionDays)&&exact(input,['expectedBindingRevision','requestId','programme','adultName','studentName','mobile','level','campusPreference','captureMethod','callbackRequested'])&&rev(input.expectedBindingRevision));
   const {expectedBindingRevision,...capture}=input,leadId=newId(),inquiryId=newId(),receipt=newId();
   need([leadId,inquiryId,receipt].every(uuid)&&new Set([leadId,inquiryId,receipt,input.requestId]).size===4);
   return run(async tx=>{
    const b=await currentBinding(tx,token,expectedBindingRevision);
    const preference=manualPendingEnabled(b)&&Object.hasOwn(b.preferences,capture.programme);
    need(b.contactAccessApproved&&(preference||Object.hasOwn(b.programmes,capture.programme)));
    const programmeId=preference?null:b.programmes[capture.programme];
    if(!preference){
     need(uuid(programmeId));const programme=await readFrom(tx)('programmes/'+programmeId);need(programme?.programmeId===programmeId&&programme.ownerTenantId===b.scope.tenantId&&programme.status==='active');
    }
    const n=physicalNormalized(capture,{scope:b.scope,actorPersonId:b.principal.personId,programmeId,allowPendingPreference:preference}),asOf=now();
    const raw=newPhysicalSource(n,{rateSecret,receipt,now:asOf,retentionDays:physicalRetentionDays});
    const sourceRef=db.doc(sourceCollection+'/'+n.requestId),old=await readFrom(tx)(sourceCollection+'/'+n.requestId);
    if(old!==undefined){
     // Same request is reserved across both channels; conflicting content or scope is denied.
     need(old.fingerprint===raw.fingerprint);
     const result=await resolve(tx,token,{sourceRequestId:n.requestId,expectedBindingRevision},b);
     if(preference&&!result.existing)return {sourceRequestId:n.requestId,sourceReceipt:result.source.receipt,deliveryState:'pending',replayed:true};
     need(result.existing);return {...result.existing,replayed:true};
    }
    const source=validatePhysicalSource({id:n.requestId,record:raw,rateSecret,asOf,scope:b.scope,programmeId,allowPendingPreference:preference});
    if(preference){tx.create(sourceRef,raw);return {sourceRequestId:n.requestId,sourceReceipt:source.receipt,deliveryState:'pending',replayed:false};}
    const link={sourceRequestId:source.requestId,sourceReceipt:source.receipt,sourceExpiresAt:source.expiresAt},partition={...b.scope,...link,programmeId,interestTrack:source.programme};
    const receivedAt=new Date(source.receivedAt),expiresAt=new Date(source.expiresAt);
    const lead={...partition,leadId,status:'received',revision:1,firstInquiryAt:receivedAt,lastInquiryAt:receivedAt,inquiryCount:1,expiresAt};
    const inquiry={...partition,inquiryId,leadId,source:n.captureMethod,campaignId:null,receivedAt,expiresAt};
    tx.create(sourceRef,{...raw,crmDelivery:{version:1,...partition,leadId,inquiryId}});
    tx.create(db.doc('leads/'+leadId),lead);
    tx.create(db.doc('leads/'+leadId+'/inquiries/'+inquiryId),inquiry);
    return {leadId,inquiryId,revision:1,status:'received',sourceReceipt:source.receipt,replayed:false};
   });
  },
  async inspect(token,input){
   guard(token);validateInput(input);
   return run(async tx=>{
    const b=await currentBinding(tx,token,input.expectedBindingRevision);
    // Only a missing exact physical request is reported as absent. Do not
    // classify corrupt, expired, foreign or revoked records as absent.
    if(channel==='physical'){
     const raw=await readFrom(tx)(sourceCollection+'/'+input.sourceRequestId);
     if(raw===undefined)return {requestId:input.sourceRequestId,deliveryState:'not-found',lead:null};
    }
    const {source,existing,preference,selection}=await resolve(tx,token,input,b);
    return {...source,deliveryState:existing?'delivered':'pending',lead:existing,...(preference?{selectionRequired:!existing,selectedProgramme:selection?.selectedProgramme??null,programmeOptions:existing?[]:await availablePreferenceOptions(tx,b,source.programme)}:{})};
   },{readOnly:true});
  },
  async deliver(token,input){
   guard(token);
   if(Object.hasOwn(input??{},'selectedProgramme')){
    need(channel==='physical'&&exact(input,[...inputKeys,'selectedProgramme','resolutionRequestId'])&&uuid(input.sourceRequestId)&&rev(input.expectedBindingRevision)&&typeof input.selectedProgramme==='string'&&uuid(input.resolutionRequestId));
   }else validateInput(input);
   const leadId=newId(),inquiryId=newId();
   need(uuid(leadId)&&uuid(inquiryId)&&leadId!==inquiryId);
   return run(async tx=>{
    const {b,sourceRef,source,programmeId,existing,raw,selection,preference}=await resolve(tx,token,input);
    need(channel==='online'||(b.campusWebApproved&&raw.version===5)||(preference&&raw.version===4&&manualPendingEnabled(b)));
    if(existing)return {...existing,replayed:true};
    rejectCommand(!preference||selection!==null);
    if(preference)need(uuid(programmeId)&&![leadId,inquiryId,source.requestId,source.receipt].includes(selection.requestId)&&expiryMillis(selection.recordedAt)>=Date.parse(source.receivedAt)&&expiryMillis(selection.recordedAt)<Date.parse(source.expiresAt));
    need(![source.requestId,source.receipt].includes(leadId)&&![source.requestId,source.receipt].includes(inquiryId));
    const link={sourceRequestId:source.requestId,sourceReceipt:source.receipt,sourceExpiresAt:source.expiresAt};
    const partition={...b.scope,...link,programmeId,interestTrack:source.programme};
    const receivedAt=new Date(source.receivedAt),expiresAt=new Date(source.expiresAt);
    // Never copy names/mobile, infer family identity, grant marketing, or create an admission.
    const lead={...partition,leadId,status:'received',revision:1,firstInquiryAt:receivedAt,lastInquiryAt:receivedAt,inquiryCount:1,expiresAt};
    const inquiry={...partition,inquiryId,leadId,source:raw.version===4?source.captureMethod:'website',campaignId:null,receivedAt,expiresAt};
    const marker={version:1,...partition,leadId,inquiryId};
    // Firestore transaction: both creates and source reservation commit together.
    // A competing delivery retries on the source document and returns the existing result.
    tx.create(db.doc('leads/'+leadId),lead);
    tx.create(db.doc('leads/'+leadId+'/inquiries/'+inquiryId),inquiry);
    if(preference){
     tx.create(db.doc('auditLogs/'+selection.requestId),{...auditRecord(selection.requestId,b,'crm-preference-resolved',leadId,selection.recordedAt,source),crmPreferenceReceipt:{originalProgramme:source.programme,selectedProgramme:selection.selectedProgramme,sourceRequestId:source.requestId,programmeId}});
    }
    tx.update(sourceRef,{crmDelivery:marker,...(preference?{crmPreferenceResolution:selection}:{})});
    return {leadId,inquiryId,revision:1,status:'received',sourceReceipt:source.receipt,replayed:false};
   });
  }
 });
}
