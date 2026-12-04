// Read only existing static search validation evidence; no provider or deployment access.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {origins,pageTargets} from './search-performance-r09-targets.mjs';
const editorial=JSON.parse(readFileSync(new URL('./admissions-dal-r07-long-tail.json',import.meta.url),'utf8')).entries;
export function auditPriorityDestinations(site,report,head){
 assert.ok(Object.hasOwn(origins,site),'Unknown site');
 assert.equal(report.site,site);assert.equal(report.origin,origins[site]);assert.equal(report.sourceHead,head,'Stale search artifact evidence');assert.match(head,/^[a-f0-9]{40}$/);
 assert.ok(report.urls&&typeof report.urls==='object'&&!Array.isArray(report.urls),'Missing verified URL map');
 const check=url=>Object.hasOwn(report.urls,url)&&/^[a-f0-9]{64}$/.test(report.urls[url])?'VERIFIED_STATIC_ARTIFACT':'UNVERIFIED';
 const tracked=pageTargets.filter(t=>t.site===site).map(t=>({url:t.url,status:check(t.url)}));
 const links=[...new Set(editorial.flatMap(e=>e.resources.filter(r=>r.site===site).map(r=>origins[site]+r.path)))].sort().map(url=>({url,status:check(url)}));
 assert.ok(tracked.length&&links.length);
 const missing=tracked.filter(t=>t.status==='UNVERIFIED');
 return {mode:'EXACT_HEAD_STATIC_DESTINATION_AUDIT',site,sourceHead:head,tracked,editorial:links,missingTracked:missing.map(t=>t.url),unverifiedEditorial:links.filter(t=>t.status==='UNVERIFIED').map(t=>t.url),publicationApproved:false,liveReachabilityVerified:false};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const [site,input,output]=process.argv.slice(2);assert.equal(process.argv.length,5);
 const head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
 const result=auditPriorityDestinations(site,JSON.parse(readFileSync(input,'utf8')),head);
 writeFileSync(output,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({site,tracked:result.tracked.length,editorial:result.editorial.length,missingTracked:result.missingTracked,unverifiedEditorial:result.unverifiedEditorial,publicationApproved:false}));
 assert.deepEqual(result.missingTracked,[],'Tracked destinations absent from exact public search artifact');
 // Draft-only links remain unapproved. Missing editorial destinations are explicit evidence gaps, not permission to publish or block unrelated public routes.
}
