// CF-R29: exact full-learning review, provider-only stage and owner read-only live proof.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,cpSync,mkdirSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {canonicalEnquiryEntries} from '../packages/academy/site/canonical-enquiry-experience.mjs';
import {overlayFamilyIntakeDialog,planFamilyIntakeBrowserPolicy} from '../packages/academy/site/online-enquiry-release-plan.mjs';
import {validateArtifact,verifyLive} from './search-release.mjs';
import {disabledProduction} from './admissions-enquiry-routing-stage.mjs';
const json=p=>JSON.parse(readFileSync(p,'utf8')),sha=b=>createHash('sha256').update(b).digest('hex'),ordered=files=>[...files].sort((a,b)=>a.path.localeCompare(b.path));
const origin='https://academy.tinystepslearning.com',endpoint='https://admissions.tinystepslearning.com/api/public-enquiry';
const baselineDir=resolve('release-evidence/academy-full-learning-public'),reviewDir=resolve('release-evidence/academy-full-family-intake-release-review'),stageDir=resolve('release-evidence/academy-full-provider-stage');
const stageMode='FULL_LEARNING_PROVIDER_STAGE_REVIEW_NO_DEPLOYMENT';
export function verifyFullFamilyReview({head,baseDir=baselineDir,familyDir=reviewDir}){
 assert.match(head,/^[a-f0-9]{40}$/);
 const baselinePath=join(baseDir,'manifest.json'),base=json(baselinePath),normal=json(join(baseDir,'firebase.unified-public.json')),familyPath=join(familyDir,'manifest.json'),family=json(familyPath),sdk=json(join(familyDir,'sdk-manifest.json')),review=json(join(familyDir,'release-review.json'));
 assert.equal(base.sourceHead,head);assert.equal(base.mode,'UNIFIED_FULL_LEARNING_PUBLIC_CANDIDATE_NO_DEPLOYMENT');assert.equal(base.routes,787);assert.equal(base.indexable,787);assert.equal(base.held,0);assert.equal(base.deployAuthorized,false);assert.equal(base.onlineEnquiryCta.mode,'CANONICAL_WHATSAPP_SINGLE_SCREEN');assert.equal(base.ilpPublicRelease.path,'/learning-lab/');assert.equal(base.ilpPublicRelease.persistentStudentRecords,false);
 const baseReport=validateArtifact('academy',join(baseDir,'site'),base,normal);
 const policy=planFamilyIntakeBrowserPolicy(normal,json('firebase.admissions-multibrand-public.json'));
 assert.deepEqual(json(join(familyDir,'firebase.family-intake.review.json')),policy.config);
 assert.equal(sdk.sourceHead,head);assert.equal(sdk.mode,'ISOLATED_BROWSER_SDK_CANDIDATE');assert.equal(sdk.firebaseVersion,'13.4.0');assert.equal(sdk.analyticsModuleGraphVerified,true);assert.equal(sdk.productionAuthorized,false);assert.equal(sdk.liveAppCheckVerified,false);
 assert.ok(Array.isArray(sdk.files)&&sdk.files.length>1&&sdk.files.some(f=>f.path==='online-enquiry-firebase.mjs'));
 const files=new Map(base.files.map(f=>[f.path,{...f}])),sdkFiles=[];
 for(const f of sdk.files){
  assert.match(f.path,/^(?:online-enquiry-firebase|sdk-[A-Za-z0-9_-]+)\.mjs$/);assert.match(f.sha256,/^[a-f0-9]{64}$/);
  const path='academy-enquiry/'+f.path;assert.ok(!files.has(path));assert.equal(sha(readFileSync(join(familyDir,'site',path))),f.sha256);
  const entry={path,sha256:f.sha256};files.set(path,entry);sdkFiles.push(entry);
 }
 for(const route of canonicalEnquiryEntries)for(const [p,payload] of [[route==='/'?'index.html':route.slice(1)+'index.html',false],['academy-shell-routes/'+(route==='/'?'home':route.slice(1,-1))+'.js',true]]){
  assert.ok(files.has(p));const before=readFileSync(join(baseDir,'site',p),'utf8'),after=overlayFamilyIntakeDialog(route,before,{payload});assert.notEqual(before,after);files.set(p,{path:p,sha256:sha(after)});
 }
 const expected={...base,mode:'FULL_LEARNING_FAMILY_INTAKE_RELEASE_REVIEW_NO_DEPLOYMENT',onlineEnquiryCta:{mode:'CANONICAL_FAMILY_FORM_REHEARSAL',routes:canonicalEnquiryEntries,contactInputsEnabled:false,networkSubmission:false,secureAdapterIncluded:true,productionAuthorized:false},files:ordered(files.values()),providerCspVerified:false,productionAuthorized:false,deployAuthorized:false};
 assert.deepEqual(family,expected,'Combined release differs from the exact approved overlay');
 const familyReport=validateArtifact('academy',join(familyDir,'site'),family,policy.config);
 assert.deepEqual(Object.keys(baseReport.urls),Object.keys(familyReport.urls));assert.equal(baseReport.sitemapHash,familyReport.sitemapHash);assert.equal(baseReport.robotsHash,familyReport.robotsHash);
 assert.equal(review.mode,family.mode);assert.equal(review.sourceHead,head);assert.equal(review.baselineManifestSha256,sha(readFileSync(baselinePath)));assert.equal(review.providerCsp,policy.providerCsp);assert.equal(review.deployAuthorized,false);assert.equal(review.productionAuthorized,false);
 return {head,baseDir,familyDir,base,sdkFiles,config:policy.config,providerCsp:policy.providerCsp,familyManifestSha256:sha(readFileSync(familyPath))};
}
function expectedStage(reviewed){
 const {base,sdkFiles,familyManifestSha256}=reviewed;
 return {...base,mode:stageMode,files:ordered([...base.files,...sdkFiles]),providerStage:{familyManifestSha256,whatsappFallbackPreserved:true,contactCollectionEnabled:false},providerCspVerified:false,productionAuthorized:false,deployAuthorized:false};
}
export function prepareProviderStage(reviewed,dir=stageDir){
 assert.ok(!existsSync(dir),'Fresh provider stage directory required');
 mkdirSync(dir,{recursive:true});cpSync(join(reviewed.baseDir,'site'),join(dir,'site'),{recursive:true});
 assert.ok(!existsSync(join(dir,'site','academy-enquiry')));
 mkdirSync(join(dir,'site','academy-enquiry'));
 for(const f of reviewed.sdkFiles)cpSync(join(reviewed.familyDir,'site',f.path),join(dir,'site',f.path));
 const manifest=expectedStage(reviewed);
 const report=validateArtifact('academy',join(dir,'site'),manifest,reviewed.config);
 for(const [name,data] of Object.entries({'manifest.json':manifest,'firebase.provider-stage.review.json':reviewed.config,'search-report.json':report}))writeFileSync(join(dir,name),JSON.stringify(data,null,2)+'\n',{flag:'wx'});
 return verifyProviderStage(reviewed,dir);
}
export function verifyProviderStage(reviewed,dir=stageDir){
 const path=join(dir,'manifest.json'),manifest=json(path);
 assert.deepEqual(manifest,expectedStage(reviewed),'Provider stage changed baseline or SDK inventory');
 assert.deepEqual(json(join(dir,'firebase.provider-stage.review.json')),reviewed.config);
 const report=validateArtifact('academy',join(dir,'site'),manifest,reviewed.config);
 assert.deepEqual(json(join(dir,'search-report.json')),report);
 return {dir,manifest,manifestSha256:sha(readFileSync(path)),report};
}
export function validateLiveProviderEvidence(probe,{sourceHead,providerCsp,stageManifestSha256,familyManifestSha256,functionRevision,now}){
 assert.equal(probe?.mode,'OWNER_LIVE_FULL_PROVIDER_STAGE_PROBE');
 assert.match(sourceHead,/^[a-f0-9]{40}$/);assert.equal(probe.sourceHead,sourceHead);
 for(const [key,value] of Object.entries({providerCspSha256:sha(providerCsp),stageManifestSha256,familyManifestSha256,functionRevision}))assert.equal(probe[key],value,key);
 assert.match(stageManifestSha256,/^[a-f0-9]{64}$/);assert.match(familyManifestSha256,/^[a-f0-9]{64}$/);assert.ok(typeof functionRevision==='string'&&functionRevision.length>0);
 const at=Date.parse(probe.verifiedAt);assert.ok(Number.isSafeInteger(now)&&Number.isFinite(at)&&at<=now&&now-at<=24*3600000,'Fresh live provider evidence required');
 for(const key of ['realLimitedUseTokenAcquired','browserCorsVerified','liveHostingCspVerified','exactStageBytesVerified','whatsappFallbackPreserved'])assert.equal(probe[key],true,key);
 assert.equal(probe.publicRoutesVerified,787);assert.equal(probe.canonicalHeadersVerified,7);assert.equal(probe.publicIntakeEnabled,false);assert.equal(probe.customerRecordsCreated,0);assert.equal(probe.trustedIngressVerified,false);
 return true;
}
function disabledRevision(){
 disabledProduction();
 const f=jsonCloud(['functions','describe','admissionsPublicEnquiry','--gen2','--region=asia-south1']);
 assert.equal(f.state,'ACTIVE');assert.equal(f.environment,'GEN_2');assert.equal(f.serviceConfig.environmentVariables.ADMISSIONS_PUBLIC_ENQUIRY_ENABLED,'false');assert.equal(f.serviceConfig.environmentVariables.ADMISSIONS_PUBLIC_ENQUIRY_INGRESS_VERIFIED,'false');
 assert.ok(f.serviceConfig.revision);return f.serviceConfig.revision;
}
function jsonCloud(args){return JSON.parse(execFileSync('gcloud',[...args,'--project=tiny-steps-admissions','--billing-project=tiny-steps-admissions','--format=json'],{encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:45000}));}
async function checkLiveFile(path,expectedHash,providerCsp){
 const response=await fetch(origin+path,{redirect:'manual',cache:'no-store',signal:AbortSignal.timeout(20000)});
 assert.equal(response.status,200,'Live provider-stage path: '+path);
 assert.equal(response.headers.get('content-security-policy'),providerCsp,'Live provider-stage CSP: '+path);
 assert.equal(sha(Buffer.from(await response.arrayBuffer())),expectedHash,'Live provider-stage bytes: '+path);
}
async function verifyLiveProviderStage(reviewed,stage){
 assert.ok(!process.env.CI&&!process.env.GITHUB_ACTIONS&&!process.env.FIRESTORE_EMULATOR_HOST&&!process.env.FUNCTIONS_EMULATOR,'Owner workstation only');
 const evidencePath=join(stage.dir,'live-provider-csp.json');assert.ok(!existsSync(evidencePath),'Fresh live provider evidence path required');
 const revision=disabledRevision();
 // Verify actual public inventory before touching the browser. No intercepted live page.
 await verifyLive(stage.report,join(stage.dir,'site'));
 const files=new Map(stage.manifest.files.map(f=>[f.path,f.sha256]));
 for(const path of canonicalEnquiryEntries)await checkLiveFile(path,files.get(path==='/'?'index.html':path.slice(1)+'index.html'),reviewed.providerCsp);
 await checkLiveFile('/learning-lab/',files.get('learning-lab/index.html'),reviewed.providerCsp);
 for(const f of reviewed.sdkFiles)await checkLiveFile('/'+f.path,f.sha256,reviewed.providerCsp);
 if(stage.manifest.indexNowKeyFile){const key=stage.manifest.indexNowKeyFile;const res=await fetch(origin+'/'+key.path,{redirect:'manual',signal:AbortSignal.timeout(20000)});assert.equal(res.status,200);assert.equal(sha(Buffer.from(await res.arrayBuffer())),key.sha256,'Live IndexNow key differs');}
 assert.equal(disabledRevision(),revision);
 const {chromium}=await import('playwright'),browser=await chromium.launch({headless:false});
 try{
  const ctx=await browser.newContext({serviceWorkers:'block',acceptDownloads:false});const page=await ctx.newPage();
  await page.addInitScript(()=>{window.__cfProviderViolations=0;document.addEventListener('securitypolicyviolation',e=>{if(e.disposition==='enforce')window.__cfProviderViolations++;});});
  const res=await page.goto(origin+'/',{waitUntil:'domcontentloaded'});
  assert.equal(res.status(),200);assert.equal(res.url(),origin+'/');assert.equal(res.headers()['content-security-policy'],reviewed.providerCsp);assert.equal(sha(await res.body()),files.get('index.html'));
  assert.equal(await page.locator('#cf-enquiry-form').count(),0,'Contact form must not be published during provider staging');
  // Browser automation adds only an ephemeral owner test button to the real document.
  // The module and API load through the actual deployed CSP. No token leaves the page.
  await page.evaluate(api=>{
   const button=document.createElement('button');button.id='cf-owner-provider-probe';button.textContent='Verify secure provider (owner test)';document.body.prepend(button);
   button.addEventListener('click',async e=>{if(!e.isTrusted)return;button.disabled=true;let stage='TOKEN';try{
    const {createConfiguredEnquiryTokenProvider}=await import('/academy-enquiry/online-enquiry-firebase.mjs');
    const token=await createConfiguredEnquiryTokenProvider()();stage='API';
    const response=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json','X-Firebase-AppCheck':token},body:'{}',credentials:'omit',cache:'no-store',redirect:'error'});
    const body=await response.json();
    window.__cfProviderResult={tokenAcquired:typeof token==='string'&&!!token,status:response.status,error:body.error,noStore:/no-store/i.test(response.headers.get('cache-control')??''),blocked:window.__cfProviderViolations};
   }catch(e){window.__cfProviderResult={failedStage:stage,code:typeof e?.code==='string'&&/^[a-zA-Z0-9_/-]{1,100}$/.test(e.code)?e.code:'NO_SDK_CODE'};}},{once:true});
  },endpoint);
  console.log('Actual Academy Hosting verified. Click Verify secure provider (owner test). No contact data is submitted.');
  await page.waitForFunction(()=>window.__cfProviderResult!==undefined,null,{timeout:180000});
  const result=await page.evaluate(()=>window.__cfProviderResult);
  if(result.failedStage)console.error('Provider stage failure:',result.failedStage,result.code);
  assert.deepEqual(result,{tokenAcquired:true,status:503,error:'INTAKE_UNAVAILABLE',noStore:true,blocked:0});
  assert.equal(disabledRevision(),revision);
  const probe={mode:'OWNER_LIVE_FULL_PROVIDER_STAGE_PROBE',sourceHead:reviewed.head,verifiedAt:new Date().toISOString(),providerCspSha256:sha(reviewed.providerCsp),stageManifestSha256:stage.manifestSha256,familyManifestSha256:reviewed.familyManifestSha256,functionRevision:revision,realLimitedUseTokenAcquired:true,browserCorsVerified:true,liveHostingCspVerified:true,exactStageBytesVerified:true,whatsappFallbackPreserved:true,publicRoutesVerified:787,canonicalHeadersVerified:7,publicIntakeEnabled:false,customerRecordsCreated:0,trustedIngressVerified:false};
  validateLiveProviderEvidence(probe,{sourceHead:reviewed.head,providerCsp:reviewed.providerCsp,stageManifestSha256:stage.manifestSha256,familyManifestSha256:reviewed.familyManifestSha256,functionRevision:revision,now:Date.now()});
  writeFileSync(evidencePath,JSON.stringify(probe,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(probe));
 }finally{await browser.close();}
}
async function main(){
 assert.equal(process.argv.length,3);const mode=process.argv[2];assert.ok(['--prepare-provider-stage','--verify-artifacts','--verify-live-provider-stage'].includes(mode));
 const head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),reviewed=verifyFullFamilyReview({head});
 const stage=mode==='--prepare-provider-stage'?prepareProviderStage(reviewed):verifyProviderStage(reviewed);
 console.log('Exact full-family and WhatsApp provider-stage artifacts verified: 787 routes; no deployment or activation authority.');
 if(mode==='--verify-live-provider-stage')await verifyLiveProviderStage(reviewed,stage);
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url)await main();
