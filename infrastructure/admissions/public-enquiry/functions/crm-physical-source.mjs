// Authenticated administrator-recorded physical enquiry, not a public form.
import {createHmac,timingSafeEqual} from 'node:crypto';
import {normalizeMobile} from './contract.mjs';
import {expiryMillis,isEnquiryCurrent,validRetentionDays} from './lifecycle.mjs';
export const physicalNotice='sri-raama-admin-callback-v1';
export const physicalProgrammes=Object.freeze(['mpc','bipc','jee','neet','eapcet','tg-eapcet','ap-eapcet','mec','cec','undecided']);
const levels=['class-10','class-11','class-12','completed-class-12','other'];
const methods=['telephone','email','walk-in'];
const campuses=['kukatpally','nizampet','mehdipatnam','miyapur-ac','miyapur-girls','gudimalkapur'];
const uuid=v=>typeof v==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(v);
const need=(ok)=>{if(!ok)throw Error('Physical enquiry unavailable');};
const exact=(v,k)=>v&&Object.getPrototypeOf(v)===Object.prototype&&Object.keys(v).length===k.length&&k.every(x=>Object.hasOwn(v,x));
function name(v){need(typeof v==='string'&&v.length<=100&&!/[\u0000-\u001f\u007f<>]/.test(v));const n=v.normalize('NFC').trim().replace(/\s+/gu,' ');need(n.length>=2&&n.length<=80&&/\p{L}/u.test(n));return n;}
export function physicalNormalized(input,{scope,actorPersonId,programmeId,allowPendingPreference=false}){
 need(exact(input,['requestId','programme','adultName','studentName','mobile','level','campusPreference','captureMethod','callbackRequested'])&&uuid(input.requestId)&&physicalProgrammes.includes(input.programme)&&levels.includes(input.level)&&methods.includes(input.captureMethod)&&(input.campusPreference===null||campuses.includes(input.campusPreference))&&input.callbackRequested===true);
 need(scope?.channel==='physical'&&scope.campusId===null&&uuid(scope.tenantId)&&uuid(scope.organisationId)&&uuid(actorPersonId)&&(uuid(programmeId)||(allowPendingPreference===true&&programmeId===null&&['eapcet','undecided'].includes(input.programme))));
 return {version:4,requestId:input.requestId,origin:'https://admissions.tinystepslearning.com',source:'admin-manual-physical',channel:'physical',funnel:'campus',programme:input.programme,adultName:name(input.adultName),studentName:name(input.studentName),mobile:normalizeMobile(input.mobile),level:input.level,campusPreference:input.campusPreference,captureMethod:input.captureMethod,callbackRequested:true,noticeVersion:physicalNotice,marketingAuthorized:false,contactVerified:false,tenantId:scope.tenantId,organisationId:scope.organisationId,programmeId,actorPersonId};
}
const hash=(n,secret)=>createHmac('sha256',secret).update(JSON.stringify(n)).digest('hex');
export function newPhysicalSource(normalized,{rateSecret,receipt,now,retentionDays}){
 need(typeof rateSecret==='string'&&rateSecret.length>=32&&uuid(receipt)&&validRetentionDays(retentionDays)&&Number.isSafeInteger(now)&&now>=0);
 const receivedAt=new Date(now),expiresAt=new Date(now+retentionDays*86400000);
 return {...normalized,receipt,state:'new',receivedAt,expiresAt,fingerprint:hash(normalized,rateSecret),consent:{callbackRequested:true,noticeVersion:physicalNotice,recordedAt:receivedAt,marketingAuthorized:false}};
}
export function validatePhysicalSource({id,record:r,rateSecret,asOf,scope,programmeId,allowPendingPreference=false}){
 need(r&&r.requestId===id&&r.state==='new'&&isEnquiryCurrent(r,asOf)&&typeof rateSecret==='string'&&rateSecret.length>=32);
 const input=Object.fromEntries(['requestId','programme','adultName','studentName','mobile','level','campusPreference','captureMethod','callbackRequested'].map(k=>[k,r[k]]));
 const n=physicalNormalized(input,{scope,actorPersonId:r.actorPersonId,programmeId,allowPendingPreference});
 need(Object.entries(n).every(([k,v])=>r[k]===v)&&uuid(r.receipt)&&/^[a-f0-9]{64}$/.test(r.fingerprint??'')&&timingSafeEqual(Buffer.from(hash(n,rateSecret),'hex'),Buffer.from(r.fingerprint,'hex')));
 need(r.consent?.callbackRequested===true&&r.consent.noticeVersion===physicalNotice&&r.consent.marketingAuthorized===false&&expiryMillis(r.consent.recordedAt)===expiryMillis(r.receivedAt));
 return {requestId:id,receipt:r.receipt,programme:n.programme,level:n.level,campusPreference:n.campusPreference,captureMethod:n.captureMethod,receivedAt:new Date(expiryMillis(r.receivedAt)).toISOString(),expiresAt:new Date(expiryMillis(r.expiresAt)).toISOString(),callbackRequested:true,contactVerified:false,marketingAuthorized:false};
}
