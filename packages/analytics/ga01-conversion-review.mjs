// GA01F isolated first-party receipt review. Not a live analytics sender.
// No GTM, storage, browser globals, network, CRM writes or changes to the intake contract.
import {academyProgrammes,pageContext,platforms} from './ga01-policy.mjs';
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(x);
const exact=(x,keys)=>x!==null&&typeof x==='object'&&Object.getPrototypeOf(x)===Object.prototype&&Reflect.ownKeys(x).length===keys.length&&keys.every(k=>{const d=Object.getOwnPropertyDescriptor(x,k);return d?.enumerable&&'value'in d;});
export const onlineEndpoint='https://admissions.tinystepslearning.com/api/public-enquiry';
export function receiptConfirmed(status,body){
 return status===201&&exact(body,['receipt','state'])&&body.state==='received'&&uuid(body.receipt);
}
export function createConversionReview({mode,platform,href,maxReceipts=128}={}){
 if(mode!=='isolated-rehearsal')throw Error('Conversion delivery not authorized');
 if(!Number.isSafeInteger(maxReceipts)||maxReceipts<1||maxReceipts>512)throw Error('Invalid review capacity');
 const context=pageContext(platform,href),allowed=platform==='academy'&&context?.ts_page_kind==='programme'&&academyProgrammes.includes(context.ts_content_key);
 const seen=new Set();let revoked=false,approved=false;
 return Object.freeze({
  eligible:!!allowed,
  // Separate optional analytics permission, never inferred from callback permission.
  consent(adult,analytics){if(!allowed||revoked||adult!==true||analytics!==true)return false;approved=true;return true;},
  revoke(){revoked=true;approved=false;seen.clear();},
  // Call only after a verified first-party transport returns an accepted HTTP response.
  // Input is a narrow envelope, not form data. No raw receipt leaves this closure.
  review(envelope){
   if(!allowed||revoked||!approved||!exact(envelope,['endpoint','status','body','currentPage','programme','adultAtSubmission','analyticsAtSubmission']))return null;
   if(envelope.endpoint!==onlineEndpoint||envelope.currentPage!==context.ts_page_location||envelope.programme!==context.ts_content_key||envelope.adultAtSubmission!==true||envelope.analyticsAtSubmission!==true||!receiptConfirmed(envelope.status,envelope.body))return null;
   const receipt=envelope.body.receipt;
   if(seen.has(receipt)||seen.size>=maxReceipts)return null;
   seen.add(receipt);
   return Object.freeze({mode:'REVIEW_ONLY_NOT_DELIVERABLE',destination:platforms.academy.measurement,event:'generate_lead',parameters:Object.freeze({ts_funnel:'online',ts_programme_key:context.ts_content_key,ts_page_location:context.ts_page_location}),deliveryAuthorized:false});
  }
 });
}
