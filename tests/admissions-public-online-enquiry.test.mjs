import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {programmes,needs,levels,noticeVersion,simplifiedNoticeVersion,simpleLevels,validateEnquiry,normalizeMobile,createEnquiryService,academyOrigin,validateCampusEnquiry,campusOrigin,campusNoticeVersion,campusWebProgrammes,campusWebCampuses} from '../infrastructure/admissions/public-enquiry/functions/contract.mjs';
import {createFirestoreEnquiryStore,collection,rateCollection} from '../infrastructure/admissions/public-enquiry/functions/firestore-store.mjs';
import {createEnquiryHandler} from '../infrastructure/admissions/public-enquiry/functions/handler.mjs';
import {createAppCheckVerifier} from '../infrastructure/admissions/public-enquiry/functions/app-check-boundary.mjs';
import {coachingRoutes,renderCoachingGuide,preparationNeeds} from '../packages/academy/site/online-coaching-routes.mjs';
import {renderOnlineEnquiryForm,renderCoachingEnquiryReview,createOnlineEnquiryTransport,createLimitedUseEnquiryTokenProvider} from '../packages/academy/site/online-enquiry-form.mjs';
import {createFirebaseEnquiryTransport,validateEnquiryWebConfig,firebaseAppName} from '../packages/academy/site/online-enquiry-firebase-bootstrap.mjs';
import {enquiryWebConfig} from '../packages/academy/site/online-enquiry-firebase-config.mjs';
import {createDiagnosticStore,createProductionDiagnosticHandler} from '../infrastructure/admissions/public-enquiry/functions/production-diagnostic.mjs';
import {enquiryRegistration,bindConfiguredEnquiryForm,createConfiguredEnquiryTokenProvider} from '../packages/academy/site/online-enquiry-firebase-entry.mjs';
const request=(extra={})=>({version:1,requestId:randomUUID(),landingPath:'/online-coaching/jee-main/',programme:'jee-main',adultName:'Synthetic Review',mobile:'9999999999',level:'class-11',stream:null,preparationNeed:'build-foundations',adultAttested:true,callbackRequested:true,noticeVersion,...extra});
const client={verified:true,appId:'synthetic-web-app',rateSubject:'fixture-client'};
const policy={enabled:true,retentionDays:30,rateSecret:'synthetic-test-secret-not-used-in-production',now:()=>1800000000000};
function fakeFirestore(){
 const records=new Map();let operations=0;
 const db={collection:n=>({doc:id=>n+'/'+id}),async runTransaction(fn){const staged=new Map(),tx={get:async p=>({exists:records.has(p),data:()=>records.get(p)}),create:(p,v)=>{assert.ok(!records.has(p));staged.set(p,v);},set:(p,v)=>staged.set(p,v)};const result=await fn(tx);for(const [p,v] of staged){records.set(p,v);operations++;}return result;}};
 return {db,records,writes:()=>operations};
}
test('public launch registry and review form agree with strict central contract; no public form',()=>{
 assert.deepEqual(programmes,coachingRoutes.map(r=>r.id));
 assert.deepEqual(needs,[...preparationNeeds,'undecided']);
 for(const r of coachingRoutes){
  const stream=r.id.endsWith('eapcet')?'undecided':null;
  const x=validateEnquiry(request({programme:r.id,landingPath:r.path,stream}));
  assert.equal(x.programme,r.id);assert.equal(x.channel,'online');
  const html=renderOnlineEnquiryForm(r);assert.match(html,/<form id="cf-enquiry-form"/);assert.match(html,/Submit enquiry<\/button>/);assert.match(html,/disabled>Submit enquiry/);
  for(const level of simpleLevels)assert.ok(html.includes('value="'+level+'"'));assert.doesNotMatch(html,/name="(?:adultAttested|preparationNeed|stream)"|<select\b/);
  assert.doesNotMatch(renderCoachingGuide(r),/<form\b|mailto:/);
  assert.throws(()=>renderOnlineEnquiryForm(r,{mode:'public'}));
 }
});
test('reject unknown fields, incorrect programme/stream, absent adult response consent and malformed contacts',()=>{
 for(const extra of [{studentName:'not collected'},{role:'owner'},{marketingAuthorized:true},{canonicalOrganisationId:randomUUID()},{adultAttested:false},{callbackRequested:false},{noticeVersion:'old'},{programme:'neet-ug'},{landingPath:'/surya/'},{landingPath:'/online-coaching/jee-main/?contact=1'},{stream:'mpc'},{mobile:'123'},{mobile:'+911234567890'},{adultName:'<script>'}])assert.throws(()=>validateEnquiry(request(extra)),/INVALID_ENQUIRY/);
 assert.equal(normalizeMobile('99999 99999'),'+919999999999');assert.equal(normalizeMobile('+1 (555) 555-0100'),'+15555550100');
});
test('default-disabled intake, transaction receipt, exact replay and scope isolation',async()=>{
 const fake=fakeFirestore(),store=createFirestoreEnquiryStore(fake.db),x=request();
 await assert.rejects(()=>createEnquiryService({store})(x,client),/INTAKE_UNAVAILABLE/);assert.equal(fake.writes(),0);
 const submit=createEnquiryService({...policy,store});
 await assert.rejects(()=>submit(x,{...client,verified:false}),/VERIFICATION_REQUIRED/);
 const a=await submit(x,client),count=fake.writes();assert.deepEqual(await submit(x,client),a);assert.equal(fake.writes(),count);
 assert.deepEqual(Object.keys(a).sort(),['receipt','state']);assert.equal(a.state,'received');
 const record=fake.records.get(collection+'/'+x.requestId);assert.equal(record.mobile,'+919999999999');assert.equal(record.programme,'jee-main');assert.equal(record.channel,'online');assert.equal(record.contactVerified,false);assert.equal(record.consent.marketingAuthorized,false);assert.ok(record.expiresAt instanceof Date);assert.equal(record.scope.canonicalProgrammeId,null);
 assert.equal(record.expiresAt.getTime()-record.receivedAt.getTime(),30*86400000);
 assert.ok([...fake.records.keys()].filter(k=>k.startsWith(rateCollection+'/')).every(k=>!k.includes(record.mobile)&&/\/[0-9a-f]{64}$/.test(k)));
 await assert.rejects(()=>submit({...x,adultName:'Other Fixture'},client),/REQUEST_CONFLICT/);assert.equal(fake.writes(),count);
 for(let i=0;i<3;i++)await submit(request(),client);
 await assert.rejects(()=>submit(request(),client),/TRY_LATER/);
 assert.equal([...fake.records.keys()].filter(k=>k.startsWith(collection+'/')).length,4);
});
function httpReq({origin=academyOrigin,method='POST',token='synthetic-token',body=request(),type='application/json',originalUrl='/api/public-enquiry'}={}){
 const headers={'Origin':origin,'Content-Type':type,'X-Firebase-AppCheck':token};
 return {method,originalUrl,get:k=>headers[k],rawBody:Buffer.from(JSON.stringify(body)),ip:'fixture-ip'};
}
async function call(handler,req){const result={headers:{}};const res={set:(k,v)=>{result.headers[k]=v;return res;},status:s=>{result.status=s;return res;},json:v=>{result.body=v;return res;},end:()=>res};await handler(req,res);return result;}
test('HTTP boundary rejects foreign origin, wrong content type, missing verification and oversized body; no false receipt',async()=>{
 const fake=fakeFirestore(),submit=createEnquiryService({...policy,store:createFirestoreEnquiryStore(fake.db)});
 const handler=createEnquiryHandler({enabled:true,submit,verifyClient:async token=>token==='synthetic-token'?client:null});
 assert.equal((await call(createEnquiryHandler(),httpReq())).status,503);
 assert.equal((await call(handler,httpReq({origin:'https://example.invalid'}))).status,403);
 assert.equal((await call(handler,httpReq({method:'GET'}))).status,405);
 assert.equal((await call(handler,httpReq({type:'text/plain'}))).status,415);
 assert.equal((await call(handler,httpReq({token:''}))).status,403);
 assert.equal((await call(handler,httpReq({token:'wrong'}))).status,403);
 assert.equal((await call(handler,httpReq({body:{large:'x'.repeat(5000)}}))).status,413);
 assert.equal(fake.writes(),0);
 const x=request(),a=await call(handler,httpReq({body:x}));assert.equal(a.status,201);assert.equal(a.body.state,'received');assert.equal(a.headers['Cache-Control'],'no-store');assert.equal(a.headers['Access-Control-Allow-Origin'],academyOrigin);
 assert.deepEqual((await call(handler,httpReq({body:x}))).body,a.body);
 const error=await call(createEnquiryHandler({enabled:true,verifyClient:async()=>client,submit:async()=>{throw Error('private failure');}}),httpReq());assert.equal(error.status,503);assert.deepEqual(error.body,{error:'INTAKE_UNAVAILABLE'});
});
test('browser transport requires exact Admissions endpoint and an App Check token',async()=>{
 const x=request();let calls=0;
 assert.throws(()=>createOnlineEnquiryTransport({endpoint:'https://example.invalid/api/public-enquiry',getAppCheckToken:async()=>''}));
 const submit=createOnlineEnquiryTransport({endpoint:'https://admissions.tinystepslearning.com/api/public-enquiry',getAppCheckToken:async()=> 'fixture',fetcher:async(url,options)=>{calls++;assert.equal(url,'https://admissions.tinystepslearning.com/api/public-enquiry');assert.equal(options.headers['X-Firebase-AppCheck'],'fixture');assert.equal(options.credentials,'omit');assert.deepEqual(JSON.parse(options.body),x);return {ok:true,json:async()=>({state:'received',receipt:randomUUID()})};}});
 assert.equal((await submit(x)).state,'received');assert.equal(calls,1);
 const blocked=createOnlineEnquiryTransport({endpoint:'https://admissions.tinystepslearning.com/api/public-enquiry',getAppCheckToken:async()=>'',fetcher:async()=>{throw Error('must not call');}});await assert.rejects(()=>blocked(x),/Verification unavailable/);
});

test('sensitive intake consumes App Check tokens and rejects reuse or unknown apps before persistence',async()=>{
 const allowedAppId='1:123456789:web:abcdef1234',consumed=new Set();
 let verifies=0;
 const appCheck={verifyToken:async(token,options)=>{verifies++;assert.deepEqual(options,{consume:true});const alreadyConsumed=consumed.has(token);consumed.add(token);return {appId:token==='wrong-app'?'1:123456789:web:abcdef9999':allowedAppId,alreadyConsumed};}};
 const verifyClient=createAppCheckVerifier({appCheck,allowedAppId,resolveRateSubject:req=>req.ip});
 assert.equal(await verifyClient('untrusted-ip',{ip:'spoofed'}),null);assert.equal(verifies,0);
 assert.equal(await verifyClient('wrong-app',{ip:'192.0.2.1'}),null);
 assert.equal(await createAppCheckVerifier({appCheck:{verifyToken:async()=>({appId:allowedAppId})},allowedAppId,resolveRateSubject:()=> '192.0.2.1'})('missing-consumption-proof',{}),null);
 const fake=fakeFirestore(),submit=createEnquiryService({...policy,store:createFirestoreEnquiryStore(fake.db)}),handler=createEnquiryHandler({enabled:true,verifyClient,submit});
 const x=request(),req=token=>({...httpReq({token,body:x}),ip:'::ffff:192.0.2.1'});
 const first=await call(handler,req('one-use-token'));assert.equal(first.status,201);
 const writes=fake.writes();assert.equal((await call(handler,req('one-use-token'))).status,403);assert.equal(fake.writes(),writes);
 const retry=await call(handler,req('fresh-token'));assert.equal(retry.status,201);assert.deepEqual(retry.body,first.body);assert.equal(fake.writes(),writes);
});
test('limited-use browser provider is project-bound and supplies fresh tokens for an identical retry',async()=>{
 const allowedAppId='1:123456789:web:abcdef1234',appCheck={app:{options:{projectId:'tiny-steps-admissions',appId:allowedAppId}}};
 let issued=0;const seen=[],getLimitedUseToken=async a=>{assert.equal(a,appCheck);return {token:'fresh-'+(++issued)}};
 assert.throws(()=>createLimitedUseEnquiryTokenProvider({appCheck:{app:{options:{projectId:'tiny-steps-academy-7a886',appId:allowedAppId}}},allowedAppId,getLimitedUseToken}));
 assert.throws(()=>createLimitedUseEnquiryTokenProvider({appCheck,allowedAppId:'1:123:web:abcdef',getLimitedUseToken}));
 const getAppCheckToken=createLimitedUseEnquiryTokenProvider({appCheck,allowedAppId,getLimitedUseToken});
 const x=request(),receipt=randomUUID(),send=createOnlineEnquiryTransport({endpoint:'https://admissions.tinystepslearning.com/api/public-enquiry',getAppCheckToken,fetcher:async(_,options)=>{seen.push(options.headers['X-Firebase-AppCheck']);assert.deepEqual(JSON.parse(options.body),x);return {ok:true,json:async()=>({receipt,state:'received'})};}});
 assert.deepEqual(await send(x),await send(x));assert.deepEqual(seen,['fresh-1','fresh-2']);
 const invalid=createLimitedUseEnquiryTokenProvider({appCheck,allowedAppId,getLimitedUseToken:async()=>({token:''})});await assert.rejects(()=>invalid(),/Verification unavailable/);
 assert.throws(()=>createOnlineEnquiryTransport({endpoint:'https://user:pass@admissions.tinystepslearning.com/api/public-enquiry',getAppCheckToken}));
});

test('each full commercial page has a separate noindex form review, never a public form',()=>{
 for(const r of coachingRoutes){
  const html=renderCoachingEnquiryReview(r);
  assert.match(html,/name="robots" content="noindex,nofollow"/);
  assert.match(html,/data-academy-shell="true"/);
  assert.equal((html.match(/<form\b/g)||[]).length,1);
  assert.ok(html.includes('data-programme="'+(r.id==='bitsat-preparation'?'':r.id)+'"'));
  assert.ok(html.indexOf('id="online-enquiry"')<html.indexOf('id="cf-enquiry-form"'));
  assert.ok(html.indexOf('id="cf-enquiry-form"')<html.indexOf('id="free-learning"'));
  assert.doesNotMatch(renderCoachingGuide(r),/<form\b|\/review\.mjs/);
 }
});
test('Firebase bootstrap is lazy, dedicated, config-bound and retries with fresh tokens',async()=>{
 const config={projectId:'tiny-steps-admissions',appId:'1:123456789:web:abcdef1234',apiKey:'AIza'+'x'.repeat(35),recaptchaSiteKey:'fixture_'+ 'x'.repeat(32)};
 assert.throws(()=>validateEnquiryWebConfig({...config,projectId:'tiny-steps-academy-7a886'}));
 assert.throws(()=>validateEnquiryWebConfig({...config,debugToken:'no'}));
 let loads=0,apps=0,checks=0,tokens=0;const seen=[],allApps=[];
 const sdk={getApps:()=>allApps,initializeApp:(options,name)=>{assert.equal(name,firebaseAppName);apps++;const app={options,name};allApps.push(app);return app;},initializeAppCheck:(app,o)=>{assert.equal(app.automaticDataCollectionEnabled,false);assert.equal(o.isTokenAutoRefreshEnabled,false);assert.equal(o.provider.key,config.recaptchaSiteKey);checks++;return {app};},ReCaptchaEnterpriseProvider:class{constructor(key){this.key=key;}},getLimitedUseToken:async()=>({token:'fresh-'+(++tokens)})};
 const transport=createFirebaseEnquiryTransport({config,currentOrigin:'https://academy.tinystepslearning.com',loadSdk:async()=>{loads++;return sdk;},fetcher:async(url,options)=>{seen.push(options.headers['X-Firebase-AppCheck']);return {ok:true,json:async()=>({state:'received',receipt:randomUUID()})};}});
 assert.equal(loads,0);assert.equal(apps,0);assert.equal(tokens,0);
 const x=request();await transport(x);await transport(x);
 assert.deepEqual([loads,apps,checks,tokens],[1,1,1,2]);assert.deepEqual(seen,['fresh-1','fresh-2']);
 assert.throws(()=>createFirebaseEnquiryTransport({config,currentOrigin:'https://example.invalid',loadSdk:async()=>sdk}));
});

test('registered Academy enquiry browser candidate uses the dedicated Admissions app, not the admin app',()=>{
 assert.ok(Object.isFrozen(enquiryWebConfig));
 assert.deepEqual(validateEnquiryWebConfig(enquiryWebConfig),enquiryWebConfig);
 assert.equal(enquiryWebConfig.projectId,'tiny-steps-admissions');
 assert.equal(enquiryWebConfig.appId,'1:528333125571:web:67e757ca3889b49683ef76');
 assert.deepEqual(enquiryRegistration,{projectId:enquiryWebConfig.projectId,appId:enquiryWebConfig.appId});
 assert.equal(typeof bindConfiguredEnquiryForm,'function');
 assert.deepEqual(Object.keys(enquiryWebConfig).sort(),['apiKey','appId','projectId','recaptchaSiteKey']);
 // Importing the configured entry does not initialize Firebase or collect a token.
 for(const r of coachingRoutes)assert.doesNotMatch(renderCoachingGuide(r),/online-enquiry-firebase|<form\b|recaptcha\/enterprise/);
});

test('private diagnostic is default disabled; validates exact payload, consumes tokens and rejects replay before writes',async()=>{
 const appId=enquiryWebConfig.appId,seen=new Set();let verifies=0,probes=0;
 const appCheck={verifyToken:async(token,opts)=>{verifies++;assert.deepEqual(opts,{consume:true});const alreadyConsumed=seen.has(token);seen.add(token);return {appId:token==='wrong'?'1:123:web:abcdef':appId,alreadyConsumed};}};
 const probe=async()=>{probes++;return {created:true,read:true,updated:true,ttlHours:1};};
 const callDiagnostic=async(handler,{token='fixture',body={version:1},method='POST'}={})=>{
  const req={method,rawBody:Buffer.from(JSON.stringify(body)),get:k=>({'Content-Type':'application/json','X-Firebase-AppCheck':token})[k]};
  let status,output;const res={set(){return this;},status(s){status=s;return this;},json(b){output=b;return this;}};
  await handler(req,res);return {status,output};
 };
 assert.equal((await callDiagnostic(createProductionDiagnosticHandler({appCheck,allowedAppId:appId,probe}))).status,503);
 const handler=createProductionDiagnosticHandler({enabled:true,appCheck,allowedAppId:appId,probe});
 assert.equal((await callDiagnostic(handler,{body:{version:1,mobile:'unwanted'}})).status,400);
 assert.equal((await callDiagnostic(handler,{token:''})).status,403);assert.equal(verifies,0);
 assert.equal((await callDiagnostic(handler,{token:'wrong'})).status,403);assert.equal(probes,0);
 assert.deepEqual(await callDiagnostic(handler),{status:200,output:{state:'verified',appCheckConsumed:true,firestore:{created:true,read:true,updated:true,ttlHours:1}}});
 assert.equal((await callDiagnostic(handler)).status,403);assert.equal(probes,1);
 assert.equal((await callDiagnostic(handler,{method:'GET'})).status,405);
 assert.equal((await callDiagnostic(createProductionDiagnosticHandler({enabled:true,allowedAppId:appId,appCheck,probe:async()=>{throw Error('private error');}}),{token:'fresh'})).output.error,'DIAGNOSTIC_TRANSACTION_FAILED');
 assert.equal(typeof createConfiguredEnquiryTokenProvider,'function');
});
test('diagnostic transaction only creates a synthetic TTL counter; no lead data or deletion',async()=>{
 const id=randomUUID(),now=1800000000000,records=new Map(),ops=[];
 const db={collection(name){assert.equal(name,rateCollection);return {doc:key=>{assert.equal(key,'diagnostic-'+id);return key;}};},async runTransaction(fn){return fn({get:async key=>({exists:records.has(key),data:()=>records.get(key)}),create(key,val){assert.ok(!records.has(key));records.set(key,val);ops.push('create');},update(key,val){assert.ok(records.has(key));records.set(key,{...records.get(key),...val});ops.push('update');}});}};
 const probe=createDiagnosticStore(db,{now:()=>now,id:()=>id});assert.deepEqual(await probe(),{created:true,read:true,updated:true,ttlHours:1});
 assert.deepEqual(ops,['create','update']);assert.deepEqual(records.get('diagnostic-'+id),{kind:'synthetic-iam-diagnostic',count:1,expiresAt:new Date(now+3600000)});
 await assert.rejects(()=>probe(),/Diagnostic collision/);
});

import {assertDiagnosticDeployment,assertDiagnosticResult} from '../scripts/run-admissions-private-enquiry-diagnostic.mjs';
test('owner diagnostic preflight refuses public IAM, mismatched service or enabled customer intake',()=>{
 const project=enquiryWebConfig.projectId,region='asia-south1',service='admissionsenquirydiagnostic',uri='https://admissionsenquirydiagnostic-example.a.run.app';
 const env={ADMISSIONS_PUBLIC_ENQUIRY_ENABLED:'false',ADMISSIONS_PUBLIC_ENQUIRY_INGRESS_VERIFIED:'false',ADMISSIONS_ACADEMY_APP_CHECK_APP_ID:enquiryWebConfig.appId,ADMISSIONS_PUBLIC_ENQUIRY_DIAGNOSTIC_ENABLED:'true'};
 const fixture=name=>({name:'projects/'+project+'/locations/'+region+'/functions/'+name,state:'ACTIVE',environment:'GEN_2',serviceConfig:{serviceAccountEmail:'admissions-public-enquiry@tiny-steps-admissions.iam.gserviceaccount.com',environmentVariables:{...env},service:'projects/'+project+'/locations/'+region+'/services/'+service,uri}});
 const diag=fixture('admissionsEnquiryDiagnostic'),intake=fixture('admissionsPublicEnquiry'),run={metadata:{name:service,annotations:{}},status:{url:uri}},policies=[{bindings:[]},{bindings:[]}];
 assert.equal(assertDiagnosticDeployment(diag,intake,run,policies),uri);
 assert.throws(()=>assertDiagnosticDeployment(diag,intake,run,[{bindings:[{members:['allUsers']}]}]));
 assert.throws(()=>assertDiagnosticDeployment(diag,intake,{...run,metadata:{...run.metadata,annotations:{'run.googleapis.com/invoker-iam-disabled':'true'}}},policies));
 assert.throws(()=>assertDiagnosticDeployment(diag,{...intake,serviceConfig:{...intake.serviceConfig,environmentVariables:{...env,ADMISSIONS_PUBLIC_ENQUIRY_ENABLED:'true'}}},run,policies));
 assert.throws(()=>assertDiagnosticDeployment(diag,intake,{...run,status:{url:'https://different.a.run.app'}},policies));
 assertDiagnosticResult(200,{state:'verified',appCheckConsumed:true,firestore:{created:true,read:true,updated:true,ttlHours:1}});
 assert.throws(()=>assertDiagnosticResult(503,{}));
});

import {assertOwnerInvocationPolicy,assertDiagnosticTtl,assertDiagnosticAncestors} from '../scripts/run-admissions-private-enquiry-diagnostic.mjs';
test('diagnostic requires nominated owner and rejects other direct invokers',()=>{
 const owner='owner@example.com',binding={role:'roles/run.invoker',members:['user:'+owner]};
 assert.doesNotThrow(()=>assertOwnerInvocationPolicy(owner,owner,{bindings:[binding]}));
 for(const p of [{bindings:[]},{bindings:[{...binding,condition:{expression:'true'}}]},{bindings:[{...binding,members:[...binding.members,'group:other@example.com']}]},{bindings:[binding,{role:'roles/run.servicesInvoker',members:['allUsers']}]}])assert.throws(()=>assertOwnerInvocationPolicy(owner,owner,p));
 assert.throws(()=>assertOwnerInvocationPolicy(owner,'different@example.com',{bindings:[binding]}));
});
test('diagnostic requires exact active TTL and readable ancestry',()=>{
 const name='projects/'+enquiryWebConfig.projectId+'/databases/(default)/collectionGroups/publicEnquiryRateLimits/fields/expiresAt';
 const field={name,ttlConfig:{state:'ACTIVE'}};
 assert.doesNotThrow(()=>assertDiagnosticTtl([field]));
 for(const data of [null,[],[field,field],[{...field,ttlConfig:{state:'CREATING'}}],[{...field,name:name+'Other'}],[{...field,ttlConfig:{state:'ACTIVE',expirationOffset:'3600s'}}]])assert.throws(()=>assertDiagnosticTtl(data));
 const a=[{type:'project',id:'123'},{type:'folder',id:'456'},{type:'organization',id:'789'}];
 assert.deepEqual(assertDiagnosticAncestors(a),a.slice(1));
 for(const data of [null,[],a.slice(1),[...a,a[1]],[a[0],{type:'unknown',id:'123'}]])assert.throws(()=>assertDiagnosticAncestors(data));
});

import {readFileSync as readDependencyManifest} from 'node:fs';
test('supplemental CI installs preserve the locked Rollup version and native packages',()=>{
 const root=JSON.parse(readDependencyManifest(new URL('../package.json',import.meta.url),'utf8'));
 const locked=JSON.parse(readDependencyManifest(new URL('../package-lock.json',import.meta.url),'utf8'));
 const rollup=locked.packages['node_modules/rollup'];
 assert.match(root.overrides?.rollup??'',/^[0-9]+[.][0-9]+[.][0-9]+$/);
 assert.equal(root.overrides.rollup,rollup.version);
 const natives=Object.entries(rollup.optionalDependencies??{}).filter(([name])=>name.startsWith('@rollup/rollup-'));
 assert.ok(natives.length>0);
 for(const [name,version] of natives){assert.equal(version,rollup.version);assert.equal(locked.packages['node_modules/'+name]?.version,rollup.version);}
});

import {planOnlineEnquiryRouting} from '../packages/academy/site/online-enquiry-release-plan.mjs';
test('R13 routing proposal preserves production configs and owner route; refuses precedence drift',()=>{
 const academy=JSON.parse(readDependencyManifest(new URL('../firebase.academy-public.json',import.meta.url),'utf8'));
 const admissions=JSON.parse(readDependencyManifest(new URL('../firebase.admissions-multibrand-public.json',import.meta.url),'utf8'));
 const before=JSON.stringify([academy,admissions]),p=planOnlineEnquiryRouting(academy,admissions);
 assert.equal(JSON.stringify([academy,admissions]),before);
 assert.equal(p.productionAuthorized,false);assert.equal(p.publicIntakeEnabled,false);assert.equal(p.academy.providerCspVerified,false);
 assert.deepEqual(p.academy.scope,canonicalEnquiryEntries);
 const unified=structuredClone(academy);unified.hosting.redirects=coachingRedirects.map(x=>({...x}));assert.deepEqual(planOnlineEnquiryRouting(unified,admissions).academy.scope,canonicalEnquiryEntries);
 unified.hosting.redirects[0].destination='/unknown/';assert.throws(()=>planOnlineEnquiryRouting(unified,admissions));
 assert.match(p.academy.apiOnlyCsp,/connect-src https:\/\/admissions[.]tinystepslearning[.]com;/);
 assert.ok(p.academy.apiOnlyCsp.includes("form-action 'none'"));assert.ok(p.academy.apiOnlyCsp.includes("script-src 'self'"));
 assert.deepEqual(p.admissions.proposedExactRewrite,{source:'/api/public-enquiry',function:{functionId:'admissionsPublicEnquiry',region:'asia-south1'}});
 assert.equal(p.admissions.preserveOwnerRewrite.source,'/surya/api/session');
 for(const mutate of [a=>a.hosting.rewrites.unshift({source:'**',destination:'/index.html'}),a=>a.hosting.redirects.unshift({regex:'^/api/.*',destination:'/',type:301}),a=>a.hosting.site='other']){const other=structuredClone(admissions);mutate(other);assert.throws(()=>planOnlineEnquiryRouting(academy,other));}
 const changed=structuredClone(academy);changed.hosting.headers[0].headers.find(h=>h.key==='Content-Security-Policy').value+="; connect-src *";assert.throws(()=>planOnlineEnquiryRouting(changed,admissions));
});

import {isEnquiryCurrent,isEnquiryReplayable,privacyReleaseApproved} from '../infrastructure/admissions/public-enquiry/functions/lifecycle.mjs';
import {planEnquiryHandoff,offlineEnquiryInventory,summarizeOnlineEnquiryReview} from '../scripts/admissions-enquiry-roadmap-review.mjs';
test('R14 production privacy gate requires explicit approved notice and customer TTL',()=>{
 const env={ADMISSIONS_PUBLIC_ENQUIRY_PRIVACY_APPROVED:'true',ADMISSIONS_PUBLIC_ENQUIRY_CUSTOMER_TTL_VERIFIED:'true',ADMISSIONS_PUBLIC_ENQUIRY_APPROVED_NOTICE_VERSION:noticeVersion};
 assert.equal(privacyReleaseApproved(env,noticeVersion,30),true);
 for(const k of Object.keys(env))assert.equal(privacyReleaseApproved({...env,[k]:undefined},noticeVersion,30),false);
 for(const days of [0,366,1.5,'30'])assert.equal(privacyReleaseApproved(env,noticeVersion,days),false);
});
test('R14 expired replay returns no receipt before eventual TTL cleanup',async()=>{
 const fake=fakeFirestore(),store=createFirestoreEnquiryStore(fake.db),x=request();let now=1800000000000;
 const submit=createEnquiryService({...policy,store,retentionDays:1,now:()=>now});
 await submit(x,client);
 const record=fake.records.get(collection+'/'+x.requestId),writes=fake.writes();
 assert.equal(isEnquiryCurrent(record,now),true);
 now+=86400000;
 assert.equal(isEnquiryCurrent(record,now),false);
 await assert.rejects(()=>submit(x,client),e=>e.code==='REQUEST_EXPIRED'&&e.status===410);
 assert.equal(fake.writes(),writes);
 assert.equal(isEnquiryCurrent({...record,expiresAt:null},now),false);
});
test('R15 and R16 keep online and institutional routing separate with canonical mapping held',()=>{
 const online=planEnquiryHandoff({origin:academyOrigin,path:'/online-coaching/jee-advanced/'});
 assert.equal(online.channel,'online');assert.equal(online.interestKey,'jee-advanced');assert.equal(online.reviewInterest,'jee');assert.equal(online.deliveryEnabled,false);
 const rows=offlineEnquiryInventory();assert.ok(rows.length>0);
 assert.ok(rows.every(r=>r.channel==='physical'&&r.canonicalOrganisationId===null&&r.canonicalCampusId===null&&r.deliveryEnabled===false&&r.productionAuthorized===false));
 assert.ok(rows.some(r=>r.campusSourceKey!==null&&r.routeState==='CAMPUS_MAPPING_HELD'));
 assert.throws(()=>planEnquiryHandoff({origin:academyOrigin,path:'/sri-raama/'}));
 assert.throws(()=>planEnquiryHandoff({origin:'https://admissions.tinystepslearning.com',path:'/sri-raama/',preparationNeed:'revision-practice'}));
});
test('R17 bounded review aggregates accepted intake only, no contact or conversion claims',async()=>{
 const fake=fakeFirestore(),submit=createEnquiryService({...policy,store:createFirestoreEnquiryStore(fake.db)}),x=request();await submit(x,client);
 const r=fake.records.get(collection+'/'+x.requestId),now=policy.now();
 const result=summarizeOnlineEnquiryReview([r,r,{...r,requestId:randomUUID(),expiresAt:new Date(now)},{...r,requestId:randomUUID(),channel:'physical'},{...r,requestId:randomUUID(),consent:{...r.consent,marketingAuthorized:true}}],{now});
 assert.deepEqual(result,{mode:'BOUNDED_INTAKE_REVIEW_ONLY',productionAuthorized:false,conversionRate:null,received:1,excluded:4,byProgramme:[{programme:'jee-main',received:1}]});
 assert.ok(!JSON.stringify(result).includes(r.mobile));assert.ok(!JSON.stringify(result).includes(r.requestId));assert.ok(!JSON.stringify(result).includes(r.adultName));
 assert.throws(()=>summarizeOnlineEnquiryReview(Array(501).fill(r),{now}));
});

test('R17 aggregation accepts every registered programme and undecided preparation preference',async()=>{
 const fake=fakeFirestore(),submit=createEnquiryService({...policy,store:createFirestoreEnquiryStore(fake.db)});
 for(const [i,programme] of programmes.entries())await submit(request({programme,landingPath:'/online-coaching/'+programme+'/',stream:programme.endsWith('eapcet')?'undecided':null,preparationNeed:'undecided',mobile:'99999999'+String(i).padStart(2,'0')}),client);
 const records=[...fake.records.entries()].filter(([key])=>key.startsWith(collection+'/')).map(([,row])=>row);
 const result=summarizeOnlineEnquiryReview(records,{now:policy.now()});assert.equal(result.received,programmes.length);assert.equal(result.excluded,0);assert.equal(result.byProgramme.length,programmes.length);assert.ok(result.byProgramme.every(x=>x.received===1));
});

test('R14 exact concurrent replay survives reverse commit order without weakening expiry',async()=>{
 const fake=fakeFirestore(),store=createFirestoreEnquiryStore(fake.db),x=request(),base=policy.now();
 let release,arrived;const gate=new Promise(ok=>{release=ok;}),waiting=new Promise(ok=>{arrived=ok;});
 const earlier=createEnquiryService({...policy,now:()=>base,store:{async accept(args){arrived();await gate;return store.accept(args);}}});
 const later=createEnquiryService({...policy,now:()=>base+1,store});
 const pending=earlier(x,client);await waiting;
 const winner=await later(x,client),writes=fake.writes();release();
 assert.deepEqual(await pending,winner);assert.equal(fake.writes(),writes);
 const record=fake.records.get(collection+'/'+x.requestId);
 assert.equal(isEnquiryCurrent(record,base),false);
 assert.equal(isEnquiryReplayable(record,base),true);
 assert.equal(isEnquiryReplayable({...record,receivedAt:new Date(base+5001)},base),false);
 assert.equal(isEnquiryReplayable({...record,receivedAt:record.expiresAt},base),false);
 assert.equal(isEnquiryReplayable(record,record.expiresAt.getTime()),false);
 await assert.rejects(()=>earlier({...x,adultName:'Other Fixture'},client),/REQUEST_CONFLICT/);
});
test('R14 delayed replay rechecks expiry at transaction time',async()=>{
 const fake=fakeFirestore(),store=createFirestoreEnquiryStore(fake.db),x=request(),base=policy.now();
 const submit=createEnquiryService({...policy,store,retentionDays:1,now:()=>base});await submit(x,client);
 let calls=0;const delayed=createEnquiryService({...policy,store,retentionDays:1,now:()=>++calls===1?base+1:base+86400000});
 const writes=fake.writes();await assert.rejects(()=>delayed(x,client),e=>e.status===410&&e.code==='REQUEST_EXPIRED');
 assert.equal(fake.writes(),writes);
});

import {stageDisabledEnquiryRouting} from '../packages/academy/site/online-enquiry-release-plan.mjs';
import {composeHeldAcademyEnquiryForm} from '../packages/academy/site/online-enquiry-form.mjs';
import {checkRoutingResponse} from '../scripts/admissions-enquiry-routing-stage.mjs';
test('R13 stages only exact disabled rewrite, rejects static route collisions',()=>{
 const academy=JSON.parse(readDependencyManifest(new URL('../firebase.academy-public.json',import.meta.url),'utf8')),admissions=JSON.parse(readDependencyManifest(new URL('../firebase.admissions-multibrand-public.json',import.meta.url),'utf8'));
 const before=JSON.stringify(admissions),x=stageDisabledEnquiryRouting(academy,admissions,[{path:'index.html'},{path:'surya/index.html'}]);
 assert.equal(JSON.stringify(admissions),before);assert.equal(x.publicIntakeEnabled,false);assert.equal(x.productionAuthorized,false);
 assert.deepEqual(x.config.hosting.rewrites,[...admissions.hosting.rewrites,{source:'/api/public-enquiry',function:{functionId:'admissionsPublicEnquiry',region:'asia-south1'}}]);
 const restored=structuredClone(x.config);restored.hosting.rewrites.pop();assert.deepEqual(restored,admissions);
 for(const path of ['api','api/public-enquiry','api/public-enquiry.html','api/public-enquiry/index.html','API/PUBLIC-ENQUIRY/index.html','../index.html'])assert.throws(()=>stageDisabledEnquiryRouting(academy,admissions,[{path}]));
});
test('R13 disabled route verification rejects redirects, cacheable responses and wrong CORS',()=>{
 const headers=new Headers({'cache-control':'no-store','x-robots-tag':'noindex, nofollow','vary':'Origin','access-control-allow-origin':academyOrigin});
 const response={status:503,headers,redirected:false,body:{error:'INTAKE_UNAVAILABLE'}},expected={status:503,error:'INTAKE_UNAVAILABLE',allow:true};
 checkRoutingResponse(response,expected);assert.throws(()=>checkRoutingResponse({...response,status:301},expected));assert.throws(()=>checkRoutingResponse({...response,redirected:true},expected));
 for(const key of ['cache-control','x-robots-tag','vary','access-control-allow-origin']){const h=new Headers(headers);h.delete(key);assert.throws(()=>checkRoutingResponse({...response,headers:h},expected));}
});
test('Academy held form candidate keeps original contact and is not activated',()=>{
 const h='<main><section id="online-enquiry"><a href="https://wa.me/123">WhatsApp</a></section><p>Learning</p></main>';
 for(const r of coachingRoutes.filter(r=>r.id!=='bitsat-preparation')){const v=composeHeldAcademyEnquiryForm(h,r);assert.match(v,/fieldset disabled/);assert.match(v,/not yet accepting submissions/);assert.match(v,/https:\/\/wa.me\/123/);assert.ok(v.includes('<p>Learning</p>'));assert.doesNotMatch(v,/<script\b/);assert.throws(()=>composeHeldAcademyEnquiryForm(v,r));}
 assert.throws(()=>composeHeldAcademyEnquiryForm(h,coachingRoutes.find(r=>r.id==='bitsat-preparation')));
});

import {renderOnlineEnquiryCta,composeOnlineEnquiryCta} from '../packages/academy/site/online-enquiry-form.mjs';
test('simplified v2 accepts explicit programme and class, records no false adult attestation, retains exact landing path',async()=>{
 const x={version:2,requestId:randomUUID(),landingPath:'/online-coaching/jee-main/',programme:'neet-ug',adultName:'Synthetic Review',mobile:'9999999999',level:'class-12',callbackRequested:true,noticeVersion:simplifiedNoticeVersion};
 const fake=fakeFirestore(),submit=createEnquiryService({...policy,store:createFirestoreEnquiryStore(fake.db)});
 const first=await submit(x,client);assert.deepEqual(await submit(x,client),first);
 const record=fake.records.get(collection+'/'+x.requestId);assert.equal(record.programme,'neet-ug');assert.equal(record.landingPath,x.landingPath);assert.equal(record.preparationNeed,null);assert.equal(record.stream,null);assert.equal(record.consent.adultAttested,null);assert.equal(record.consent.noticeVersion,simplifiedNoticeVersion);assert.equal(record.marketingAuthorized,false);
 assert.equal(summarizeOnlineEnquiryReview([record],{now:policy.now()}).received,1);
 for(const extra of [{programme:'bitsat-preparation'},{level:'unsure'},{adultAttested:true},{preparationNeed:'undecided'},{stream:'mpc'},{callbackRequested:false},{noticeVersion},{landingPath:'/sri-raama/'},{channel:'physical'}])assert.throws(()=>validateEnquiry({...x,...extra}));
});
test('public CTA-only preview has no form or network adapter, six programme and five class choices, no enabled contacts',()=>{
 for(const r of [null,...coachingRoutes.filter(x=>x.id!=='bitsat-preparation')]){const h=renderOnlineEnquiryCta(r);assert.equal((h.match(/name="programme"/g)||[]).length,6);assert.equal((h.match(/name="level"/g)||[]).length,5);assert.equal((h.match(/type="checkbox"/g)||[]).length,1);assert.match(h,/name="adultName"[^>]* disabled/);assert.match(h,/name="mobile"[^>]* disabled/);assert.match(h,/type="submit" disabled/);assert.doesNotMatch(h,/<form\b|<script\b|<select\b|name="(?:preparationNeed|adultAttested|stream)"|bitsat-preparation/);}
 const r=coachingRoutes[0],h=composeOnlineEnquiryCta(renderCoachingGuide(r),r);assert.match(h,/id="online-enquiry-preview"/);assert.match(h,/Chat on WhatsApp/);assert.throws(()=>composeOnlineEnquiryCta(h,r));
});

test('held form staging replaces CTA preview rather than duplicating controls',()=>{const r=coachingRoutes[0],preview=composeOnlineEnquiryCta(renderCoachingGuide(r),r),held=composeHeldAcademyEnquiryForm(preview,r);assert.equal((held.match(/id="cf-enquiry-form"/g)||[]).length,1);assert.doesNotMatch(held,/id="online-enquiry-preview"/);assert.match(held,/fieldset disabled/);});

test('commercial CTA is compact, closed by default, contact fields precede choices; prices held',()=>{for(const r of coachingRoutes.filter(x=>x.id!=='bitsat-preparation')){const h=composeOnlineEnquiryCta(renderCoachingGuide(r),r);assert.match(h,/popover="auto" role="dialog"/);assert.match(h,/<button type="button" class="cf-primary cf-open-enquiry" popovertarget="online-enquiry-preview" aria-haspopup="dialog">Enquire about online coaching<\/button>/);assert.ok(h.indexOf('name="adultName"')<h.indexOf('name="programme"'));assert.match(h,/id="online-courses"/);assert.match(h,/Request course fees/);assert.match(h,/id="learning-experience"/);assert.match(h,/cf-admissions-art/);assert.doesNotMatch(h,/₹|<form\b/);}});

test('public overlay contains only prebuilt programme-specific WhatsApp drafts and a generic fallback',()=>{const h=renderOnlineEnquiryCta();assert.equal((h.match(/data-wa-programme="/g)||[]).length,7);for(const r of coachingRoutes.filter(x=>x.id!=='bitsat-preparation')){assert.ok(h.includes('data-wa-programme="'+r.id+'"'));assert.ok(h.includes('href="'+enquiryHref(r)+'"'));}assert.doesNotMatch(h,/<script\b|<form\b/);});

import {enquiryHref} from '../packages/academy/site/online-coaching-routes.mjs';

import {canonicalEnquiryEntries,coachingRedirects} from '../packages/academy/site/canonical-enquiry-experience.mjs';
import {canonicalEnquiryPaths} from '../infrastructure/admissions/public-enquiry/functions/contract.mjs';
test('canonical Academy entries agree across public renderer, backend and secure routing',()=>{
 assert.deepEqual(new Set(canonicalEnquiryPaths),new Set(canonicalEnquiryEntries));
 for(const landingPath of canonicalEnquiryEntries){const input={version:2,requestId:randomUUID(),landingPath,programme:'neet-ug',adultName:'Synthetic Review',mobile:'9999999999',level:'class-12',callbackRequested:true,noticeVersion:simplifiedNoticeVersion};assert.equal(validateEnquiry(input).landingPath,landingPath);}
 for(const r of coachingRoutes.filter(x=>x.id!=='bitsat-preparation'))assert.ok(renderOnlineEnquiryForm(r,{canonicalEntry:true}).includes('data-landing-path="'+r.entry+'"'));
});

import {familyNoticeVersion} from '../infrastructure/admissions/public-enquiry/functions/contract.mjs';
test('family v3 persists required student name, explicit consent, normalized contact and exact replay',async()=>{
 const x={version:3,requestId:randomUUID(),landingPath:'/jee/',programme:'neet-ug',adultName:'  Synthetic   Guardian ',studentName:'  Synthetic   Learner ',mobile:'9999999999',level:'class-12',adultAttested:true,callbackRequested:true,noticeVersion:familyNoticeVersion};
 const fake=fakeFirestore(),submit=createEnquiryService({...policy,store:createFirestoreEnquiryStore(fake.db)});
 const first=await submit(x,client);const writes=fake.writes();assert.deepEqual(await submit(x,client),first);assert.equal(fake.writes(),writes);
 const row=fake.records.get(collection+'/'+x.requestId);assert.equal(row.adultName,'Synthetic Guardian');assert.equal(row.studentName,'Synthetic Learner');assert.equal(row.mobile,'+919999999999');assert.equal(row.consent.adultAttested,true);assert.equal(row.consent.noticeVersion,familyNoticeVersion);assert.equal(row.contactVerified,false);
 await assert.rejects(()=>submit({...x,studentName:'Different Learner'},client),/REQUEST_CONFLICT/);
 const summary=summarizeOnlineEnquiryReview([row],{now:policy.now()});assert.equal(summary.received,1);assert.doesNotMatch(JSON.stringify(summary),/Synthetic|9999999999/);
 for(const bad of [{studentName:''},{studentName:'123'},{studentName:'<script>'},{studentName:'A'.repeat(81)},{adultAttested:false},{callbackRequested:false},{noticeVersion:simplifiedNoticeVersion},{landingPath:'/online-coaching/jee-main/'},{programme:'bitsat-preparation'},{marketingAuthorized:true}])assert.throws(()=>validateEnquiry({...x,...bad}),/INVALID_ENQUIRY/);
 const missing={...x};delete missing.studentName;assert.throws(()=>validateEnquiry(missing),/INVALID_ENQUIRY/);
 for(const landingPath of canonicalEnquiryPaths)assert.equal(validateEnquiry({...x,landingPath}).landingPath,landingPath);
});

test('exact original enquiry request target enforced even while disabled; no CORS, token or database access on aliases',async()=>{
 let verifies=0,writes=0;const enabled=createEnquiryHandler({enabled:true,verifyClient:async()=>{verifies++;return client;},submit:async()=>{writes++;return {state:'received',receipt:randomUUID()};}});
 for(const originalUrl of ['/api/public-enquiry/','/api/public-enquiry-other','/api/public-enquiry?x=1','/api/public-enquiry?','/api//public-enquiry','/api/%70ublic-enquiry','/api/public-enquiry%2F','/API/public-enquiry','/','',null])for(const method of ['POST','OPTIONS','GET'])for(const handler of [enabled,createEnquiryHandler()]){const response=await call(handler,httpReq({originalUrl,method}));assert.equal(response.status,404);assert.deepEqual(response.body,{error:'PATH_DENIED'});assert.equal(response.headers['Cache-Control'],'no-store');assert.equal(response.headers['Access-Control-Allow-Origin'],undefined);}
 const missing=httpReq();delete missing.originalUrl;assert.equal((await call(enabled,missing)).status,404);
 const forged={...httpReq({originalUrl:'/'}),get:k=>k==='X-Original-URL'?'/api/public-enquiry':httpReq().get(k)};assert.equal((await call(enabled,forged)).status,404);
 assert.equal(verifies,0);assert.equal(writes,0);assert.equal((await call(createEnquiryHandler(),httpReq())).status,503);assert.equal((await call(enabled,httpReq({method:'OPTIONS'}))).status,204);assert.equal((await call(enabled,httpReq())).status,201);assert.equal(verifies,1);assert.equal(writes,1);
});

import {planFamilyIntakeBrowserPolicy,compareFamilyIntakeInventory,isFamilyProviderProbeDestination,overlayFamilyIntakeDialog} from '../packages/academy/site/online-enquiry-release-plan.mjs';
test('family provider policy is explicit, candidate-only, and retains strict baseline controls',()=>{
 const academy=JSON.parse(readDependencyManifest(new URL('../firebase.academy-public.json',import.meta.url),'utf8')),admissions=JSON.parse(readDependencyManifest(new URL('../firebase.admissions-multibrand-public.json',import.meta.url),'utf8'));
 academy.hosting.public='site';academy.hosting.redirects=coachingRedirects.map(x=>({...x}));
 const before=JSON.stringify(academy),p=planFamilyIntakeBrowserPolicy(academy,admissions);
 assert.equal(JSON.stringify(academy),before);assert.equal(p.deployAuthorized,false);assert.equal(p.providerCspVerified,false);
 assert.match(p.providerCsp,/script-src 'self' https:\/\/www.google.com\/recaptcha\/ https:\/\/www.gstatic.com\/recaptcha\//);
 assert.equal(p.providerCsp.split('; ').find(x=>x.startsWith('connect-src ')),'connect-src https://admissions.tinystepslearning.com/api/public-enquiry https://www.google.com/recaptcha/ https://firebaseappcheck.googleapis.com/ https://content-firebaseappcheck.googleapis.com/');
 assert.match(p.providerCsp,/frame-src https:\/\/www.google.com\/recaptcha\/ https:\/\/recaptcha.google.com\/recaptcha\//);
 for(const directive of ["object-src 'none'","form-action 'none'","frame-ancestors 'none'","base-uri 'none'","style-src 'self'"])assert.ok(p.providerCsp.includes(directive));
 assert.doesNotMatch(p.providerCsp,/unsafe-inline|unsafe-eval|\*/);
 const restored=structuredClone(p.config);restored.hosting.headers[0].headers.find(h=>h.key==='Content-Security-Policy').value=p.baselineCsp;assert.deepEqual(restored,academy);
 for(const change of [a=>a.hosting.public='wrong',a=>a.hosting.headers[0].headers.find(h=>h.key==='Content-Security-Policy').value+="; img-src *",a=>a.hosting.redirects.pop()]){const x=structuredClone(academy);change(x);assert.throws(()=>planFamilyIntakeBrowserPolicy(x,admissions));}
});
test('owner provider probe permits only the exact API and declared HTTPS provider sources',()=>{
 for(const url of ['https://admissions.tinystepslearning.com/api/public-enquiry','https://firebaseappcheck.googleapis.com/v1/example','https://content-firebaseappcheck.googleapis.com/v1/example','https://www.google.com/recaptcha/enterprise.js','https://www.gstatic.com/recaptcha/example','https://recaptcha.google.com/recaptcha/example'])assert.equal(isFamilyProviderProbeDestination(new URL(url)),true,url);
 for(const url of ['https://admissions.tinystepslearning.com/api/public-enquiry/','https://admissions.tinystepslearning.com/api/public-enquiry?q=1','http://content-firebaseappcheck.googleapis.com/v1/example','https://content-firebaseappcheck.googleapis.com.evil.example/v1/example','https://content-firebaseappcheck.googleapis.com:8443/v1/example','https://other.googleapis.com/v1/example','https://www.google.com/search','https://x@content-firebaseappcheck.googleapis.com/v1/example'])assert.equal(isFamilyProviderProbeDestination(new URL(url)),false,url);
});
test('family release inventory refuses unrelated changes, missing files and mixed source',()=>{
 const hash='a'.repeat(64),updated='b'.repeat(64),sourceHead='c'.repeat(40),file=(path,sha256=hash)=>({path,sha256});
 const entries=canonicalEnquiryPaths.flatMap(p=>[p==='/'?'index.html':p.slice(1)+'index.html','academy-shell-routes/'+(p==='/'?'home':p.slice(1,-1))+'.js']);
 const normal={mode:'UNIFIED_STUDENT_PUBLIC_CANDIDATE_NO_DEPLOYMENT',sourceHead,deployAuthorized:false,routes:786,indexable:786,held:0,onlineEnquiryCta:{mode:'CANONICAL_WHATSAPP_SINGLE_SCREEN'},indexNowKeyFile:file(hash+'.txt'),files:[...entries.map(p=>file(p)),file('sitemap.xml'),file('robots.txt'),file('jee/physics/index.html'),file(hash+'.txt')]};
 const sdk={mode:'ISOLATED_BROWSER_SDK_CANDIDATE',sourceHead,productionAuthorized:false,liveAppCheckVerified:false,firebaseVersion:'13.4.0',files:[file('online-enquiry-firebase.mjs'),file('sdk-example.mjs')]};
 const family={...normal,mode:'FAMILY_INTAKE_REHEARSAL_NO_DEPLOYMENT',onlineEnquiryCta:{mode:'CANONICAL_FAMILY_FORM_REHEARSAL',secureAdapterIncluded:true,productionAuthorized:false},indexNowKeyFile:null,files:[...normal.files.filter(f=>f.path!==normal.indexNowKeyFile.path).map(f=>entries.includes(f.path)?file(f.path,updated):f),...sdk.files.map(f=>file('academy-enquiry/'+f.path,f.sha256))]};
 assert.deepEqual(compareFamilyIntakeInventory(normal,family,sdk),{canonicalDocuments:7,canonicalPayloads:7,sdkFiles:2,unchangedPublicInventory:true,indexNowKeyRestored:true});
 for(const mutate of [f=>f.sourceHead='wrong',f=>f.files.find(x=>x.path==='sitemap.xml').sha256=updated,f=>f.files.find(x=>x.path==='jee/physics/index.html').sha256=updated,f=>f.files.pop(),f=>f.files.push(file('extra.mjs')),f=>f.files.find(x=>x.path==='index.html').sha256=hash]){const x=structuredClone(family);mutate(x);assert.throws(()=>compareFamilyIntakeInventory(normal,x,sdk));}
});

import {registeredAcademyEnquiryAppId,familyIntakeActivationApproved} from '../infrastructure/admissions/public-enquiry/functions/lifecycle.mjs';
import {validateFamilyReleaseApprovals,verifyFamilyTtlPolicies,validateProviderProbe,assertDisabledFamilyFunction,planFamilyActivation} from '../scripts/admissions-family-intake-activation-review.mjs';
test('family activation fails closed on every missing gate and wrong registered App Check app',()=>{
 const env={ADMISSIONS_PUBLIC_ENQUIRY_ENABLED:'true',ADMISSIONS_PUBLIC_ENQUIRY_INGRESS_VERIFIED:'true',ADMISSIONS_ACADEMY_APP_CHECK_APP_ID:registeredAcademyEnquiryAppId,ADMISSIONS_PUBLIC_ENQUIRY_FAMILY_CONSENT_VERIFIED:'true',ADMISSIONS_PUBLIC_ENQUIRY_PRIVACY_APPROVED:'true',ADMISSIONS_PUBLIC_ENQUIRY_CUSTOMER_TTL_VERIFIED:'true',ADMISSIONS_PUBLIC_ENQUIRY_APPROVED_NOTICE_VERSION:familyNoticeVersion};
 const policy={noticeVersion:familyNoticeVersion,retentionDays:30,production:true};
 assert.equal(familyIntakeActivationApproved(env,policy),true);
 for(const k of Object.keys(env))assert.equal(familyIntakeActivationApproved({...env,[k]:undefined},policy),false,k);
 assert.equal(familyIntakeActivationApproved({...env,ADMISSIONS_ACADEMY_APP_CHECK_APP_ID:'1:123:web:abcd'},policy),false);
 assert.equal(familyIntakeActivationApproved(env,{...policy,production:false}),false);
 assert.equal(familyIntakeActivationApproved(env,{...policy,retentionDays:366}),false);
});
test('owner activation preflight preserves disabled staging; denies stale, mismatched, incomplete and unsafe release evidence',()=>{
 const sourceHead='a'.repeat(40),now=Date.parse('2027-02-01T12:00:00Z'),providerCsp='candidate policy';
 const approval={sourceHead,noticeVersion:familyNoticeVersion,retentionDays:30,privacyApprovalReference:'review-privacy-01',familyConsentVerificationReference:'review-consent-02',trustedIngressReviewReference:'review-ingress-03',operatorAccessReviewReference:'review-access-04',rollbackReviewReference:'review-rollback-05'};
 const probe={mode:'OWNER_LOCAL_PROVIDER_CSP_PROBE',sourceHead,verifiedAt:new Date(now-1000).toISOString(),providerCspSha256:createHash('sha256').update(providerCsp).digest('hex'),realLimitedUseTokenAcquired:true,browserCorsVerified:true,localEnforcedCspVerified:true,liveHostingCspVerified:false,publicIntakeEnabled:false,customerRecordsCreated:0,trustedIngressVerified:false};
 const fields=['publicEnquiryRateLimits','publicEnquiries'].map(group=>({name:'projects/tiny-steps-admissions/databases/(default)/collectionGroups/'+group+'/fields/expiresAt',ttlConfig:{state:'ACTIVE'}}));
 const functionDescription={name:'projects/tiny-steps-admissions/locations/asia-south1/functions/admissionsPublicEnquiry',state:'ACTIVE',environment:'GEN_2',serviceConfig:{serviceAccountEmail:'admissions-public-enquiry@tiny-steps-admissions.iam.gserviceaccount.com',revision:'revision-1',uri:'https://example.run.app',environmentVariables:{ADMISSIONS_PUBLIC_ENQUIRY_ENABLED:'false',ADMISSIONS_PUBLIC_ENQUIRY_INGRESS_VERIFIED:'false',ADMISSIONS_ACADEMY_APP_CHECK_APP_ID:registeredAcademyEnquiryAppId},secretEnvironmentVariables:[{key:'ADMISSIONS_PUBLIC_ENQUIRY_RATE_SECRET',secret:'ADMISSIONS_PUBLIC_ENQUIRY_RATE_SECRET'}]}};
 const routing={mode:'OWNER_RUN_DISABLED_ROUTING_VERIFICATION',exactRewriteVerified:true,corsVerified:true,slashAliasDenied:true,nearPathDenied:true,queryTargetDenied:true,publicIntakeEnabled:false,customerRecordsCreated:0};
 const args={approval,sourceHead,providerCsp,probe,fields,functionDescription,routing,now};const result=planFamilyActivation(args);
 assert.equal(result.activationAuthorized,false);assert.equal(result.deployAuthorized,false);assert.equal(result.liveHostingCspVerified,false);assert.equal(result.trustedIngressIndependentlyVerified,false);assert.equal(result.stagingEnvironment.ADMISSIONS_PUBLIC_ENQUIRY_ENABLED,'false');assert.equal(result.rollbackEnvironment.ADMISSIONS_PUBLIC_ENQUIRY_ENABLED,'false');assert.equal(result.expectedActivationEnvironment.ADMISSIONS_PUBLIC_ENQUIRY_ENABLED,'true');
 for(const mutate of [x=>x.approval.sourceHead='wrong',x=>x.approval.familyConsentVerificationReference='pending',x=>x.approval.retentionDays=0,x=>x.probe.verifiedAt=new Date(now-86400001).toISOString(),x=>x.probe.providerCspSha256='bad',x=>x.fields.pop(),x=>x.fields[0].ttlConfig.state='CREATING',x=>x.functionDescription.serviceConfig.environmentVariables.ADMISSIONS_PUBLIC_ENQUIRY_ENABLED='true',x=>x.functionDescription.serviceConfig.secretEnvironmentVariables=[],x=>x.routing.slashAliasDenied=false,x=>x.routing.customerRecordsCreated=1]){const input=structuredClone(args);mutate(input);assert.throws(()=>planFamilyActivation(input));}
});

import {createHash} from 'node:crypto';

// CF-R24: retain exact request-target regression coverage.

// The full-learning overlay must not replace programme questions, assets or navigation.
test('full-learning family dialog overlay preserves all non-enquiry HTML and payload fields',()=>{
 for(const path of canonicalEnquiryPaths){
  const normal=renderCanonicalEnquiry(path).dialog,family=renderCanonicalEnquiry(path,{familyIntakeCandidate:true}).dialog;
  const before='<main>Learning content</main>'+normal+'<section data-priority-path="'+path+'">Questions</section>';
  const expected=before.replace(normal,family);
  assert.equal(overlayFamilyIntakeDialog(path,before),expected);
  const data={path,body:before,styles:['/learning-lab/assets/programme-question-priorities.css'],scripts:['/assets/learning.js'],title:'Programme',schema:['{}']};
  const source='export default '+JSON.stringify(data)+';\n';
  assert.deepEqual(JSON.parse(overlayFamilyIntakeDialog(path,source,{payload:true}).slice('export default '.length,-2)),{...data,body:expected});
  for(const invalid of ['missing',before+normal,expected])assert.throws(()=>overlayFamilyIntakeDialog(path,invalid));
  assert.throws(()=>overlayFamilyIntakeDialog(path,'export default '+JSON.stringify({...data,path:'/wrong/'})+';\n',{payload:true}));
 }
 assert.throws(()=>overlayFamilyIntakeDialog('/learning-lab/','not an entry'));
});

import {renderCanonicalEnquiry} from '../packages/academy/site/canonical-enquiry-experience.mjs';

test('campus web contract distinguishes website requests from manual physical records and Academy',async()=>{
 const {db,records,writes}=fakeFirestore(),store=createFirestoreEnquiryStore(db);
 const x={version:5,requestId:randomUUID(),landingPath:'/sri-raama/campuses/kukatpally/',programme:'jee',campusPreference:'kukatpally',adultName:'Synthetic Parent',studentName:'Synthetic Learner',mobile:'9999999999',level:'class-10',adultAttested:true,callbackRequested:true,noticeVersion:campusNoticeVersion};
 const parsed=validateCampusEnquiry(x);assert.equal(parsed.origin,campusOrigin);assert.equal(parsed.channel,'physical');assert.equal(parsed.marketingAuthorized,false);
 const submit=createEnquiryService({...policy,channel:'physical',store}),online=createEnquiryService({...policy,store});
 await assert.rejects(()=>online(x,client),/INVALID_ENQUIRY/);
 for(const patch of [{version:4},{campusPreference:'gokul-ac'},{campusPreference:'nizampet'},{programme:'bitsat-preparation'},{landingPath:'/sri-raama/apply/?x=1'},{landingPath:'/surya/'},{adultAttested:false},{marketingAuthorized:true},{callbackRequested:false},{studentName:'<script>'}])assert.throws(()=>validateCampusEnquiry({...x,...patch}),/INVALID_ENQUIRY/);
 await assert.rejects(()=>submit(x,{...client,verified:false}),/VERIFICATION_REQUIRED/);assert.equal(writes(),0);
 const receipt=await submit(x,client);assert.deepEqual(await submit(x,client),receipt);
 const stored=records.get(collection+'/'+x.requestId);assert.equal(stored.source,'sri-raama-website');assert.equal(stored.version,5);assert.equal(stored.scope.canonicalOrganisationId,null);assert.equal(stored.campusPreference,'kukatpally');assert.equal(stored.consent.marketingAuthorized,false);assert.equal(stored.contactVerified,false);
 assert.equal(writes(),3);await assert.rejects(()=>submit({...x,studentName:'Other Learner'},client),/REQUEST_CONFLICT/);assert.equal(writes(),3);
 assert.equal(campusWebProgrammes.length,8);assert.equal(campusWebCampuses.length,6);
});
test('campus activation requires independent verified app, consent, ingress, retention and delivery',async()=>{
 const {campusIntakeActivationApproved,registeredAcademyEnquiryAppId}=await import('../infrastructure/admissions/public-enquiry/functions/lifecycle.mjs');
 const app='1:528333125571:web:abcdef',env={ADMISSIONS_CAMPUS_APP_CHECK_APP_ID:app,ADMISSIONS_CAMPUS_APPROVED_APP_CHECK_APP_ID:app,ADMISSIONS_CAMPUS_ENQUIRY_ENABLED:'true',ADMISSIONS_CAMPUS_ENQUIRY_INGRESS_VERIFIED:'true',ADMISSIONS_CAMPUS_ENQUIRY_PRIVACY_APPROVED:'true',ADMISSIONS_CAMPUS_ENQUIRY_CUSTOMER_TTL_VERIFIED:'true',ADMISSIONS_CAMPUS_ENQUIRY_CRM_DELIVERY_VERIFIED:'true',ADMISSIONS_CAMPUS_ENQUIRY_APPROVED_NOTICE_VERSION:campusNoticeVersion};
 const args={noticeVersion:campusNoticeVersion,retentionDays:30,production:true};
 assert.equal(campusIntakeActivationApproved(env,args),true);
 for(const k of Object.keys(env))assert.equal(campusIntakeActivationApproved({...env,[k]:undefined},args),false);
 for(const id of [registeredAcademyEnquiryAppId,'1:123:web:abcdef'])assert.equal(campusIntakeActivationApproved({...env,ADMISSIONS_CAMPUS_APP_CHECK_APP_ID:id,ADMISSIONS_CAMPUS_APPROVED_APP_CHECK_APP_ID:id},args),false);
 assert.equal(campusIntakeActivationApproved(env,{...args,production:false}),false);
});
test('campus browser form uses exact endpoint, explicit consent and preserves request identity on retry',async()=>{
 const {renderCampusEnquiryCandidate,createCampusEnquiryTransport}=await import('../packages/admissions/campus-enquiry-form.mjs');
 const html=renderCampusEnquiryCandidate({landingPath:'/sri-raama/apply/'});
 assert.match(html,/<fieldset disabled>/);assert.match(html,/name="adultAttested"/);assert.match(html,/name="callbackRequested"/);assert.match(html,/name="studentName"/);assert.doesNotMatch(html,/gokul/);
 assert.throws(()=>renderCampusEnquiryCandidate({landingPath:'/surya/'}));
 let tokens=0;const bodies=[];const send=createCampusEnquiryTransport({getAppCheckToken:async()=>String(++tokens),fetcher:async(url,opts)=>{assert.equal(url,campusOrigin+'/api/campus-enquiry');assert.equal(opts.credentials,'omit');assert.equal(opts.headers['X-Firebase-AppCheck'],String(tokens));bodies.push(opts.body);return {ok:true,json:async()=>({state:'received',receipt:randomUUID()})};}});
 const input={version:5,requestId:randomUUID()};await send(input);await send(input);assert.equal(tokens,2);assert.equal(bodies[0],bodies[1]);
});

test('campus endpoint denies Academy origin, path aliases and unverified requests before storage',async()=>{
 const fake=fakeFirestore(),submit=createEnquiryService({...policy,channel:'physical',store:createFirestoreEnquiryStore(fake.db)});let verified=0;
 const handler=createEnquiryHandler({channel:'physical',enabled:true,submit,verifyClient:async token=>{verified++;return token==='synthetic-token'?client:null;}});
 const data={version:5,requestId:randomUUID(),landingPath:'/sri-raama/apply/',programme:'mpc',campusPreference:null,adultName:'Synthetic Parent',studentName:'Synthetic Learner',mobile:'9999999999',level:'class-10',adultAttested:true,callbackRequested:true,noticeVersion:campusNoticeVersion};
 const req=extra=>httpReq({origin:campusOrigin,originalUrl:'/api/campus-enquiry',body:data,...extra});
 for(const originalUrl of ['/api/public-enquiry','/api/campus-enquiry/','/api/campus-enquiry?x=1'])assert.equal((await call(handler,req({originalUrl}))).status,404);
 assert.equal((await call(handler,req({origin:academyOrigin}))).status,403);
 assert.equal((await call(createEnquiryHandler({channel:'physical'}),req())).status,503);
 const preflight=await call(handler,req({method:'OPTIONS'}));assert.equal(preflight.status,204);assert.equal(preflight.headers['Access-Control-Allow-Origin'],campusOrigin);
 assert.equal(verified,0);assert.equal(fake.writes(),0);
 assert.equal((await call(handler,req({token:'unverified'}))).status,403);assert.equal(fake.writes(),0);
 const response=await call(handler,req());assert.equal(response.status,201);assert.equal(response.body.state,'received');assert.equal(fake.writes(),3);
 assert.equal((await call(createEnquiryHandler(),req())).status,404);
});
