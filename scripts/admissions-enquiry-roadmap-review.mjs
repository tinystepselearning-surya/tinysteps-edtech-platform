// Offline-only review helpers. Not an API, not an authorization or canonical CRM write.
import {resolvePublicEnquiryContext,publicEnquiryContextInventory,academyOrigin,admissionsOrigin} from './admissions-public-enquiry-context.mjs';
import {isEnquiryCurrent} from '../infrastructure/admissions/public-enquiry/functions/lifecycle.mjs';
import {noticeVersion,simplifiedNoticeVersion,familyNoticeVersion,programmes,canonicalEnquiryPaths,validateEnquiry} from '../infrastructure/admissions/public-enquiry/functions/contract.mjs';

export function planEnquiryHandoff({origin,path,programme=null,preparationNeed=null}={}){
 const c=resolvePublicEnquiryContext({origin,path,programme,preparationNeed});
 // Editorial source keys are never accepted as canonical IDs or grants.
 return Object.freeze({origin:c.origin,landingPath:c.landingPath,channel:c.channel,funnel:c.funnel,interestKey:c.interestKey,preparationNeed:c.preparationNeed,institutionSourceKey:c.institutionSourceKey,campusSourceKey:c.campusSourceKey,reviewInterest:c.reviewInterest,canonicalOrganisationId:null,canonicalProgrammeId:null,canonicalCourseId:null,canonicalCampusId:null,routeState:c.campusSourceKey!==null?'CAMPUS_MAPPING_HELD':c.reviewInterest===null?'PROGRAMME_MAPPING_HELD':'CANONICAL_SCOPE_APPROVAL_HELD',productionAuthorized:false,deliveryEnabled:false});
}
export function offlineEnquiryInventory(){
 return Object.freeze(publicEnquiryContextInventory().filter(c=>c.origin===admissionsOrigin).map(c=>planEnquiryHandoff({origin:c.origin,path:c.landingPath})));
}
// Counts only current, consented, valid website intake records from a caller's
// already authorized, bounded sample. This is not an authorization layer, traffic
// measurement, admissions conversion rate or production report.
export function summarizeOnlineEnquiryReview(rows,{now}={}){
 if(!Array.isArray(rows)||rows.length>500||!Number.isSafeInteger(now)||now<0)throw Error('Bounded review sample required');
 const counts=new Map(),seen=new Set();
 let excluded=0;
 for(const row of rows){
  if(!isEnquiryCurrent(row,now)||row.origin!==academyOrigin||row.channel!=='online'||row.funnel!=='online'||row.source!=='academy-website'||row.state!=='new'||!((row.version===1&&row.consent?.adultAttested===true&&row.consent?.noticeVersion===noticeVersion)||(row.version===2&&row.consent?.adultAttested===null&&row.consent?.noticeVersion===simplifiedNoticeVersion)||(row.version===3&&row.consent?.adultAttested===true&&row.consent?.noticeVersion===familyNoticeVersion))||row.consent?.callbackRequested!==true||row.consent?.marketingAuthorized!==false||row.marketingAuthorized!==false){excluded++;continue;}
  if(typeof row.requestId!=='string'||!(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/).test(row.requestId)||seen.has(row.requestId)){excluded++;continue;}
  let c;try{if(row.version===3){validateEnquiry({version:3,requestId:row.requestId,landingPath:row.landingPath,programme:row.programme,adultName:row.adultName,studentName:row.studentName,mobile:row.mobile,level:row.level,adultAttested:row.consent.adultAttested,callbackRequested:row.consent.callbackRequested,noticeVersion:row.consent.noticeVersion});if(row.preparationNeed!==null||row.stream!==null)throw Error('Invalid family context');c=resolvePublicEnquiryContext({origin:row.origin,path:'/online-coaching/',programme:row.programme});}else if(row.version===2){if(row.programme==='bitsat-preparation'||!programmes.includes(row.programme)||row.preparationNeed!==null||row.stream!==null||!canonicalEnquiryPaths.includes(row.landingPath)&&row.landingPath!=='/online-coaching/'&&!programmes.filter(p=>p!=='bitsat-preparation').some(p=>row.landingPath==='/online-coaching/'+p+'/'))throw Error('Invalid simplified context');c=resolvePublicEnquiryContext({origin:row.origin,path:'/online-coaching/',programme:row.programme});}else c=resolvePublicEnquiryContext({origin:row.origin,path:row.landingPath,programme:row.programme,preparationNeed:row.preparationNeed==='undecided'?null:row.preparationNeed});}catch{excluded++;continue;}
  if(c.interestKey!==row.programme||c.interestKey==='undecided'){excluded++;continue;}
  seen.add(row.requestId);
  counts.set(c.interestKey,(counts.get(c.interestKey)??0)+1);
 }
 return {mode:'BOUNDED_INTAKE_REVIEW_ONLY',productionAuthorized:false,conversionRate:null,received:seen.size,excluded,byProgramme:[...counts].sort(([a],[b])=>a.localeCompare(b)).map(([programme,received])=>({programme,received}))};
}
