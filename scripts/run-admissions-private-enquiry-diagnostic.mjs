// Explicit owner-run live diagnostic. Never invoked by CI, no Hosting deploy or cloud mutation.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {enquiryWebConfig} from '../packages/academy/site/online-enquiry-firebase-config.mjs';

const project=enquiryWebConfig.projectId,region='asia-south1',account='admissions-public-enquiry@tiny-steps-admissions.iam.gserviceaccount.com';
const diagnosticName='admissionsEnquiryDiagnostic',publicName='admissionsPublicEnquiry';
const origin='https://academy.tinystepslearning.com',localPrefix=origin+'/__cf-r12-local-diagnostic__/';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');

export function assertDiagnosticDeployment(diag,intake,run,policies){
 for(const [d,name] of [[diag,diagnosticName],[intake,publicName]]){
  assert.equal(d?.name,'projects/'+project+'/locations/'+region+'/functions/'+name);
  assert.equal(d.state,'ACTIVE');assert.equal(d.environment,'GEN_2');
  assert.equal(d.serviceConfig?.serviceAccountEmail,account);
  assert.equal(d.serviceConfig?.environmentVariables?.ADMISSIONS_PUBLIC_ENQUIRY_ENABLED,'false');
  assert.equal(d.serviceConfig?.environmentVariables?.ADMISSIONS_PUBLIC_ENQUIRY_INGRESS_VERIFIED,'false');
  assert.equal(d.serviceConfig?.environmentVariables?.ADMISSIONS_ACADEMY_APP_CHECK_APP_ID,enquiryWebConfig.appId);
 }
 assert.equal(diag.serviceConfig.environmentVariables.ADMISSIONS_PUBLIC_ENQUIRY_DIAGNOSTIC_ENABLED,'true');
 assert.notEqual(run?.metadata?.annotations?.['run.googleapis.com/invoker-iam-disabled'],'true');
 assert.notEqual(run?.invokerIamDisabled,true);
 assert.equal(diag.serviceConfig.service.split('/').pop(),run?.metadata?.name);
 for(const policy of policies){
  assert.ok(Array.isArray(policy?.bindings),'IAM policy not available');
  assert.ok(!policy.bindings.some(b=>b.members?.some(m=>m==='allUsers'||m==='allAuthenticatedUsers')),'Public IAM principal present; stop');
 }
 const url=new URL(diag.serviceConfig.uri);
 assert.equal(url.protocol,'https:');assert.ok(url.hostname.endsWith('.run.app'));assert.ok(!url.username&&!url.password&&!url.port&&!url.search&&!url.hash&&url.pathname==='/');
 assert.equal(new URL(run.status.url).origin,url.origin);
 return url.origin;
}
// Explicit owner and direct invoker binding; inherited permissions are reviewed separately.
export function assertOwnerInvocationPolicy(owner,active,policy){
 assert.match(owner,/^[A-Za-z0-9._+%-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/,'Explicit owner email required');
 assert.equal(active,owner,'Active gcloud account differs from nominated owner');
 assert.ok(Array.isArray(policy?.bindings),'Direct invocation policy unavailable');
 const bindings=policy.bindings.filter(b=>['roles/run.invoker','roles/run.servicesInvoker'].includes(b.role));
 assert.ok(bindings.some(b=>!b.condition&&b.members?.includes('user:'+owner)),'Unconditional direct owner invocation grant missing');
 for(const b of bindings){
  assert.ok(Array.isArray(b.members)&&b.members.length>0,'Malformed invoker binding');
  assert.ok(b.members.every(m=>m==='user:'+owner),'Unexpected direct invocation principal');
 }
}
export function assertDiagnosticTtl(fields){
 assert.ok(Array.isArray(fields),'Firestore TTL policy unavailable');
 const name='projects/'+project+'/databases/(default)/collectionGroups/publicEnquiryRateLimits/fields/expiresAt';
 const matches=fields.filter(f=>f.name===name);
 assert.equal(matches.length,1,'Exact rate-limit expiration policy missing');
 assert.equal(matches[0].ttlConfig?.state,'ACTIVE','Rate-limit TTL not active');
 const offset=matches[0].ttlConfig.expirationOffset;
 assert.ok(offset===undefined||offset==='0s','Unexpected TTL expiration offset');
}
// Require ancestry metadata and check public grants at every reachable ancestor.
export function assertDiagnosticAncestors(ancestors){
 assert.ok(Array.isArray(ancestors)&&ancestors.length>0,'Project ancestry unavailable');
 assert.equal(ancestors[0]?.type,'project');
 const seen=new Set();
 for(const a of ancestors){
  assert.ok(['project','folder','organization'].includes(a.type)&&typeof a.id==='string'&&/^[A-Za-z0-9-]+$/.test(a.id),'Invalid ancestor');
  assert.ok(!seen.has(a.type+':'+a.id),'Duplicate ancestor');seen.add(a.type+':'+a.id);
 }
 assert.ok(ancestors.slice(1).every(a=>a.type!=='project'),'Unexpected project ancestor');
 return ancestors.slice(1);
}
export function assertDiagnosticResult(status,body){
 assert.equal(status,200,'Live verification failed; check protected function configuration and runtime IAM');
 assert.equal(body?.state,'verified');assert.equal(body?.appCheckConsumed,true);
 assert.deepEqual(body?.firestore,{created:true,read:true,updated:true,ttlHours:1});
}
function gcloud(args){
 const p=spawnSync('gcloud',args,{encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:45000,maxBuffer:2*1024*1024});
 if(p.error||p.status!==0)throw Error('Google Cloud CLI command failed; verify installation and authenticated owner account');
 return p.stdout.trim();
}
const json=args=>JSON.parse(gcloud([...args,'--format=json']));
async function readResponse(url,{method='POST',identity,token}={}){
 const headers={};
 if(identity)headers.Authorization='Bearer '+identity;
 if(token)headers['X-Firebase-AppCheck']=token;
 if(method==='POST')headers['Content-Type']='application/json';
 const res=await fetch(url,{method,headers,body:method==='POST'?'{"version":1}':undefined,redirect:'error',signal:AbortSignal.timeout(45000)});
 let body=null;if((res.headers.get('content-type')??'').startsWith('application/json'))try{body=await res.json();}catch{}
 return {status:res.status,body};
}
async function browserToken(){
 const dir=resolve(root,'release-evidence/admissions-multibrand/online-enquiry-browser-candidate');
 const manifest=JSON.parse(readFileSync(resolve(dir,'manifest.json'),'utf8'));
 assert.equal(manifest.mode,'ISOLATED_BROWSER_SDK_CANDIDATE');assert.equal(manifest.productionAuthorized,false);assert.equal(manifest.publicHosting,false);
 assert.deepEqual(manifest.enquiryRegistration,{projectId:project,appId:enquiryWebConfig.appId});
 const assets=new Map();
 for(const f of manifest.files){
  assert.match(f.path,/^[A-Za-z0-9_.-]+\.mjs$/);assert.ok(!assets.has(f.path));
  const bytes=readFileSync(resolve(dir,f.path));assert.equal(bytes.length,f.bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),f.sha256);assets.set(f.path,bytes);
 }
 assert.ok(assets.has('online-enquiry-firebase.mjs'));
 const {chromium}=await import('playwright');
 const browser=await chromium.launch({headless:false});
 try{
  const ctx=await browser.newContext({serviceWorkers:'block',acceptDownloads:false});
  const page=await ctx.newPage();
  let timer,finish,fail;const result=new Promise((ok,no)=>{finish=ok;fail=no;});result.catch(()=>{});
  // A local-only page at the Academy origin: never fetch or publish this path on production Hosting.
  await ctx.route(localPrefix+'**',async route=>{
   const req=route.request();const u=new URL(req.url()),name=u.pathname.slice(new URL(localPrefix).pathname.length);
   const headers={'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff'};
   if(req.method()!=='GET'||u.search||u.hash)return route.fulfill({status:404,headers,body:'Not found'});
   if(name==='')return route.fulfill({status:200,headers,contentType:'text/html; charset=utf-8',body:'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><title>Local owner diagnostic</title><h1>Local Academy App Check diagnostic</h1><p>No personal information is collected. Click once to obtain a genuine limited-use token.</p><button id="test">Verify registered application</button><p id="status" role="status"></p><script type="module" src="review.mjs"></script></html>'});
   if(name==='review.mjs')return route.fulfill({status:200,headers,contentType:'text/javascript',body:`import {createConfiguredEnquiryTokenProvider} from './online-enquiry-firebase.mjs';const btn=document.getElementById('test'),status=document.getElementById('status');btn.addEventListener('click',async e=>{if(!e.isTrusted)return;btn.disabled=true;status.textContent='Requesting verification…';try{const provider=createConfiguredEnquiryTokenProvider();const token=await provider();await window.deliverDiagnosticToken(token);status.textContent='Token delivered to local test process.';}catch{status.textContent='Verification failed.';await window.diagnosticTokenFailed();}},{once:true});`});
   if(assets.has(name))return route.fulfill({status:200,headers,contentType:'text/javascript',body:assets.get(name)});
   return route.fulfill({status:404,headers,body:'Not found'});
  });
  await page.exposeBinding('deliverDiagnosticToken',({frame},token)=>{
   if(frame!==page.mainFrame()||frame.url()!==localPrefix||typeof token!=='string'||!token||token.length>4096)return;
   finish(token);
  });
  await page.exposeBinding('diagnosticTokenFailed',({frame})=>{if(frame===page.mainFrame()&&frame.url()===localPrefix)fail(Error('Browser App Check token acquisition failed'));});
  await page.goto(localPrefix,{waitUntil:'domcontentloaded'});
  console.log('In the local browser window, click Verify registered application. No token will be printed.');
  timer=setTimeout(()=>fail(Error('Local verification was not completed')),180000);
  try{return await result;}finally{clearTimeout(timer);}
 }finally{await browser.close();}
}
let stage='argument validation';
function enterStage(label){stage=label;console.log('Diagnostic stage: '+label);}
async function main(){
 if(process.argv.length!==3||process.argv[2]!=='--run-live-diagnostic')throw Error('Explicit --run-live-diagnostic required; never run in CI');
 if(process.env.CI||process.env.GITHUB_ACTIONS||process.env.FIRESTORE_EMULATOR_HOST||process.env.FUNCTIONS_EMULATOR)throw Error('Owner workstation only');
 const owner=process.env.ADMISSIONS_DIAGNOSTIC_OWNER_EMAIL??'';
 const review=process.env.ADMISSIONS_DIAGNOSTIC_EFFECTIVE_IAM_REVIEWED;
 assert.equal(review,'true','Effective IAM review acknowledgement required');
 assert.match(owner,/^[A-Za-z0-9._+%-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/,'Explicit owner email required');
 enterStage('active account and function metadata');
 const active=gcloud(['config','get-value','account','--quiet']);
 assert.equal(active,owner);
 const impersonation=gcloud(['config','get-value','auth/impersonate_service_account','--quiet']);
 assert.ok(!impersonation||impersonation==='(unset)','Impersonation is not permitted');
 const args=['--gen2','--region='+region,'--project='+project];
 const diag=json(['functions','describe',diagnosticName,...args]);
 const intake=json(['functions','describe',publicName,...args]);
 const service=diag.serviceConfig?.service?.split('/').pop();
 assert.ok(service&&/^[a-z][a-z0-9-]+$/.test(service));
 const runArgs=['--region='+region,'--project='+project];
 const run=json(['run','services','describe',service,...runArgs]);
 const runIam=json(['run','services','get-iam-policy',service,...runArgs]);
 const projectIam=json(['projects','get-iam-policy',project]);
 enterStage('direct and inherited IAM policy checks');
 assertOwnerInvocationPolicy(owner,active,runIam);
 const ancestors=assertDiagnosticAncestors(json(['projects','get-ancestors',project]));
 const inherited=ancestors.map(a=>json([a.type==='folder'?'resource-manager':'organizations',...(a.type==='folder'?['folders','get-iam-policy',a.id]:['get-iam-policy',a.id])]));
 const url=assertDiagnosticDeployment(diag,intake,run,[runIam,projectIam,...inherited]);
 enterStage('Firestore rate-limit TTL');
 assertDiagnosticTtl(json(['firestore','fields','ttls','list','--collection-group=publicEnquiryRateLimits','--database=(default)','--project='+project]));
 enterStage('anonymous invocation denial');
 const anonymous=await readResponse(url,{method:'GET'});
 assert.ok([401,403].includes(anonymous.status),'Unauthenticated invocation not denied by Cloud Run');
 assert.notEqual(anonymous.body?.error,'METHOD_DENIED');
 enterStage('nominated owner invocation');
 const identity=gcloud(['auth','print-identity-token','--account='+owner,'--quiet']);
 assert.ok(identity.split('.').length===3,'Google identity token unavailable');
 const authenticated=await readResponse(url,{method:'GET',identity});
 assert.equal(authenticated.status,405,'Owner invoker access not verified');assert.equal(authenticated.body?.error,'METHOD_DENIED');
 enterStage('missing App Check denial');
 const missing=await readResponse(url,{identity});
 assert.equal(missing.status,403);assert.equal(missing.body?.error,'VERIFICATION_REQUIRED');
 console.log('Private IAM access and disabled public intake verified. Starting local browser token test.');
 enterStage('local browser limited-use token');
 const token=await browserToken();
 enterStage('production App Check and Firestore transaction');
 const first=await readResponse(url,{identity,token});
 assertDiagnosticResult(first.status,first.body);
 enterStage('consumed token replay denial');
 const repeat=await readResponse(url,{identity,token});
 assert.equal(repeat.status,403,'Reused token was not rejected');assert.equal(repeat.body?.error,'VERIFICATION_REQUIRED');
 console.log(JSON.stringify({mode:'OWNER_RUN_LIVE_DIAGNOSTIC',project,region,privateInvokerVerified:true,nominatedOwnerInvocationVerified:true,ancestorPublicBindingsChecked:true,effectiveIamReviewAcknowledged:true,rateLimitTtlActive:true,registeredAppCheckConsumed:true,replayDenied:true,firestoreCreateReadUpdate:true,syntheticRecordTtlHours:1,publicIntakeEnabled:false,customerRecordsCreated:0},null,2));
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 // Avoid printing response bodies, request headers, assertion operands or tokens on failure.
 main().catch(()=>{console.error('Diagnostic stopped at stage: '+stage+'. Check cloud/browser configuration. No credentials or token values are printed.');process.exitCode=1;});
}
