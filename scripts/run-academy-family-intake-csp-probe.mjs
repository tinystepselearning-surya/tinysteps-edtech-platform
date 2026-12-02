// Explicit owner-run CSP probe at an intercepted Academy-origin local page.
// No public page is published, no contact is collected, no token is printed.
// The real provider and disabled Admissions endpoint are contacted.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {disabledProduction} from './admissions-enquiry-routing-stage.mjs';
import {planFamilyIntakeBrowserPolicy} from '../packages/academy/site/online-enquiry-release-plan.mjs';
const origin='https://academy.tinystepslearning.com',prefix=origin+'/__cf-family-local-csp-probe__/',endpoint='https://admissions.tinystepslearning.com/api/public-enquiry';
const dir=resolve('release-evidence/admissions-multibrand/online-enquiry-browser-candidate');
const json=p=>JSON.parse(readFileSync(p,'utf8'));
async function main(){
 assert.deepEqual(process.argv.slice(2),['--verify-provider-csp']);
 assert.ok(!process.env.CI&&!process.env.GITHUB_ACTIONS&&!process.env.FUNCTIONS_EMULATOR&&!process.env.FIRESTORE_EMULATOR_HOST,'Owner workstation only');
 disabledProduction();
 const manifest=json(join(dir,'manifest.json'));
 assert.equal(manifest.sourceHead,execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim());assert.equal(manifest.mode,'ISOLATED_BROWSER_SDK_CANDIDATE');assert.equal(manifest.productionAuthorized,false);assert.equal(manifest.liveAppCheckVerified,false);
 const {providerCsp}=planFamilyIntakeBrowserPolicy(json('release-evidence/academy-unified-public/firebase.unified-public.json'),json('firebase.admissions-multibrand-public.json'));
 const assets=new Map();for(const f of manifest.files){assert.match(f.path,/^(?:online-enquiry-firebase|sdk-[A-Za-z0-9_-]+)\.mjs$/);assert.ok(!assets.has(f.path));const bytes=readFileSync(join(dir,f.path));assert.equal(createHash('sha256').update(bytes).digest('hex'),f.sha256);assets.set(f.path,bytes);}
 assert.ok(assets.has('online-enquiry-firebase.mjs')&&assets.size>1);
 const {chromium}=await import('playwright');const browser=await chromium.launch({headless:false});
 try{
  const ctx=await browser.newContext({serviceWorkers:'block',acceptDownloads:false});const page=await ctx.newPage();let timer,finish,fail;
  const result=new Promise((ok,no)=>{finish=ok;fail=no;});result.catch(()=>{});
  const allowedExternal=u=>u.href===endpoint||u.protocol==='https:'&&((['www.google.com','www.gstatic.com','recaptcha.google.com'].includes(u.hostname)&&u.pathname.startsWith('/recaptcha/'))||u.hostname==='firebaseappcheck.googleapis.com');
  await ctx.route('**/*',async r=>{
   const req=r.request(),u=new URL(req.url());
   if(u.href.startsWith(prefix)){
    const name=u.pathname.slice(new URL(prefix).pathname.length),headers={'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff','Content-Security-Policy':providerCsp,'Referrer-Policy':'no-referrer'};
    if(req.method()!=='GET'||u.search||u.hash)return r.fulfill({status:404,headers,body:'Not found'});
    if(name==='')return r.fulfill({status:200,headers,contentType:'text/html',body:'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><title>Local CSP verification</title></head><body><h1>Academy App Check verification</h1><p>Local-only test. No personal details are collected.</p><button id="verify">Verify secure provider</button><p id="status" role="status"></p><script type="module" src="probe.mjs"></script></body></html>'});
    if(name==='probe.mjs')return r.fulfill({status:200,headers,contentType:'text/javascript',body:`import {createConfiguredEnquiryTokenProvider} from './online-enquiry-firebase.mjs';const btn=document.getElementById('verify');let blocked=0;document.addEventListener('securitypolicyviolation',e=>{if(e.disposition==='enforce')blocked++;});btn.addEventListener('click',async e=>{if(!e.isTrusted)return;btn.disabled=true;try{const token=await createConfiguredEnquiryTokenProvider()();const response=await fetch('${endpoint}',{method:'POST',headers:{'Content-Type':'application/json','X-Firebase-AppCheck':token},body:'{}',credentials:'omit',cache:'no-store',redirect:'error'});const body=await response.json();await window.completeProbe({tokenAcquired:typeof token==='string'&&!!token,status:response.status,error:body.error,noStore:/no-store/i.test(response.headers.get('cache-control')??''),blocked});document.getElementById('status').textContent='Probe completed.';}catch{await window.failProbe();document.getElementById('status').textContent='Probe failed.';}},{once:true});`});
    if(assets.has(name))return r.fulfill({status:200,headers,contentType:'text/javascript',body:assets.get(name)});
    return r.fulfill({status:404,headers,body:'Not found'});
   }
   if(allowedExternal(u))return r.continue();
   return r.abort();
  });
  await page.exposeBinding('completeProbe',({frame},evidence)=>{if(frame===page.mainFrame()&&frame.url()===prefix)finish(evidence);});
  await page.exposeBinding('failProbe',({frame})=>{if(frame===page.mainFrame()&&frame.url()===prefix)fail(Error('Provider or disabled API probe failed'));});
  await page.goto(prefix,{waitUntil:'domcontentloaded'});console.log('In the local browser click Verify secure provider. No contact data or token is printed.');
  timer=setTimeout(()=>fail(Error('Probe not completed')),180000);
  let evidence;try{evidence=await result;}finally{clearTimeout(timer);}
  assert.deepEqual(evidence,{tokenAcquired:true,status:503,error:'INTAKE_UNAVAILABLE',noStore:true,blocked:0});disabledProduction();
  const report={mode:'OWNER_LOCAL_PROVIDER_CSP_PROBE',sourceHead:manifest.sourceHead,verifiedAt:new Date().toISOString(),providerCspSha256:createHash('sha256').update(providerCsp).digest('hex'),realLimitedUseTokenAcquired:true,browserCorsVerified:true,localEnforcedCspVerified:true,liveHostingCspVerified:false,publicIntakeEnabled:false,customerRecordsCreated:0,trustedIngressVerified:false};
  writeFileSync(resolve('release-evidence/academy-family-intake-release-review/local-provider-csp.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(report));
 }finally{await browser.close();}
}
try{await main();}catch{console.error('CSP probe stopped: check exact build, disabled function, provider and enforced CSP. No production activation.');process.exitCode=1;}
