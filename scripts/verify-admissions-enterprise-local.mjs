// W07.9C: same-origin local public + canonical enterprise workspace.
// Never a Hosting artifact. Reuse the existing canonical server and exact authority.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash,randomUUID} from 'node:crypto';
import {resolve,extname} from 'node:path';
import {pathToFileURL} from 'node:url';
import {request as httpRequest} from 'node:http';
import {createReviewSessionGateway} from './admissions-enterprise-local-session.mjs';
import {configurationCrosswalk,inspectScope,assertPublicationAuthorized} from './admissions-configuration-reconciliation.mjs';
import {createReviewProposal,publish} from './admissions-publication-review.mjs';
import {crmOperations,verifyCrmLifecycle} from './admissions-enterprise-crm-local.mjs';
import {verifyPublicIntakeReview,verifyCentralOnlineIntakeReview,verifyPersistedOnlineIntakeReview} from './admissions-public-intake-review-integration.mjs';
const root=new URL('../',import.meta.url),evidence=new URL('release-evidence/admissions-multibrand/',root);
const pin=JSON.parse(readFileSync(new URL('infrastructure/admissions/w079c-integration-pin.json',root),'utf8'));
const [mode,adminArg]=process.argv.slice(2);
assert.ok(['--verify','--serve'].includes(mode)&&adminArg,'Use --verify or --serve and the exact P08F worktree');
assert.equal(pin.productionAuthorized,false);assert.equal(pin.mode,'EMULATOR_ONLY');
assert.equal(process.env.GCLOUD_PROJECT,pin.project);
assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST,'127.0.0.1:9099');
assert.equal(process.env.FIRESTORE_EMULATOR_HOST,'127.0.0.1:8080');
for(const k of ['GOOGLE_APPLICATION_CREDENTIALS','FIREBASE_TOKEN','ADMIS'+'SIONS_DEMO_ACTIVATION','ADMISSIONS_DEMO_MAILBOX_KEY'])assert.ok(!process.env[k],k+' must be unset');
for(const k of ['GOOGLE_CLOUD_PROJECT','GCP_PROJECT'])assert.ok(!process.env[k]||process.env[k]===pin.project);
const admin=resolve(adminArg),git=(args)=>execFileSync('git',['-C',admin,...args],{encoding:'utf8'}).trim();
assert.equal(git(['rev-parse','HEAD']),pin.adminRef,'Wrong administration commit');
assert.equal(git(['status','--porcelain','--untracked-files=no']),'','Administration tracked files modified');
const load=path=>import(pathToFileURL(resolve(admin,'infrastructure/admissions/emulator',path)).href);
const {openStaffEmulator,assertEmulatorEnvironment}=await load('staff-service.mjs');
const {createCanonicalStaffService,reviewCollections,reviewGrantKey}=await load('canonical-staff-service.mjs');
const {createCanonicalPortalServer}=await load('canonical-portal-server.mjs');
const {seedAcademicPilot}=await load('seed-academic-pilot.mjs');
const {seedCrmPilot}=await load('seed-crm-pilot.mjs');
assertEmulatorEnvironment();
const crosswalk=configurationCrosswalk(admin);assert.throws(()=>assertPublicationAuthorized(crosswalk),/not allocated/);
const manifest=JSON.parse(readFileSync(new URL('permanent-review-manifest.json',evidence),'utf8'));
assert.equal(manifest.commit,execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),'Stale public review package');
assert.equal(manifest.mode,'PERMANENT_PUBLIC_REVIEW_ONLY');assert.equal(manifest.productionAuthorized,false);assert.equal(manifest.routes.length,pin.publicRoutes);
const publicRoot=new URL('review-site/',evidence),sha=b=>createHash('sha256').update(b).digest('hex');
const files=new Map();
for(const f of manifest.entries){
 assert.ok(!f.path.startsWith('/')&&!f.path.includes('..')&&!f.path.startsWith('surya/')&&!f.path.startsWith('__/')&&f.path!=='sitemap.xml');
 const bytes=readFileSync(new URL(f.path,publicRoot));assert.equal(sha(bytes),f.sha256);
 files.set('/'+f.path,{bytes,path:f.path});
}
for(const p of manifest.routes){assert.ok(files.has(p+'index.html'));files.set(p,files.get(p+'index.html'));}
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.ttf':'font/ttf','.txt':'text/plain; charset=utf-8'};
const config=JSON.parse(readFileSync(new URL('firebase.admissions-permanent-review.json',root),'utf8'));
assert.equal(config.hosting.site,'tiny-steps-admissions-preview');
const publicHeaders=Object.fromEntries(config.hosting.headers[0].headers.map(x=>[x.key,x.value]));
assert.match(publicHeaders['Content-Security-Policy'],/connect-src 'none'/);
assert.match(publicHeaders['X-Robots-Tag'],/noindex/);
const env=openStaffEmulator();let server,browser,gateway;
const origin=pin.origin;
try{
 const svc=createCanonicalStaffService({...env,deliverInvitation:null,enableActivationReview:false});
 server=createCanonicalPortalServer(svc,{mailbox:null});
 const handlers=server.listeners('request');assert.equal(handlers.length,1);
 const canonical=handlers[0];server.removeListener('request',canonical);
 gateway=createReviewSessionGateway({canonical,server,service:svc,admin,assertEmulatorEnvironment,enableOperationsInsights:true});
 // Public static file allowlist only; no reverse proxy or rewritten origin.
 // Original canonical handler keeps its exact host, auth, scope and body checks.
 server.on('request',(req,res)=>{
  if(req.headers.host!=='127.0.0.1:4178'||req.socket.remoteAddress!=='127.0.0.1'){res.writeHead(403,publicHeaders);return res.end();}
  if(req.url==='/surya'||req.url?.startsWith('/surya/'))return void gateway.handle(req,res);
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,publicHeaders);return res.end();}
  const f=files.get(req.url);
  if(!f){res.writeHead(404,{...publicHeaders,'Content-Type':mime['.html']});return res.end(req.method==='HEAD'?undefined:files.get('/404.html').bytes);}
  res.writeHead(200,{...publicHeaders,'Content-Type':mime[extname(f.path)]||'application/octet-stream'});
  return res.end(req.method==='HEAD'?undefined:f.bytes);
 });
 await new Promise((ok,fail)=>{server.once('error',fail);server.listen(4178,'127.0.0.1',ok);});
 if(mode==='--serve'){
  console.log('Integrated EMULATOR-ONLY review: '+origin+'/ | '+origin+'/surya/ | '+origin+'/surya/institutions/ | '+origin+'/surya/academic/ | '+origin+'/surya/crm/');
  console.log('Use an independently seeded fictional P08F account. No production credentials, invitations or activation.');
  await new Promise(ok=>{for(const s of ['SIGINT','SIGTERM'])process.once(s,ok);});
 }else{
  const password=randomUUID(),fixture=await seedAcademicPilot(env,{password});
  const post=(name,body,cookie=null,from=origin,authorization=null)=>fetch(origin+'/surya/api/'+name,{method:'POST',headers:{origin:from,'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{}),...(authorization?{Authorization:authorization}:{})},body:JSON.stringify(body),redirect:'manual'});
  for(const path of manifest.routes){
   const r=await fetch(origin+path);assert.equal(r.status,200);assert.match(r.headers.get('content-security-policy'),/connect-src 'none'/);assert.match(r.headers.get('x-robots-tag'),/noindex/);
   assert.equal(sha(Buffer.from(await r.arrayBuffer())),sha(files.get(path).bytes));
  }
  const securityChecks=[];
  const check=(name,status,expected)=>{assert.equal(status,expected,name);securityChecks.push({name,status});};
  // Use raw HTTP paths so client URL normalisation cannot hide alias tests.
  const raw=(path,{method='GET',headers={},body}={})=>new Promise((ok,fail)=>{const req=httpRequest({hostname:'127.0.0.1',port:4178,path,method,headers},res=>{const parts=[];res.on('data',x=>parts.push(x));res.on('end',()=>ok({status:res.statusCode,headers:res.headers,body:Buffer.concat(parts)}));res.on('error',fail);});req.setTimeout(15000,()=>req.destroy(Error('Security probe timeout')));req.on('error',fail);req.end(body);});
  for(const f of manifest.entries){const r=await raw('/'+f.path);assert.equal(r.status,200,f.path);assert.equal(sha(r.body),f.sha256,f.path);assert.equal(r.headers['set-cookie'],undefined);assert.match(r.headers['content-security-policy'],/connect-src 'none'/);}
  for(const path of ['/configuration-reconciliation.json','/publication-review-proposal.json','/enterprise-integration.json','/release-evidence/admissions-multibrand/configuration-reconciliation.json','/.git/config','/surya/../configuration-reconciliation.json','/surya/%2e%2e/configuration-reconciliation.json','/surya//academic/','/surya/academic/?unexpected=1','/surya/api/list','/surya/api/publish','/surya/api/session','/__/firebase/init.json'])check('absent '+path,(await raw(path)).status,404);
  check('wrong Host',(await raw('/',{headers:{Host:'example.invalid'}})).status,403);
  check('public write',(await raw('/sri-rama/apply/',{method:'PUT'})).status,405);
  check('private OPTIONS',(await raw('/surya/api/list',{method:'OPTIONS'})).status,404);
  for(const path of pin.adminPages){
   const r=await fetch(origin+path);assert.equal(r.status,200);assert.match(r.headers.get('content-security-policy'),/connect-src 'self'/);assert.equal(r.headers.get('cache-control'),'no-store');assert.match(r.headers.get('x-robots-tag'),/noindex/);
  }
  for(const op of ['list','institution-context','academic-context']){
   assert.equal((await post(op,{})).status,401);
   assert.equal((await post(op,{},null,'https://example.invalid')).status,403);assert.equal((await post(op,{},null,origin,'Bearer '+fixture.idToken)).status,403);
  }
  const login=await post('login',{email:'sample-canonical-owner@example.invalid',password});assert.equal(login.status,200);
  const session=await login.json();assert.deepEqual(session,{authenticated:true,productionAuthorized:false});const setCookie=login.headers.get('set-cookie');assert.match(setCookie,/HttpOnly; SameSite=Strict; Max-Age=1800/);assert.match(setCookie,/Path=\/surya\//);let handle=setCookie.split(';')[0];assert.equal((await post('review-session-status',{},handle)).status,200);assert.equal((await post('review-session-status',{},handle,'https://example.invalid')).status,403);
  const statusHeaders={Origin:origin,Cookie:handle,'Content-Type':'application/json'};
  for(const [label,body,extra,expected] of [['unexpected field','{"extra":1}',{},400],['oversized status',' '.repeat(65)+'{}',{},400],['wrong media type','{}',{'Content-Type':'text/plain'},400],['encoded body','{}',{'Content-Encoding':'gzip'},400],['duplicate cookie','{}',{Cookie:handle+'; '+handle},401],['missing Origin','{}',{Origin:'null'},403],['malformed cookie','{}',{Cookie:'ts_review_session=invalid'},401]]){
   check(label,(await raw('/surya/api/review-session-status',{method:'POST',headers:{...statusHeaders,...extra,'Content-Length':Buffer.byteLength(body)},body})).status,expected);
  }
  check('malformed logout',(await post('review-session-logout',{extra:true},handle)).status,400);
  check('valid handle retained',(await post('review-session-status',{},handle)).status,200);
  const rotated=await post('login',{email:'sample-canonical-owner@example.invalid',password},handle);assert.equal(rotated.status,200);const oldHandle=handle;handle=rotated.headers.get('set-cookie').split(';')[0];assert.notEqual(handle,oldHandle);
  check('rotated handle denied',(await post('list',{limit:8,after:null},oldHandle)).status,401);
  check('replacement handle valid',(await post('review-session-status',{},handle)).status,200);
  const staff=await post('list',{limit:8,after:null},handle);assert.equal(staff.status,200);assert.ok(Array.isArray((await staff.json()).people));
  const institutions=await post('institution-context',{},handle);assert.equal(institutions.status,200);assert.ok((await institutions.json()).campusScopes.length>0);
  const academic=await post('academic-context',{},handle);assert.equal(academic.status,200);const scopes=(await academic.json()).scopes;assert.deepEqual(new Set(scopes.map(x=>x.channel)),new Set(['physical','online']));
  const physical=scopes.find(x=>x.channel==='physical'),online=scopes.find(x=>x.channel==='online');
  assert.deepEqual((await (await post('crm-context',{},handle)).json()).scopes,[]);
  assert.equal((await post('crm-list',{organisationId:physical.organisationId,channel:'physical',kind:'lead',leadId:null,limit:10,after:null},handle)).status,403);
  for(const op of crmOperations){check('CRM unauthenticated '+op,(await post(op,{})).status,401);check('CRM foreign origin '+op,(await post(op,{},handle,'https://example.invalid')).status,403);}
  const crmFixture=await seedCrmPilot(env,{password});assert.equal(crmFixture.scopes.length,2);
  const crmContext=await (await post('crm-context',{},handle)).json();assert.equal(crmContext.scopes.length,2);assert.ok(crmContext.scopes.every(s=>['acquisitionRevision','caseRevision','pipelineRevision','guidanceRevision'].every(k=>s[k]===1)));
  const ictx=await (await post('institution-context',{},handle)).json();
  const campusGrant=ictx.campusScopes.find(x=>x.organisationId===physical.organisationId);assert.ok(campusGrant);
  const call=async(op,input)=>{const r=await post(op,input,handle);assert.equal(r.status,200,op);return r.json();};
  // Fresh fictional fixture only. Exercise existing canonical operations through
  // the shared session, never write canonical finance or publication records.
  async function make(scope,campus){
   const base={organisationId:scope.organisationId,channel:scope.channel};
   const create=(op,revision,kind,data)=>call(op,{...base,version:1,requestId:randomUUID(),expectedGrantRevision:revision,kind,data});
   const cat=(kind,name,programmeDraftId)=>call('academic-create',{...base,version:1,requestId:randomUUID(),expectedGrantRevision:scope.catalogueRevision,kind,name,programmeDraftId});
   const p=await cat('programme','Sample Programme Connectivity',null),c=await cat('course','Sample Course Connectivity',p.draftId);
   const y=await create('planning-create',scope.planningRevision,'year',{startYear:2027,endYear:2028,startDay:'2027-06-01',endDay:'2028-05-31'});
   const o=await create('planning-create',scope.planningRevision,'offering',{yearDraftId:y.draftId,courseDraftId:c.draftId,campusId:campus,studyFormat:campus?'day':'online',durationMinutes:60,maxStudentsPerSession:20});
   const intake=await create('planning-create',scope.planningRevision,'intake',{offeringDraftId:o.draftId,admissionStartDay:'2027-01-01',admissionEndDay:'2027-05-31',proposedCapacity:200});
   const product=await create('commercial-create',scope.commercialRevision,'product',{offeringDraftId:o.draftId,name:'Sample Product Connectivity',productType:campus?'annual-education':'online-crash'});
   const fee=await create('commercial-create',scope.commercialRevision,'offer',{productDraftId:product.draftId,startDay:'2027-01-01',endDay:'2027-05-31',currency:'INR',tuitionMinor:300000,accommodationMinor:0,additionalMinor:0,concessionMinor:0,concessionReason:null,installments:[{dueDay:'2027-01-01',amountMinor:300000}]});
   return {course:c.draftId,year:y.draftId,offering:o.draftId,intake:intake.draftId,fee:fee.draftId};
  }
  const campusPage=await call('campus-list',{organisationId:physical.organisationId,limit:10,after:null});assert.ok(campusPage.campuses.length);
  const physicalDraft=await make(physical,campusPage.campuses[0].campusId),onlineDraft=await make(online,null);
  const invalid={organisationId:online.organisationId,channel:'online',version:1,requestId:randomUUID(),expectedGrantRevision:online.planningRevision,kind:'offering',data:{yearDraftId:onlineDraft.year,courseDraftId:physicalDraft.course,campusId:null,studyFormat:'online',durationMinutes:60,maxStudentsPerSession:20}};
  assert.equal((await post('planning-create',invalid,handle)).status,403);
  assert.equal((await post('planning-create',{...invalid,requestId:randomUUID(),data:{...invalid.data,courseDraftId:onlineDraft.course,campusId:campusPage.campuses[0].campusId}},handle)).status,403);
  assert.equal((await post('commercial-create',{organisationId:online.organisationId,channel:'online',version:1,requestId:randomUUID(),expectedGrantRevision:online.commercialRevision,kind:'product',data:{offeringDraftId:physicalDraft.offering,name:'Sample Product Cross Scope',productType:'online-crash'}},handle)).status,403);
  const scopedInspection=[await inspectScope(call,physical,campusGrant.grantRevision),await inspectScope(call,online,null)];
  assert.ok(scopedInspection.every(x=>x.linkedOfferingsInWindow===1&&x.counts.offer.returned===1&&x.counts.intake.returned===1&&x.unresolvedReferences.length===0&&!x.canonicalPublicationAuthorized));
  assert.equal(scopedInspection[0].readRequests,7);assert.equal(scopedInspection[1].readRequests,6);
  assert.equal((await post('campus-list',{organisationId:online.organisationId,limit:10,after:null},handle)).status,403);
  for(const collection of ['products','commercialOffers','commercialAgreements','billingCharges','payments','paymentAllocations','enrollments'])assert.equal((await env.db.collection(collection).limit(1).get()).size,0);
  const configurationEvidence={...crosswalk,scopedInspection,financialWrites:false,productionAuthorized:false};
  writeFileSync(new URL('configuration-reconciliation.json',evidence),JSON.stringify(configurationEvidence,null,2)+'\n');
  const publicationProposal=createReviewProposal(crosswalk,{publicCommit:manifest.commit,adminCommit:pin.adminRef,evidenceHash:sha(Buffer.from(JSON.stringify(configurationEvidence))),revision:1,previousReceiptHash:null});
  assert.throws(()=>publish(publicationProposal),/not allocated/);
  writeFileSync(new URL('publication-review-proposal.json',evidence),JSON.stringify(publicationProposal,null,2)+'\n');
  console.log('W07.9C.4 configuration '+JSON.stringify({campusSourceMatches:crosswalk.campuses.length,programmeSourceMatches:crosswalk.programmes.filter(x=>x.reviewMapping==='SOURCE_KEY_MATCH_ONLY').length,unmapped:crosswalk.programmes.filter(x=>x.reviewMapping==='UNMAPPED').map(x=>x.sourceKey),blockedCombinations:crosswalk.combinations.length,scopedInspection,productionAuthorized:false}));
  const crmLifecycle=[await verifyCrmLifecycle({post,handle,scope:physical,other:online,config:physicalDraft,campusId:campusPage.campuses[0].campusId}),await verifyCrmLifecycle({post,handle,scope:online,other:physical,config:onlineDraft,campusId:null})];
  const intakeReview=await verifyPublicIntakeReview({post,handle,physical});
  const centralOnlineIntakeReview=await verifyCentralOnlineIntakeReview({post,handle,physical,online});
  const persistedOnlineIntakeReview=await verifyPersistedOnlineIntakeReview({db:env.db,post,handle,physical,online});
  for(const collection of ['leads','admissionCases','academicRecommendations','applications','enrollments','commercialAgreements','billingCharges','payments','roleAssignments','notificationIntents','outboxEvents'])assert.equal((await env.db.collection(collection).limit(1).get()).size,0);
  for(const path of ['/surya/api/session','/surya/api/crm-intake','/api/enquiry','/api/crm-intake','/sitemap.xml','/__/firebase/init.json','/not-a-route/'])assert.equal((await fetch(origin+path)).status,404,path);
  for(const path of ['/api/enquiry','/api/crm-intake','/sri-rama/apply/'])check('public intake absent '+path,(await raw(path,{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})).status,405);
  check('unrecognised CRM operation',(await post('crm-publish',{},handle)).status,404);
  check('invalid protected intake',(await post('crm-intake',{},handle)).status,403);
  assert.equal((await post('review-session-logout',{},handle,'https://example.invalid')).status,403);
  assert.equal((await post('review-session-logout',{},handle)).status,200);
  assert.equal((await post('review-session-status',{},handle)).status,401);
  assert.equal((await post('list',{limit:8,after:null},handle)).status,401);
  assert.equal((await fetch(origin+'/sri-rama/apply/',{method:'POST'})).status,405);
  const {chromium}=await import('playwright');browser=await chromium.launch({headless:true});
  const observations=[];
  for(const width of [390,1440]){
   const ctx=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block',reducedMotion:'reduce'});
   const blocked=[];await ctx.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():(blocked.push(r.request().url()),r.abort()));
   const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(origin+'/');assert.match(await page.locator('h1').innerText(),/Big ambitions/);
   await page.goto(origin+'/sri-rama/');assert.equal(await page.locator('#admissions-enquiry').count(),1);
   await page.goto(origin+pin.adminPages[0]);await page.waitForFunction(()=>document.querySelector('main').getAttribute('aria-busy')==='false');assert.ok(await page.locator('#login').isVisible());
   await page.locator('#email').fill('sample-canonical-owner@example.invalid');await page.locator('#password').fill(password);
   await page.locator('#signin').click();await page.locator('#workspace').waitFor({state:'visible'});
   const cookies=await ctx.cookies(origin+'/surya/');assert.equal(cookies.length,1);assert.equal(cookies[0].httpOnly,true);assert.equal(cookies[0].sameSite,'Strict');assert.equal(cookies[0].path,'/surya/');
   for(const path of pin.adminPages){
    await page.goto(origin+path);await page.locator('#workspace').waitFor({state:'visible'});assert.ok(!(await page.locator('#login').isVisible()));
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),path+' overflow '+width);
    assert.deepEqual(await page.evaluate(()=>({local:localStorage.length,session:sessionStorage.length,visibleCookie:document.cookie})),{local:0,session:0,visibleCookie:''});
   }
   // Dashboard is an explicit snapshot. Count only dashboard page reads, not context discovery.
   const overviewReads=[];const observeOverview=req=>{if(req.method()==='POST'&&/\/surya\/api\/crm-/.test(req.url()))overviewReads.push(new URL(req.url()).pathname.split('/').pop());};
   page.on('request',observeOverview);
   await page.locator('[data-tab="overview"]').click();await page.waitForFunction(()=>document.querySelector('main').getAttribute('aria-busy')==='false');
   assert.equal(await page.locator('#operationsCentre').isVisible(),true);assert.equal(await page.locator('#recordWorkspace').isVisible(),false);
   assert.match(await page.locator('#opsFreshness').innerText(),/leads.*cases.*tasks/);assert.equal(await page.locator('#opsMetrics .ops-metric').count(),4);
   assert.equal(await page.locator('.ops-map .note').filter({hasText:'Illustrative movement only'}).count(),1);assert.equal(await page.locator('.ops-map .note').filter({hasText:'Animated roles represent workflow stations'}).count(),1);assert.equal(await page.locator('#opsMotion').isDisabled(),true);
   assert.deepEqual(overviewReads.filter(x=>x!=='crm-context'),['crm-list','crm-board','crm-pipeline']);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Operations centre overflow '+width);
   assert.match(await page.locator('.ops-channel').first().innerText(),/Not connected/);
   assert.equal(await page.locator('#opsCanvas').getAttribute('height'),'400');assert.match(await page.locator('#opsSignals').innerText(),/Qualification backlog/);
   assert.match(await page.locator('#opsActivity').innerText(),/Recorded enquiries/);
   await page.locator('#opsActivityKind').selectOption('tasks');await page.waitForFunction(()=>document.querySelector('main').getAttribute('aria-busy')==='false');assert.match(await page.locator('#opsActivity').innerText(),/Scheduled follow-ups/);assert.doesNotMatch(await page.locator('#opsActivity').innerText(),/Recorded enquiries/);
   assert.deepEqual(overviewReads.filter(x=>x!=='crm-context'),['crm-list','crm-board','crm-pipeline']);
   assert.equal(await page.locator('#opsCompare').isDisabled(),true);
   const compareValue=await page.locator('#opsCompareScope option').nth(1).getAttribute('value');assert.ok(compareValue);
   await page.locator('#opsCompareScope').selectOption(compareValue);assert.equal(await page.locator('#opsCompare').isEnabled(),true);
   await page.locator('#opsCompare').click();await page.waitForFunction(()=>document.querySelector('main').getAttribute('aria-busy')==='false');
   assert.equal(await page.locator('#opsComparison .ops-compare-card').count(),2);assert.match(await page.locator('#opsCompareNote').innerText(),/Separate bounded snapshots/);
   assert.deepEqual(overviewReads.filter(x=>x!=='crm-context'),['crm-list','crm-board','crm-pipeline','crm-list','crm-board','crm-pipeline']);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Operations comparison overflow '+width);
   await page.locator('#opsReportRun').click();await page.waitForFunction(()=>document.querySelector('main').getAttribute('aria-busy')==='false');
   assert.match(await page.locator('#opsReportNote').innerText(),/Report v1.*not an atomic snapshot/);
   assert.equal(await page.locator('#opsReport .ops-report-section').count(),4);
   assert.match(await page.locator('#opsReport').innerText(),/Traversal ended — completeness unverified/);
   assert.match(await page.locator('#opsReport').innerText(),/All recorded enquiries on loaded leads/);
   assert.deepEqual(overviewReads.filter(x=>x!=='crm-context'),['crm-list','crm-board','crm-pipeline','crm-list','crm-board','crm-pipeline','crm-list','crm-board','crm-pipeline']);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Operations report overflow '+width);
   page.off('request',observeOverview);
   await page.locator('#opsTasks').click();await page.waitForFunction(()=>document.querySelector('main').getAttribute('aria-busy')==='false');assert.equal(await page.locator('#operationsCentre').isVisible(),false);assert.match(await page.locator('#heading').innerText(),/Counsellor & tasks/);
   for(const tab of ['intake','leads','cases','board','tasks','guidance','visits','readiness']){await page.locator('[data-tab="'+tab+'"]').click();await page.waitForFunction(()=>document.querySelector('main').getAttribute('aria-busy')==='false');assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'CRM '+tab+' overflow '+width);if(['leads','board','tasks'].includes(tab)){assert.match(await page.locator('#opsPageInsights').innerText(),/Only the loaded page/);if(tab==='leads'){const dash=page.locator('#leadDashboardPage');assert.ok(await dash.isVisible());assert.match(await dash.innerText(),/Current authorised scope and loaded page only/);assert.match(await dash.innerText(),/Recorded enquiries:/);const count=await page.locator('#rows button').count();assert.match(await page.locator('#leadDashboardCount').innerText(),new RegExp('Showing '+count+' of '+count));await page.locator('#leadDashboardState').selectOption('received');assert.match(await page.locator('#leadDashboardCount').innerText(),/Showing [0-9]+ of/);await page.locator('#leadDashboardState').selectOption('all');assert.equal(await page.locator('#rows button:visible').count(),count);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));}if(tab==='tasks'){await page.locator('#rows button').first().click();await page.waitForFunction(()=>document.querySelector('main').getAttribute('aria-busy')==='false');assert.match(await page.locator('[data-task-insights="true"]').innerText(),/Completed: 1/);}}else assert.equal(await page.locator('#opsPageInsights').count(),0);}
   await page.locator('#logout').click();await page.locator('#login').waitFor({state:'visible'});
   await page.goto(origin+pin.adminPages[0]);await page.waitForFunction(()=>document.querySelector('main').getAttribute('aria-busy')==='false');assert.ok(await page.locator('#login').isVisible());assert.ok(!(await page.locator('#workspace').isVisible()));
   assert.deepEqual(errors,[]);assert.deepEqual(blocked,[]);
   observations.push({width,public:true,staff:true,institutions:true,academicCommercial:true,crm:true,crmTabs:9,operationsCentre:true,operationsFloor:true,recordActivity:true,founderComparison:true,scopedReviewReport:true,operationsInsights:true,scopedLeadDashboard:true,singleLogin:true,sharedLogout:true,noBrowserTokenStorage:true});
   await ctx.close();
  }
  // Fresh synthetic fixture only: revoke canonical actor grant and prove current authority wins over an existing session.
  const again=await post('login',{email:'sample-canonical-owner@example.invalid',password});assert.equal(again.status,200);const active=again.headers.get('set-cookie').split(';')[0];
  const user=await env.auth.getUserByEmail('sample-canonical-owner@example.invalid');const grant=env.db.collection(reviewCollections.grant).doc(reviewGrantKey(user.uid));
  const actor=(await grant.get()).data();assert.ok(actor);
  const physicalBase={organisationId:physical.organisationId,channel:'physical',limit:10,after:null},onlineBase={organisationId:online.organisationId,channel:'online',limit:10,after:null};
  const revokeDomain=async(collection,permission)=>{const key=sha(Buffer.from(JSON.stringify([actor.personId,actor.tenantId,physical.organisationId,...(permission?[permission]:[])])));const ref=env.db.collection(collection).doc(key);assert.ok((await ref.get()).exists);await ref.update({status:'inactive',revision:2});};
  // Revoke independent fictional grants in dependency order. Do not restore or
  // automatically regrant; this is a disposable CI fixture.
  await revokeDomain('reviewCrmGrants','crm-acquisition-physical-review');
  check('revoked physical CRM acquisition',(await post('crm-list',{...physicalBase,kind:'lead',leadId:null},active)).status,403);
  check('revoked physical CRM detail',(await post('crm-detail',{...physicalBase,kind:'lead',recordId:randomUUID()},active)).status,403);
  check('online CRM acquisition retained',(await post('crm-list',{...onlineBase,kind:'lead',leadId:null},active)).status,200);
  await revokeDomain('reviewCommercialConfigurationGrants','commercial-configuration-physical-review');
  check('revoked physical commercial',(await post('commercial-list',{...physicalBase,kind:'offer'},active)).status,403);
  check('physical planning retained',(await post('planning-list',{...physicalBase,kind:'offering'},active)).status,200);
  check('online commercial retained',(await post('commercial-list',{...onlineBase,kind:'offer'},active)).status,200);
  await revokeDomain('reviewAcademicPlanningGrants','academic-planning-physical-review');
  check('revoked physical planning',(await post('planning-list',{...physicalBase,kind:'offering'},active)).status,403);
  check('physical catalogue retained',(await post('academic-list',physicalBase,active)).status,200);
  check('online planning retained',(await post('planning-list',{...onlineBase,kind:'offering'},active)).status,200);
  await revokeDomain('reviewAcademicCatalogueGrants','academic-catalogue-physical-review');
  check('revoked physical catalogue',(await post('academic-list',physicalBase,active)).status,403);
  check('online catalogue retained',(await post('academic-list',onlineBase,active)).status,200);
  check('campus authority independent',(await post('campus-list',{organisationId:physical.organisationId,limit:10,after:null},active)).status,200);
  await revokeDomain('reviewInstitutionAdministrationGrants',null);
  check('revoked campus scope',(await post('campus-list',{organisationId:physical.organisationId,limit:10,after:null},active)).status,403);
  check('staff authority retained',(await post('list',{limit:8,after:null},active)).status,200);
  check('session valid after scoped revocations',(await post('review-session-status',{},active)).status,200);
  await grant.update({status:'revoked'});
  assert.equal((await post('list',{limit:8,after:null},active)).status,403);assert.equal((await post('review-session-status',{},active)).status,401);assert.equal((await post('list',{limit:8,after:null},active)).status,401);
  const crmEvidence={mode:'EMULATOR_ONLY',publicCommit:manifest.commit,adminCommit:pin.adminRef,protectedOperations:crmOperations.length,lifecycle:crmLifecycle,intakeReview,centralOnlineIntakeReview,persistedOnlineIntakeReview,operationsCentre:{pageOnly:true,boundedSnapshotReads:3,backgroundPolling:false,illustrativeMotion:true,communicationFeedConnected:false,operationsFloor:true,recordActivity:true,activityFilterAdditionalRequests:0,onDemandComparisonReads:3,founderSignalsPageOnly:true,autonomousAgentsConnected:false,confirmedAdmissionMetrics:false,scopedReviewReport:true,reportPageCapPerFamily:3,reportAtomicSnapshot:false,reportCoverageVerified:false,reportProductionAuthorized:false},operationsInsights:{pageOnly:true,scopedLeadDashboard:true,additionalUiApiRequests:0,leadAgeOrdering:true,caseWorkload:true,taskDueBuckets:true,realCounsellorDelegation:false},browserWidths:observations.map(x=>x.width),publicIntakeEnabled:false,realContactData:false,communicationsEnabled:false,productionAuthorized:false};
  writeFileSync(new URL('crm-integration.json',evidence),JSON.stringify(crmEvidence,null,2)+'\n');
  console.log('W07.9D CRM '+JSON.stringify(crmEvidence));
  const securityEvidence={mode:'EMULATOR_ONLY',publicCommit:manifest.commit,adminCommit:pin.adminRef,publicFilesVerified:manifest.entries.length,probes:securityChecks,scopedRevocationVerified:true,productionAuthorized:false,publicationEnabled:false,limitations:['Local HTTP and synthetic identity only','No independent penetration test','No production role or IAM validation','No live CRM or publisher','No TLS or distributed session verification']};
  writeFileSync(new URL('enterprise-security-acceptance.json',evidence),JSON.stringify(securityEvidence,null,2)+'\n');
  console.log('W07.9C.5 security '+JSON.stringify({publicFilesVerified:securityEvidence.publicFilesVerified,probes:securityChecks.length,scopedRevocationVerified:true,productionAuthorized:false}));
  const result={mode:pin.mode,publicCommit:manifest.commit,adminCommit:pin.adminRef,publicRoutes:pin.publicRoutes,adminPages:pin.adminPages,observations,actualDemoAuthentication:true,unifiedLocalSession:true,canonicalRevocationDenied:true,scopedRevocationVerified:true,routeSecurityProbes:securityChecks.length,configurationConnectivity:true,intakeConnectivity:true,crossChannelDependenciesDenied:true,publicationEnabled:false,unauthenticatedAndCrossOriginDenied:true,publicPostDenied:true,protectedCrmIntegrated:true,syntheticIntakeReviewVerified:true,publicCrmIntakeAbsent:true,productionSessionAbsent:true,productionAuthorized:false,visualAcceptance:'PENDING_OWNER_REVIEW'};
  writeFileSync(new URL('enterprise-integration.json',evidence),JSON.stringify(result,null,2)+'\n');
  console.log('W07.9C verified '+JSON.stringify(result));
 }
}finally{gateway?.close();if(browser)await browser.close();if(server?.listening)await new Promise(ok=>server.close(ok));await env.close();}
