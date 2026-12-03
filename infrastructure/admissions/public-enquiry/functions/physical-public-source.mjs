// Public campus source is distinct from admin-manual physical and online Academy.
import {createHmac,randomUUID,timingSafeEqual} from 'node:crypto';
import {normalizeMobile,EnquiryError} from './contract.mjs';
import {validRetentionDays,isEnquiryCurrent,expiryMillis} from './lifecycle.mjs';
export const physicalPublicOrigin='https://admissions.tinystepslearning.com',physicalPublicNotice='sri-raama-public-callback-v1';
export const campusChoices=Object.freeze(['kukatpally','nizampet','mehdipatnam','miyapur-ac','miyapur-girls','gudimalkapur']);
export const programmeChoices=Object.freeze(['jee','neet','eapcet','mpc','bipc','mec','cec','undecided']);
export const streamChoices=Object.freeze(['mpc','bipc','mec','cec','undecided']);
export const levelChoices=Object.freeze(['class-10','class-11','class-12','completed-class-12','other']);
const keys=['version','requestId','landingPath','programme','stream','adultName','studentName','mobile','level','campusPreference','adultAttested','callbackRequested','noticeVersion'];
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v);
const invalid=()=>{throw new EnquiryError(400,'INVALID_ENQUIRY');};
function name(v){if(typeof v!=='string'||v.length>100||/[\u0000-\u001f\u007f<>]/.test(v))invalid();const n=v.normalize('NFC').trim().replace(/\s+/gu,' ');if(n.length<2||n.length>80||!/\p{L}/u.test(n))invalid();return n;}
export function normalizePublicPhysical(input){
 if(!input||Object.getPrototypeOf(input)!==Object.prototype||Reflect.ownKeys(input).length!==keys.length||!keys.every(k=>Object.hasOwn(input,k))||input.version!==5||!uuid(input.requestId)||typeof input.landingPath!=='string'||input.landingPath.length>160||!/^\/sri-raama\/(?:[a-z0-9-]+\/)*$/.test(input.landingPath)||!programmeChoices.includes(input.programme)||!streamChoices.includes(input.stream)||!levelChoices.includes(input.level)||!(input.campusPreference===null||campusChoices.includes(input.campusPreference))||input.adultAttested!==true||input.callbackRequested!==true||input.noticeVersion!==physicalPublicNotice)invalid();
 return {version:5,requestId:input.requestId,origin:physicalPublicOrigin,source:'sri-raama-website',channel:'physical',funnel:'campus',landingPath:input.landingPath,programme:input.programme,stream:input.stream,adultName:name(input.adultName),studentName:name(input.studentName),mobile:normalizeMobile(input.mobile),level:input.level,campusPreference:input.campusPreference,captureMethod:'website',adultAttested:true,callbackRequested:true,noticeVersion:physicalPublicNotice,marketingAuthorized:false,contactVerified:false};
}
const hash=(secret,value)=>createHmac('sha256',secret).update(value).digest('hex');
export function physicalPublicActivationApproved(env,{production,retentionDays}={}){
 return production===true&&validRetentionDays(retentionDays)&&env?.ADMISSIONS_PUBLIC_ENQUIRY_MODE==='basic'&&env.ADMISSIONS_PUBLIC_ENQUIRY_ENABLED==='true'&&env.ADMISSIONS_PUBLIC_PHYSICAL_ENABLED==='true'&&env.ADMISSIONS_PUBLIC_PHYSICAL_PRIVACY_APPROVED==='true'&&env.ADMISSIONS_PUBLIC_PHYSICAL_FAMILY_CONSENT_VERIFIED==='true'&&env.ADMISSIONS_PUBLIC_PHYSICAL_APPROVED_NOTICE_VERSION===physicalPublicNotice&&env.ADMISSIONS_PUBLIC_ENQUIRY_CUSTOMER_TTL_VERIFIED==='true';
}
export function createPublicPhysicalService({enabled=false,store,retentionDays,rateSecret,now=Date.now,receiptId=randomUUID}={}){
 return async input=>{
  if(!enabled||!validRetentionDays(retentionDays)||typeof rateSecret!=='string'||rateSecret.length<32||typeof store?.accept!=='function')throw new EnquiryError(503,'INTAKE_UNAVAILABLE');
  const data=normalizePublicPhysical(input),t=now(),receipt=receiptId();
  if(!Number.isSafeInteger(t)||t<0||!uuid(receipt)||t+retentionDays*86400000>8640000000000000)throw new EnquiryError(503,'INTAKE_UNAVAILABLE');
  const window=Math.floor(t/3600000),receivedAt=new Date(t),expiresAt=new Date(t+retentionDays*86400000);
  const record={...data,state:'new',receipt,receivedAt,expiresAt,consent:{adultAttested:true,callbackRequested:true,noticeVersion:physicalPublicNotice,recordedAt:receivedAt,marketingAuthorized:false}};
  const result=await store.accept({id:data.requestId,fingerprint:hash(rateSecret,JSON.stringify(data)),record,rateKeys:[{id:hash(rateSecret,'contact:'+data.mobile+':'+window),limit:4},{id:hash(rateSecret,'basic-public:'+window),limit:300}],acceptedAtMs:t,clock:now,rateExpiry:new Date((window+2)*3600000)});
  return {receipt:result.receipt,state:'received'};
 };
}
export function validatePublicPhysicalSource({id,record:r,rateSecret,asOf}){
 if(!r||r.requestId!==id||r.state!=='new'||!isEnquiryCurrent(r,asOf)||typeof rateSecret!=='string'||rateSecret.length<32)throw Error('Source unavailable');
 const n=normalizePublicPhysical(Object.fromEntries(keys.map(k=>[k,r[k]])));
 if(!Object.entries(n).every(([k,v])=>r[k]===v)||!uuid(r.receipt)||!/^[a-f0-9]{64}$/.test(r.fingerprint??'')||!timingSafeEqual(Buffer.from(hash(rateSecret,JSON.stringify(n)),'hex'),Buffer.from(r.fingerprint,'hex'))||r.consent?.adultAttested!==true||r.consent.callbackRequested!==true||r.consent.noticeVersion!==physicalPublicNotice||r.consent.marketingAuthorized!==false||expiryMillis(r.consent.recordedAt)!==expiryMillis(r.receivedAt))throw Error('Source unavailable');
 return {requestId:id,receipt:r.receipt,programme:n.programme,stream:n.stream,level:n.level,campusPreference:n.campusPreference,captureMethod:'website',receivedAt:new Date(expiryMillis(r.receivedAt)).toISOString(),expiresAt:new Date(expiryMillis(r.expiresAt)).toISOString(),callbackRequested:true,contactVerified:false,marketingAuthorized:false};
}
