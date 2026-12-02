// Isolated real Firestore emulator + browser review. Never serve production contacts.
import assert from 'node:assert/strict';
import {createServer,request as httpRequest} from 'node:http';
import {readFileSync,writeFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {coachingRoutes} from '../packages/academy/site/online-coaching-routes.mjs';
import {renderCoachingEnquiryReview} from '../packages/academy/site/online-enquiry-form.mjs';
import {academyOrigin,createEnquiryService,noticeVersion} from '../infrastructure/admissions/public-enquiry/functions/contract.mjs';
import {createFirestoreEnquiryStore,collection,rateCollection} from '../infrastructure/admissions/public-enquiry/functions/firestore-store.mjs';
import {createEnquiryHandler} from '../infrastructure/admissions/public-enquiry/functions/handler.mjs';
import {createDiagnosticStore} from '../infrastructure/admissions/public-enquiry/functions/production-diagnostic.mjs';
import {summarizeOnlineEnquiryReview} from './admissions-enquiry-roadmap-review.mjs';
import {campusReviewPaths,renderCampusEnquiryFormReview,campusReviewEnvelope,bindCampusEnquiryReview} from './admissions-campus-enquiry-form-review.mjs';
import {createSyntheticIntakeQueue} from './admissions-public-intake-review.mjs';
const project='demo-tiny-steps-admissions';
assert.equal(process.env.GCLOUD_PROJECT,project);assert.equal(process.env.FIRESTORE_EMULATOR_HOST,'127.0.0.1:8080');assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST,'127.0.0.1:9099');
for(const k of ['GOOGLE_APPLICATION_CREDENTIALS','FIREBASE_TOKEN'])assert.ok(!process.env[k]);
for(const k of ['GOOGLE_CLOUD_PROJECT','GCP_PROJECT'])assert.ok(!process.env[k]||process.env[k]===project);
const admin=resolve(process.argv[2]??'.');
const {openStaffEmulator,assertEmulatorEnvironment}=await import(pathToFileURL(resolve(admin,'infrastructure/admissions/emulator/staff-service.mjs')).href);
assertEmulatorEnvironment();
const env=openStaffEmulator();assert.equal(env.db.projectId,project);
const root=new URL('../',import.meta.url);
const {chromium}=await import('playwright');
const token='synthetic-app-check-adapter-only',client={verified:true,appId:'synthetic-review-app',rateSubject:'fixture-browser'};
const rateSecret=randomUUID()+randomUUID(),store=createFirestoreEnquiryStore(env.db);
const submit=createEnquiryService({enabled:true,store,retentionDays:30,rateSecret});
const verifyClient=async t=>t===token?client:null;
const handler=createEnquiryHandler({enabled:true,submit,verifyClient});
const css=readFileSync(new URL('packages/design-system/academy-programme-navigation.css',root),'utf8');
const modules=new Map([['/online-enquiry-form.mjs',readFileSync(new URL('packages/academy/site/online-enquiry-form.mjs',root),'utf8')],['/online-coaching-routes.mjs',readFileSync(new URL('packages/academy/site/online-coaching-routes.mjs',root),'utf8')]]);
const r=coachingRoutes.find(x=>x.id==='tg-eapcet');
const requests=[],faults=[];
const reviews=new Map(coachingRoutes.map(x=>[x.path,renderCoachingEnquiryReview(x)]));
const pageHtml=reviews.get(r.path);
const clientModule=()=>`import {bindOnlineEnquiryForm,createOnlineEnquiryTransport} from '/online-enquiry-form.mjs';
const transport=createOnlineEnquiryTransport({endpoint:'https://admissions.tinystepslearning.com/api/public-enquiry',getAppCheckToken:async()=>'synthetic-app-check-adapter-only',fetcher:async(url,options)=>fetch('${apiOrigin}/api/public-enquiry',options)});
bindOnlineEnquiryForm(document.getElementById('cf-enquiry-form'),{submit:transport});`;
let browser,server,apiServer,denyProxy,origin,apiOrigin,loseFirstResponse=true;
const outside=[],proxyDenied=[];
const campusQueue=createSyntheticIntakeQueue({scope:{organisationId:randomUUID(),channel:'physical'},call:async()=>{throw Error('No operator in browser fixture');}});
const campusTicket=campusQueue.issueFixtureTicket({familyReference:randomUUID(),prospectReference:randomUUID()});
const campusRequests=[];let campusLost=true;
const apiPath='/api/public-enquiry',preflights=[],disabledHandler=createEnquiryHandler();
const reply=(res,status,body,type='text/plain; charset=utf-8')=>{res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; connect-src "+apiOrigin+"; form-action 'none'; base-uri 'none'; frame-ancestors 'none'"});res.end(body);};
try{
 server=createServer(async(req,res)=>{
  try{
   if(req.socket.remoteAddress!=='127.0.0.1'||req.headers.host!==new URL(origin).host)return reply(res,403,'Denied');
   if(req.method==='GET'){
    if(req.url==='/')return reply(res,200,pageHtml,'text/html; charset=utf-8');
    if(reviews.has(req.url))return reply(res,200,reviews.get(req.url),'text/html; charset=utf-8');
    if(campusReviewPaths.includes(req.url))return reply(res,200,'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><link rel="stylesheet" href="/review.css"><script type="module" src="/campus-review.mjs"></script></head><body>'+renderCampusEnquiryFormReview(req.url)+'</body></html>','text/html; charset=utf-8');
    if(req.url==='/campus-review.mjs')return reply(res,200,bindCampusEnquiryReview.toString()+"; bindCampusEnquiryReview(document.getElementById('campus-enquiry-review'),{submit:async data=>{const r=await fetch('"+apiOrigin+"/fixture-campus-review',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),credentials:'omit',cache:'no-store',redirect:'error'});if(!r.ok)throw Error('No receipt');return r.json();}});",'text/javascript');
    if(req.url==='/review.css')return reply(res,200,css,'text/css');
    if(req.url==='/review.mjs')return reply(res,200,clientModule(),'text/javascript');
    if(modules.has(req.url))return reply(res,200,modules.get(req.url),'text/javascript');
    return reply(res,404,'Not found');
   }
   return reply(res,405,'Denied');
  }catch{faults.push('fixture-server-error');if(!res.headersSent)reply(res,500,'Review unavailable');else res.end();}
 });
 // Independent loopback API origin: browser enforces real CORS and CSP. Only the
 // synthetic fixture translates its known local Academy origin to the production allowlist.
 apiServer=createServer(async(req,res)=>{
  try{
   if(req.socket.remoteAddress!=='127.0.0.1'||req.headers.host!==new URL(apiOrigin).host||![apiPath,'/fixture-campus-review'].includes(req.url))return reply(res,404,'Denied');
   if(req.url==='/fixture-campus-review'){
    if(req.headers.origin!==origin)return reply(res,403,'Denied');
    const cors={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Cache-Control':'no-store','Content-Type':'application/json'};
    if(req.method==='OPTIONS'){res.writeHead(204,cors);return res.end();}
    if(req.method!=='POST')return reply(res,405,'Denied');
    const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>4096)return reply(res,413,'Too large');chunks.push(chunk);}
    try{const data=JSON.parse(Buffer.concat(chunks).toString()),receipt=campusQueue.submit(campusReviewEnvelope(data,campusTicket));campusRequests.push({id:data.requestId,receipt:receipt.reviewReference});if(campusLost){campusLost=false;res.writeHead(503,cors);return res.end('{}');}res.writeHead(201,cors);return res.end(JSON.stringify(receipt));}catch{res.writeHead(400,cors);return res.end('{}');}
   }
   const local=req.headers.origin===origin;
   const headers={...req.headers,origin:local?academyOrigin:'https://invalid.example'};
   const result={status:0,headers:{}};
   const adapter={set:(k,v)=>{result.headers[k]=v;return adapter;},status:s=>{result.status=s;return adapter;},json:v=>{result.body=v;return res;},end:()=>adapter};
   const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>4096)return reply(res,413,'Too large');chunks.push(chunk);}
   const body=Buffer.concat(chunks);
   // A body-free disabled probe cannot collect data, even with the synthetic token.
   const disabled=req.method==='POST'&&body.toString()==='{}';
   if(req.method==='OPTIONS')preflights.push({local,method:req.headers['access-control-request-method'],headers:String(req.headers['access-control-request-headers']??'').toLowerCase().split(',').map(x=>x.trim()).sort()});
   if(req.method==='POST'&&local&&!disabled)requests.push(JSON.parse(body.toString()).requestId);
   await (disabled?disabledHandler:handler)({method:req.method,rawBody:body,get:k=>headers[k.toLowerCase()],ip:'fixture-loopback'},adapter);
   if(result.headers['Access-Control-Allow-Origin']===academyOrigin)result.headers['Access-Control-Allow-Origin']=origin;
   result.headers['Content-Type']='application/json';
   if(result.status===201&&loseFirstResponse){loseFirstResponse=false;res.writeHead(503,result.headers);return res.end(JSON.stringify({error:'SIMULATED_LOST_RECEIPT'}));}
   res.writeHead(result.status,result.headers);return res.end(result.body===undefined?'':JSON.stringify(result.body));
  }catch{faults.push('fixture-api-error');if(!res.headersSent)reply(res,500,'Review unavailable');else res.end();}
 });
 await new Promise((ok,fail)=>{apiServer.once('error',fail);apiServer.listen(0,'127.0.0.1',ok);});apiOrigin='http://127.0.0.1:'+apiServer.address().port;
 await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok);});origin='http://127.0.0.1:'+server.address().port;
 // Native Chromium CORS without Playwright route interception. Explicitly proxy
 // only the two ephemeral HTTP fixture origins; never rely on loopback bypass.
 denyProxy=createServer((req,res)=>{
  const reject=()=>{proxyDenied.push('http');res.writeHead(403);res.end();};
  let target;try{target=new URL(req.url);}catch{return reject();}
  if(![origin,apiOrigin].includes(target.origin)||target.protocol!=='http:'||target.hostname!=='127.0.0.1'||target.username||target.password||target.hash||!['GET','POST','OPTIONS'].includes(req.method))return reject();
  const headers={...req.headers,host:target.host};
  for(const k of ['proxy-authorization','proxy-connection','connection','upgrade','cookie','authorization'])delete headers[k];
  const upstream=httpRequest({hostname:'127.0.0.1',port:Number(target.port),path:target.pathname+target.search,method:req.method,headers},response=>{
   const responseHeaders={...response.headers};delete responseHeaders.connection;delete responseHeaders['transfer-encoding'];
   res.writeHead(response.statusCode,responseHeaders);response.pipe(res);
  });
  upstream.on('error',()=>{faults.push('fixture-proxy-error');if(!res.headersSent)res.writeHead(502);res.end();});
  upstream.setTimeout(10000,()=>upstream.destroy());
  req.on('aborted',()=>upstream.destroy());
  req.pipe(upstream);
 });
 denyProxy.on('connect',(req,socket)=>{proxyDenied.push('connect');socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');});
 await new Promise((ok,fail)=>{denyProxy.once('error',fail);denyProxy.listen(0,'127.0.0.1',ok);});
 browser=await chromium.launch({headless:true,proxy:{server:'http://127.0.0.1:'+denyProxy.address().port},args:['--disable-background-networking','--disable-quic']});
 const ctx=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});const page=await ctx.newPage();
 ctx.on('request',req=>{const u=new URL(req.url());if(![origin,apiOrigin].includes(u.origin))outside.push('unexpected-page-origin');});
 page.on('pageerror',()=>faults.push('browser-error'));
 // Review each full commercial page and embedded form at both sizes before the real persistence journey.
 const checked=[];
 for(const guide of coachingRoutes){
  const response=await page.goto(origin+guide.path);assert.equal(response.status(),200);
  assert.match(response.headers()['x-robots-tag'],/noindex/);
  assert.equal(await page.locator('meta[name=robots]').getAttribute('content'),'noindex,nofollow');
  await page.waitForFunction(()=>!document.querySelector('button[type=submit]').disabled);
  assert.equal(await page.locator('h1').textContent(),guide.title);
  assert.equal(await page.locator('form').count(),1);
  assert.equal(await page.locator('form').getAttribute('data-programme'),guide.id);
  assert.equal(await page.locator('form').getAttribute('data-landing-path'),guide.path);
  assert.equal(await page.locator('select[name=stream]').count(),guide.id.endsWith('eapcet')?1:0);
  assert.equal(await page.getByRole('link',{name:'Chat on WhatsApp',exact:true}).count(),1);
  for(const width of [390,1440]){await page.setViewportSize({width,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),guide.path+' overflow '+width);checked.push([guide.path,width]);}
 }
 assert.equal(checked.length,14);assert.equal(requests.length,0,'Page views must not create enquiries');
 // Verify actual browser preflight and disabled API before any synthetic contact is sent.
 const disabledResult=await page.evaluate(async api=>{
  const response=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json','X-Firebase-AppCheck':'synthetic-app-check-adapter-only'},body:'{}',credentials:'omit',redirect:'error',cache:'no-store'});
  return {status:response.status,body:await response.json(),cache:response.headers.get('Cache-Control')};
 },apiOrigin+apiPath);
 assert.deepEqual(disabledResult,{status:503,body:{error:'INTAKE_UNAVAILABLE'},cache:'no-store'});
 assert.ok(preflights.some(p=>p.local&&p.method==='POST'&&p.headers.includes('content-type')&&p.headers.includes('x-firebase-appcheck')),'Native browser preflight missing');assert.equal(requests.length,0);
 const denied=await fetch(apiOrigin+apiPath,{method:'OPTIONS',headers:{Origin:'https://invalid.example','Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'content-type,x-firebase-appcheck'}});
 assert.equal(denied.status,403);assert.equal(denied.headers.get('access-control-allow-origin'),null);
 const wrongPath=await fetch(apiOrigin+apiPath+'/');assert.equal(wrongPath.status,404);
 // Real browser CSP must deny a connection even to the page's own origin.
 const deniedConnection=await page.evaluate(async()=>{
  const violation=new Promise(resolve=>{document.addEventListener('securitypolicyviolation',event=>{if(event.effectiveDirective==='connect-src')resolve(true);},{once:true});setTimeout(()=>resolve(false),2000);});
  let blocked=false;try{await fetch('/not-an-api');}catch{blocked=true;}
  return blocked&&await violation;
 });
 assert.equal(deniedConnection,true,'CSP failed to block unapproved connection');
 await page.setViewportSize({width:390,height:844});await page.goto(origin);const button=page.getByRole('button',{name:'Submit enquiry',exact:true});await button.waitFor();
 await page.waitForFunction(()=>!document.querySelector('button[type=submit]').disabled);
 assert.equal(await page.locator('form').count(),1);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await page.getByLabel('Parent, guardian or adult learner name').fill('Synthetic Review');
 await page.getByLabel('Mobile / WhatsApp number').fill('9999999999');
 await page.getByLabel('Current class or level').selectOption('class-12');
 await page.getByLabel('Preferred stream').selectOption('bipc');
 await page.getByLabel('Preparation preference').selectOption('revision-practice');
 await button.click();assert.equal(requests.length,0,'Consent bypass');
 await page.getByLabel('I am a parent, guardian or adult learner.').check();
 await page.getByLabel('I agree to be contacted about this enquiry.').check();
 await button.click();await page.getByRole('status').getByText('Enquiry not confirmed.',{exact:false}).waitFor();
 assert.equal(requests.length,1);const firstId=requests[0],ref=env.db.collection(collection).doc(firstId);
 const first=(await ref.get()).data();assert.ok(first);assert.equal(first.programme,'tg-eapcet');assert.equal(first.stream,'bipc');assert.equal(first.preparationNeed,'revision-practice');assert.equal(first.mobile,'+919999999999');assert.equal(first.consent.marketingAuthorized,false);
 const counterBefore=(await env.db.collection(rateCollection).get()).docs.map(d=>[d.id,d.data().count]).sort();
 await button.click();await page.getByText('Enquiry received. Reference: '+first.receipt,{exact:true}).waitFor();
 assert.deepEqual(requests,[firstId,firstId]);assert.equal((await ref.get()).data().receipt,first.receipt);
 assert.deepEqual((await env.db.collection(rateCollection).get()).docs.map(d=>[d.id,d.data().count]).sort(),counterBefore);
 assert.ok(await button.isDisabled());assert.equal(await page.getByLabel('Parent, guardian or adult learner name').inputValue(),'');
 assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);
 await page.setViewportSize({width:1440,height:900});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 // Isolated Sri Raama form acceptance, all active campus and programme routes.
 let campusLayouts=0;
 for(const path of campusReviewPaths){const response=await page.goto(origin+path);assert.equal(response.status(),200);assert.match(response.headers()['x-robots-tag'],/noindex/);await page.waitForFunction(()=>!document.querySelector('button[type=submit]').disabled);for(const width of [390,1440]){await page.setViewportSize({width,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),path+' overflow');campusLayouts++;}}
 assert.equal(campusRequests.length,0);
 await page.goto(origin+'/sri-raama/apply/');await page.waitForFunction(()=>!document.querySelector('button[type=submit]').disabled);
 await page.getByLabel('Preferred programme').selectOption('jee');await page.getByLabel('Preferred campus').selectOption('undecided');
 const campusButton=page.getByRole('button',{name:'Submit review enquiry',exact:true});
 await campusButton.click();assert.equal(campusRequests.length,0);
 await page.getByLabel('I am a parent, guardian or adult applicant.').check();await page.getByLabel('I agree to be contacted about this enquiry.').check();
 await campusButton.click();await page.getByRole('status').getByText('Review not confirmed.',{exact:false}).waitFor();assert.equal(campusRequests.length,1);
 await campusButton.click();await page.getByRole('status').getByText('Fictional enquiry received. Reference: '+campusRequests[0].receipt,{exact:true}).waitFor();
 assert.deepEqual(campusRequests,[campusRequests[0],campusRequests[0]]);assert.ok(await campusButton.isDisabled());assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);
 assert.deepEqual(outside,[]);assert.deepEqual(faults,[]);await ctx.close();
 const x={version:1,requestId:randomUUID(),landingPath:'/online-coaching/neet-ug/',programme:'neet-ug',adultName:'Synthetic Review',mobile:'9999999999',level:'class-12',stream:null,preparationNeed:'revision-practice',adultAttested:true,callbackRequested:true,noticeVersion};
 await assert.rejects(()=>submit(x,{...client,verified:false}),/VERIFICATION_REQUIRED/);
 assert.equal((await env.db.collection(collection).doc(x.requestId).get()).exists,false);
 // Force reverse acceptance order on real Firestore, then exercise simultaneous retries.
 const start=Date.now();let release,arrived;const gate=new Promise(ok=>{release=ok;}),waiting=new Promise(ok=>{arrived=ok;});
 const early=createEnquiryService({enabled:true,store:{async accept(args){arrived();await gate;return store.accept(args);}},retentionDays:30,rateSecret,now:()=>start});
 const late=createEnquiryService({enabled:true,store,retentionDays:30,rateSecret,now:()=>start+1});
 const earlier=early(x,client);await waiting;const a=await late(x,client);release();assert.deepEqual(await earlier,a);
 const retries=await Promise.all([submit(x,client),submit(x,client)]);assert.deepEqual(retries,[a,a]);
 assert.equal((await env.db.collection(collection).doc(x.requestId).get()).data().receipt,a.receipt);
 await assert.rejects(()=>submit({...x,programme:'jee-main',landingPath:'/online-coaching/jee-main/'},client),/REQUEST_CONFLICT/);
 const concurrent=await Promise.allSettled(Array.from({length:4},()=>submit({...x,requestId:randomUUID()},client)));
 assert.equal(concurrent.filter(y=>y.status==='fulfilled').length,2);assert.equal(concurrent.filter(y=>y.status==='rejected'&&y.reason.code==='TRY_LATER').length,2);
 const stored=await env.db.collection(collection).get();assert.equal(stored.size,4);
 const summary=summarizeOnlineEnquiryReview(stored.docs.map(d=>d.data()),{now:Date.now()});
 assert.equal(summary.received,4);assert.equal(summary.excluded,0);assert.equal(summary.conversionRate,null);
 assert.ok(!JSON.stringify(summary).includes(first.mobile));assert.ok(!JSON.stringify(summary).includes(firstId));
 const expiredSubmit=createEnquiryService({enabled:true,store,retentionDays:30,rateSecret,now:()=>first.expiresAt.toMillis()});
 await assert.rejects(()=>expiredSubmit({version:1,requestId:firstId,landingPath:first.landingPath,programme:first.programme,adultName:first.adultName,mobile:first.mobile,level:first.level,stream:first.stream,preparationNeed:first.preparationNeed,adultAttested:true,callbackRequested:true,noticeVersion},client),e=>e.code==='REQUEST_EXPIRED'&&e.status===410);
 assert.equal((await ref.get()).data().receipt,first.receipt);
 assert.equal((await env.db.collection(collection).get()).size,4);
 const counters=await env.db.collection(rateCollection).get();assert.equal(counters.size,2);assert.ok(counters.docs.every(d=>d.data().count===4&&d.data().expiresAt.toMillis()>0));
 const unauth=await fetch('http://127.0.0.1:8080/v1/projects/'+project+'/databases/(default)/documents/'+collection+'/'+firstId);
 assert.equal(unauth.status,403,'Unauthenticated Firestore read was not denied');
 const unauthWrite=await fetch('http://127.0.0.1:8080/v1/projects/'+project+'/databases/(default)/documents/'+collection+'?documentId='+randomUUID(),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields:{state:{stringValue:'fixture'}}})});
 assert.equal(unauthWrite.status,403,'Unauthenticated Firestore write was not denied');
 const diagnosticId=randomUUID(),probe=createDiagnosticStore(env.db,{id:()=>diagnosticId});
 assert.deepEqual(await probe(),{created:true,read:true,updated:true,ttlHours:1});
 const diagnostic=(await env.db.collection(rateCollection).doc('diagnostic-'+diagnosticId).get()).data();
 assert.equal(diagnostic.kind,'synthetic-iam-diagnostic');assert.equal(diagnostic.count,1);assert.ok(diagnostic.expiresAt.toMillis()>Date.now());
 assert.equal((await env.db.collection(collection).get()).size,4,'Diagnostic must not create customer enquiries');
 await assert.rejects(()=>probe(),/Diagnostic collision/);
 const report={campusFormReviewLayouts:campusLayouts,campusFormReviewRetryVerified:true,campusFormReviewConsentVerified:true,nativePreflightVerified:true,reverseCommitReplayVerified:true,expiredFirestoreReplayDenied:true,realFirestoreReviewAggregationVerified:true,crossOriginBrowserCorsVerified:true,apiOnlyBrowserCspVerified:true,disabledApiDenied:true,unapprovedOriginDenied:true,privateDiagnosticTransactionVerified:true,mode:'EMULATOR_ONLY',project,actualFirestoreTransactions:true,browserWidths:[390,1440],fullProgrammeFormLayouts:checked.length,consentRequired:true,realReceiptAfterCommit:true,lostResponseRetry:true,concurrentExactReplay:true,conflictingReplayDenied:true,atomicRateLimit:true,unverifiedClientDenied:true,unauthenticatedReadDenied:true,unauthenticatedWriteDenied:true,appCheckMode:'SYNTHETIC_ADAPTER_ONLY',recordsVerified:4,publicIntakeEnabled:false,productionAuthorized:false};
 writeFileSync(new URL('release-evidence/admissions-multibrand/online-enquiry-emulator.json',root),JSON.stringify(report,null,2)+'\n');
 console.log('Online enquiry review: real Firestore emulator transactions and browser receipt, retry, concurrency, rate and access-denial checks passed.');
}finally{
 campusQueue.clear();
 if(browser)await browser.close();
 if(server)await new Promise(ok=>server.close(ok));
 if(apiServer)await new Promise(ok=>apiServer.close(ok));
 if(denyProxy)await new Promise(ok=>denyProxy.close(ok));
 // Only synthetic demo-project collections are affected.
 for(const name of [collection,rateCollection]){const rows=await env.db.collection(name).get();if(rows.size){const batch=env.db.batch();for(const d of rows.docs)batch.delete(d.ref);await batch.commit();}}
 await env.close();
}
