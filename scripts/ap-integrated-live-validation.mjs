// Read-only production verification. Never creates, uploads, releases or rolls back a Hosting version.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const site='tiny-steps-academy-7a886',origin='https://academy.tinystepslearning.com',api='https://firebasehosting.googleapis.com/v1beta1/';
const digest=b=>createHash('sha256').update(b).digest('hex');
const allowedRetiredAsset=/^assets\/[A-Za-z0-9_.-]+-[A-Za-z0-9_-]{8,}\.(js|css)$/;
const normal=p=>{assert.equal(typeof p,'string');const n=p.replace(/^\//,'');assert.ok(n&&!n.split('/').some(x=>!x||x==='.'||x==='..')&&!n.includes('\\'),'Invalid file path');return n;};
export function assessLiveInventory(candidate,live){
 assert.equal(candidate.mode,'INTEGRATED_CANDIDATE_NO_DEPLOYMENT');
 assert.equal(candidate.hosting.hosting.site,site);
 assert.equal(candidate.routes,321);assert.equal(candidate.indexable,185);
 const names=new Set(candidate.files.map(f=>normal(f.path)));
 assert.equal(names.size,candidate.files.length);
 const existing=live.map(f=>normal(f.path));assert.equal(new Set(existing).size,existing.length);
 const missing=existing.filter(p=>!names.has(p));
 return {liveFiles:existing.length,missingNonAssetFiles:missing.filter(p=>!allowedRetiredAsset.test(p)),retiredHashedAssets:missing.filter(p=>allowedRetiredAsset.test(p)),newFiles:[...names].filter(p=>!existing.includes(p))};
}
async function get(url,headers={}){
 const r=await fetch(url,{headers,redirect:'error',signal:AbortSignal.timeout(20000)});
 assert.equal(r.status,200,'GET '+new URL(url).pathname+' returned '+r.status);
 return r;
}
async function firebase(path,token){return (await get(api+path,{Authorization:'Bearer '+token})).json();}
async function liveChannel(token){
 const ch=await firebase('sites/'+site+'/channels/live',token);
 assert.equal(ch.name,'sites/'+site+'/channels/live');const version=ch.release?.version?.name;
 assert.ok(typeof version==='string'&&new RegExp('^sites/'+site+'/versions/[A-Za-z0-9_-]+$').test(version),'Live version could not be verified');
 return {version,retainedReleaseCount:ch.retainedReleaseCount,releaseName:ch.release.name};
}
async function versionFiles(version,token){
 const all=[],seen=new Set();let next='';
 do{
  const suffix='?status=ACTIVE&pageSize=1000'+(next?'&pageToken='+encodeURIComponent(next):'');
  const page=await firebase(version+'/files'+suffix,token);
  for(const f of page.files??[])all.push({path:normal(f.path),hash:f.hash});
  next=page.nextPageToken??'';assert.ok(!next||!seen.has(next),'Repeated page token');if(next)seen.add(next);
 }while(next);
 assert.ok(all.length,'Live inventory empty or inaccessible');
 return all;
}
export async function preflight(candidate,token){
 assert.ok(token,'Supply a locally authorized Google OAuth access token in EDX_HOSTING_ACCESS_TOKEN; never paste it into chat');
 const before=await liveChannel(token),files=await versionFiles(before.version,token),after=await liveChannel(token);
 assert.equal(before.version,after.version,'Live release changed during inventory');
 const comparison=assessLiveInventory(candidate,files);
 const sitemap=await get(origin+'/sitemap.xml').then(r=>r.text());
 const urls=[...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
 assert.ok(urls.length&&urls.every(u=>u.startsWith(origin+'/')),'Unverified current sitemap');
 assert.ok(Array.isArray(candidate.sitemapUrls)&&candidate.sitemapUrls.length===185,'Candidate sitemap evidence missing');
 const candidateUrls=new Set(candidate.sitemapUrls);
 const missingSitemap=urls.filter(u=>!candidateUrls.has(u));
 return {mode:'LIVE_READ_ONLY_PREFLIGHT',site,domain:origin,rollbackVersion:before.version,releaseName:before.releaseName,retainedReleaseCount:before.retainedReleaseCount,...comparison,missingSitemap,blocked:comparison.missingNonAssetFiles.length>0||missingSitemap.length>0||!(before.retainedReleaseCount>=2),deployAuthorized:false};
}
export function previewOrigin(value){
 const u=new URL(value);
 assert.ok(u.protocol==='https:'&&u.port===''&&!u.username&&!u.password&&u.pathname==='/'&&!u.search&&!u.hash,'Use an HTTPS preview origin, not a path or credentialed URL');
 assert.match(u.hostname,/^tiny-steps-academy-7a886--[a-z0-9-]+\.web\.app$/,'Preview site mismatch');
 return u.origin;
}
export async function validateHosted(candidate,target=origin,{preview=false,fetcher=fetch}={}){
 assert.equal(candidate.mode,'INTEGRATED_CANDIDATE_NO_DEPLOYMENT');
 assert.equal(candidate.hosting.hosting.site,site);assert.equal(candidate.routes,321);
 assert.equal(candidate.indexable,185);assert.ok(candidate.files.length>321);
 assert.equal(new Set(candidate.files.map(f=>normal(f.path))).size,candidate.files.length);
 const host=preview?previewOrigin(target):origin;
 if(!preview)assert.equal(target,origin);
 const rows=[];
 for(const f of candidate.files){
  assert.match(f.sha256,/^[a-f0-9]{64}$/);
  const path=f.path==='index.html'?'/':f.path.endsWith('/index.html')?'/'+f.path.slice(0,-10):'/'+f.path;
  try{
   const r=await fetcher(host+path,{redirect:'error',signal:AbortSignal.timeout(20000)});
   assert.equal(r.status,200,path+' status');
   const b=Buffer.from(await r.arrayBuffer());
   const isPage=f.path.endsWith('index.html');
   const expectedRobots=candidate.rows.find(x=>x.path===path);
   // Preview channels may have an additional noindex response header.
   const headersOk=!isPage||((r.headers.get('content-security-policy')??'').includes("connect-src 'none'")&&r.headers.get('x-content-type-options')==='nosniff'&&(preview||!/noindex/i.test(r.headers.get('x-robots-tag')??'')));
   const h=isPage?b.toString('utf8'):'';
   const metaOk=!expectedRobots||(h.includes('rel="canonical" href="'+expectedRobots.canonical+'"')&&h.includes('name="robots" content="'+(expectedRobots.indexable?'index,follow':'noindex,follow')+'"'));
   const bytesMatch=digest(b)===f.sha256;
   rows.push({path,bytesMatch,headersOk,metaOk,ok:bytesMatch&&headersOk&&metaOk});
  }catch(e){rows.push({path,ok:false,error:e.message});}
 }
 const excluded=['/ap-eapcet/faculty/','/review/academic/','/unknown-edx-page/'];
 const excludedStatus=[];
 for(const path of excluded){
  try{const r=await fetcher(host+path,{redirect:'manual',signal:AbortSignal.timeout(20000)});excludedStatus.push({path,status:r.status});}
  catch(e){excludedStatus.push({path,error:e.message});}
 }
 return {mode:preview?'PREVIEW_READ_ONLY_VALIDATION':'LIVE_READ_ONLY_VALIDATION',origin:host,checked:rows.length,passed:rows.filter(r=>r.ok).length,excludedStatus,rows,success:rows.every(r=>r.ok)&&excludedStatus.every(r=>r.status===404),indexingVerified:false,deployAuthorized:false};
}
export async function validateLive(candidate){return validateHosted(candidate);}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const [mode,manifest,out,previewUrl]=process.argv.slice(2);assert.ok(['--before','--after','--preview'].includes(mode)&&manifest&&out&&(mode!=='--preview'||previewUrl),'Usage: --before|--after MANIFEST OUTPUT_JSON or --preview MANIFEST OUTPUT_JSON PREVIEW_URL');
 const m=JSON.parse(readFileSync(manifest,'utf8'));
 const r=mode==='--before'?await preflight(m,process.env.EDX_HOSTING_ACCESS_TOKEN):mode==='--preview'?await validateHosted(m,previewUrl,{preview:true}):await validateLive(m);
 writeFileSync(out,JSON.stringify(r,null,2)+'\n');console.log(JSON.stringify({mode:r.mode,blocked:r.blocked,success:r.success,rollbackVersion:r.rollbackVersion,missingNonAssetFiles:r.missingNonAssetFiles,missingSitemap:r.missingSitemap,checked:r.checked,passed:r.passed},null,2));
 if(r.blocked||r.success===false)process.exitCode=1;
}
