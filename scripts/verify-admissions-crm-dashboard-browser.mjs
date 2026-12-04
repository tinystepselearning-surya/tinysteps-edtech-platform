// Static dashboard browser verification using intercepted fictional responses only.
// No network, live Firebase, credentials or contact records.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {chromium} from 'playwright';
const args=process.argv.slice(2);assert.ok(args.length===0||(args.length===1&&args[0]==='--joint-video'),'Unknown browser test option');
const joint=args.length===1;
const origin='https://admissions.tinystepslearning.com',prefix='/surya/api/crm-production/',root=new URL(joint?'../release-evidence/admissions-video-release/':'../release-evidence/admissions-crm-production/',import.meta.url);
if(joint){const m=JSON.parse(readFileSync(new URL('joint-admin-manifest.json',root),'utf8'));assert.equal(m.mode,'HELD_CRM_VIDEO_COOKIE_CANDIDATE');assert.equal(m.deployAuthorized,false);assert.equal(m.videoCookieActivationAuthorized,false);}
const assets={'/surya/':['surya/index.html','text/html'],'/surya/crm/':['surya/crm/index.html','text/html'],'/surya/crm/crm.js':['surya/crm/crm.js','text/javascript'],'/surya/crm/crm.css':['surya/crm/crm.css','text/css'],'/surya/portal.js':['surya/portal.js','text/javascript']};
assert.equal(readFileSync(new URL('site/surya/index.html',root),'utf8'),readFileSync(new URL('site/surya/crm/index.html',root),'utf8'));
assert.doesNotMatch(readFileSync(new URL('site/surya/crm/crm.js',root),'utf8'),/createReviewApi|Preview import/);
const id='11111111-1111-4111-8111-111111111111',sourceId='22222222-2222-4222-8222-222222222222';
const physical={bindingRevision:1,scope:{channel:'physical',organisationId:'33333333-3333-4333-8333-333333333333'},programmes:['mpc'],operations:['summarize-physical-leads','list-physical-inbox','deliver-physical-source','list-physical-leads','get-physical-lead','create-physical-lead','list-physical-lead-history']};
const online={bindingRevision:1,scope:{channel:'online',organisationId:'44444444-4444-4444-8444-444444444444'},programmes:['neet-ug','jee-main'],operations:['summarize-online-leads','list-online-leads','list-online-inbox','get-online-lead','update-online-lead-workflow','list-online-lead-history','get-online-lead-contact','list-online-follow-ups']};
const ctx={context:{...online,owner:{displayName:'Verified Owner'},availableScopes:[online,physical]},csrf:'a'.repeat(64)};
const browser=await chromium.launch({headless:true}),results=[];
try{
 for(const width of [1440,768,390]){
  const page=await browser.newPage({viewport:{width,height:900},timezoneId:'UTC'});
  const errors=[],attempts=[];let videoBootstrap=0,videoReads=0,videoDenied=false,resumeCount=0,refreshCount=0;let signedIn=false,loginCount=0,sessionCount=0,identityCount=0,forceUnavailable=false,reportMode='complete',campusImported=false,campusAttempts=[],physicalLead=null,physicalRequest=null,physicalLost=true,lost=true,workflow={bucket:'new',revision:0,nextFollowUpAt:null,closureReason:null,updatedAt:null};
  const row=()=>({leadId:id,status:'received',revision:1,interestTrack:'neet-ug',level:'class-12',workflow:{...workflow}});
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async route=>{
   const req=route.request(),u=new URL(req.url());
   if(u.origin==='https://identitytoolkit.googleapis.com'&&u.pathname==='/v1/accounts:signInWithPassword'){identityCount++;return route.fulfill({json:{idToken:'fictional.jwt.token',...(joint?{refreshToken:'fictional-refresh',expiresIn:'3600'}:{})}});}
   if(joint&&u.origin==='https://securetoken.googleapis.com'&&u.pathname==='/v1/token'){refreshCount++;assert.equal(new URLSearchParams(req.postData()).get('refresh_token'),'fictional-refresh');return route.fulfill({json:{id_token:'fictional.jwt.token',refresh_token:'fictional-refresh',expires_in:'3600',project_id:'528333125571'}});}
   if(u.origin!==origin){await route.abort();return;}
   if(u.pathname==='/__/firebase/init.json')return route.fulfill({json:{projectId:'tiny-steps-admissions',appId:'1:528333125571:web:ab049091470bbdf383ef76',apiKey:'fictional'}});
   const asset=assets[u.pathname];
   if(asset){await route.fulfill({status:200,contentType:asset[1],body:readFileSync(new URL('site/'+asset[0],root))});return;}
   if(joint&&['/surya/api/videos/session','/surya/api/videos/session/operate'].includes(u.pathname)){
    assert.equal(req.method(),'POST');const headers=await req.allHeaders();assert.equal(headers.authorization,undefined);assert.equal(headers.origin,origin);assert.match(headers.cookie??'',/(?:^|;\s*)__session=fictional\.cookie\.token(?:;|$)/);
    if(u.pathname.endsWith('/session')){videoBootstrap++;assert.deepEqual(req.postDataJSON(),{});return route.fulfill({status:signedIn&&!videoDenied?200:401,json:signedIn&&!videoDenied?{csrf:'b'.repeat(64)}:{error:'Sign in again'}});}
    assert.equal(headers['x-video-csrf'],'b'.repeat(64));assert.deepEqual(req.postDataJSON(),{op:'list'});assert.ok(signedIn&&!videoDenied);videoReads++;return route.fulfill({json:{rows:[],publicationEnabled:false}});
   }
   if(!u.pathname.startsWith(prefix)||req.method()!=='POST'){await route.abort();return;}
   const op=u.pathname.slice(prefix.length),body=req.postDataJSON();
   const sessionBody=()=>({...ctx,...(joint?{renewalEnabled:true,sessionExpiresAt:Date.now()+1800000}:{})});
   if(op==='login'||(joint&&op==='resume')){if(op==='login')loginCount++;else resumeCount++;assert.deepEqual(body,{idToken:'fictional.jwt.token'});signedIn=true;return route.fulfill({json:sessionBody(),...(joint?{headers:{'Set-Cookie':'__session=fictional.cookie.token; Path=/surya/; HttpOnly; Secure; SameSite=Strict; Max-Age=1800'}}:{})});}
   if(op==='session'){sessionCount++;return route.fulfill({status:signedIn?200:401,json:signedIn?sessionBody():{error:'SIGN_IN_REQUIRED'}});}
   if(!signedIn)return route.fulfill({status:401,json:{error:'SIGN_IN_REQUIRED'}});
   assert.equal(req.headers()['x-crm-csrf'],ctx.csrf);
   if(forceUnavailable&&op==='list-online-leads')return route.fulfill({status:503,json:{error:'CRM_UNAVAILABLE'}});
   let data;
   if(op==='noop')throw Error('unexpected request');
   else if(op==='summarize-online-leads'){assert.equal(body.programme,'neet-ug');if(reportMode==='unavailable')return route.fulfill({status:503,json:{error:'SUMMARY_UNAVAILABLE'}});data={countType:'validated-leads',programme:body.programme,total:reportMode==='complete'?1:50,complete:reportMode==='complete',scanned:reportMode==='complete'?1:50,excluded:0,limit:50,asOf:new Date().toISOString(),metrics:{new:reportMode==='complete'?1:50},programmes:{'neet-ug':reportMode==='complete'?1:50},incoming:{total:2,complete:reportMode==='complete',scanned:reportMode==='complete'?2:50,excluded:0}};}
   else if(op==='list-physical-inbox')data={records:campusImported?[]:[{sourceRequestId:sourceId,programme:'mpc',level:'class-10',campusPreference:'kukatpally',receivedAt:new Date().toISOString()}],nextCursor:null,pageOnly:true,excluded:0};
   else if(op==='list-physical-leads')data={records:physicalLead?[physicalLead]:[],nextCursor:null,pageOnly:true,excluded:0};
   else if(op==='create-physical-lead'){assert.equal(body.programme,'mpc');assert.equal(body.callbackRequested,true);assert.equal(body.captureMethod,'telephone');physicalLead={leadId:sourceId,status:'received',revision:1,interestTrack:'mpc',level:'class-10',campusPreference:'kukatpally',workflow:{bucket:'new',revision:0,nextFollowUpAt:null,closureReason:null,updatedAt:null}};physicalRequest=body.requestId;if(physicalLost){physicalLost=false;await route.abort();return;}data={leadId:sourceId,replayed:true};}
   else if(op==='inspect-physical-source'){assert.equal(body.sourceRequestId,physicalRequest);data={deliveryState:'delivered',lead:{leadId:sourceId}};}
   else if(op==='deliver-physical-source'){campusAttempts.push(body);assert.equal(body.sourceRequestId,sourceId);if(campusAttempts.length===1){campusImported=true;await route.abort();return;}assert.deepEqual(body,campusAttempts[0]);data={leadId:sourceId,replayed:true};}
   else if(op==='get-physical-lead'){assert.equal(body.leadId,sourceId);data=physicalLead;}
   else if(op==='list-physical-lead-history')data={records:[],nextCursor:null,pageOnly:true};
   else if(op==='list-online-leads')data={records:body.programme==='jee-main'?[]:[row()],nextCursor:null,pageOnly:true,excluded:0};
   else if(op==='list-online-follow-ups')data={records:workflow.bucket==='follow-up'?[row()]:[],nextCursor:null,pageOnly:true,excluded:0};
   else if(op==='list-online-inbox')data={records:[{sourceRequestId:sourceId,programme:'neet-ug',level:'class-12',receivedAt:new Date().toISOString()}],nextCursor:null,pageOnly:true,excluded:0};
   else if(op==='get-online-lead'){assert.equal(body.leadId,id);data=row();}
   else if(op==='list-online-lead-history')data={records:workflow.revision?[{bucket:workflow.bucket,occurredAt:workflow.updatedAt,nextFollowUpAt:workflow.nextFollowUpAt,closureReason:workflow.closureReason}]:[],nextCursor:null,pageOnly:true};
   else if(op==='get-online-lead-contact')data={leadId:id,callbackRequested:true,contactVerified:false,marketingAuthorized:false,adultName:'Fictional Parent',studentName:'Fictional Student',mobile:'+919999999998'};
   else if(op==='update-online-lead-workflow'){
    attempts.push(body);
    if(lost){lost=false;workflow={bucket:body.bucket,revision:1,nextFollowUpAt:body.nextFollowUpAt,closureReason:body.closureReason,updatedAt:new Date().toISOString()};await route.abort();return;}
    assert.deepEqual(body,attempts[0]);data={leadId:id,...workflow,replayed:true};
   }else if(op==='logout'){signedIn=false;data={signedOut:true};}else{await route.abort();return;}
   await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(data)});
  });
  await page.goto(origin+'/surya/');await page.getByText('Sign in to manage enquiries.',{exact:true}).waitFor();assert.equal(await page.locator('#workspace').isVisible(),false);
  await page.locator('#email').fill('fictional@example.invalid');await page.locator('#password').fill('fictional-password');await page.locator('#sign-in-button').click();await page.getByRole('heading',{name:'Operations overview'}).waitFor();assert.equal(await page.locator('#display-name').textContent(),'Verified Owner');
  const nav=page.getByRole('navigation',{name:'Administration'});
  if(joint){
   const cookies=await page.context().cookies(origin+'/surya/');const cookie=cookies.find(c=>c.name==='__session');assert.ok(cookie?.httpOnly&&cookie.secure&&cookie.sameSite==='Strict');assert.doesNotMatch(await page.evaluate(()=>document.cookie),/__session=/);
   await nav.getByRole('link',{name:'Videos',exact:true}).click();await page.locator('#video-library').waitFor({state:'visible'});await page.getByRole('button',{name:'Open video library'}).click();await page.getByText('Draft saving available; publishing disabled.',{exact:true}).waitFor();assert.equal(videoReads,1);
   signedIn=false;await page.context().clearCookies({name:'__session'});await page.reload();await page.locator('#video-library').waitFor({state:'visible'});assert.equal(resumeCount,1);assert.equal(refreshCount,1);await page.getByRole('button',{name:'Open video library'}).click();await page.getByText('Draft saving available; publishing disabled.',{exact:true}).waitFor();assert.equal(videoReads,2);assert.equal(videoBootstrap,2);assert.equal(identityCount,1);assert.equal(loginCount,1);
   assert.deepEqual(await page.evaluate(()=>({local:Object.keys(localStorage),session:Object.keys(sessionStorage)})),{local:[],session:[]});
  }
  await nav.getByRole('link',{name:'CRM',exact:true}).click();await page.getByRole('button',{name:'Manage lead'}).waitFor();assert.equal(loginCount,1);assert.equal(identityCount,1);
  await nav.getByRole('link',{name:'Overview',exact:true}).click();await page.getByRole('heading',{name:'Operations overview'}).waitFor();await nav.getByRole('link',{name:'Search intelligence',exact:true}).click();await page.getByRole('heading',{name:'Search intelligence',exact:true}).waitFor();await nav.getByRole('link',{name:'CRM',exact:true}).click();await page.getByRole('button',{name:'Manage lead'}).waitFor();assert.equal(loginCount,1);assert.equal(identityCount,1);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Horizontal overflow '+width);
  await page.getByRole('button',{name:'Incoming enquiries'}).click();await page.getByRole('button',{name:'Import lead'}).waitFor();
  await page.getByRole('button',{name:'Lead directory'}).click();await page.getByRole('button',{name:'Manage lead'}).click();
  await page.getByRole('button',{name:'Show callback contact'}).click();await page.getByText('Parent: Fictional Parent').waitFor();assert.equal(await page.getByRole('link',{name:'Call parent'}).getAttribute('href'),'tel:+919999999998');await page.getByRole('button',{name:'Hide callback contact'}).click();assert.equal(await page.getByText('Parent: Fictional Parent').count(),0);await page.getByRole('button',{name:'Show callback contact'}).click();await page.getByText('Parent: Fictional Parent').waitFor();await nav.getByRole('link',{name:'Overview',exact:true}).click();assert.equal(await page.getByText('Parent: Fictional Parent').count(),0);await nav.getByRole('link',{name:'CRM',exact:true}).click();await page.getByRole('button',{name:'Manage lead'}).click();
  await page.locator('#new-bucket').selectOption('follow-up');await page.locator('#due').fill('2027-01-02T10:30');
  await page.getByRole('button',{name:'Save update'}).click();await page.getByRole('button',{name:'Retry exact request'}).waitFor();assert.equal(await page.locator('#scope-select').isDisabled(),true);
  await page.getByRole('button',{name:'Retry exact request'}).click();await page.getByText('Update confirmed.',{exact:true}).waitFor();
  await page.locator('#due-filter').selectOption('upcoming');await page.getByText('Page refreshed.',{exact:true}).waitFor();
  assert.equal(attempts.length,2);assert.equal(attempts[0].nextFollowUpAt,'2027-01-02T05:00:00.000Z');
  assert.equal(await page.getByText('Parent: Fictional Parent').count(),0);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await page.locator('#scope-select').selectOption('physical');await page.getByRole('heading',{name:'Record physical enquiry'}).waitFor();await page.getByText('Page refreshed.',{exact:true}).waitFor();
  await page.locator('#physical-adult').fill('Fictional Parent');await page.locator('#physical-student').fill('Fictional Learner');await page.locator('#physical-mobile').fill('+919999999998');await page.locator('#physical-campus').selectOption('kukatpally');await page.locator('#physical-consent').check();await page.getByRole('button',{name:'Create physical lead'}).click();await page.getByRole('button',{name:'Retry exact request'}).waitFor();const saved=await page.evaluate(()=>sessionStorage.getItem('admissions-crm-pending-v1'));assert.ok(saved.includes(physicalRequest));assert.equal(JSON.parse(saved).organisationId,physical.scope.organisationId);assert.ok(!saved.includes('Fictional Parent')&&!saved.includes('9999999998'));await page.reload();await page.getByRole('button',{name:'Retry exact request'}).waitFor();await page.getByRole('button',{name:'Retry exact request'}).click();await page.getByText('Update confirmed.',{exact:true}).waitFor();assert.equal(await page.evaluate(()=>sessionStorage.getItem('admissions-crm-pending-v1')),null);assert.equal(await page.locator('#physical-adult').inputValue(),'');assert.match(await page.locator('#lead-summary').textContent(),/Campus preference: kukatpally/);
  await page.getByRole('button',{name:'Incoming enquiries'}).click();await page.getByRole('button',{name:'Import lead'}).click();await page.getByRole('button',{name:'Retry exact request'}).waitFor();const campusJournal=JSON.parse(await page.evaluate(()=>sessionStorage.getItem('admissions-crm-pending-v1')));assert.equal(campusJournal.organisationId,physical.scope.organisationId);assert.equal(campusJournal.op,'deliver-online-source');await page.getByRole('button',{name:'Retry exact request'}).click();await page.getByText('Update confirmed.',{exact:true}).waitFor();assert.equal(campusAttempts.length,2);await page.getByRole('button',{name:'Incoming enquiries'}).click();await page.getByText('No eligible undelivered enquiries on this page.').waitFor();
  await page.locator('#scope-select').selectOption('online');await page.getByText('Page refreshed.',{exact:true}).waitFor();assert.equal(await page.locator('#physical-entry').isVisible(),false);
  await page.locator('#programme-filter').selectOption('jee-main');await page.getByText('No matching leads on this page.',{exact:true}).waitFor();await page.locator('#programme-filter').selectOption('neet-ug');await page.getByRole('button',{name:'Manage lead'}).waitFor();
  await page.getByRole('button',{name:'Calculate lead counts'}).click();await page.getByText(/Verified total: 1 leads/).waitFor();assert.equal(await page.locator('#scope-report .metric').count(),3);
  reportMode='capped';await page.getByRole('button',{name:'Calculate lead counts'}).click();await page.getByText(/At least 50 leads/).waitFor();assert.match(await page.locator('#scope-report').innerText(),/≥ 50/);
  reportMode='unavailable';await page.getByRole('button',{name:'Calculate lead counts'}).click();await page.getByText('Report unavailable. Refresh to retry.',{exact:true}).waitFor();assert.equal(await page.locator('#scope-report .metric').count(),0);
  forceUnavailable=true;await page.getByRole('button',{name:'Refresh',exact:true}).click();await page.getByText('Operation unavailable or outcome unconfirmed.',{exact:true}).waitFor();assert.equal(await page.getByRole('button',{name:'Manage lead'}).count(),0);assert.equal(await page.locator('#metrics').locator('button').count(),0);forceUnavailable=false;
  await page.getByRole('button',{name:'Refresh',exact:true}).click();await page.getByRole('button',{name:'Manage lead'}).waitFor();assert.equal(loginCount,1);assert.equal(identityCount,1);assert.ok(sessionCount>=2);
  if(joint){
   await nav.getByRole('link',{name:'Videos',exact:true}).click();assert.equal(await page.locator('#video-editor').isVisible(),false);videoDenied=true;await page.getByRole('button',{name:'Open video library'}).click();await page.getByRole('heading',{name:'Administrator sign in'}).waitFor();assert.equal(await page.locator('#workspace').isVisible(),false);assert.equal(videoReads,2);assert.equal(videoBootstrap,3);
   videoDenied=false;await page.locator('#email').fill('fictional@example.invalid');await page.locator('#password').fill('fictional-password');await page.locator('#sign-in-button').click();await page.locator('#video-library').waitFor({state:'visible'});
  }
  assert.deepEqual(errors,[]);
  await page.getByRole('button',{name:'Sign out'}).click();await page.getByRole('heading',{name:'Administrator sign in'}).waitFor();
  assert.equal(await page.getByRole('button',{name:'Manage lead'}).count(),0);
  if(joint){await page.reload();await page.getByRole('heading',{name:'Administrator sign in'}).waitFor();await page.getByText('Sign in to manage enquiries.',{exact:true}).waitFor();assert.equal(await page.locator('#workspace').isVisible(),false);assert.equal(resumeCount,1,'Sign-out must not resume');}
  results.push({width,jointCookieVideoSession:joint,renewalAfterCookieExpiry:joint,videoSessionExpiryChecked:joint,unifiedProductionNavigation:true,oneLogin:true,cookieSessionRestore:true,unavailableNeverShowsSamples:true,programmeFilter:true,completeAndCappedReport:true,failedReportCleared:true,scopePinnedRecovery:true,campusImportRetry:true,contactToggleAndNavigationCleanup:true,exactRetry:true,ist:true,contactCleared:true,physicalScopeAndEntry:true,signOut:true});
  await page.close();
 }
}finally{await browser.close();}
writeFileSync(new URL(joint?'joint-admin-browser-acceptance.json':'dashboard-browser-acceptance.json',root),JSON.stringify({mode:'INTERCEPTED_FICTIONAL_BROWSER_ONLY',productionAuthorized:false,results},null,2)+'\n');
