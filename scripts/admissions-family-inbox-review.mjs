// Bounded, non-production projection for the existing scoped CRM review.
// Never queries Firestore, creates canonical identities, or grants access.
// The caller must already supply an authorised, limited snapshot.
import {validateEnquiry,academyOrigin,familyNoticeVersion} from '../infrastructure/admissions/public-enquiry/functions/contract.mjs';
import {isEnquiryCurrent,expiryMillis} from '../infrastructure/admissions/public-enquiry/functions/lifecycle.mjs';
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(x);
const reviewInterest=Object.freeze({'jee-main':'jee','jee-advanced':'jee','neet-ug':'neet','tg-eapcet':'tg-eapcet'});
export function planFamilyInboxPage(rows,{scope,now}={}){
 if(!Array.isArray(rows)||rows.length>50||scope?.mode!=='AUTHORIZED_SYNTHETIC_REVIEW'||scope.channel!=='online'||!uuid(scope.organisationId)||!Number.isSafeInteger(now)||now<0)throw Error('Bounded authorised online review required');
 const records=[],seen=new Set();let excluded=0;
 for(const row of rows){
  try{
   if(!isEnquiryCurrent(row,now)||row.version!==3||row.origin!==academyOrigin||row.channel!=='online'||row.funnel!=='online'||row.source!=='academy-website'||row.state!=='new'||row.contactVerified!==false||row.marketingAuthorized!==false||row.preparationNeed!==null||row.stream!==null||!uuid(row.receipt)||seen.has(row.requestId)||row.consent?.noticeVersion!==familyNoticeVersion||row.consent?.callbackRequested!==true||row.consent?.adultAttested!==true||row.consent?.marketingAuthorized!==false||!row.scope||Object.keys(row.scope).length!==4||!['canonicalOrganisationId','canonicalProgrammeId','canonicalCourseId','canonicalCampusId'].every(k=>row.scope[k]===null))throw Error('Unavailable');
   const data=validateEnquiry({version:3,requestId:row.requestId,landingPath:row.landingPath,programme:row.programme,adultName:row.adultName,studentName:row.studentName,mobile:row.mobile,level:row.level,adultAttested:row.consent.adultAttested,callbackRequested:row.consent.callbackRequested,noticeVersion:row.consent.noticeVersion});
   seen.add(data.requestId);
   // No raw name, phone, fingerprint, token or canonical identity leaves this projection.
   const interest=reviewInterest[data.programme]??null;
   records.push({enquiryReference:row.receipt,programme:data.programme,level:data.level,landingPath:data.landingPath,receivedAt:new Date(expiryMillis(row.receivedAt)).toISOString(),reviewInterest:interest,routeState:interest?'CANONICAL_IDENTITY_AND_SCOPE_HELD':'PROGRAMME_MAPPING_HELD',contactVerified:false,consentVerified:false,marketingAuthorized:false,canonicalLeadId:null});
  }catch{excluded++;}
 }
 records.sort((a,b)=>Date.parse(b.receivedAt)-Date.parse(a.receivedAt)||a.enquiryReference.localeCompare(b.enquiryReference));
 const counts=new Map();for(const row of records)counts.set(row.programme,(counts.get(row.programme)??0)+1);
 return {mode:'SCOPED_SYNTHETIC_FAMILY_INBOX_REVIEW',channel:'online',pageOnly:true,productionAuthorized:false,deliveryEnabled:false,received:records.length,excluded,byProgramme:[...counts].sort(([a],[b])=>a.localeCompare(b)).map(([programme,received])=>({programme,received})),records};
}
