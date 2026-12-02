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
 need(exact(v,keys)&&(!Object.hasOwn(v,'qualificationApproved')||typeof v.qualificationApproved==='boolean'));
 need(v.status==='approved'&&typeof registryCommit==='string'&&/^[a-f0-9]{40}$/.test(registryCommit)&&v.registryCommit===registryCommit&&v.storageApproved===true&&v.privacyApproved===true&&v.retentionVerified===true);
 need(exact(v.principal,principalFields)&&principal&&principalFields.every(k=>v.principal[k]===principal[k]));
 need(principalFields.every(k=>k==='grantRevision'?rev(principal[k]):uuid(principal[k])));
 const s=v.scope;
 need(exact(s,['tenantId','organisationId','channel','campusId'])&&s.tenantId===principal.tenantId&&uuid(s.organisationId)&&s.channel==='online'&&s.campusId===null);
 need(v.programmeBindings&&Object.getPrototypeOf(v.programmeBindings)===Object.prototype);
 return {scope:{...s,scopeKey:scopeHash(s)},programmes:v.programmeBindings,revision:doc.revision,principal:v.principal,qualificationApproved:v.qualificationApproved===true};
}
const inputKeys=['sourceRequestId','expectedBindingRevision'];
const leadStatuses=['received','qualified','closed'];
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
 const validateInput=input=>need(exact(input,inputKeys)&&uuid(input.sourceRequestId)&&rev(input.expectedBindingRevision));
 return Object.freeze({
  async context(token,input){
   guard(token);need(exact(input,[]));
   return db.runTransaction(async tx=>{
    const b=await currentBinding(tx,token,null);
    return {bindingRevision:b.revision,scope:{organisationId:b.scope.organisationId,channel:b.scope.channel},programmes:Object.keys(b.programmes),operations:['inspect-online-source','deliver-online-source','list-online-leads',...(b.qualificationApproved?['qualify-online-lead']:[])]};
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
