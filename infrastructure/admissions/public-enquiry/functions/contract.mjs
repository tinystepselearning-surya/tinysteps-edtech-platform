// Admissions-owned online enquiry boundary. No student accounts or learning records.
import {createHash,createHmac,randomUUID} from 'node:crypto';
import {validRetentionDays} from './lifecycle.mjs';
export const project='tiny-steps-admissions';
export const academyOrigin='https://academy.tinystepslearning.com';
export const campusOrigin='https://admissions.tinystepslearning.com';
export const campusNoticeVersion='sri-raama-web-callback-v1';
export const campusWebProgrammes=Object.freeze(['mpc','bipc','jee','neet','tg-eapcet','mec','cec','undecided']);
export const campusWebCampuses=Object.freeze(['kukatpally','nizampet','mehdipatnam','miyapur-ac','miyapur-girls','gudimalkapur']);
export const campusWebLevels=Object.freeze(['class-10','class-11','class-12','completed-class-12','other']);
export const hub='/online-coaching/';
export const noticeVersion='academy-enquiry-response-v1';
export const simplifiedNoticeVersion='academy-enquiry-response-v2';
export const familyNoticeVersion='academy-enquiry-response-v3';
export const programmes=Object.freeze(['jee-main','jee-advanced','neet-ug','tg-eapcet','ap-eapcet','school-stem','bitsat-preparation']);
export const needs=Object.freeze(['build-foundations','strengthen-topics','revision-practice','undecided']);
export const levels=Object.freeze(['class-6-7','class-8-10','class-11','class-12','completed-class-12','other','unsure']);
const streamKeys=Object.freeze(['mpc','bipc','undecided']);
const keys=['version','requestId','landingPath','programme','adultName','mobile','level','stream','preparationNeed','adultAttested','callbackRequested','noticeVersion'];
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(x);
const simpleKeys=['version','requestId','landingPath','programme','adultName','mobile','level','callbackRequested','noticeVersion'];
export const canonicalEnquiryPaths=Object.freeze(['/','/jee/','/jee-advanced/','/neet/','/tg-eapcet/','/ap-eapcet/','/classes-6-10/']);
export const simpleLevels=Object.freeze(['completed-class-12','class-11','class-12','class-8-10','class-6-7']);
const exact=(x,fields=keys)=>x&&Object.getPrototypeOf(x)===Object.prototype&&Reflect.ownKeys(x).length===fields.length&&fields.every(k=>{const d=Object.getOwnPropertyDescriptor(x,k);return d?.enumerable&&'value'in d;});
export class EnquiryError extends Error{constructor(status,code){super(code);this.status=status;this.code=code;}}
const invalid=()=>{throw new EnquiryError(400,'INVALID_ENQUIRY');};
export function normalizeMobile(v){
 if(typeof v!=='string'||v.length>32||!/^[+0-9 ()-]+$/.test(v))invalid();
 let n=v.replace(/[ ()-]/g,'');
 if(/^[6-9][0-9]{9}$/.test(n))n='+91'+n;
 if(!/^\+[1-9][0-9]{7,14}$/.test(n)||/^\+91(?![6-9][0-9]{9}$)/.test(n))invalid();
 return n;
}
const familyKeys=[...simpleKeys,'studentName','adultAttested'];
function normalizePersonName(value){
 if(typeof value!=='string'||value.length>100||/[\u0000-\u001f\u007f<>]/.test(value))invalid();
 const name=value.normalize('NFC').trim().replace(/\s+/gu,' ');
 if(name.length<2||name.length>80||!/[\p{L}]/u.test(name))invalid();
 return name;
}
// Campus web source is not the existing administrator-recorded physical source (v4).
export function validateCampusEnquiry(input){
 const keys=['version','requestId','landingPath','programme','campusPreference','adultName','mobile','level','adultAttested','callbackRequested','noticeVersion'];
 if(!exact(input,keys)||input.version!==5||!uuid(input.requestId)||!campusWebProgrammes.includes(input.programme)||!campusWebLevels.includes(input.level)||!(input.campusPreference===null||campusWebCampuses.includes(input.campusPreference))||input.adultAttested!==true||input.callbackRequested!==true||input.noticeVersion!==campusNoticeVersion)invalid();
 const root='/sri-raama/',routes=[root,root+'apply/',root+'campuses/',root+'programmes/',root+'fees/',...campusWebCampuses.map(k=>root+'campuses/'+k+'/'),...campusWebProgrammes.filter(k=>k!=='undecided').map(k=>root+'programmes/'+(k==='tg-eapcet'?'eapcet':k)+'/')];
 if(!routes.includes(input.landingPath))invalid();
 if(campusWebCampuses.some(k=>input.landingPath===root+'campuses/'+k+'/'&&input.campusPreference!==k))invalid();
 if(campusWebProgrammes.some(k=>input.landingPath===root+'programmes/'+(k==='tg-eapcet'?'eapcet':k)+'/'&&input.programme!==k))invalid();
 return Object.freeze({version:5,requestId:input.requestId,origin:campusOrigin,landingPath:input.landingPath,programme:input.programme,campusPreference:input.campusPreference,adultName:normalizePersonName(input.adultName),mobile:normalizeMobile(input.mobile),level:input.level,adultAttested:true,callbackRequested:true,noticeVersion:campusNoticeVersion,marketingAuthorized:false,channel:'physical',funnel:'campus'});
}
export function validateEnquiry(input){
 if(Object.getOwnPropertyDescriptor(input??{},'version')?.value===3){
  if(!exact(input,familyKeys)||!uuid(input.requestId)||!canonicalEnquiryPaths.includes(input.landingPath)||!programmes.includes(input.programme)||input.programme==='bitsat-preparation'||!simpleLevels.includes(input.level)||input.callbackRequested!==true||input.adultAttested!==true||input.noticeVersion!==familyNoticeVersion)invalid();
  return Object.freeze({version:3,requestId:input.requestId,origin:academyOrigin,landingPath:input.landingPath,programme:input.programme,adultName:normalizePersonName(input.adultName),studentName:normalizePersonName(input.studentName),mobile:normalizeMobile(input.mobile),level:input.level,stream:null,preparationNeed:null,adultAttested:true,callbackRequested:true,noticeVersion:familyNoticeVersion,marketingAuthorized:false,channel:'online',funnel:'online'});
 }
 if(Object.getOwnPropertyDescriptor(input??{},'version')?.value===2){
  if(!exact(input,simpleKeys)||!uuid(input.requestId)||!programmes.includes(input.programme)||input.programme==='bitsat-preparation'||!simpleLevels.includes(input.level)||input.callbackRequested!==true||input.noticeVersion!==simplifiedNoticeVersion)invalid();
  if(!canonicalEnquiryPaths.includes(input.landingPath)&&input.landingPath!==hub&&!programmes.filter(p=>p!=='bitsat-preparation').some(p=>input.landingPath===hub+p+'/'))invalid();
  if(typeof input.adultName!=='string'||input.adultName.length>100||/[\u0000-\u001f\u007f<>]/.test(input.adultName))invalid();
  const adultName=input.adultName.normalize('NFC').trim().replace(/\s+/gu,' ');
  if(adultName.length<2||adultName.length>80||!/[\p{L}]/u.test(adultName))invalid();
  return Object.freeze({version:2,requestId:input.requestId,origin:academyOrigin,landingPath:input.landingPath,programme:input.programme,adultName,mobile:normalizeMobile(input.mobile),level:input.level,stream:null,preparationNeed:null,adultAttested:null,callbackRequested:true,noticeVersion:simplifiedNoticeVersion,marketingAuthorized:false,channel:'online',funnel:'online'});
 }
 if(!exact(input)||input.version!==1||!uuid(input.requestId)||!programmes.includes(input.programme)||!needs.includes(input.preparationNeed)||!levels.includes(input.level))invalid();
 if(input.landingPath!==hub&&input.landingPath!==hub+input.programme+'/')invalid();
 if(!['tg-eapcet','ap-eapcet'].includes(input.programme)?input.stream!==null:!streamKeys.includes(input.stream))invalid();
 if(input.adultAttested!==true||input.callbackRequested!==true||input.noticeVersion!==noticeVersion)invalid();
 if(typeof input.adultName!=='string'||input.adultName.length>100||/[\u0000-\u001f\u007f<>]/.test(input.adultName))invalid();
 const adultName=input.adultName.normalize('NFC').trim().replace(/\s+/gu,' ');
 if(adultName.length<2||adultName.length>80||!/[\p{L}]/u.test(adultName))invalid();
 return Object.freeze({version:1,requestId:input.requestId,origin:academyOrigin,landingPath:input.landingPath,programme:input.programme,adultName,mobile:normalizeMobile(input.mobile),level:input.level,stream:input.stream,preparationNeed:input.preparationNeed,adultAttested:true,callbackRequested:true,noticeVersion,marketingAuthorized:false,channel:'online',funnel:'online'});
}
// Explicit server-owned policy; no activation merely by importing this module.
export function createEnquiryService(options){return createSubmissionService(options,validateEnquiry,'academy-website');}
export function createCampusEnquiryService(options){return createSubmissionService(options,validateCampusEnquiry,'sri-raama-website');}
function createSubmissionService({enabled=false,store,retentionDays,rateSecret,now=Date.now,receiptId=randomUUID}={},validate,source){
 const validPolicy=enabled===true&&store&&typeof store.accept==='function'&&validRetentionDays(retentionDays)&&typeof rateSecret==='string'&&rateSecret.length>=32;
 return async (input,verifiedClient)=>{
  if(!validPolicy)throw new EnquiryError(503,'INTAKE_UNAVAILABLE');
  // A verified App Check app and server-derived rate subject are mandatory, not body fields.
  if(!verifiedClient||verifiedClient.verified!==true||typeof verifiedClient.appId!=='string'||!verifiedClient.appId||typeof verifiedClient.rateSubject!=='string'||!verifiedClient.rateSubject||verifiedClient.rateSubject.length>128)throw new EnquiryError(403,'VERIFICATION_REQUIRED');
  const data=validate(input),time=now();
  if(!Number.isSafeInteger(time)||time<0||time+retentionDays*86400000>8640000000000000)throw new EnquiryError(503,'INTAKE_UNAVAILABLE');
  const fingerprint=createHmac('sha256',rateSecret).update(JSON.stringify(data)).digest('hex');
  const key=value=>createHmac('sha256',rateSecret).update(value).digest('hex');
  const window=Math.floor(time/3600000);
  const rateKeys=[{id:key('contact:'+data.mobile+':'+window),limit:4},{id:key('client:'+verifiedClient.rateSubject+':'+window),limit:12}];
  const receipt=receiptId();
  if(!uuid(receipt))throw new EnquiryError(503,'INTAKE_UNAVAILABLE');
  const record={...data,state:'new',receipt,receivedAt:new Date(time),expiresAt:new Date(time+retentionDays*86400000),consent:{adultAttested:data.adultAttested,callbackRequested:true,noticeVersion:data.noticeVersion,recordedAt:new Date(time),marketingAuthorized:false},scope:{canonicalOrganisationId:null,canonicalProgrammeId:null,canonicalCourseId:null,canonicalCampusId:null},contactVerified:false,source};
  const result=await store.accept({id:data.requestId,fingerprint,record,rateKeys,acceptedAtMs:time,clock:now,rateExpiry:new Date((window+2)*3600000)});
  return {receipt:result.receipt,state:'received'};
 };
}
