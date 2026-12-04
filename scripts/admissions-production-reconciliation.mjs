// Admissions production baseline reconciliation. GET-only inventory, no deployment or activation.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {validateArtifact} from './search-release.mjs';

const site='tiny-steps-admissions',prefix='sites/'+site;
const versionPattern=/^sites\/tiny-steps-admissions\/versions\/[A-Za-z0-9_-]+$/;
const hex=/^[a-f0-9]{64}$/;
const sha=/^[a-f0-9]{40}$/;
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const equal=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
const digest=v=>createHash('sha256').update(JSON.stringify(canonical(v))).digest('hex');
const safePath=p=>typeof p==='string'&&p.length>0&&p.split('/').every(s=>s&&s!=='.'&&s!=='..')&&!/[\\\x00-\x1f\x7f]/.test(p);
const safeDisplay=p=>/^[a-f0-9]{64}\.txt$/.test(p)?'[IndexNow key file]':p;
const protectedPath=p=>/^(?:surya|videos|api|__)(?:\/|$)/i.test(p)||/(?:enquiry|inquiry|crm|auth|admin|video)/i.test(p)||/^[a-f0-9]{64}\.txt$/.test(p);
const paths=files=>{
 assert.ok(Array.isArray(files)&&files.length>0,'Empty file inventory');
 const list=files.map(f=>f.path);
 assert.ok(list.every(safePath),'Invalid file path');
 assert.equal(new Set(list).size,list.length,'Duplicate file path');
 return list.sort();
};
const keys=['rewrites','redirects','headers','cleanUrls','trailingSlash','i18n','appAssociation'];
export function compareAdmissionsBaseline({live,manifest,config}){
 assert.equal(live.site,site);
 assert.match(live.version,versionPattern);
 assert.equal(live.status,'FINALIZED');
 assert.equal(live.complete,true);
 assert.match(manifest.sourceHead,sha);
 assert.equal(manifest.mode,'INFORMATIONAL_HOSTING_CANDIDATE_ONLY');
 assert.equal(manifest.deployAuthorized,false);
 assert.equal(manifest.productionAuthorized,false);
 assert.equal(config.hosting.site,site);
 assert.deepEqual(Object.keys(config),['hosting'],'Hosting-only input required');
 const lp=paths(live.files),cp=paths(manifest.files),ls=new Set(lp),cs=new Set(cp);
 assert.ok(live.config&&typeof live.config==='object'&&!Array.isArray(live.config),'Missing live serving configuration');
 assert.ok(live.files.every(f=>hex.test(f.hash??'')),'Missing Firebase file hash');
 assert.ok(manifest.files.every(f=>hex.test(f.sha256??'')),'Missing candidate SHA-256');
 const missing=lp.filter(p=>!cs.has(p)),added=cp.filter(p=>!ls.has(p)),shared=lp.filter(p=>cs.has(p));
 const protectedShared=shared.filter(protectedPath);
 const serving=keys.map(key=>{
  const fallback=['rewrites','redirects','headers'].includes(key)?[]:null;
  const a=live.config[key]??fallback,b=config.hosting[key]??fallback;
  return {key,exactRepresentationMatch:equal(a,b),liveFingerprint:digest(a),candidateFingerprint:digest(b),...(Array.isArray(a)&&Array.isArray(b)?{liveCount:a.length,candidateCount:b.length}:{})};
 });
 const otherLiveConfigFields=Object.keys(live.config).filter(k=>!keys.includes(k)).sort();
 const blockers=['Canonical live source and protected functionality have not been reconciled','Firebase stored hashes and raw candidate SHA-256 use separate representations; matching paths do not establish byte equality'];
 if(missing.length)blockers.push('Candidate omits '+missing.length+' existing live paths');
 if(serving.some(s=>!s.exactRepresentationMatch))blockers.push('Ordered serving configuration requires explicit reconciliation');
 if(otherLiveConfigFields.length)blockers.push('Additional live serving fields require review');
 return {
  mode:'READ_ONLY_BASELINE_RECONCILIATION',site,liveVersion:live.version,candidateHead:manifest.sourceHead,
  counts:{live:lp.length,candidate:cp.length,missing:missing.length,added:added.length,shared:shared.length,protectedShared:protectedShared.length},
  missingLivePaths:missing.map(safeDisplay),newCandidatePaths:added.map(safeDisplay),
  protectedPathsRequiringPreservation:lp.filter(protectedPath).map(safeDisplay),
  protectedSharedPaths:protectedShared.map(safeDisplay),serving,otherLiveConfigFields,
  blockers,sourceReconciled:false,productionAuthorized:false,deployAuthorized:false,liveBytesCompared:false,
  limitations:['Configuration comparison is conservative: REST and Firebase CLI representations can differ. Fingerprint differences are not proof of semantic changes.','Inventory contains only active static files; dynamic functionality also requires route and backend contract review.','Protected-path classification is illustrative, not permission to overwrite unclassified files. No path is authorised for replacement.','No token, live file content, customer data or raw serving rule values included.']
 };
}
function channelVersion(channel){
 const version=channel?.release?.version?.name;
 assert.match(version??'',versionPattern,'Wrong or missing live version');
 assert.ok(channel.release?.name,'Missing live release identity');
 return version;
}
export async function readAdmissionsBaseline(get){
 const channel=await get(prefix+'/channels/live'),version=channelVersion(channel);
 const record=await get(version);
 assert.equal(record.name,version);assert.equal(record.status,'FINALIZED');
 assert.ok(record.config&&typeof record.config==='object','Live configuration missing');
 const files=[],seen=new Set();let page='';
 do{
  assert.ok(!seen.has(page),'Repeated inventory page');seen.add(page);
  const response=await get(version+'/files?status=ACTIVE&pageSize=1000'+(page?'&pageToken='+encodeURIComponent(page):''));
  assert.ok(Array.isArray(response.files),'Incomplete inventory page');
  for(const row of response.files){
   assert.equal(row.status??'ACTIVE','ACTIVE');
   const path=String(row.path??'').replace(/^\//,'');
   assert.ok(safePath(path)&&hex.test(row.hash??''),'Invalid live file record');
   files.push({path,hash:row.hash});
  }
  page=response.nextPageToken??'';
  assert.equal(typeof page,'string');
 }while(page);
 paths(files);
 const latest=await get(prefix+'/channels/live');
 assert.equal(channelVersion(latest),version,'Live version advanced during inspection');
 assert.equal(latest.release.name,channel.release.name,'Live release changed during inspection');
 return {site,version,status:record.status,complete:true,files,config:record.config};
}
async function main(){
 const [bundlePath,reportPath,expectedHead]=process.argv.slice(2);
 assert.ok(bundlePath&&reportPath&&sha.test(expectedHead??''),'Usage: node scripts/admissions-production-reconciliation.mjs VERIFIED_BUNDLE REPORT_JSON EXPECTED_PR_HEAD');
 const dir=resolve(bundlePath);
 const manifest=JSON.parse(readFileSync(resolve(dir,'manifest.json'),'utf8'));
 const config=JSON.parse(readFileSync(resolve(dir,'hosting-config.json'),'utf8'));
 const search=JSON.parse(readFileSync(resolve(dir,'search-report.json'),'utf8'));
 assert.equal(manifest.sourceHead,expectedHead,'Wrong CI source');
 assert.equal(search.sourceHead,expectedHead,'Wrong search evidence source');
 assert.equal(search.site,'admissions');
 const validated=validateArtifact('admissions',resolve(dir,'site'),manifest,config);
 assert.equal(validated.manifestFilesVerified,search.manifestFilesVerified);
 assert.equal(validated.sitemapHash,search.sitemapHash);
 assert.equal(validated.robotsHash,search.robotsHash);
 // Use only the operator's existing authenticated gcloud account. No IAM or login changes.
 const token=execFileSync('gcloud',['auth','print-access-token'],{encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:60000}).trim();
 assert.ok(token.length>20,'No Google access token');
 const get=async path=>{
  assert.ok(path.startsWith(prefix+'/'),'Unexpected API target');
  const response=await fetch('https://firebasehosting.googleapis.com/v1beta1/'+path,{method:'GET',headers:{Authorization:'Bearer '+token,'x-goog-user-project':site},signal:AbortSignal.timeout(30000),redirect:'error'});
  assert.ok(response.ok,'Read-only Firebase Hosting request failed: HTTP '+response.status);
  return response.json();
 };
 const live=await readAdmissionsBaseline(get);
 const report=compareAdmissionsBaseline({live,manifest,config});
 writeFileSync(resolve(reportPath),JSON.stringify(report,null,2)+'\n',{flag:'wx',mode:0o600});
 console.log('Read-only Admissions reconciliation: '+JSON.stringify(report.counts)+'; '+report.blockers.length+' blocker categories; no deployment authorised.');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)main().catch(e=>{console.error('Reconciliation stopped: '+e.message);process.exitCode=1;});
