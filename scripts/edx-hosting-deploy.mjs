import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {appendFileSync,readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {validateArtifact,verifyManifestFiles} from './search-release.mjs';
import {writeIndexNowKey} from './indexnow-key.mjs';
import {buildHostingReconciliation,readReconciliationCandidate,readVerifiedJsonArchive,servingEvidence,readProtectedStaticEvidence} from './edx-hosting-reconciliation.mjs';

const siteIds={academy:'tiny-steps-academy-7a886',admissions:'tiny-steps-admissions'};
const domains={academy:'https://academy.tinystepslearning.com',admissions:'https://admissions.tinystepslearning.com'};
const sha=s=>/^[a-f0-9]{40}$/.test(s??'');
const run=(cmd,args)=>execFileSync(cmd,args,{encoding:'utf8',maxBuffer:32*1024*1024,timeout:cmd==='firebase'?600000:60000}).trim();
const git=args=>run('git',args);
const gh=args=>JSON.parse(run('gh',['api',...args]));
const json=p=>JSON.parse(readFileSync(p,'utf8'));
const digest=b=>createHash('sha256').update(b).digest('hex');
const out=(k,v)=>appendFileSync(process.env.GITHUB_OUTPUT,k+'='+v+'\n');
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const eq=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));

// Exact allowlist; unknown and shared changes affect both sites. No path-based
// security or backend deployment is attempted by this Hosting-only workflow.
const neutral=new Set(['README.md','docs/architecture/EDX_CD_R01_HOSTING.md']);
export function impact(paths){
 assert.ok(Array.isArray(paths)&&paths.length>0,'Missing change inventory');
 const relevant=paths.filter(p=>!neutral.has(p));
 if(!relevant.length)return 'none';
 if(relevant.every(p=>p.startsWith('apps/academy-public/')||p.startsWith('packages/academy/content/')))return 'academy';
 return 'both';
}
export function releaseMarker(head,run,attempt){
 assert.ok(sha(head));assert.match(String(run),/^[1-9][0-9]*$/);assert.match(String(attempt),/^[1-9][0-9]*$/);
 return 'edx-source:'+head+';run:'+run+';attempt:'+attempt;
}
export function parseMarker(message){
 const m=/^edx-source:([a-f0-9]{40});run:([1-9][0-9]*);attempt:([1-9][0-9]*)$/.exec(message??'');
 return m?{head:m[1],run:m[2],attempt:m[3]}:null;
}
export function verifyMarkerRun(marker,run,site){
 assert.ok(marker&&run,'Missing verified live deployment baseline');
 assert.equal(String(run.id),marker.run);
 assert.equal(String(run.run_attempt),marker.attempt);
 assert.equal(run.path,'.github/workflows/deploy.yml');
 assert.equal(run.head_sha,marker.head);
 assert.equal(run.head_branch,'main');
 assert.equal(run.head_repository?.full_name,'tinystepselearning-surya/tinysteps-edtech-platform');
 assert.ok(['push','workflow_dispatch'].includes(run.event));
 assert.equal(run.status,'completed');assert.equal(run.conclusion,'success');
 assert.equal(site,'academy');
}
export function decideRecovery(baseline,head,paths){
 assert.ok(sha(baseline)&&sha(head),'Missing source identity');
 assert.ok(Array.isArray(paths),'Missing accumulated change inventory');
 if(baseline===head||paths.length===0)return 'none';
 return impact(paths);
}
function verifiedBaseline(live,site){
 const marker=parseMarker(live.release?.message);
 assert.ok(marker,'No verified automated deployment marker; explicit bootstrap required');
 const root='repos/'+process.env.GITHUB_REPOSITORY;
 const run=gh([root+'/actions/runs/'+marker.run+'/attempts/'+marker.attempt]);
 verifyMarkerRun(marker,run,site);
 const jobs=gh([root+'/actions/runs/'+marker.run+'/attempts/'+marker.attempt+'/jobs?per_page=100']);
 assert.ok(jobs.jobs?.some(j=>j.name===site&&j.conclusion==='success'&&j.steps?.some(s=>s.name==='Verify identity and execute approved Hosting mode'&&s.conclusion==='success')),'Successful site promotion evidence missing');
 git(['merge-base','--is-ancestor',marker.head,process.env.GITHUB_SHA]);
 return marker;
}
function accumulated(live,site){
 const marker=verifiedBaseline(live,site);
 const paths=git(['diff','--name-only','--no-renames',marker.head,process.env.GITHUB_SHA]).split('\n').filter(Boolean);
 return decideRecovery(marker.head,process.env.GITHUB_SHA,paths);
}
export function requirePreserved(liveFiles,stageFiles,liveConfig,stageConfig){
 assert.ok(Array.isArray(liveFiles)&&liveFiles.length&&Array.isArray(stageFiles)&&stageFiles.length,'Missing Hosting inventory');
 const next=new Set(stageFiles);
 assert.ok(next.size===stageFiles.length&&new Set(liveFiles).size===liveFiles.length,'Duplicate Hosting inventory');
 const missing=liveFiles.filter(p=>!next.has(p));
 assert.equal(missing.length,0,'Existing live paths would be removed: '+missing.slice(0,12).join(', '));
 assert.ok(liveConfig&&stageConfig,'Missing serving configuration');
 for(const k of ['rewrites','redirects','headers']){
  const previous=liveConfig[k]??[],candidate=stageConfig[k]??[];
  // Ordered rules are significant; require equality at pilot cutover.
  assert.ok(eq(previous,candidate),'Serving configuration changed: '+k+'; review separately');
 }
 for(const k of ['cleanUrls','trailingSlash','i18n','appAssociation']){
  assert.ok(eq(liveConfig[k]??null,stageConfig[k]??null),'Serving configuration changed: '+k);
 }
}
function checkMain(){
 const e=process.env;
 assert.equal(e.GITHUB_REPOSITORY,'tinystepselearning-surya/tinysteps-edtech-platform');
 assert.equal(e.GITHUB_REF,'refs/heads/main');
 assert.ok(sha(e.GITHUB_SHA));assert.equal(git(['rev-parse','HEAD']),e.GITHUB_SHA);
 const b=gh(['repos/'+e.GITHUB_REPOSITORY+'/branches/main']);
 assert.equal(b.commit.sha,e.GITHUB_SHA,'Main advanced; use the latest commit');
 assert.equal(b.protected,true,'Main protection required');
 const checks=b.protection?.required_status_checks;
 assert.equal(checks?.enforcement_level,'everyone');
 assert.ok(checks.checks?.some(c=>c.context==='EDX applicable CI merge gate'&&c.app_id===15368),'Required merge gate not enforced');
}
// After merge GitHub may erase workflow-run pull_requests associations.
// The successful pre-merge gate artifact binds each required run to the
// approved PR and exact tree. No empty-association run is trusted alone.
export function selectMergedRun({runs,pr,path}){
 const eligible=runs.filter(r=>r.event==='pull_request'&&r.head_sha===pr.head.sha&&r.head_branch===pr.head.ref&&r.repository?.id===pr.base.repo.id&&r.head_repository?.id===pr.head.repo.id&&r.path===path);
 assert.ok(eligible.length,'Missing exact-source '+path);
 for(const r of eligible){
  assert.ok(Number.isSafeInteger(r.id)&&r.id>0&&Number.isSafeInteger(r.run_attempt)&&r.run_attempt>0&&Number.isFinite(Date.parse(r.created_at)),'Malformed run identity');
  assert.ok(Array.isArray(r.pull_requests),'Missing association field');
  if(r.pull_requests.length)assert.ok(r.pull_requests.some(p=>p.number===pr.number&&p.base?.ref==='main'&&p.base?.repo?.id===pr.base.repo.id&&p.head?.repo?.id===pr.head.repo.id),'Conflicting PR association');
 }
 const r=eligible.sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at)||b.id-a.id||b.run_attempt-a.run_attempt)[0];
 assert.equal(r.status,'completed','Latest workflow not completed: '+path);
 assert.equal(r.conclusion,'success','Latest workflow failed: '+path);
 assert.ok(Number.isFinite(Date.parse(pr.merged_at))&&Number.isFinite(Date.parse(r.updated_at))&&Date.parse(r.updated_at)<=Date.parse(pr.merged_at),'Workflow completed or changed after merge: '+path);
 return r;
}
export function validateMergedGate({report,pr,tree,base,gate,runs}){
 assert.equal(report.pr,pr.number,'Gate PR mismatch');
 assert.equal(report.head,pr.head.sha,'Gate source mismatch');
 assert.equal(report.base,base,'Gate base mismatch');
 assert.equal(report.headTree,tree,'Gate source tree mismatch');
 assert.equal(report.verifiedTree,tree,'Gate tested tree mismatch');
 assert.ok(sha(report.verifiedCheckout),'Invalid tested checkout');
 assert.equal(report.mergeChecksPassed,true);
 assert.equal(report.releaseAuthorized,false);
 assert.equal(report.deployAuthorized,false);
 assert.deepEqual(report.blockers,[]);
 assert.deepEqual(report.pendingBlockers,[]);
 assert.ok(Array.isArray(report.required)&&Array.isArray(report.evidence)&&report.required.length>0);
 assert.equal(new Set(report.required).size,report.required.length,'Duplicate required workflow');
 assert.deepEqual(report.evidence.map(x=>x.path).sort(),[...report.required].sort(),'Incomplete gate evidence');
 assert.ok(report.required.includes('.github/workflows/verify.yml'),'Gate self evidence missing');
 for(const entry of report.evidence){
  const current=selectMergedRun({runs,pr,path:entry.path});
  assert.equal(entry.id,current.id,'Gate run mismatch');
  assert.equal(entry.attempt,current.run_attempt,'Gate attempt mismatch');
  if(entry.path==='.github/workflows/verify.yml'){
   assert.equal(entry.id,gate.id);assert.equal(entry.attempt,gate.run_attempt);
  }else{assert.equal(entry.status,'completed');assert.equal(entry.conclusion,'success');}
 }
 return new Set(report.required);
}
function verifiedArtifact(root,run,name){
 const pages=gh([root+'/actions/runs/'+run.id+'/artifacts?per_page=100','--paginate','--slurp']);
 assert.ok(Array.isArray(pages)&&pages.every(p=>Array.isArray(p.artifacts)));
 const matches=pages.flatMap(p=>p.artifacts).filter(a=>a.name===name&&!a.expired);
 assert.equal(matches.length,1,'Require unique unexpired '+name);
 const a=matches[0];assert.ok(Number.isSafeInteger(a.id)&&a.id>0);
 assert.match(a.digest??'',/^sha256:[a-f0-9]{64}$/,'Missing GitHub artifact digest');
 return a;
}
function downloadArtifact(root,id){
 return execFileSync('gh',['api',root+'/actions/artifacts/'+id+'/zip'],{timeout:60000,maxBuffer:32*1024*1024});
}
function prEvidence(site='academy'){
 assert.ok(Object.hasOwn(siteIds,site));
 checkMain();
 const e=process.env,root='repos/'+e.GITHUB_REPOSITORY;
 const prs=gh([root+'/commits/'+e.GITHUB_SHA+'/pulls?per_page=100']);
 const candidates=prs.filter(p=>p.merged_at&&p.merge_commit_sha===e.GITHUB_SHA&&p.base.ref==='main'&&p.head.repo?.full_name===e.GITHUB_REPOSITORY);
 assert.equal(candidates.length,1,'Require a unique merged internal PR for this main revision');
 const pr=candidates[0],head=pr.head.sha;assert.ok(sha(head));
 assert.equal(pr.base.repo.id,1475540162);assert.equal(pr.head.repo.id,1475540162);
 const tree=git(['rev-parse','HEAD^{tree}']),base=git(['rev-parse','HEAD^1']);
 assert.equal(git(['rev-parse','HEAD^2']),head,'Expected exact merge parent');
 assert.equal(gh([root+'/git/commits/'+head]).tree.sha,tree,'Merged tree differs from CI source');
 const pages=gh([root+'/actions/runs?event=pull_request&head_sha='+head+'&per_page=100','--paginate','--slurp']);
 assert.ok(Array.isArray(pages)&&pages.every(p=>Array.isArray(p.workflow_runs)));
 const runs=pages.flatMap(p=>p.workflow_runs);
 const gate=selectMergedRun({runs,pr,path:'.github/workflows/verify.yml'});
 const jobs=gh([root+'/actions/runs/'+gate.id+'/attempts/'+gate.run_attempt+'/jobs?per_page=100']);
 assert.ok(jobs.jobs?.some(j=>j.name==='EDX applicable CI merge gate'&&j.conclusion==='success'&&j.status==='completed'),'Merge gate evidence missing');
 const gateArtifact=verifiedArtifact(root,gate,'ci-merge-gate-'+gate.run_attempt);
 const [report]=readVerifiedJsonArchive({archive:downloadArtifact(root,gateArtifact.id),artifactDigest:gateArtifact.digest,names:['ci-merge-gate.json']});
 const required=validateMergedGate({report,pr,tree,base,gate,runs});
 const producerPath=site==='academy'?'.github/workflows/academy-unified-public.yml':'.github/workflows/admissions-hosting-release.yml';
 assert.ok(required.has(producerPath),'Candidate producer not accepted by merge gate');
 const producer=selectMergedRun({runs,pr,path:producerPath});
 const name=site==='academy'?'academy-full-provider-stage-review':'ci-verified-admissions-hosting-'+producer.run_attempt;
 const artifact=verifiedArtifact(root,producer,name);
 // Reject rerun ambiguity for this legacy fixed-name artifact.
 if(site==='academy')assert.equal(producer.run_attempt,1,'Provider-stage artifact needs attempt-specific provenance; rerun release candidate');
 return {head,runId:producer.id,artifactId:artifact.id,artifactDigest:artifact.digest};
}
function prepare(dir,sourceHead){
 const manifest=json(join(dir,'manifest.json')),config=json(join(dir,'firebase.provider-stage.review.json')),root=join(dir,'site');
 assert.equal(manifest.sourceHead,sourceHead);
 assert.equal(manifest.providerStage?.whatsappFallbackPreserved,true);
 assert.equal(manifest.providerStage?.contactCollectionEnabled,false);
 assert.equal(manifest.deployAuthorized,false);
 assert.deepEqual(Object.keys(config),['hosting']);
 assert.equal(config.hosting.site,siteIds.academy);assert.equal(config.hosting.public,'site');
 assert.ok(!(config.hosting.rewrites??[]).some(r=>r.function?.pinTag||r.run?.pinTag),'Pinned backend change not supported');
 verifyManifestFiles(root,manifest.files);
 const key=process.env.EDX_INDEXNOW_KEY;assert.match(key??'',/^[a-f0-9]{64}$/,'Existing IndexNow secret missing');
 if(manifest.indexNowKeyFile){
  assert.equal(manifest.indexNowKeyFile.path,key+'.txt','IndexNow key changed');
 }else{
  const file=writeIndexNowKey('academy',root,{EDX_INDEXNOW_KEY:key,EDX_INDEXNOW_KEY_SITE:'academy'});
  manifest.indexNowKeyFile=file;manifest.files.push(file);
  writeFileSync(join(dir,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
 }
 const report=validateArtifact('academy',root,manifest,config);
 writeFileSync(join(dir,'cd-search-report.json'),JSON.stringify(report,null,2)+'\n');
 console.log('Validated exact CI source and existing IndexNow key; '+manifest.files.length+' files.');
}
function cloudApi(token){
 return async(path,{method='GET',body}={})=>{
  const r=await fetch('https://firebasehosting.googleapis.com/v1beta1/'+path,{method,headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(30000)});
  assert.ok(r.ok,'Hosting API '+method+' failed: HTTP '+r.status);
  return r.json();
 };
}
function versionName(channel,site){
 const n=channel?.release?.version?.name;
 assert.ok(typeof n==='string'&&n.startsWith('sites/'+site+'/versions/')&&/^[A-Za-z0-9_-]+$/.test(n.split('/').at(-1)),'Missing or wrong Hosting version');
 return n;
}
async function inventory(api,name){
 const files=[],seen=new Set();let page='';
 do{
  assert.ok(!seen.has(page),'Repeated inventory page');seen.add(page);
  const r=await api(name+'/files?status=ACTIVE&pageSize=1000'+(page?'&pageToken='+encodeURIComponent(page):''));
  assert.ok(Array.isArray(r.files),'Missing version inventory page');
  for(const f of r.files){assert.ok(typeof f.path==='string'&&f.path.length);files.push(f.path.replace(/^\//,''));}
  page=r.nextPageToken??'';
 }while(page);
 return files.sort();
}
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function retryRead(fn){
 let error;
 for(let i=0;i<3;i++){
  try{return await fn();}catch(e){error=e;if(i<2)await pause(1500*(i+1));}
 }
 throw error;
}
async function snapshot(origin){
 const paths=['/','/robots.txt','/sitemap.xml','/learning-lab/'];
 return Object.fromEntries(await Promise.all(paths.map(async p=>{
  const response=await fetch(new URL(p,origin),{redirect:'manual',signal:AbortSignal.timeout(15000),headers:{'Cache-Control':'no-cache'}});
  assert.equal(response.status,200,'Baseline probe failed: '+p);
  return [p,digest(Buffer.from(await response.arrayBuffer()))];
 })));
}
export function rollbackPermitted(current,promoted,marker,site){
 return Boolean(current?.release?.name&&promoted?.name&&current.release.name===promoted.name&&current.release.message===marker&&current.release.version?.name===promoted.version?.name&&current.release.version?.name?.startsWith('sites/'+site+'/versions/'));
}
export async function recoverPromotion({api,prefix,site,old,oldMessage,promoted,marker,verifyOld}){
 const current=await api(prefix+'/channels/live');
 assert.ok(rollbackPermitted(current,promoted,marker,site),'Rollback refused: live release changed or ownership uncertain');
 const previous=await api(old);assert.equal(previous.status,'FINALIZED','Rollback version unavailable');
 const result=await api(prefix+'/releases?versionName='+encodeURIComponent(old),{method:'POST',body:{type:'ROLLBACK',message:oldMessage}});
 assert.equal(result.version?.name,old,'Unexpected rollback version');
 const restored=await api(prefix+'/channels/live');assert.equal(restored.release?.name,result.name,'Live release changed after rollback');
 assert.equal(versionName(restored,site),old);
 await verifyOld();
 return result;
}
async function smoke(origin,dir,manifest){
 const paths=['index.html','robots.txt','sitemap.xml','learning-lab/index.html',manifest.indexNowKeyFile.path];
 const u=new URL(origin);assert.equal(u.protocol,'https:');assert.ok(u.hostname.endsWith('.web.app')||origin===domains.academy);
 for(const p of paths){
  const url=p==='index.html'?'/':p.endsWith('/index.html')?'/'+p.slice(0,-10):'/'+p;
  const r=await fetch(new URL(url,origin),{redirect:'manual',signal:AbortSignal.timeout(15000),headers:{'Cache-Control':'no-cache'}});
  assert.equal(r.status,200,'Smoke failed: '+(p===manifest.indexNowKeyFile.path?'IndexNow file':p));
  assert.equal(digest(Buffer.from(await r.arrayBuffer())),digest(readFileSync(join(dir,'site',p))),'Smoke bytes differ');
 }
}
async function cloud(mode,site,dir){
 checkMain();const id=siteIds[site];assert.ok(id);
 const principal=run('gcloud',['auth','list','--filter=status:ACTIVE','--format=value(account)']);
 assert.equal(principal,(site==='academy'?'academy':'admissions')+'-hosting-deployer@'+id+'.iam.gserviceaccount.com');
 const token=run('gcloud',['auth','print-access-token']);assert.ok(token.length>20);
 const api=cloudApi(token),prefix='sites/'+id,live=await api(prefix+'/channels/live'),old=versionName(live,id);
 const oldFiles=await inventory(api,old),oldVersion=await api(old);
 assert.equal(oldVersion.status,'FINALIZED');
 console.log(site+': authenticated; live version '+old+'; '+oldFiles.length+' files (read only).');
 if(mode==='auth-check')return;
 if(mode==='reconcile'){
  const evidence=prEvidence(site);
  const archive=execFileSync('gh',['api','repos/'+process.env.GITHUB_REPOSITORY+'/actions/artifacts/'+evidence.artifactId+'/zip'],{timeout:60000,maxBuffer:32*1024*1024});
  const {manifest,config}=readReconciliationCandidate({site,archive,artifactDigest:evidence.artifactDigest});
  const report=buildHostingReconciliation({site,head:evidence.head,version:old,liveFiles:oldFiles,liveConfig:oldVersion.config,manifest,config});
  report.orderedServingEvidence=servingEvidence(oldVersion.config,config.hosting);
  report.protectedStaticEvidence=await readProtectedStaticEvidence({site,liveFiles:oldFiles,manifest,indexNowKey:process.env.EDX_INDEXNOW_KEY});
  const latest=await api(prefix+'/channels/live');
  assert.equal(latest.release?.name,live.release?.name,'Live baseline changed during reconciliation');
  assert.equal(versionName(latest,id),old,'Live version changed during reconciliation');
  checkMain();
  writeFileSync(dir,JSON.stringify({...report,mainHead:process.env.GITHUB_SHA,producerRun:evidence.runId,artifactDigest:evidence.artifactDigest},null,2)+'\n',{flag:'wx'});
  console.log(site+': reconciliation only; '+report.inventory.missing+' live-only files, '+report.inventory.added+' candidate-only files, '+report.serving.liveOnlyFunctionRewrites.length+' live-only function rewrites. No deployment.');
  return;
 }
 assert.equal(site,'academy','Admissions live admin/video source must be reconciled first');
 if(mode==='scope'){
  const scope=accumulated(live,site);
  assert.notEqual(scope,'both','Accumulated mixed/unknown changes require production profile reconciliation');
  out('needed',scope==='academy'?'true':'false');
  console.log('Accumulated release scope: '+scope);return;
 }
 if(mode==='promote'){
  assert.equal(process.env.EDX_AUTO_DEPLOY_ENABLED,'true','Production switch disabled');
  if(process.env.GITHUB_EVENT_NAME==='push')assert.equal(accumulated(live,site),'academy','No eligible accumulated Academy release');
 }
 const manifest=json(join(dir,'manifest.json')),config=json(join(dir,'firebase.provider-stage.review.json'));
 verifyManifestFiles(join(dir,'site'),manifest.files);
 const channel='edx-'+process.env.GITHUB_RUN_ID+'-'+process.env.GITHUB_RUN_ATTEMPT;
 assert.match(channel,/^edx-[0-9]+-[0-9]+$/);
 // Check the local inventory before staging, not only before promotion.
 const local=manifest.files.map(f=>f.path);
 const missing=oldFiles.filter(p=>!local.includes(p));
 assert.equal(missing.length,0,'Live inventory not preserved; staging blocked ('+missing.length+' files)');
 checkMain();
 run('firebase',['hosting:channel:deploy',channel,'--project',id,'--config',resolve(dir,'firebase.provider-stage.review.json'),'--expires','1d','--non-interactive']);
 const stage=await api(prefix+'/channels/'+channel),version=versionName(stage,id),stageVersion=await api(version),stageFiles=await inventory(api,version);
 assert.equal(stageVersion.status,'FINALIZED');
 assert.deepEqual(stageFiles,[...local].sort(),'Staging inventory differs from verified local candidate');
 requirePreserved(oldFiles,stageFiles,oldVersion.config,stageVersion.config);
 await retryRead(()=>smoke(stage.url,dir,manifest));
 console.log('Staging verified: '+stage.url+'; version '+version);
 if(mode==='stage')return;
 assert.equal(mode,'promote');
 assert.equal(process.env.EDX_AUTO_DEPLOY_ENABLED,'true','Production switch disabled');
 // Capture the previous live public bytes before changing anything.
 const previousBytes=await retryRead(()=>snapshot(domains.academy));
 checkMain();
 const latest=await api(prefix+'/channels/live');
 assert.equal(latest.release?.name,live.release?.name,'Live baseline release changed');
 assert.equal(versionName(latest,id),old,'Live baseline version changed');
 const marker=releaseMarker(process.env.GITHUB_SHA,process.env.GITHUB_RUN_ID,process.env.GITHUB_RUN_ATTEMPT);
 const oldMessage=live.release?.message??'';
 // Use one non-retried write; a timeout is ambiguous, never blindly repeat.
 let release;
 try{
  release=await api(prefix+'/releases?versionName='+encodeURIComponent(version),{method:'POST',body:{type:'DEPLOY',message:marker}});
 }catch(e){
  const observed=await api(prefix+'/channels/live');
  if(observed.release?.message!==marker||versionName(observed,id)!==version)throw e;
  release=observed.release;
 }
 assert.equal(release.version?.name,version,'Unexpected promoted version');
 assert.equal(release.message,marker,'Unexpected promoted release marker');
 const promoted=await api(prefix+'/channels/live');
 assert.ok(rollbackPermitted(promoted,release,marker,id),'Live promotion ownership changed');
 try{
  await retryRead(()=>smoke(domains.academy,dir,manifest));
  const verified=await api(prefix+'/channels/live');
  assert.ok(rollbackPermitted(verified,release,marker,id),'Live release changed during verification');
 }catch(e){
  console.error('Live verification failed; attempting guarded restoration of '+old);
  try{
   await recoverPromotion({api,prefix,site:id,old,oldMessage,promoted:release,marker,verifyOld:()=>retryRead(async()=>{
    assert.deepEqual(await snapshot(domains.academy),previousBytes,'Restored public bytes differ');
   })});
   console.error('Previous version and public probes restored. Deployment remains failed.');
  }catch(rollbackError){
   console.error('Rollback not confirmed: '+rollbackError.message+'; previous version '+old);
  }
  throw e;
 }
 console.log('Live Hosting verified; rollback version '+old+'; source '+process.env.GITHUB_SHA);
 // The release marker is trusted by later runs only after this workflow
 // attempt completes successfully. An interrupted promotion fails closed.
}
// The workflow event SHA is authoritative; checkMain independently compares
// it with checkout and remote main before any Hosting operation. A manually
// supplied SHA is only an optional additional pin, never a replacement.
export function validateManualPin(expected,eventSha){
 assert.ok(sha(eventSha),'Invalid workflow source');
 if(expected!==undefined&&expected!==''){
  assert.ok(sha(expected),'Invalid optional commit pin');
  assert.equal(expected,eventSha,'Manual source mismatch');
 }
}
// Only exact release-infrastructure changes trigger this read-only audit.
export function reconciliationChanged(paths){
 return paths.some(p=>['scripts/edx-hosting-reconciliation.mjs','scripts/edx-hosting-deploy.mjs','.github/workflows/deploy.yml'].includes(p));
}
async function main(){
 const [mode,site,dir]=process.argv.slice(2);
 if(mode==='plan'){
  checkMain();
  const e=process.env;
  if(e.GITHUB_EVENT_NAME==='workflow_dispatch'){
   validateManualPin(e.EXPECTED_HEAD,e.GITHUB_SHA);
   assert.ok(['auth-check','reconcile','stage','promote'].includes(e.REQUEST_MODE));assert.ok(['academy','admissions','both'].includes(e.REQUEST_SITE));
   if(['stage','promote'].includes(e.REQUEST_MODE))assert.equal(e.REQUEST_SITE,'academy','Admissions source reconciliation pending');
   if(e.REQUEST_MODE==='promote')assert.equal(e.EDX_AUTO_DEPLOY_ENABLED,'true','Production switch disabled');
   out('mode',e.REQUEST_MODE);out('scope',e.REQUEST_SITE);return;
  }
  if(e.EDX_AUTO_DEPLOY_ENABLED!=='true'){
   // Approved release-infrastructure corrections retrigger the read-only
   // audit while production remains explicitly disabled.
   if(e.EDX_AUTO_DEPLOY_ENABLED==='false'&&e.GITHUB_EVENT_NAME==='push'&&sha(e.EVENT_BEFORE)&&e.EVENT_BEFORE!==e.GITHUB_SHA){
    const changed=git(['diff','--name-only','--no-renames',e.EVENT_BEFORE,e.GITHUB_SHA]).split('\n');
    if(reconciliationChanged(changed)){out('scope','both');out('mode','reconcile');return;}
   }
   out('scope','none');out('mode','disabled');return;
  }
  assert.equal(e.GITHUB_EVENT_NAME,'push');
  // Do not skip a newer docs-only push: a prior pending deployment may
  // have been replaced. Resolve net accumulated changes from the live marker.
  out('scope','academy');out('mode','promote');return;
 }
 if(mode==='evidence'){const r=prEvidence();for(const [k,v] of Object.entries(r))out(k,v);return;}
 if(mode==='prepare'){prepare(dir,site);return;}
 if(['auth-check','reconcile','scope','stage','promote'].includes(mode)){await cloud(mode,site,dir);return;}
 throw Error('Unknown deployment mode');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)await main();
