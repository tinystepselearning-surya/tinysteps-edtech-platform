// DAL08: aggregate-only reporting. Never accepts raw GA4 exports, user IDs or CRM records.
import assert from 'node:assert/strict';
import {articlePattern,validateCatalogue} from './admissions-dal08-measurement.mjs';
export const minCohort=5;
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const date=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!Number.isNaN(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const count=x=>Number.isSafeInteger(x)&&x>=0;
const metrics=['articleViews','active30Views','active60Views','depth75Views','depth90Views','referenceViews','guidanceViews'];
const searchMetrics=['impressions','clicks'];
const validState=x=>['OBSERVED','SUPPRESSED','UNAVAILABLE'].includes(x);
function partitionSafe(total,n){return (n===0||n>=minCohort)&&(total-n===0||total-n>=minCohort);}
export function editorialReport(snapshot,catalogue,{asOf}={}){
 assert.ok(exact(snapshot,['version','kind','from','to','observedThrough','rows']),'Unexpected report fields');
 assert.equal(snapshot.version,1);
 assert.ok(['GA4_ARTICLE_VIEW_AGGREGATE','SEARCH_CONSOLE_PAGE_AGGREGATE'].includes(snapshot.kind),'Unknown measurement source');
 assert.ok(date(asOf)&&date(snapshot.from)&&date(snapshot.to)&&date(snapshot.observedThrough)&&snapshot.from<=snapshot.to&&snapshot.to<=snapshot.observedThrough&&snapshot.observedThrough<=asOf,'Invalid reporting dates');
 const approved=validateCatalogue(catalogue),ga=snapshot.kind==='GA4_ARTICLE_VIEW_AGGREGATE',keys=ga?metrics:searchMetrics;
 assert.ok(Array.isArray(snapshot.rows)&&snapshot.rows.length<=approved.size,'Invalid rows');
 const seen=new Set();
 const rows=snapshot.rows.map(r=>{
  assert.ok(exact(r,['path','state',...keys])&&articlePattern.test(r.path)&&approved.has(r.path)&&!seen.has(r.path)&&validState(r.state),'Unapproved or duplicate report row');
  seen.add(r.path);
  if(r.state!=='OBSERVED'){assert.ok(keys.every(k=>r[k]===null),'Unavailable or suppressed values must be null');return {...r,rates:null};}
  assert.ok(keys.every(k=>count(r[k])),'Invalid metric count');
  if(ga){
   assert.ok(r.articleViews>=minCohort,'Suppress small view groups');
   for(const k of metrics.slice(1))assert.ok(r[k]<=r.articleViews&&partitionSafe(r.articleViews,r[k]),'Suppress small outcomes and complements');
   assert.ok(r.active60Views<=r.active30Views&&r.depth90Views<=r.depth75Views,'Invalid milestone counts');
   return {...r,rates:{active30:r.active30Views/r.articleViews,active60:r.active60Views/r.articleViews,depth75:r.depth75Views/r.articleViews,depth90:r.depth90Views/r.articleViews,reference:r.referenceViews/r.articleViews,guidance:r.guidanceViews/r.articleViews}};
  }
  assert.ok(r.impressions>=minCohort&&r.clicks<=r.impressions&&partitionSafe(r.impressions,r.clicks),'Suppress small search counts');
  return {...r,rates:{searchCtr:r.clicks/r.impressions}};
 });
 return {classification:'SUPPLIED_AGGREGATES_NOT_VERIFIED',kind:snapshot.kind,from:snapshot.from,to:snapshot.to,observedThrough:snapshot.observedThrough,rows,omittedPaths:[...approved.keys()].filter(p=>!seen.has(p))};
}
