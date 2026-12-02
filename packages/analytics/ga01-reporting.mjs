// GA01H: offline owner reporting plan. No API credentials, network or PII.
import {platforms} from './ga01-policy.mjs';
const metrics=['activeUsers','newUsers','sessions','engagedSessions','screenPageViews','userEngagementDuration'];
const standard=names=>names.map(name=>({name}));
export function reportingPlan(platform){
 if(!Object.hasOwn(platforms,platform))throw Error('Unknown platform');
 const p=platforms[platform],dateRanges=[{startDate:'28daysAgo',endDate:'yesterday'}];
 const request=(dims,ms)=>({dateRanges,dimensions:standard(dims),metrics:standard(ms)});
 const eventNames=['ts_programme_select','ts_campus_select','ts_achievements_select','ts_discovery_select','ts_pathway_select','ts_enquiry_cta_click','ts_contact_click'];
 const events={...request(['eventName'],['eventCount']),dimensionFilter:{filter:{fieldName:'eventName',inListFilter:{values:eventNames,caseSensitive:true}}}};
 return {mode:'READ_ONLY_REPORT_PLAN_NOT_EXECUTED',platform,property:'properties/'+p.property,stream:p.stream,searchConsoleProperty:'sc-domain:'+new URL(p.origin).hostname,searchConsoleLinkVerified:false,ownerReportedSearchConsoleLink:{property:new URL(p.origin).hostname,propertyType:'DOMAIN',linkedDate:'2026-12-02',stream:p.stream},reportingTimeZoneRequired:'Asia/Kolkata',dataRead:false,
  ga4ReportingEnabled:false,ga4Disposition:platform==='academy'?'HELD_NO_ELIGIBLE_ROUTES':'AWAITING_LIVE_VALIDATION',reports:{period:request([],metrics),daily:request(['date'],metrics),landing:request(['landingPage'],['sessions','engagedSessions','userEngagementDuration']),pages:request(['pagePath'],['screenPageViews','activeUsers','userEngagementDuration']),channels:request(['sessionDefaultChannelGroup'],['sessions','engagedSessions']),events},
  eventNames,searchConsoleReports:[{dimensions:['date'],dataState:'final'},{dimensions:['page'],dataState:'final'}],
  customDimensions:['ts_page_kind','ts_content_key','ts_funnel','ts_target_key'],customDimensionsVerified:false,keyEventsEnabled:false,conversionSource:'First-party accepted enquiry records; GA4 generate_lead not enabled',scope:platform==='academy'?'Search Console organic search aggregates and first-party accepted enquiry totals only; GA4 metrics unavailable until separately approved isolated adult marketing scope':'Consenting eligible marketing-page visitors only after activation; never whole-site or student activity totals'};
}
const number=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0?v:null;
const ratio=(n,d)=>n===null||d===null||d===0?null:n/d;
const integer=v=>Number.isSafeInteger(v)&&v>=0?v:null;
function dayStamp(s){
 if(typeof s!=='string'||!/^\d{8}$/.test(s))return null;
 const iso=s.slice(0,4)+'-'+s.slice(4,6)+'-'+s.slice(6,8),t=Date.parse(iso+'T00:00:00Z');
 return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===iso?t:null;
}
export function summarizePeriod(period,daily=[],expectedDays=28){
 if(!Number.isSafeInteger(expectedDays)||expectedDays<1||expectedDays>366)throw Error('Invalid reporting period');
 const p=period??{},active=integer(p.activeUsers),newUsers=integer(p.newUsers),sessions=integer(p.sessions),engaged=integer(p.engagedSessions),seconds=number(p.userEngagementDuration),views=integer(p.screenPageViews);
 const stamps=Array.isArray(daily)?daily.map(x=>dayStamp(x?.date)):[];
 const validDaily=stamps.length===expectedDays&&!stamps.includes(null)&&new Set(stamps).size===expectedDays&&Math.max(...stamps)-Math.min(...stamps)===(expectedDays-1)*86400000&&daily.every(x=>integer(x.activeUsers)!==null);
 const averageDailyActive=validDaily?daily.reduce((sum,x)=>sum+x.activeUsers,0)/expectedDays:null;
 // Do not sum daily users into period distinct users. Missing is unknown, not zero.
 return {activeVisitors:active,newVisitors:newUsers,visits:sessions,pageViews:views,averageDailyActiveVisitors:averageDailyActive,averageVisitsPerDay:ratio(sessions,expectedDays),averageEngagementSecondsPerActiveVisitor:ratio(seconds,active),averageEngagementSecondsPerVisit:ratio(seconds,sessions),engagedVisitRate:engaged!==null&&sessions!==null&&engaged<=sessions?ratio(engaged,sessions):null,periodDays:expectedDays,dailyCoverageComplete:validDaily,conversionRate:null,liveTrackingVerified:false};
}
