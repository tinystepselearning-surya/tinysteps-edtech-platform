// W07.9D.3: isolated, synthetic-only public intake boundary model.
// No server route, actual contact, live consent, credentials, or production transport.
import assert from 'node:assert/strict';
import {createHash,randomUUID} from 'node:crypto';
import {contactContext} from './admissions-enquiry-handoff.mjs';
import {resolvePublicEnquiryContext} from './admissions-public-enquiry-context.mjs';
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(x);
const exact=(x,keys)=>x&&Object.getPrototypeOf(x)===Object.prototype&&Reflect.ownKeys(x).length===keys.length&&keys.every(k=>{const d=Object.getOwnPropertyDescriptor(x,k);return d?.enumerable&&'value'in d;});
const need=(ok)=>{if(!ok)throw Error('Review intake unavailable');};
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const supported=new Set(['mpc','bipc','jee','neet','tg-eapcet','undecided']);
export const noticeVersion='synthetic-contact-review-v1';
export const centralNoticeVersion='synthetic-central-enquiry-review-v2';
// This is a fixture envelope, not a public HTTP request. Origin is an untrusted
// editorial claim; the trusted operator's queue and current CRM grant are independent.
export function validateCentralReviewEnquiry(input){
 need(exact(input,['version','requestId','fixtureTicket','origin','landingPath','programme','preparationNeed','adultAttested','noticeVersion','callbackRequested','marketingOptIn']));
 need(input.version===2&&uuid(input.requestId)&&uuid(input.fixtureTicket)&&typeof input.landingPath==='string'&&input.landingPath.length<=150);
 need(input.programme===null||typeof input.programme==='string'&&input.programme.length<=40);
 need(input.preparationNeed===null||typeof input.preparationNeed==='string'&&input.preparationNeed.length<=40);
 need(input.adultAttested===true&&input.noticeVersion===centralNoticeVersion&&input.callbackRequested===true&&input.marketingOptIn===false);
 const c=resolvePublicEnquiryContext({origin:input.origin,path:input.landingPath,programme:input.programme,preparationNeed:input.preparationNeed});
 // The existing CRM review vocabulary is intentionally narrower than public interests.
 // Exact programme identity and preparation need remain in the queue context, not
 // represented as approved canonical CRM fields or silently mapped to another exam.
 return Object.freeze({...c,programme:c.reviewInterest,intent:'counselling',routeState:c.campusSourceKey!==null?'CAMPUS_MAPPING_HELD':c.reviewInterest===null?'PROGRAMME_MAPPING_HELD':'CENTRAL_REVIEW_ONLY'});
}
export function validateReviewEnquiry(input){
 if(Object.getOwnPropertyDescriptor(input??{},'version')?.value===2)return validateCentralReviewEnquiry(input);
 need(exact(input,['version','requestId','fixtureTicket','landingPath','campus','programme','intent','adultAttested','noticeVersion','callbackRequested','marketingOptIn']));
 need(input.version===1&&uuid(input.requestId)&&uuid(input.fixtureTicket)&&typeof input.landingPath==='string'&&input.landingPath.length<=150);
 need(input.campus===null||typeof input.campus==='string'&&input.campus.length<=80);
 need(input.programme===null||typeof input.programme==='string'&&input.programme.length<=40);
 need(input.adultAttested===true&&input.noticeVersion===noticeVersion&&input.callbackRequested===true&&input.marketingOptIn===false);
 const c=contactContext(input.landingPath,{campus:input.campus,programme:input.programme,intent:input.intent});
 // Preserve context only; source keys are not canonical IDs.
 return Object.freeze({landingPath:c.landingPath,campusSourceKey:c.campusId,programme:c.programmeSlug,intent:c.intent,routeState:c.campusId!==null?'CAMPUS_MAPPING_HELD':supported.has(c.programmeSlug)?'CENTRAL_REVIEW_ONLY':'PROGRAMME_MAPPING_HELD'});
}
export function createSyntheticIntakeQueue({scope,call,now=Date.now,max=32,ttlMs=30*60*1000}){
 need(exact(scope,['organisationId','channel'])&&uuid(scope.organisationId)&&['physical','online'].includes(scope.channel)&&typeof call==='function');
 need(Number.isSafeInteger(max)&&max>=1&&max<=128&&Number.isSafeInteger(ttlMs)&&ttlMs>=1000&&ttlMs<=3600000);
 const trustedScope=Object.freeze({...scope}),tickets=new Map(),records=new Map();
 const sweep=()=>{const t=now();for(const [id,x] of tickets)if(x.expiresAt<=t)tickets.delete(id);for(const [id,x] of records)if(x.expiresAt<=t&&!x.busy)records.delete(id);};
 const get=id=>{sweep();const r=records.get(id);need(r&&r.expiresAt>now());return r;};
 // Ticket issuance is a trusted test-fixture function, not a public API.
 function issueFixtureTicket({familyReference,prospectReference}){
  sweep();need(uuid(familyReference)&&uuid(prospectReference)&&tickets.size<max);
  const id=randomUUID();tickets.set(id,{familyReference,prospectReference,expiresAt:now()+ttlMs,usedBy:null});return id;
 }
 function submit(input){
  sweep();const context=validateReviewEnquiry(input);need((context.channel??'physical')===trustedScope.channel);
  const fingerprint=hash([input.version,input.requestId,input.fixtureTicket,context,input.adultAttested,input.noticeVersion,input.callbackRequested,input.marketingOptIn]);
  const t=tickets.get(input.fixtureTicket);need(t&&t.expiresAt>now());
  const old=records.get(input.requestId);
  if(old){need(old.fingerprint===fingerprint&&t.usedBy===input.requestId);return old.receipt;}
  need(t.usedBy===null&&records.size<max);
  const receipt=Object.freeze({reviewReference:randomUUID(),state:'RECEIVED_FOR_SYNTHETIC_REVIEW',productionAuthorized:false,contactVerified:false,consentVerified:false,marketingAuthorized:false});
  records.set(input.requestId,{fingerprint,receipt,context,familyReference:t.familyReference,prospectReference:t.prospectReference,expiresAt:t.expiresAt,busy:false,command:null,result:null});
  t.usedBy=input.requestId;return receipt;
 }
 async function review(requestId,decision){
  const r=get(requestId);need(!r.busy&&r.context.routeState==='CENTRAL_REVIEW_ONLY');
  // Trusted operator supplies explicit decision; never link by a contact match alone.
  need(exact(decision,['action','leadId','expectedRevision'])&&['new','link'].includes(decision.action));
  need(decision.action==='new'?decision.leadId===null&&decision.expectedRevision===null:uuid(decision.leadId)&&Number.isSafeInteger(decision.expectedRevision)&&decision.expectedRevision>=1);
  const decisionHash=hash(decision);
  if(r.command)need(r.decisionHash===decisionHash);
  r.busy=true;
  try{
   if(!r.command){
    const candidates=await call('crm-duplicates',{...trustedScope,familyReference:r.familyReference,prospectReference:r.prospectReference,limit:10,after:null});
    need(candidates.productionAuthorized===false&&candidates.automaticMerge===false&&candidates.nextCursor===null&&Number.isSafeInteger(candidates.grantRevision)&&candidates.grantRevision>=1&&Array.isArray(candidates.candidates));
    if(decision.action==='new')need(candidates.candidates.length===0);
    else need(candidates.candidates.some(x=>x.leadId===decision.leadId&&x.revision===decision.expectedRevision&&x.match==='same-synthetic-prospect'&&x.state==='received'&&x.interestTrack===r.context.programme));
    need(r.expiresAt>now());
    // Freeze the entire canonical command before delivery, including the exact
    // server-owned request and submission references. Retry unchanged.
    r.command=Object.freeze({version:2,requestId:randomUUID(),...trustedScope,expectedGrantRevision:candidates.grantRevision,submissionReference:randomUUID(),source:'website',interestTrack:r.context.programme,familyReference:r.familyReference,prospectReference:r.prospectReference,campusPreference:null,campaignReference:null,consentScenario:'sample-affirmed',leadId:decision.leadId,expectedRevision:decision.expectedRevision,separateReason:null});
    r.decisionHash=decisionHash;
   }
   need(r.expiresAt>now());
   // Even on a replay, canonical service checks current actor and grant.
   const result=await call('crm-intake',r.command);
   need(result.productionAuthorized===false&&uuid(result.leadId)&&uuid(result.inquiryId)&&Number.isSafeInteger(result.revision));
   if(r.result)assert.deepEqual(result,r.result);
   r.result=Object.freeze({...result});
   return {state:'DELIVERED_FOR_SYNTHETIC_REVIEW',productionAuthorized:false,contactVerified:false,consentVerified:false,marketingAuthorized:false};
  }finally{r.busy=false;}
 }
 return Object.freeze({issueFixtureTicket,submit,review,clear(){tickets.clear();records.clear();},sweep});
}
export function enableLiveEnquiry(){throw Error('Live enquiry authority not allocated');}
