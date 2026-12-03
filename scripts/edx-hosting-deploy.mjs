import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {appendFileSync,readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {validateArtifact,verifyManifestFiles} from './search-release.mjs';
import {writeIndexNowKey} from './indexnow-key.mjs';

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
export function impact(paths){
 assert.ok(Array.isArray(paths)&&paths.length>0,'Missing change inventory');
 if(paths.every(p=>p==='README.md'||p==='docs/architecture/EDX_CD_R01_HOSTING.md'||p==='.github/workflows/deploy.yml'||p==='scripts/edx-hosting-deploy.mjs'||p==='tests/edx-hosting-deploy.test.mjs'))return 'none';
 if(paths.every(p=>p.startsWith('apps/academy-public/')||p.startsWith('packages/academy/content/')))return 'academy';
 return 'both';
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
function prEvidence(){
 checkMain();
 const e=process.env,root='repos/'+e.GITHUB_REPOSITORY;
 const prs=gh([root+'/commits/'+e.GITHUB_SHA+'/pulls?per_page=100']);
 const candidates=prs.filter(p=>p.merged_at&&p.merge_commit_sha===e.GITHUB_SHA&&p.base.ref==='main'&&p.head.repo?.full_name===e.GITHUB_REPOSITORY);
 assert.equal(candidates.length,1,'Require a unique merged internal PR for this main revision');
 const pr=candidates[0],head=pr.head.sha;assert.ok(sha(head));
 assert.equal(gh([root+'/git/commits/'+head]).tree.sha,git(['rev-parse','HEAD^{tree}']),'Merged tree differs from CI source');
 const pages=gh([root+'/actions/runs?event=pull_request&head_sha='+head+'&per_page=100','--paginate','--slurp']);
 assert.ok(Array.isArray(pages)&&pages.every(p=>Array.isArray(p.workflow_runs)));
 const runs=pages.flatMap(p=>p.workflow_runs).filter(r=>r.event==='pull_request'&&r.head_sha===head&&r.head_repository?.full_name===e.GITHUB_REPOSITORY&&r.pull_requests?.some(p=>p.number===pr.number&&p.base.ref==='main'));
 const latest=path=>{
  const r=runs.filter(r=>r.path===path).sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at)||b.id-a.id||b.run_attempt-a.run_attempt)[0];
  assert.ok(r&&r.status==='completed'&&r.conclusion==='success','Missing successful latest '+path);
  return r;
 };
 const gate=latest('.github/workflows/verify.yml');
 const jobs=gh([root+'/actions/runs/'+gate.id+'/attempts/'+gate.run_attempt+'/jobs?per_page=100']);
 assert.ok(jobs.jobs?.some(j=>j.name==='EDX applicable CI merge gate'&&j.conclusion==='success'),'Merge gate evidence missing');
 const producer=latest('.github/workflows/academy-unified-public.yml');
 const list=gh([root+'/actions/runs/'+producer.id+'/artifacts?per_page=100']);
 const artifacts=list.artifacts?.filter(a=>a.name==='academy-full-provider-stage-review'&&!a.expired)??[];
 assert.equal(artifacts.length,1,'Require unique unexpired provider-stage artifact');
 assert.match(artifacts[0].digest??'',/^sha256:[a-f0-9]{64}$/,'Missing GitHub artifact digest');
 // Reject rerun ambiguity for this legacy fixed-name artifact.
 assert.equal(producer.run_attempt,1,'Provider-stage artifact needs attempt-specific provenance; rerun release candidate');
 return {head,runId:producer.id,artifactId:artifacts[0].id,artifactDigest:artifacts[0].digest};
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
async function smoke(origin,dir,manifest){
 const paths=['index.html','robots.txt','sitemap.xml','learning-lab/index.html',manifest.indexNowKeyFile.path];
 const u=new URL(origin);assert.equal(u.protocol,'https:');assert.ok(u.hostname.endsWith('.web.app')||origin===domains.academy);
 for(const p of paths){
  const url=p==='index.html'?'/':p.endsWith('/index.html')?'/'+p.slice(0,-10):'/'+p;
  const r=await fetch(new URL(url,origin),{redirect:'manual',signal:AbortSignal.timeout(20000)});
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
 assert.equal(site,'academy','Admissions live admin/video source must be reconciled first');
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
 await smoke(stage.url,dir,manifest);
 console.log('Staging verified: '+stage.url+'; version '+version);
 if(mode==='stage')return;
 assert.equal(mode,'promote');
 assert.equal(process.env.EDX_AUTO_DEPLOY_ENABLED,'true','Production switch disabled');
 // An explicit bootstrap promotion is required before automatic routing may use
 // the release marker. Do not derive baseline from event.before alone.
 if(process.env.GITHUB_EVENT_NAME==='push'){
  const marker=live.release?.message?.match(/^edx-source:([a-f0-9]{40})$/)?.[1];
  assert.ok(marker&&sha(marker),'No established automated release baseline; bootstrap not authorized');
  git(['merge-base','--is-ancestor',marker,process.env.GITHUB_SHA]);
  const paths=git(['diff','--name-only','--no-renames',marker,process.env.GITHUB_SHA]).split('\n').filter(Boolean);
  assert.equal(impact(paths),'academy','Unreleased mixed or unknown changes require reconciliation');
 }
 checkMain();
 const latest=await api(prefix+'/channels/live');assert.equal(versionName(latest,id),old,'Live baseline changed');
 // Release the exact finalized staging version; no rebuild or redeploy.
 const release=await api(prefix+'/releases?versionName='+encodeURIComponent(version),{method:'POST',body:{message:'edx-source:'+process.env.GITHUB_SHA}});
 assert.equal(release.version?.name,version,'Unexpected promoted version');
 const promoted=await api(prefix+'/channels/live');assert.equal(versionName(promoted,id),version);
 try{await smoke(domains.academy,dir,manifest);}catch(e){
  console.error('Live smoke failed; rollback version: '+old);
  throw e;
 }
 console.log('Live Hosting verified; rollback version '+old);
}
async function main(){
 const [mode,site,dir]=process.argv.slice(2);
 if(mode==='plan'){
  checkMain();
  const e=process.env;
  if(e.GITHUB_EVENT_NAME==='workflow_dispatch'){
   assert.equal(e.EXPECTED_HEAD,e.GITHUB_SHA,'Manual source mismatch');
   assert.ok(['auth-check','stage','promote'].includes(e.REQUEST_MODE));assert.ok(['academy','admissions','both'].includes(e.REQUEST_SITE));
   if(e.REQUEST_MODE!=='auth-check')assert.equal(e.REQUEST_SITE,'academy','Admissions source reconciliation pending');
   if(e.REQUEST_MODE==='promote')assert.equal(e.EDX_AUTO_DEPLOY_ENABLED,'true','Production switch disabled');
   out('mode',e.REQUEST_MODE);out('scope',e.REQUEST_SITE);return;
  }
  if(e.EDX_AUTO_DEPLOY_ENABLED!=='true'){out('scope','none');out('mode','disabled');return;}
  assert.ok(sha(e.EVENT_BEFORE)&&!/^0+$/.test(e.EVENT_BEFORE),'Missing push baseline');
  git(['merge-base','--is-ancestor',e.EVENT_BEFORE,e.GITHUB_SHA]);
  const scope=impact(git(['diff','--name-only','--no-renames',e.EVENT_BEFORE,e.GITHUB_SHA]).split('\n').filter(Boolean));
  assert.notEqual(scope,'both','Mixed/Admissions deployment held until current live source is reconciled');
  out('scope',scope);out('mode','promote');return;
 }
 if(mode==='evidence'){const r=prEvidence();for(const [k,v] of Object.entries(r))out(k,v);return;}
 if(mode==='prepare'){prepare(dir,site);return;}
 if(['auth-check','stage','promote'].includes(mode)){await cloud(mode,site,dir);return;}
 throw Error('Unknown deployment mode');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)await main();
