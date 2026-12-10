// Isolated Sri Raama campus submission candidate. Not exported by index.mjs.
import {createHmac,randomUUID} from 'node:crypto';
import {validateCampusEnquiry,EnquiryError} from './contract.mjs';
import {validRetentionDays} from './lifecycle.mjs';
import {validWebAppId} from './app-check-boundary.mjs';

// Requires a separately configured campus App Check registration. The caller
// must obtain verifiedClient through the trusted ingress verifier, never JSON.
export function createCampusEnquiryService({enabled=false,store,retentionDays,rateSecret,allowedAppId,now=Date.now,receiptId=randomUUID}={}){
 const validPolicy=enabled===true&&store&&typeof store.accept==='function'&&validRetentionDays(retentionDays)&&typeof rateSecret==='string'&&rateSecret.length>=32&&validWebAppId(allowedAppId);
 return async(input,verifiedClient)=>{
  if(!validPolicy)throw new EnquiryError(503,'INTAKE_UNAVAILABLE');
  if(!verifiedClient||verifiedClient.verified!==true||verifiedClient.appId!==allowedAppId||typeof verifiedClient.rateSubject!=='string'||!verifiedClient.rateSubject||verifiedClient.rateSubject.length>128)throw new EnquiryError(403,'VERIFICATION_REQUIRED');
  const data=validateCampusEnquiry(input),time=now();
  if(!Number.isSafeInteger(time)||time<0||time+retentionDays*86400000>8640000000000000)throw new EnquiryError(503,'INTAKE_UNAVAILABLE');
  const key=value=>createHmac('sha256',rateSecret).update(value).digest('hex');
  const fingerprint=key(JSON.stringify(data)),window=Math.floor(time/3600000);
  // Same rate key format as the Academy candidate: do not create a bypass
  // across channels when the eventual approved ingress shares the secret.
  const rateKeys=[{id:key('contact:'+data.mobile+':'+window),limit:4},{id:key('client:'+verifiedClient.rateSubject+':'+window),limit:12}];
  const receipt=receiptId();
  if(typeof receipt!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(receipt))throw new EnquiryError(503,'INTAKE_UNAVAILABLE');
  const record={...data,state:'new',receipt,receivedAt:new Date(time),expiresAt:new Date(time+retentionDays*86400000),consent:{adultAttested:true,callbackRequested:true,noticeVersion:data.noticeVersion,recordedAt:new Date(time),marketingAuthorized:false},scope:{canonicalOrganisationId:null,canonicalProgrammeId:null,canonicalCourseId:null,canonicalCampusId:null},contactVerified:false,source:'sri-raama-website'};
  const result=await store.accept({id:data.requestId,fingerprint,record,rateKeys,acceptedAtMs:time,clock:now,rateExpiry:new Date((window+2)*3600000)});
  return {receipt:result.receipt,state:'received'};
 };
}
