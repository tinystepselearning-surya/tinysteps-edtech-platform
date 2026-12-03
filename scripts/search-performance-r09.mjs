// Run on the owner's machine. No network requests, tracking or credentials.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {targets,pageTargets,origins,campusSlugs,measurementPlan,normalQuery} from './search-performance-r09-targets.mjs';
const sites=Object.keys(origins),DAY=86400000,own=(o,k)=>Object.hasOwn(o,k);
function keys(o,required,optional=[]){assert.ok(o&&typeof o==='object'&&!Array.isArray(o),'Expected object');for(const k of required)assert.ok(own(o,k),'Missing '+k);for(const k of Object.keys(o))assert.ok(required.includes(k)||optional.includes(k),'Unexpected field '+k);}
function date(s){assert.match(s,/^\d{4}-\d{2}-\d{2}$/);const n=Date.parse(s+'T00:00:00Z');assert.ok(Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===s,'Invalid date');return n;}
function count(n){assert.ok(Number.isSafeInteger(n)&&n>=0,'Invalid count');return n;}
function str(s){assert.ok(typeof s==='string'&&s.trim().length>0&&s.length<=160,'Invalid label');return s;}
function num(n){assert.ok(typeof n==='number'&&Number.isFinite(n)&&n>=0,'Invalid number');return n;}
const round=n=>Math.round(n*10000)/10000;
const rate=(n,d)=>d?round(n/d):null;
export function parseCsv(input){
 const s=input.replace(/^\uFEFF/,'');const rows=[];let row=[],cell='',quoted=false,closed=false;
 function field(){row.push(cell);cell='';closed=false;}
 function line(){field();if(row.some(v=>v!==''))rows.push(row);row=[];}
 for(let i=0;i<s.length;i++){
  const c=s[i];
  if(quoted){if(c==='"'){if(s[i+1]==='"'){cell+='"';i++;}else{quoted=false;closed=true;}}else cell+=c;continue;}
  if(c===','){field();continue;}
  if(c==='\n'||c==='\r'){if(c==='\r'&&s[i+1]==='\n')i++;line();continue;}
  assert.ok(!closed,'Text after closing CSV quote');
  if(c==='"'){assert.equal(cell,'','Unexpected CSV quote');quoted=true;}else cell+=c;
 }
 assert.ok(!quoted,'Unclosed CSV quote');if(cell!==''||closed||row.length)line();
 assert.ok(rows.length,'Empty CSV');const header=rows.shift().map(h=>h.trim());
 assert.equal(new Set(header).size,header.length,'Duplicate CSV header');
 return rows.map(r=>{assert.equal(r.length,header.length,'CSV row width mismatch');return Object.fromEntries(header.map((h,i)=>[h,r[i]]));});
}
function csvCount(s){assert.match(s,/^(?:0|[1-9]\d*)$/,'Use English CSV with ungrouped integer counts');return count(Number(s));}
function gscMetrics(r){
 const clicks=csvCount(r.Clicks),impressions=csvCount(r.Impressions);assert.ok(clicks<=impressions,'Clicks exceed impressions');
 const p=r.Position.trim();let position=null;
 if(impressions){assert.match(p,/^\d+(?:\.\d+)?$/);position=num(Number(p));assert.ok(position>=1,'Invalid average position');}
 else assert.ok(p===''||/^0(?:\.0+)?$/.test(p),'Zero impressions cannot carry nonzero position');
 return {clicks,impressions,ctr:rate(clicks,impressions),position};
}
function indexCsv(text,dimension,normalize){
 // Require canonical English export headers even on a header-only export.
 const first=text.replace(/^\uFEFF/,'').split(/\r?\n/,1)[0];
 // Header parsing uses a synthetic all-empty row only to check the actual names, independently of data availability.
 const headerNames=first.split(',').map(x=>x.trim().replace(/^"|"$/g,''));
 for(const h of [dimension,'Clicks','Impressions','Position'])assert.ok(headerNames.includes(h),'Missing English GSC CSV column '+h);
 const out=new Map();
 for(const r of parseCsv(text)){
  const k=normalize(r[dimension]);assert.ok(k,'Empty dimension');assert.ok(!out.has(k),'Duplicate dimension row; use one aggregate export per period');
  out.set(k,gscMetrics(r));
 }
 return out;
}
function pageKey(s,origin){const u=new URL(s);assert.ok(u.protocol==='https:'&&!u.username&&!u.password&&!u.hash,'Invalid page URL');assert.equal(u.origin,origin,'Page export contains URL outside declared property');return s;}
function observation(metrics){return metrics?{status:'OBSERVED',metrics}:{status:'NOT_OBSERVED',metrics:null};}
function aggregateGsc(site,config,read){
 keys(config,['property','searchType','country','device','finalized','queryCsv','pageCsv'],['queryPageCsvs']);
 assert.equal(config.property,origins[site]+'/');assert.equal(config.searchType,'web');assert.equal(config.country,'IND');assert.equal(config.device,'all');assert.equal(config.finalized,true,'Confirm finalized GSC period');
 const queryMap=indexCsv(read(str(config.queryCsv)),'Top queries',normalQuery),pageMap=indexCsv(read(str(config.pageCsv)),'Top pages',s=>pageKey(s,origins[site]));
 const watch=targets.filter(t=>t.site===site),watchedPages=pageTargets.filter(t=>t.site===site);
 const joint=new Map();
 for(const q of config.queryPageCsvs??[]){
  keys(q,['query','pageCsv']);const k=normalQuery(q.query);
  assert.ok(watch.some(t=>t.query===k),'Only tracked exact query filters allowed');assert.ok(!joint.has(k),'Duplicate query-page export');
  joint.set(k,indexCsv(read(str(q.pageCsv)),'Top pages',s=>pageKey(s,origins[site])));
 }
 return {scope:{property:config.property,searchType:'web',country:'IND',device:'all',finalized:true},queryExportRows:queryMap.size,pageExportRows:pageMap.size,
 queries:watch.map(t=>({...t,...observation(queryMap.get(t.query)),destinationObservations:t.expectedDestinations.map(url=>({url,...(joint.has(t.query)?observation(joint.get(t.query).get(url)):{status:'NOT_COLLECTED',metrics:null})}))})),
 pages:watchedPages.map(t=>({...t,...observation(pageMap.get(t.url))}))};
}
function ga4(site,v){
 if(v===undefined||v===null)return null;
 keys(v,['property','host','timeZone','channelDimension','channel','organicSessions'],['enquiryEvent']);
 assert.equal(v.host,new URL(origins[site]).hostname);assert.equal(v.channelDimension,'Session default channel group');assert.equal(v.channel,'Organic Search');
 const scope={property:str(v.property),host:v.host,timeZone:str(v.timeZone),channelDimension:v.channelDimension,channel:v.channel};
 const sessions=count(v.organicSessions);let event=null;
 if(v.enquiryEvent!==undefined&&v.enquiryEvent!==null){
  const e=v.enquiryEvent;keys(e,['name','definition','countingMethod','verified','eventCount','sessionsWithEvent']);
  assert.equal(e.verified,true,'Unverified event definition; omit it instead');
  const numerator=count(e.sessionsWithEvent),events=count(e.eventCount);
  assert.ok(numerator<=sessions&&numerator<=events,'Invalid event/session relationship');
  event={scope:{name:str(e.name),definition:str(e.definition),countingMethod:str(e.countingMethod)},eventCount:events,sessionsWithEvent:numerator,sessionRate:rate(numerator,sessions)};
 }
 return {scope,organicSessions:sessions,enquiryEvent:event};
}
function profiles(input){
 assert.ok(Array.isArray(input));const seen=new Set(),locations=new Set();
 return input.map(v=>{
  keys(v,['campus','profileId','verified','websiteClicks','callClicks','directionRequests']);
  assert.ok(campusSlugs.includes(v.campus)&&!seen.has(v.campus),'Unknown or duplicate campus');
  const profileId=str(v.profileId);assert.ok(!locations.has(profileId),'Duplicate Business Profile identity');
  assert.equal(v.verified,true,'Confirm actual profile identity before comparing');seen.add(v.campus);locations.add(profileId);
  return {campus:v.campus,profileId,websiteClicks:count(v.websiteClicks),callClicks:count(v.callClicks),directionRequests:count(v.directionRequests)};
 });
}
export function collectSnapshot(descriptor,read){
 keys(descriptor,['version','period','gsc'],['ga4','gbp','admissionsOutcomes']);
 assert.equal(descriptor.version,'R09-v1');
 const p=descriptor.period;keys(p,['start','end','extractedOn']);const start=date(p.start),end=date(p.end);
 assert.equal((end-start)/DAY+1,28,'Use exactly 28 inclusive days');assert.ok(date(p.extractedOn)>end,'Export after period ends');
 keys(descriptor.gsc,sites);keys(descriptor.ga4??{},[],sites);
 // A single export must not be accidentally reused as another property or query-filtered report.
 const seenFiles=new Set();for(const site of sites){const c=descriptor.gsc[site];for(const name of [c.queryCsv,c.pageCsv,...(c.queryPageCsvs??[]).map(q=>q.pageCsv)]){const key=resolve(str(name));assert.ok(!seenFiles.has(key),'CSV reused across report scopes: '+name);seenFiles.add(key);}}
 let outcomes=null;
 if(descriptor.admissionsOutcomes!=null){
  const o=descriptor.admissionsOutcomes;keys(o,['definition','source','verified','qualifiedEnquiries','confirmedAdmissions']);assert.equal(o.verified,true);
  outcomes={scope:{definition:str(o.definition),source:str(o.source)},qualifiedEnquiries:count(o.qualifiedEnquiries),confirmedAdmissions:count(o.confirmedAdmissions)};
 }
 return {version:descriptor.version,period:p,gsc:Object.fromEntries(sites.map(site=>[site,aggregateGsc(site,descriptor.gsc[site],read)])),ga4:Object.fromEntries(sites.map(site=>[site,ga4(site,descriptor.ga4?.[site])])),gbp:profiles(descriptor.gbp??[]),admissionsOutcomes:outcomes};
}
function diff(a,b){
 if(a===null||b===null)return {baseline:a,current:b,change:null,percentChange:null};
 return {baseline:a,current:b,change:round(b-a),percentChange:a===0?null:round(100*(b-a)/a)};
}
function compareObservation(a,b){
 const am=a.metrics,bm=b.metrics;
 return {baselineStatus:a.status,currentStatus:b.status,clicks:diff(am?.clicks??null,bm?.clicks??null),impressions:diff(am?.impressions??null,bm?.impressions??null),ctrPercentagePoints:diff(am?.ctr==null?null:100*am.ctr,bm?.ctr==null?null:100*bm.ctr),averagePosition:diff(am?.position??null,bm?.position??null)};
}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function compareGa(a,b){
 if(!a||!b)return {status:'NOT_COLLECTED',organicSessions:null,enquiryEvent:null};
 if(!same(a.scope,b.scope))return {status:'INCOMPARABLE_SCOPE',organicSessions:null,enquiryEvent:null};
 const e=a.enquiryEvent,f=b.enquiryEvent;
 return {status:'COMPARABLE',organicSessions:diff(a.organicSessions,b.organicSessions),enquiryEvent:e&&f&&same(e.scope,f.scope)?{status:'COMPARABLE',definition:e.scope,eventCount:diff(e.eventCount,f.eventCount),sessionsWithEvent:diff(e.sessionsWithEvent,f.sessionsWithEvent),sessionRatePercentagePoints:diff(e.sessionRate==null?null:100*e.sessionRate,f.sessionRate==null?null:100*f.sessionRate)}:{status:e&&f?'INCOMPARABLE_DEFINITION':'NOT_COLLECTED'}};
}
export function compareSnapshots(a,b){
 assert.equal(a.version,b.version);assert.ok(date(a.period.end)<date(b.period.start),'Periods overlap or are reversed');
 const bySite=Object.fromEntries(sites.map(site=>{
  const x=a.gsc[site],y=b.gsc[site];assert.deepEqual(x.scope,y.scope,'GSC scope mismatch');
  assert.deepEqual(x.queries.map(t=>t.query),y.queries.map(t=>t.query));assert.deepEqual(x.pages.map(t=>t.url),y.pages.map(t=>t.url));
  return [site,{scope:x.scope,exportRowCounts:{baseline:{queries:x.queryExportRows,pages:x.pageExportRows},current:{queries:y.queryExportRows,pages:y.pageExportRows}},queries:x.queries.map((t,i)=>({...targets.find(q=>q.site===site&&q.query===t.query),...compareObservation(t,y.queries[i]),destinations:t.destinationObservations.map((d,j)=>({url:d.url,...compareObservation(d,y.queries[i].destinationObservations[j])}))})),pages:x.pages.map((t,i)=>({url:t.url,families:t.families,...compareObservation(t,y.pages[i])}))}];
 }));
 const gbp=campusSlugs.map(campus=>{
  const x=a.gbp.find(v=>v.campus===campus),y=b.gbp.find(v=>v.campus===campus);
  if(!x||!y)return {campus,status:'NOT_COLLECTED'};
  if(x.profileId!==y.profileId)return {campus,status:'INCOMPARABLE_PROFILE'};
  return {campus,status:'COMPARABLE',websiteClicks:diff(x.websiteClicks,y.websiteClicks),callClicks:diff(x.callClicks,y.callClicks),directionRequests:diff(x.directionRequests,y.directionRequests)};
 });
 const x=a.admissionsOutcomes,y=b.admissionsOutcomes;
 const regionalPriorities=bySite.admissions.queries.filter(q=>q.families.includes('R06-priority-regional'));
 const coverage=Object.fromEntries(sites.map(site=>[site,{queryTargets:bySite[site].queries.length,queryTargetsObservedInBoth:bySite[site].queries.filter(q=>q.baselineStatus==='OBSERVED'&&q.currentStatus==='OBSERVED').length,pageTargets:bySite[site].pages.length,pageTargetsObservedInBoth:bySite[site].pages.filter(q=>q.baselineStatus==='OBSERVED'&&q.currentStatus==='OBSERVED').length}]));
 return {version:a.version,baseline:a.period,current:b.period,regionalPriorities,coverage,gapDays:(date(b.period.start)-date(a.period.end))/DAY-1,measurementPlan,gsc:bySite,ga4:Object.fromEntries(sites.map(site=>[site,compareGa(a.ga4[site],b.ga4[site])])),gbp,admissionsOutcomes:x&&y&&same(x.scope,y.scope)?{status:'COMPARABLE',scope:x.scope,qualifiedEnquiries:diff(x.qualifiedEnquiries,y.qualifiedEnquiries),confirmedAdmissions:diff(x.confirmedAdmissions,y.confirmedAdmissions)}:{status:x&&y?'INCOMPARABLE_DEFINITION':'NOT_COLLECTED'},limitations:['Export omissions are unknown, not zero; query and page aggregates are separate.','Expected destinations are planning targets, not proof of indexation or ranking. Query-page attribution requires a separate exact-query filtered page export.','Average position is the reported aggregate, not a fixed local or Maps ranking; lower is generally better.','GA4 event/session metrics, GBP clicks and confirmed admissions are different measures; do not sum or infer attribution.','Compare equal periods, but seasonality, deployment timing and external changes may affect results. No causal or AI-citation claim.']};
}
export function descriptorTemplate(){
 return {version:'R09-v1',period:{start:'YYYY-MM-DD',end:'YYYY-MM-DD',extractedOn:'YYYY-MM-DD'},gsc:Object.fromEntries(sites.map(site=>[site,{property:origins[site]+'/',searchType:'web',country:'IND',device:'all',finalized:false,queryCsv:site+'-queries.csv',pageCsv:site+'-pages.csv',queryPageCsvs:[]}])),ga4:{},gbp:[]};
}
function write(out,data){mkdirSync(dirname(resolve(out)),{recursive:true});writeFileSync(out,JSON.stringify(data,null,2)+'\n',{flag:'wx'});}
function readDescriptor(path){return collectSnapshot(JSON.parse(readFileSync(path,'utf8')),name=>readFileSync(resolve(dirname(path),name),'utf8'));}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const [cmd,...args]=process.argv.slice(2);
 if(cmd==='targets'&&args.length===1)write(args[0],{measurementPlan,targets,pageTargets,campusSlugs});
 else if(cmd==='template'&&args.length===1)write(args[0],descriptorTemplate());
 else if(cmd==='snapshot'&&args.length===2)write(args[1],readDescriptor(args[0]));
 else if(cmd==='compare'&&args.length===3)write(args[2],compareSnapshots(readDescriptor(args[0]),readDescriptor(args[1])));
 else throw Error('Usage: search-performance-r09.mjs targets|template OUTPUT | snapshot DESCRIPTOR OUTPUT | compare BASELINE_DESCRIPTOR CURRENT_DESCRIPTOR OUTPUT');
}
