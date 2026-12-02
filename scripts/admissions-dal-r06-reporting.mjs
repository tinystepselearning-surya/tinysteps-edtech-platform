// DAL-R06: event-count reporting is distinct from unique-view/cohort reporting in DAL08.
// Accepted source: sanitized aggregates, not raw GA4 export rows, IDs, queries or personal data.
import assert from 'node:assert/strict';
import {validateCatalogue} from './admissions-dal08-measurement.mjs';
import {editorialReport,minCohort} from './admissions-dal08-reporting.mjs';
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const date=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
export const eventMetrics=Object.freeze(['articleViewEvents','depth75Events','active30Events','referenceOpenEvents','guidanceClickEvents']);
export function readershipReview(input,catalogue,{asOf}={}){
 assert.ok(exact(input,['ga4','searchConsole']),'Unexpected report input');
 assert.ok(input.ga4!==null||input.searchConsole!==null,'No report supplied');
 const approved=validateCatalogue(catalogue),ga=input.ga4,search=input.searchConsole;
 let events=null,gsc=null;
 if(ga!==null){
  assert.ok(exact(ga,['version','kind','from','to','observedThrough','rows'])&&ga.version===1&&ga.kind==='GA4_DAL_EVENT_COUNTS','Invalid GA4 event aggregate');
  assert.ok(date(asOf)&&date(ga.from)&&date(ga.to)&&date(ga.observedThrough)&&ga.from<=ga.to&&ga.to<=ga.observedThrough&&ga.observedThrough<=asOf,'Invalid event reporting dates');
  assert.ok(Array.isArray(ga.rows)&&ga.rows.length<=approved.size,'Invalid event report rows');
  const seen=new Set();
  events=ga.rows.map(r=>{
   assert.ok(exact(r,['path','state',...eventMetrics])&&approved.has(r.path)&&!seen.has(r.path)&&['OBSERVED','SUPPRESSED','UNAVAILABLE'].includes(r.state),'Unapproved or duplicate event row');seen.add(r.path);
   if(r.state==='OBSERVED'){
    assert.ok(Number.isSafeInteger(r.articleViewEvents)&&r.articleViewEvents>=minCohort,'Suppress small view groups');
    for(const k of eventMetrics.slice(1))assert.ok(r[k]===null||(Number.isSafeInteger(r[k])&&r[k]>=minCohort),'Suppress small or unavailable event totals');
   }else assert.ok(eventMetrics.every(k=>r[k]===null),'Suppressed or unavailable counts must be null');
   // Reference events can exceed article-view events; reporting periods may split sessions.
   // No unique-view, conversion-rate, or user-count inference from event counts.
   return {...r};
  });
 }
 if(search!==null){
  assert.equal(search.kind,'SEARCH_CONSOLE_PAGE_AGGREGATE');
  gsc=editorialReport(search,catalogue,{asOf});
 }
 if(ga&&search)assert.ok(ga.from===search.from&&ga.to===search.to,'Reporting periods must match');
 const eventsByPath=new Map((events??[]).map(r=>[r.path,r])),searchByPath=new Map((gsc?.rows??[]).map(r=>[r.path,r]));
 return {classification:'SUPPLIED_AGGREGATES_NOT_VERIFIED',from:(ga??search).from,to:(ga??search).to,gaObservedThrough:ga?.observedThrough??null,searchObservedThrough:search?.observedThrough??null,rows:[...approved.keys()].map(path=>({path,events:eventsByPath.get(path)??null,search:searchByPath.get(path)??null})),notes:['Article views are tracked view events, not unique people.','Active 30-second and 75% depth events are engagement signals, not proof of reading or learning.','Reference clicks and guidance clicks are events, not enquiries or admissions.','Null means unavailable or suppressed; it is not zero.','Search clicks and impressions come from a separate source. No cross-source conversion rate or grand total is inferred.']};
}
