// Isolated real Firestore emulator + browser review. Never serve production contacts.
import assert from 'node:assert/strict';
import {createServer,request as httpRequest} from 'node:http';
import {readFileSync,writeFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {coachingRoutes} from '../packages/academy/site/online-coaching-routes.mjs';
import {renderCoachingEnquiryReview,renderOnlineEnquiryCta} from '../packages/academy/site/online-enquiry-form.mjs';
import {academyOrigin,createEnquiryService,noticeVersion,simplifiedNoticeVersion,familyNoticeVersion,campusNoticeVersion} from '../infrastructure/admissions/public-enquiry/functions/contract.mjs';
import {createFirestoreEnquiryStore,collection,rateCollection} from '../infrastructure/admissions/public-enquiry/functions/firestore-store.mjs';
import {createEnquiryHandler} from '../infrastructure/admissions/public-enquiry/functions/handler.mjs';
import {createDiagnosticStore} from '../infrastructure/admissions/public-enquiry/functions/production-diagnostic.mjs';
import {renderCanonicalEnquiry} from '../packages/academy/site/canonical-enquiry-experience.mjs';
import {summarizeOnlineEnquiryReview} from './admissions-enquiry-roadmap-review.mjs';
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
// Exercise the real form adapter with the consolidated landing path as well as historical review pages.
const pageHtml=path=>'<html lang="en" data-academy-shell="true"><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/review.css"><script src="/academy-shell-router.js"></script></head><body><button type="button" data-academy-enquiry-open>Enquire now</button>'+renderCanonicalEnquiry(path,{familyIntakeCandidate:true}).dialog+'</body></html>';
const shellRouter=readFileSync(new URL('scripts/academy-shell-router.js',root),'utf8');
const clientModule=()=>`import {bindOnlineEnquiryForm,createOnlineEnquiryTransport} from '/online-enquiry-form.mjs';
const transport=createOnlineEnquiryTransport({endpoint:'https://admissions.tinystepslearning.com/api/public-enquiry',getAppCheckToken:async()=>'synthetic-app-check-adapter-only',fetcher:async(url,options)=>fetch('${apiOrigin}/api/public-enquiry',options)});
bindOnlineEnquiryForm(document.getElementById('cf-enquiry-form'),{submit:transport});`;
const candidateModule=()=>clientModule().replace("bindOnlineEnquiryForm(document.getElementById('cf-enquiry-form'),{submit:transport});","export function bindConfiguredEnquiryForm(form){return bindOnlineEnquiryForm(form,{submit:window.__syntheticRaceSubmit??transport});}");
let browser,server,apiServer,denyProxy,origin,apiOrigin,loseFirstResponse=true;
const outside=[],proxyDenied=[];
const apiPath='/api/public-enquiry',preflights=[],disabledHandler=createEnquiryHandler();
const reply=(res,status,body,type='text/plain; charset=utf-8')=>{res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; connect-src "+apiOrigin+"; form-action 'none'; base-uri 'none'; frame-ancestors 'none'"});res.end(body);};
try{
 server=createServer(async(req,res)=>{
  try{
   if(req.socket.remoteAddress!=='127.0.0.1'||req.headers.host!==new URL(origin).host)return reply(res,403,'Denied');
   if(req.method==='GET'){
    if(req.url==='/'||req.url===r.entry)return reply(res,200,pageHtml(req.url),'text/html; charset=utf-8');
    if(req.url==='/academy-shell-router.js')return reply(res,200,shellRouter,'text/javascript');
    if(req.url==='/academy-enquiry/online-enquiry-firebase.mjs')return reply(res,200,candidateModule(),'text/javascript');
    if(reviews.has(req.url))return reply(res,200,reviews.get(req.url),'text/html; charset=utf-8');
    if(req.url==='/cta-preview/')return reply(res,200,'<!doctype html><html lang="en" data-academy-shell="true"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/review.css"></head><body>'+renderOnlineEnquiryCta()+'</body></html>','text/html; charset=utf-8');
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
   if(req.socket.remoteAddress!=='127.0.0.1'||req.headers.host!==new URL(apiOrigin).host)return reply(res,404,'Denied');
   const local=req.headers.origin===origin;
   const headers={...req.headers,origin:local?academyOrigin:'https://invalid.example'};
   const result={status:0,headers:{}};
   const adapter={set:(k,v)=>{result.headers[k]=v;return adapter;},status:s=>{result.status=s;return adapter;},json:v=>{result.body=v;return res;},end:()=>adapter};
   const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>4096)return reply(res,413,'Too large');chunks.push(chunk);}
   const body=Buffer.concat(chunks);
   // A body-free disabled probe cannot collect data, even with the synthetic token.
   const disabled=req.method==='POST'&&body.toString()==='{}';
   if(req.method==='OPTIONS')preflights.push({local,method:req.headers['access-control-request-method'],headers:String(req.headers['access-control-request-headers']??'').toLowerCase().split(',').map(x=>x.trim()).sort()});
   if(req.method==='POST'&&local&&!disabled&&req.url===apiPath)requests.push(JSON.parse(body.toString()).requestId);
   await (disabled?disabledHandler:handler)({method:req.method,originalUrl:req.url,rawBody:body,get:k=>headers[k.toLowerCase()],ip:'fixture-loopback'},adapter);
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
 const cta=await page.goto(origin+'/cta-preview/');assert.equal(cta.status(),200);assert.equal(await page.locator('form').count(),0);assert.equal(await page.locator('#online-enquiry-preview').isVisible(),false);await page.getByRole('button',{name:'Enquire now',exact:true}).click();assert.equal(await page.locator('#online-enquiry-preview').isVisible(),true);assert.equal(await page.locator('.cf-class-choices').isVisible(),false);
 for(const id of ['jee-main','jee-advanced','neet-ug','tg-eapcet','ap-eapcet','school-stem']){await page.locator('label.cf-choice-button').filter({has:page.locator('input[value='+id+']')}).click();assert.equal(await page.locator('input[name=programme]:checked').inputValue(),id);assert.equal(await page.locator('.cf-class-choices').isVisible(),true);}
 for(const id of ['completed-class-12','class-11','class-12','class-8-10','class-6-7']){await page.locator('label.cf-choice-button').filter({has:page.locator('input[value='+id+']')}).click();assert.equal(await page.locator('input[name=level]:checked').inputValue(),id);}
 for(const width of [390,1440]){await page.setViewportSize({width,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'CTA overflow '+width);}
 assert.equal(await page.locator('input[name=adultName]').isDisabled(),true);assert.equal(await page.locator('input[name=mobile]').isDisabled(),true);assert.equal(await page.locator('button[type=submit]').isDisabled(),true);assert.equal(requests.length,0);
 for(const guide of coachingRoutes.filter(x=>x.id!=='bitsat-preparation')){
  const response=await page.goto(origin+guide.path);assert.equal(response.status(),200);
  assert.match(response.headers()['x-robots-tag'],/noindex/);
  assert.equal(await page.locator('meta[name=robots]').getAttribute('content'),'noindex,nofollow');
  await page.waitForFunction(()=>!document.querySelector('button[type=submit]').disabled);
  assert.equal(await page.locator('h1').textContent(),guide.title);
  assert.equal(await page.locator('form').count(),1);
  assert.equal(await page.locator('form').getAttribute('data-programme'),guide.id);
  assert.equal(await page.locator('form').getAttribute('data-landing-path'),guide.path);
  assert.equal(await page.locator('input[name=programme]').count(),6);assert.equal(await page.locator('input[name=level]').count(),5);assert.equal(await page.locator('select').count(),0);assert.equal(await page.locator('input[type=checkbox]').count(),1);
  assert.equal(await page.getByRole('link',{name:'Chat on WhatsApp',exact:true}).count(),1);
  for(const width of [390,1440]){await page.setViewportSize({width,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),guide.path+' overflow '+width);checked.push([guide.path,width]);}
 }
 assert.equal(checked.length,12);assert.equal(requests.length,0,'Page views must not create enquiries');
 // Verify actual browser preflight and disabled API before any synthetic contact is sent.
 const disabledResult=await page.evaluate(async api=>{
  const response=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json','X-Firebase-AppCheck':'synthetic-app-check-adapter-only'},body:'{}',credentials:'omit',redirect:'error',cache:'no-store'});
  return {status:response.status,body:await response.json(),cache:response.headers.get('Cache-Control')};
 },apiOrigin+apiPath);
 assert.deepEqual(disabledResult,{status:503,body:{error:'INTAKE_UNAVAILABLE'},cache:'no-store'});
 assert.ok(preflights.some(p=>p.local&&p.method==='POST'&&p.headers.includes('content-type')&&p.headers.includes('x-firebase-appcheck')),'Native browser preflight missing');assert.equal(requests.length,0);
 const denied=await fetch(apiOrigin+apiPath,{method:'OPTIONS',headers:{Origin:'https://invalid.example','Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'content-type,x-firebase-appcheck'}});
 assert.equal(denied.status,403);assert.equal(denied.headers.get('access-control-allow-origin'),null);
 for(const suffix of ['/','-other','?x=1']){const wrongPath=await fetch(apiOrigin+apiPath+suffix,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:'{}'});assert.equal(wrongPath.status,404);assert.deepEqual(await wrongPath.json(),{error:'PATH_DENIED'});assert.equal(wrongPath.headers.get('access-control-allow-origin'),null);}
 assert.equal(requests.length,0);
 // Real browser CSP must deny a connection even to the page's own origin.
 const deniedConnection=await page.evaluate(async()=>{
  const violation=new Promise(resolve=>{document.addEventListener('securitypolicyviolation',event=>{if(event.effectiveDirective==='connect-src')resolve(true);},{once:true});setTimeout(()=>resolve(false),2000);});
  let blocked=false;try{await fetch('/not-an-api');}catch{blocked=true;}
  return blocked&&await violation;
 });
 assert.equal(deniedConnection,true,'CSP failed to block unapproved connection');
 await page.setViewportSize({width:390,height:844});await page.goto(origin);await page.getByRole('button',{name:'Enquire now',exact:true}).click();assert.equal(await page.locator('[data-enquiry-step=mode]').isVisible(),true);await page.locator('[data-enquiry-online]').click();await page.waitForFunction(()=>!document.querySelector('button[type=submit]').disabled);assert.equal(await page.locator('input[name=programme]:checked').count(),0);await page.getByRole('button',{name:'Close enquiry'}).click();assert.equal(await page.locator('#academy-enquiry-dialog').isVisible(),false);assert.equal(requests.length,0);
 await page.goto(origin+r.entry);await page.getByRole('button',{name:'Enquire now',exact:true}).click();const button=page.getByRole('button',{name:'Submit enquiry',exact:true});await button.waitFor();
 await page.waitForFunction(()=>!document.querySelector('button[type=submit]').disabled);
 assert.equal(await page.locator('input[name=programme]:checked').inputValue(),r.id);
 assert.equal(await page.locator('form').getAttribute('data-landing-path'),r.entry);
 assert.equal(await page.locator('form').count(),1);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 assert.equal(await page.locator('input[name=adultName]').getAttribute('autocomplete'),'section-parent name');assert.equal(await page.locator('input[name=studentName]').getAttribute('autocomplete'),'section-student name');assert.equal(await page.locator('input[name=mobile]').getAttribute('autocomplete'),'section-parent tel');assert.ok(await page.locator('input[name=studentName]').isEditable());assert.equal(await page.locator('[data-enquiry-whatsapp-after]').count(),0);assert.equal(await page.locator('[data-enquiry-whatsapp-slot]').isVisible(),false);assert.equal(await page.locator('input[name=mobile]').getAttribute('inputmode'),'tel');assert.ok(await page.locator('input[name=adultName]').isEditable());assert.ok(await page.locator('input[name=mobile]').isEditable());assert.equal(await page.locator('label.cf-choice-button:visible').count(),11);assert.equal(await page.locator('[data-enquiry-next]').count(),0);
 for(const width of [320,390,1440]){await page.setViewportSize({width,height:844});assert.ok(await page.locator('.academy-enquiry-heading').evaluate(header=>{const a=header.querySelector('.academy-enquiry-brand').getBoundingClientRect(),b=header.querySelector('h2').getBoundingClientRect(),h=header.getBoundingClientRect();return a.right<=b.left+1&&a.bottom>b.top&&b.bottom>a.top&&a.left>=h.left-1&&b.right<=h.right+1&&header.scrollWidth<=header.clientWidth+1;}),'Compact heading must share a row at '+width);}
 await page.setViewportSize({width:390,height:844});
 await page.getByLabel('Parent / guardian name').fill('Synthetic Review');
 await page.getByLabel('Student name',{exact:true}).fill('Synthetic Learner');
 await page.getByLabel('Parent mobile / WhatsApp number').fill('9999999999');
 await page.locator('label.cf-choice-button').filter({has:page.locator('input[value=neet-ug]')}).click();
 await page.locator('label.cf-choice-button').filter({has:page.locator('input[value=class-12]')}).click();
 assert.equal(await page.locator('input[name=programme]:checked').inputValue(),'neet-ug');
 await button.click();assert.equal(requests.length,0,'Consent bypass');
 await page.getByLabel('I am the student’s parent/guardian or an adult learner, and agree to be contacted about this enquiry.').check();
 await button.click();await page.getByRole('status').getByText('Enquiry not confirmed.',{exact:false}).waitFor();assert.equal(await page.locator('[data-enquiry-whatsapp-after]').count(),0,'No WhatsApp link before a confirmed receipt');
 assert.equal(requests.length,1);const firstId=requests[0],ref=env.db.collection(collection).doc(firstId);
 const first=(await ref.get()).data();assert.ok(first);assert.equal(first.programme,'neet-ug');assert.equal(first.landingPath,r.entry);assert.equal(first.level,'class-12');assert.equal(first.stream,null);assert.equal(first.preparationNeed,null);assert.equal(first.version,3);assert.equal(first.adultName,'Synthetic Review');assert.equal(first.studentName,'Synthetic Learner');assert.equal(first.consent.adultAttested,true);assert.equal(first.consent.noticeVersion,familyNoticeVersion);assert.equal(first.mobile,'+919999999999');assert.equal(first.consent.marketingAuthorized,false);
 const counterBefore=(await env.db.collection(rateCollection).get()).docs.map(d=>[d.id,d.data().count]).sort();
 await button.click();await page.getByText('Enquiry received. Reference: '+first.receipt,{exact:true}).waitFor();
 assert.deepEqual(requests,[firstId,firstId]);assert.equal((await ref.get()).data().receipt,first.receipt);
 assert.deepEqual((await env.db.collection(rateCollection).get()).docs.map(d=>[d.id,d.data().count]).sort(),counterBefore);
 assert.ok(await button.isDisabled());assert.equal(await page.getByLabel('Parent / guardian name').inputValue(),'');assert.equal(await page.getByLabel('Student name',{exact:true}).inputValue(),'');
 const after=page.locator('[data-enquiry-whatsapp-after]');assert.equal(await after.count(),1);assert.ok(await after.isVisible());assert.equal(await after.evaluate(a=>a.tagName),'A');assert.equal(await after.getAttribute('rel'),'noopener noreferrer');assert.equal(await after.getAttribute('referrerpolicy'),'no-referrer');const draft=new URL(await after.getAttribute('href'));assert.equal(draft.origin,'https://wa.me');assert.ok(draft.searchParams.get('text').includes(first.receipt));for(const personal of [first.adultName,first.studentName,first.mobile])assert.ok(!draft.href.includes(encodeURIComponent(personal))&&!draft.searchParams.get('text').includes(personal));
 assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);
 await page.setViewportSize({width:1440,height:900});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await page.evaluate(()=>{document.addEventListener('click',function observe(event){if(!event.target.closest('[data-enquiry-close]'))return;document.removeEventListener('click',observe);document.getElementById('academy-enquiry-dialog').dataset.receiptsAfterCloseClick=String(document.querySelectorAll('[data-enquiry-whatsapp-after]').length);});});
 await page.getByRole('button',{name:'Close enquiry'}).click();assert.equal(await after.count(),0,'Receipt link must be removed on close');assert.equal(await page.locator('#academy-enquiry-dialog').getAttribute('data-receipts-after-close-click'),'0','Receipt cleanup must finish in the close click task');await page.getByRole('button',{name:'Enquire now',exact:true}).click();await page.waitForFunction(()=>!document.querySelector('button[type=submit]').disabled);assert.equal(await after.count(),0,'No stale receipt on reopen');assert.equal(await page.locator('[data-enquiry-whatsapp-slot]').isVisible(),false);assert.deepEqual(requests,[firstId,firstId]);
 await page.getByLabel('Parent / guardian name').fill('Synthetic Reset');await page.keyboard.press('Escape');assert.equal(await page.locator('#academy-enquiry-dialog').evaluate(d=>d.open),false);assert.equal(await page.getByLabel('Parent / guardian name').inputValue(),'','Escape must clear abandoned input');await page.getByRole('button',{name:'Enquire now',exact:true}).click();await page.waitForFunction(()=>!document.querySelector('button[type=submit]').disabled);assert.equal(await after.count(),0);assert.deepEqual(requests,[firstId,firstId]);
 // Exercise real shell route disposal and same-element rebinding with deterministic, synthetic deferred transport.
 // The existing Firestore journey above still uses native CORS and the actual emulator.
 await page.goto(origin);
 const receipts=[randomUUID(),randomUUID(),randomUUID()];
 const race=await page.evaluate(async receipts=>{
  const pending=[];
  window.__syntheticRaceSubmit=()=>new Promise((resolve,reject)=>pending.push({resolve,reject}));
  const form=document.getElementById('cf-enquiry-form'),dialog=document.getElementById('academy-enquiry-dialog'),button=form.querySelector('button[type=submit]'),fieldset=form.querySelector('fieldset'),status=form.querySelector('[role=status]');
  const open=async()=>{
   document.querySelector('[data-academy-enquiry-open]').click();
   if(location.pathname==='/')dialog.querySelector('[data-enquiry-online]').click();
   for(let i=0;i<100&&button.disabled;i++)await new Promise(resolve=>setTimeout(resolve,10));
   if(button.disabled)throw Error('Race fixture did not bind');
  };
  const fill=()=>{for(const [name,value] of Object.entries({adultName:'Synthetic Parent',studentName:'Synthetic Student',mobile:'9999999999'}))form.elements.namedItem(name).value=value;form.querySelector('input[name=programme][value=jee-main]').checked=true;form.querySelector('input[name=level][value=class-12]').checked=true;form.elements.namedItem('callbackRequested').checked=true;form.requestSubmit();};
  const move=path=>{history.pushState({},'',path);window.dispatchEvent(new Event('academy:routechange'));};
  const state=()=>({open:dialog.open,pending:form.dataset.enquiryPending??null,button:button.disabled,fieldset:fieldset.disabled,status:status.textContent,links:form.querySelectorAll('[data-enquiry-whatsapp-after]').length});
  await open();fill();const firstPending=state();
  move('/jee/');const disposed=state();await open();const rebound=state();
  // Resolve the abandoned success while the new binding is idle.
  pending[0].resolve({state:'received',receipt:receipts[0]});await Promise.resolve();const idleAfterOld=state();
  fill();move('/');await open();fill();const secondPending=state();
  // Reject another abandoned submission while the current one is pending.
  pending[1].reject(Error('Synthetic delayed failure'));await Promise.resolve();const pendingAfterOld=state();
  pending[2].resolve({state:'received',receipt:receipts[2]});await Promise.resolve();const completed=state();
  const link=form.querySelector('[data-enquiry-whatsapp-after]')?.href??'';
  dialog.querySelector('[data-enquiry-close]').click();const closed=state();
  delete window.__syntheticRaceSubmit;
  return {firstPending,disposed,rebound,idleAfterOld,secondPending,pendingAfterOld,completed,closed,link,submissions:pending.length,sameForm:form===document.getElementById('cf-enquiry-form')};
 },receipts);
 assert.equal(race.sameForm,true);assert.equal(race.submissions,3);
 assert.deepEqual(race.firstPending,{open:true,pending:'true',button:true,fieldset:true,status:'Submitting enquiry…',links:0});
 assert.deepEqual(race.disposed,{open:false,pending:null,button:true,fieldset:true,status:'',links:0});
 assert.deepEqual(race.rebound,{open:true,pending:null,button:false,fieldset:false,status:'',links:0});
 assert.deepEqual(race.idleAfterOld,race.rebound,'Abandoned success must not disable or mutate the new binding');
 assert.deepEqual(race.secondPending,race.firstPending);
 assert.deepEqual(race.pendingAfterOld,race.secondPending,'Abandoned failure must not clear current pending state');
 assert.deepEqual(race.completed,{open:true,pending:null,button:true,fieldset:true,status:'Enquiry received. Reference: '+receipts[2],links:1});
 assert.ok(race.link.includes(receipts[2])&&!race.link.includes(receipts[0])&&!race.link.includes(receipts[1]));
 assert.deepEqual(race.closed,race.disposed);assert.deepEqual(requests,[firstId,firstId]);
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
 assert.ok(!JSON.stringify(summary).includes(first.mobile));assert.ok(!JSON.stringify(summary).includes(firstId));assert.ok(!JSON.stringify(summary).includes(first.studentName));
 const expiredSubmit=createEnquiryService({enabled:true,store,retentionDays:30,rateSecret,now:()=>first.expiresAt.toMillis()});
 await assert.rejects(()=>expiredSubmit({version:3,requestId:firstId,landingPath:first.landingPath,programme:first.programme,adultName:first.adultName,studentName:first.studentName,mobile:first.mobile,level:first.level,adultAttested:true,callbackRequested:true,noticeVersion:familyNoticeVersion},client),e=>e.code==='REQUEST_EXPIRED'&&e.status===410);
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
 // Actual campus form and HTTP adapter against the isolated Firestore emulator.
 const campusOrigin='https://admissions.tinystepslearning.com';
 const campusModule=readFileSync(new URL('packages/admissions/campus-enquiry-form.mjs',root),'utf8');
 const {renderCampusEnquiryCandidate}=await import('../packages/admissions/campus-enquiry-form.mjs');
 const campusSubmit=createEnquiryService({enabled:true,channel:'physical',store,retentionDays:30,rateSecret});
 const campusClient={...client,rateSubject:'fixture-campus-browser'};
 const campusHandler=createEnquiryHandler({channel:'physical',enabled:true,submit:campusSubmit,verifyClient:async token=>token==='synthetic-campus-token'?campusClient:null});
 const campusRequests=[];let campusReceipt=null;
 const campusBrowser=await browser.newContext({viewport:{width:390,height:844}}),campusPage=await campusBrowser.newPage(),campusErrors=[];
 campusPage.on('pageerror',e=>campusErrors.push(e.message));
 try{
 await campusPage.route('**/*',async route=>{
  const q=route.request(),u=new URL(q.url());
  if(u.origin!==campusOrigin){await route.abort();return;}
  if(u.pathname==='/sri-raama/apply/'&&q.method()==='GET')return route.fulfill({contentType:'text/html',body:'<!doctype html><html lang="en"><meta name="viewport" content="width=device-width, initial-scale=1">'+renderCampusEnquiryCandidate()+'<script type="module" src="/fixture-entry.mjs"></script></html>'});
  if(u.pathname==='/campus-enquiry-form.mjs')return route.fulfill({contentType:'text/javascript',body:campusModule});
  if(u.pathname==='/fixture-entry.mjs')return route.fulfill({contentType:'text/javascript',body:"import {bindCampusEnquiryCandidate,createCampusEnquiryTransport} from '/campus-enquiry-form.mjs';bindCampusEnquiryCandidate(document.querySelector('form'),{submit:createCampusEnquiryTransport({getAppCheckToken:async()=> 'synthetic-campus-token'})});"});
  if(u.pathname!=='/api/campus-enquiry'||q.method()!=='POST'){await route.abort();return;}
  const body=q.postDataJSON();campusRequests.push(body);
  const req={method:'POST',originalUrl:u.pathname,get:k=>q.headers()[k.toLowerCase()],rawBody:Buffer.from(q.postData())},out={headers:{}};
  const res={set(k,v){out.headers[k]=v;return this;},status(n){out.status=n;return this;},json(v){out.body=v;return this;},end(){return this;}};
  await campusHandler(req,res);assert.equal(out.status,201);
  if(campusRequests.length===1){campusReceipt=out.body;await route.abort();return;}
  assert.deepEqual(body,campusRequests[0]);assert.deepEqual(out.body,campusReceipt);return route.fulfill({status:out.status,headers:out.headers,json:out.body});
 });
 await campusPage.goto(campusOrigin+'/sri-raama/apply/');
 await campusPage.locator('[name=adultName]').fill('Synthetic Campus Parent');
 await campusPage.locator('[name=studentName]').fill('Synthetic Campus Learner');
 await campusPage.locator('[name=mobile]').fill('9999999998');
 await campusPage.locator('[name=programme]').selectOption('mpc');
 await campusPage.locator('[name=campusPreference]').selectOption('kukatpally');
 await campusPage.locator('[name=adultAttested]').check();await campusPage.locator('[name=callbackRequested]').check();
 await campusPage.getByRole('button',{name:'Submit enquiry'}).click();
 await campusPage.getByText('Submission not confirmed. Retry the same enquiry.',{exact:true}).waitFor();
 await campusPage.getByRole('button',{name:'Retry enquiry'}).click();
 await campusPage.getByText('Enquiry received. Reference: '+campusReceipt.receipt,{exact:true}).waitFor();
 assert.equal(campusRequests.length,2);assert.deepEqual(campusErrors,[]);
 assert.equal(await campusPage.locator('[name=adultName]').inputValue(),'');
 const campus=campusRequests[0],campusRow=(await env.db.collection(collection).doc(campus.requestId).get()).data();
 assert.equal(campusRow.source,'sri-raama-website');assert.equal(campusRow.version,5);assert.equal(campusRow.channel,'physical');assert.equal(campusRow.scope.canonicalCampusId,null);assert.equal(campusRow.campusPreference,'kukatpally');assert.equal(campusRow.contactVerified,false);assert.equal((await env.db.collection(collection).get()).size,5);
 await assert.rejects(()=>campusSubmit({...campus,studentName:'Other Learner'},campusClient),/REQUEST_CONFLICT/);
 }finally{await campusBrowser.close();}
 const report={campusWebReceiptVerified:true,campusWebBrowserRetryVerified:true,campusWebSameStoreVerified:true,campusWebSourceIsolationVerified:true,campusWebProductionAuthorized:false,sourceHead:execFileSync('git',['rev-parse','HEAD'],{cwd:fileURLToPath(root),encoding:'utf8'}).trim(),publicCtaChoicePreviewVerified:true,nativePreflightVerified:true,reverseCommitReplayVerified:true,expiredFirestoreReplayDenied:true,realFirestoreReviewAggregationVerified:true,crossOriginBrowserCorsVerified:true,apiOnlyBrowserCspVerified:true,disabledApiDenied:true,unapprovedOriginDenied:true,privateDiagnosticTransactionVerified:true,mode:'EMULATOR_ONLY',project,actualFirestoreTransactions:true,browserWidths:[390,1440],fullProgrammeFormLayouts:checked.length,consentRequired:true,familyFieldsVerified:true,canonicalModalFirestoreBindingVerified:true,staleBindingIsolationVerified:true,optionalWhatsAppAfterReceipt:true,realReceiptAfterCommit:true,lostResponseRetry:true,concurrentExactReplay:true,conflictingReplayDenied:true,atomicRateLimit:true,unverifiedClientDenied:true,unauthenticatedReadDenied:true,unauthenticatedWriteDenied:true,appCheckMode:'SYNTHETIC_ADAPTER_ONLY',recordsVerified:4,publicIntakeEnabled:false,productionAuthorized:false};
 writeFileSync(new URL('release-evidence/admissions-multibrand/online-enquiry-emulator.json',root),JSON.stringify(report,null,2)+'\n');
 console.log('Online enquiry review: real Firestore emulator transactions and browser receipt, retry, concurrency, rate and access-denial checks passed.');
}finally{
 if(browser)await browser.close();
 if(server)await new Promise(ok=>server.close(ok));
 if(apiServer)await new Promise(ok=>apiServer.close(ok));
 if(denyProxy)await new Promise(ok=>denyProxy.close(ok));
 // Only synthetic demo-project collections are affected.
 for(const name of [collection,rateCollection]){const rows=await env.db.collection(name).get();if(rows.size){const batch=env.db.batch();for(const d of rows.docs)batch.delete(d.ref);await batch.commit();}}
 await env.close();
}
