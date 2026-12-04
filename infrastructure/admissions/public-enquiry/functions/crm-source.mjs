// Server-side persisted enquiry validation shared with the CRM integration rehearsal.
// Does not grant authority, select a destination, deliver a lead or modify the source.
// Caller must perform an authorized point read and use the current source inside the
// eventual delivery transaction. No raw contact is returned by this boundary.
import {createHmac,timingSafeEqual} from 'node:crypto';
import {validateEnquiry,validateCampusEnquiry,familyNoticeVersion,academyOrigin,campusNoticeVersion,campusOrigin} from './contract.mjs';
import {isEnquiryCurrent,expiryMillis} from './lifecycle.mjs';
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(x);
const need=(ok,message='Source unavailable')=>{if(!ok)throw Error(message);};
const scopeKeys=['canonicalOrganisationId','canonicalProgrammeId','canonicalCourseId','canonicalCampusId'];
export function validatePersistedCrmSource({id,record:r,rateSecret,asOf}){
 need(uuid(id)&&typeof rateSecret==='string'&&rateSecret.length>=32);
 need(r&&r.requestId===id&&r.version===3&&r.state==='new'&&isEnquiryCurrent(r,asOf));
 need(r.origin===academyOrigin&&r.source==='academy-website'&&r.channel==='online'&&r.funnel==='online'&&r.contactVerified===false&&r.marketingAuthorized===false);
 need(r.scope&&Object.keys(r.scope).length===scopeKeys.length&&scopeKeys.every(k=>Object.hasOwn(r.scope,k)&&r.scope[k]===null));
 need(r.consent?.adultAttested===true&&r.consent.callbackRequested===true&&r.consent.noticeVersion===familyNoticeVersion&&r.consent.marketingAuthorized===false&&expiryMillis(r.consent.recordedAt)===expiryMillis(r.receivedAt));
 let normalized;
 try{
  normalized=validateEnquiry({version:r.version,requestId:r.requestId,landingPath:r.landingPath,programme:r.programme,adultName:r.adultName,studentName:r.studentName,mobile:r.mobile,level:r.level,adultAttested:r.adultAttested,callbackRequested:r.callbackRequested,noticeVersion:r.noticeVersion});
 }catch{throw Error('Source unavailable');}
 need(Object.entries(normalized).every(([k,v])=>r[k]===v),'Stored normalized source mismatch');
 need(uuid(r.receipt)&&typeof r.fingerprint==='string'&&/^[0-9a-f]{64}$/.test(r.fingerprint));
 const expected=createHmac('sha256',rateSecret).update(JSON.stringify(normalized)).digest();
 need(timingSafeEqual(expected,Buffer.from(r.fingerprint,'hex')),'Source fingerprint mismatch');
 return Object.freeze({requestId:id,receipt:r.receipt,programme:normalized.programme,level:normalized.level,landingPath:normalized.landingPath,receivedAt:new Date(expiryMillis(r.receivedAt)).toISOString(),expiresAt:new Date(expiryMillis(r.expiresAt)).toISOString(),callbackRequested:true,contactVerified:false,marketingAuthorized:false});
}

 // Distinct public campus source; never infer canonical assignment from preferences.
 export function validatePersistedCampusSource({id,record:r,rateSecret,asOf}){
  need(uuid(id)&&typeof rateSecret==='string'&&rateSecret.length>=32&&r?.requestId===id&&r.version===5&&r.state==='new'&&isEnquiryCurrent(r,asOf));
  need(r.origin===campusOrigin&&r.source==='sri-raama-website'&&r.channel==='physical'&&r.funnel==='campus'&&r.contactVerified===false&&r.marketingAuthorized===false);
  need(r.scope&&Object.keys(r.scope).length===scopeKeys.length&&scopeKeys.every(k=>Object.hasOwn(r.scope,k)&&r.scope[k]===null));
  need(r.consent?.adultAttested===true&&r.consent.callbackRequested===true&&r.consent.noticeVersion===campusNoticeVersion&&r.consent.marketingAuthorized===false&&expiryMillis(r.consent.recordedAt)===expiryMillis(r.receivedAt));
  let n;try{n=validateCampusEnquiry(Object.fromEntries(['version','requestId','landingPath','programme','campusPreference','adultName','studentName','mobile','level','adultAttested','callbackRequested','noticeVersion'].map(k=>[k,r[k]])));}catch{throw Error('Source unavailable');}
  need(Object.entries(n).every(([k,v])=>r[k]===v)&&uuid(r.receipt)&&/^[a-f0-9]{64}$/.test(r.fingerprint??''));
  need(timingSafeEqual(createHmac('sha256',rateSecret).update(JSON.stringify(n)).digest(),Buffer.from(r.fingerprint,'hex')));
  return Object.freeze({requestId:id,receipt:r.receipt,programme:n.programme,level:n.level,campusPreference:n.campusPreference,captureMethod:'website',landingPath:n.landingPath,receivedAt:new Date(expiryMillis(r.receivedAt)).toISOString(),expiresAt:new Date(expiryMillis(r.expiresAt)).toISOString(),callbackRequested:true,contactVerified:false,marketingAuthorized:false});
 }
