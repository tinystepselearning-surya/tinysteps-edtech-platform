// Owner-local, read-only Google Search Console collection. No external service dependency.
import assert from 'node:assert/strict';
import {mkdirSync,lstatSync,chmodSync,writeFileSync,renameSync,rmSync,mkdtempSync,realpathSync} from 'node:fs';
import {homedir} from 'node:os';
import {resolve,join,relative,isAbsolute} from 'node:path';
import {pathToFileURL} from 'node:url';
import {validateSearchSnapshot,validateSearchReport} from '../infrastructure/admissions/owner-portal/web/portal.js';

export const property='sc-domain:tinystepslearning.com';
export const hosts=Object.freeze(['academy.tinystepslearning.com','admissions.tinystepslearning.com']);
export const endpoint='https://www.googleapis.com/webmasters/v3/sites/'+encodeURIComponent(property)+'/searchAnalytics/query';
export function dateWindow(from,to,now=new Date()){
 const day=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x+'T00:00:00Z'))&&new Date(x+'T00:00:00Z').toISOString().slice(0,10)===x;
 assert.ok(day(from)&&day(to)&&from<=to,'Invalid reporting window');
 const cutoff=new Date(now.getTime()-4*86400000).toISOString().slice(0,10);
 assert.ok(to<=cutoff,'Choose an end date at least four UTC days ago; recent data may be incomplete');
 assert.ok((Date.parse(to)-Date.parse(from))/86400000<93,'Maximum 93 days per snapshot');
 return {from,to};
}
export function buildRequest(host,window){
 assert.ok(hosts.includes(host),'Unapproved host');
 return {startDate:window.from,endDate:window.to,type:'web',dataState:'final',aggregationType:'byPage',dimensions:[],rowLimit:1,dimensionFilterGroups:[{groupType:'and',filters:[{dimension:'page',operator:'includingRegex',expression:'^https://'+host.replaceAll('.','\\.')+'/'}]}]};
}
export function parseAggregate(host,response){
 assert.ok(hosts.includes(host),'Unapproved host');
 assert.ok(response&&typeof response==='object'&&!Array.isArray(response),'Invalid API response');
 assert.equal(response.responseAggregationType,'byPage','Unexpected aggregation basis');
 const rows=response.rows??[];
 assert.ok(Array.isArray(rows)&&rows.length<=1,'Unexpected response grain');
 if(!rows.length)return null; // no observed data is not proof of zero
 const r=rows[0];
 assert.ok(r&&(!Object.hasOwn(r,'keys')||(Array.isArray(r.keys)&&r.keys.length===0)),'Unexpected dimension keys');
 assert.ok(Number.isSafeInteger(r.clicks)&&Number.isSafeInteger(r.impressions)&&r.clicks>=0&&r.impressions>=r.clicks,'Invalid aggregate counts');
 const position=r.impressions===0?null:r.position;
 assert.ok(position===null||(Number.isFinite(position)&&position>=1),'Invalid position');
 assert.ok(r.impressions===0||position!==null,'Missing position for observed impressions');
 return {host,clicks:r.clicks,impressions:r.impressions,position};
}
export async function collectSnapshot({from,to,token,fetchImpl=fetch,now=new Date()}){
 const window=dateWindow(from,to,now);
 assert.ok(typeof token==='string'&&token.length>=10&&token.length<=8192&&!/\s/.test(token),'Missing or invalid OAuth access token');
 const rows=[];
 for(const host of hosts){
  let result;
  try{result=await fetchImpl(endpoint,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(buildRequest(host,window)),redirect:'error',signal:AbortSignal.timeout(30000)});}catch{throw Error('Search Console request unavailable; no snapshot written');}
  if(!result.ok)throw Error('Search Console returned HTTP '+result.status+'; no snapshot written');
  let data;
  try{data=await result.json();}catch{throw Error('Search Console returned invalid JSON');}
  const row=parseAggregate(host,data);if(row)rows.push(row);
 }
 const snapshot={version:1,source:'Google Search Console',searchType:'web',...window,rows};
 validateSearchSnapshot(snapshot,now);
 return snapshot;
}
export function dailyWindows(now=new Date()){
 assert.ok(now instanceof Date&&Number.isFinite(now.getTime()),'Invalid collection time');
 const day=n=>new Date(now.getTime()-n*86400000).toISOString().slice(0,10);
 return {current:{from:day(31),to:day(4)},previous:{from:day(59),to:day(32)}};
}
export async function collectDailyReport({token,fetchImpl=fetch,now=new Date()}){
 const windows=dailyWindows(now);
 const current=await collectSnapshot({...windows.current,token,fetchImpl,now});
 const previous=await collectSnapshot({...windows.previous,token,fetchImpl,now});
 const report={version:2,current,previous,collectedAt:now.toISOString()};
 validateSearchReport(report,now);
 return report;
}
function privateDirectory(){
 const home=realpathSync(homedir()),dir=join(home,'.config','tinysteps-edx','search-intelligence');
 // Refuse symlinks at every descendant, including existing parents.
 let p=home;
 for(const segment of ['.config','tinysteps-edx','search-intelligence']){
  p=join(p,segment);mkdirSync(p,{recursive:true,mode:0o700});
  const st=lstatSync(p);assert.ok(st.isDirectory()&&!st.isSymbolicLink(),'Unsafe output directory');
 }
 chmodSync(dir,0o700);
 const repo=realpathSync(new URL('../',import.meta.url));
 const rel=relative(repo,realpathSync(dir));
 assert.ok(rel==='..'||rel.startsWith('../')||isAbsolute(rel),'Private output must be outside repository');
 return dir;
}
async function cli(){
 assert.ok(!process.env.CI&&!process.env.GITHUB_ACTIONS,'Search collection is owner-local only');
 const args=process.argv.slice(2);
 const daily=args.length===1&&args[0]==='--daily';
 assert.ok(daily||args.length===2,'Usage: node scripts/collect-search-intelligence.mjs [--daily | YYYY-MM-DD YYYY-MM-DD] < token-input');
 assert.ok(!process.stdin.isTTY,'Pipe a short-lived read-only OAuth token from an approved local credential provider');
 const [from,to]=args;if(!daily)dateWindow(from,to);
 let token='';
 for await(const chunk of process.stdin){token+=chunk.toString();assert.ok(token.length<=8192,'Token input too large');}
 const snapshot=daily?await collectDailyReport({token:token.trim()}):await collectSnapshot({from,to,token:token.trim()});token='';
 const period=daily?snapshot.current:snapshot;
 const dir=privateDirectory(),file=join(dir,(daily?'gsc-comparison-':'gsc-')+period.from+'_'+period.to+'.json'),tmp=mkdtempSync(join(dir,'.pending-'));
 try{const pending=join(tmp,'snapshot.json');writeFileSync(pending,JSON.stringify(snapshot,null,2)+'\n',{mode:0o600,flag:'wx'});renameSync(pending,file);}finally{rmSync(tmp,{recursive:true,force:true});}
 console.log('Owner-local snapshot saved: '+file+'; observed host rows: '+period.rows.length+'/2. No upload or deployment.');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)cli().catch(()=>{console.error('Search collection failed. Verify reporting dates, local output directory, read-only OAuth permission and API availability. No credentials or response body printed.');process.exitCode=1;});
