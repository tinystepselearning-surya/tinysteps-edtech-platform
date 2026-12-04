// Actual review artifact, intercepted owner sign-in only; no live network.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {chromium} from 'playwright';
const root=new URL('../release-evidence/admissions-crm-production/review/',import.meta.url),origin='https://admissions.tinystepslearning.com';
const assets={'/surya/':['surya/index.html','text/html'],'/surya/crm/':['surya/crm/index.html','text/html'],'/surya/crm/crm.js':['surya/crm/crm.js','text/javascript'],'/surya/crm/crm.css':['surya/crm/crm.css','text/css'],'/surya/portal.js':['surya/portal.js','text/javascript']};
const portal=readFileSync(new URL('site/surya/index.html',root),'utf8');
assert.match(portal,/<article id="crm-module" class="overview-module">[\s\S]*?<h2>CRM<\/h2>/);
assert.match(portal,/<a class="module-link" href="\/surya\/crm\/" data-view="crm">Open CRM<\/a>/);
assert.equal(portal,readFileSync(new URL('site/surya/crm/index.html',root),'utf8'));
// Verify real Hosting routing and refresh CSP as well as intercepted browser behavior.
const config=JSON.parse(readFileSync(new URL('firebase.json',root),'utf8'));
const manifest=JSON.parse(readFileSync(new URL('manifest.json',root),'utf8'));
assert.deepEqual(Object.keys(config),['hosting']);
assert.equal(config.hosting.site,'tiny-steps-admissions');
assert.deepEqual(config.hosting.rewrites,[['/surya/api/session','admissionsOwnerSession'],['/api/public-enquiry','admissionsPublicEnquiry'],['/surya/api/videos','admissionsVideoAdmin'],['/videos/sri-raama','admissionsPublicVideos'],['/videos/sri-raama/**','admissionsPublicVideos']].map(([source,functionId])=>({source,function:{functionId,region:'asia-south1'}})));
assert.deepEqual(manifest.existingRewrite,config.hosting.rewrites);
assert.equal(manifest.deployAuthorized,false);assert.equal(manifest.customerDataEnabled,false);
for(const source of ['/surya','/surya/**']){const headers=config.hosting.headers.find(r=>r.source===source).headers;assert.match(headers.find(h=>h.key==='Content-Security-Policy').value,/connect-src 'self' https:\/\/identitytoolkit\.googleapis\.com https:\/\/securetoken\.googleapis\.com;/);assert.match(headers.find(h=>h.key==='X-Robots-Tag').value,/noindex/);}
const browser=await chromium.launch({headless:true}),results=[];
try{
 for(const [width,height] of [[320,568],[390,844],[768,1024],[1024,768],[1280,720],[1440,900],[1920,1080]]){
  const page=await browser.newPage({viewport:{width,height}}),errors=[],unexpected=[];let permit=false,ownerChecks=0,identityChecks=0,refreshChecks=0,releaseOwner=null;
  page.on('pageerror',e=>errors.push(e.message));
  const fit=async(view)=>{const bad=await page.evaluate(()=>{const viewport=innerWidth;const selected=['#admin-shell','#admin-navigation','#workspace','#overview-panel','#crm-view','#search-intelligence','#video-library','#video-editor','#video-form','#video-placements','#command-centre','#agent-map','#metrics','#lead-panel .filters','#physical-entry'];return {page:document.documentElement.scrollWidth>viewport+1,regions:selected.flatMap(s=>{const e=document.querySelector(s);if(!e||!e.getClientRects().length)return [];const r=e.getBoundingClientRect();return r.left< -1||r.right>viewport+1||e.scrollWidth>e.clientWidth+2?[{s,left:r.left,right:r.right,scroll:e.scrollWidth,client:e.clientWidth}]:[];})};});assert.equal(bad.page,false,view+' page overflow '+width+'x'+height);assert.deepEqual(bad.regions,[],view+' region overflow '+width+'x'+height);};
  await page.route('**/*',async route=>{
   const req=route.request(),u=new URL(req.url()),asset=u.origin===origin&&assets[u.pathname];
   if(asset)return route.fulfill({status:200,contentType:asset[1],body:readFileSync(new URL('site/'+asset[0],root))});
   if(u.origin===origin&&u.pathname==='/__/firebase/init.json')return route.fulfill({json:{projectId:'tiny-steps-admissions',appId:'1:528333125571:web:ab049091470bbdf383ef76',apiKey:'fictional'}});
   if(u.origin==='https://identitytoolkit.googleapis.com'&&u.pathname==='/v1/accounts:signInWithPassword'){identityChecks++;return route.fulfill({json:{idToken:'fictional-token',refreshToken:'fictional-refresh',expiresIn:'3600'}});}
   if(u.origin==='https://securetoken.googleapis.com'&&u.pathname==='/v1/token'){refreshChecks++;assert.equal(new URLSearchParams(req.postData()).get('refresh_token'),'fictional-refresh');return route.fulfill({json:{id_token:'fictional-token',refresh_token:'fictional-refresh',expires_in:'3600',project_id:'528333125571'}});}
   if(u.origin===origin&&u.pathname==='/surya/api/session'&&req.method()==='POST'){ownerChecks++;assert.equal(req.headers().authorization,'Bearer fictional-token');if(permit&&ownerChecks===2)await new Promise(ok=>{releaseOwner=ok;});return route.fulfill({status:permit?200:403,json:permit?{displayName:'Sample Owner',role:'Platform owner',capabilities:['owner-session']}:{error:'Denied'}});}
   if(u.origin===origin&&u.pathname==='/surya/api/videos'&&req.method()==='POST'){assert.equal(req.headers().authorization,'Bearer fictional-token');assert.deepEqual(req.postDataJSON(),{op:'list'});return route.fulfill({json:{rows:[],publicationEnabled:false}});}
   unexpected.push(u.pathname);return route.abort();
  });
  const signIn=async()=>{await page.locator('#email').fill('fictional@example.invalid');await page.locator('#password').fill('fictional-password');await page.locator('#sign-in-button').click();};
  await page.goto(origin+'/surya/');await page.getByText('Sign in to review the dashboard.',{exact:true}).waitFor();assert.equal(await page.locator('#workspace').isVisible(),false);await fit('sign-in');
  await signIn();await page.getByText('Administrator authorization unavailable.',{exact:true}).waitFor();assert.equal(await page.locator('#workspace').isVisible(),false);
  permit=true;await signIn();await page.getByText('Verifying administrator access…',{exact:true}).waitFor();assert.equal(await page.locator('#login').isVisible(),true);assert.equal(await page.locator('#workspace').isVisible(),false);assert.equal(await page.locator('#sign-in-button').isDisabled(),true);assert.equal(typeof releaseOwner,'function');await fit('pending sign-in');releaseOwner();
  await page.getByRole('heading',{name:'Operations overview'}).waitFor();assert.equal(await page.locator('#display-name').textContent(),'Sample Owner');assert.equal(await page.locator('#operator-desk').getAttribute('data-running'),'false');await fit('overview');
  const nav=page.getByRole('navigation',{name:'Administration'});
  await nav.getByRole('link',{name:'Videos',exact:true}).click();await page.locator('#video-library').waitFor({state:'visible'});assert.equal(ownerChecks,2);assert.equal(identityChecks,2);assert.equal(await page.locator('#crm-view').isVisible(),false);await page.getByRole('button',{name:'Open video library'}).click();await page.getByText('Draft saving available; publishing disabled.',{exact:true}).waitFor();await fit('videos');await nav.getByRole('link',{name:'Overview',exact:true}).click();const layout=await page.evaluate(()=>({columns:getComputedStyle(document.querySelector('#admin-shell')).gridTemplateColumns,navDirection:getComputedStyle(document.querySelector('#admin-navigation')).flexDirection}));assert.equal(layout.navDirection,width>=1100?'column':'row');
  const crmLink=nav.getByRole('link',{name:'CRM',exact:true});await crmLink.focus();await page.keyboard.press('Enter');await page.getByRole('button',{name:'Manage lead'}).first().waitFor();assert.equal(new URL(page.url()).pathname,'/surya/crm/');assert.equal(ownerChecks,2);assert.equal(identityChecks,2);assert.equal(await crmLink.getAttribute('aria-current'),'page');await fit('CRM');
  await page.goBack();await page.getByRole('heading',{name:'Operations overview'}).waitFor();await page.goForward();await page.getByRole('heading',{name:'Command centre'}).waitFor();assert.equal(ownerChecks,2);
  await nav.getByRole('link',{name:'Overview',exact:true}).click();await page.getByRole('heading',{name:'Operations overview'}).waitFor();assert.equal(await page.locator('#operator-desk').getAttribute('data-running'),'false');await nav.getByRole('link',{name:'Search intelligence'}).click();await page.getByRole('heading',{name:'Search intelligence',exact:true}).waitFor();assert.match(await page.locator('#search-metrics').innerText(),/unavailable/i);await fit('search');
  const snapshot={version:1,source:'Google Search Console',searchType:'web',from:'2026-11-01',to:'2026-11-27',rows:[{host:'academy.tinystepslearning.com',clicks:2,impressions:10,position:4}]};await page.locator('#search-upload').setInputFiles({name:'aggregate.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(snapshot))});await page.getByText('Snapshot loaded for this session. No data was sent or stored.',{exact:true}).waitFor();assert.match(await page.locator('#search-metrics').innerText(),/CTR: 20.00%/);await fit('search with snapshot');await nav.getByRole('link',{name:'CRM',exact:true}).click();assert.equal(ownerChecks,2);assert.equal(identityChecks,2);
  await page.getByRole('heading',{name:'Command centre'}).waitFor();
  assert.equal(await page.locator('#agent-map [data-agent]').count(),6);
  assert.equal(await page.locator('#operator-desk svg').isVisible(),true);
  const overlap=await page.evaluate(()=>{const a=document.querySelector('#operator-desk').getBoundingClientRect();return [...document.querySelectorAll('#agent-map [data-agent]')].some(n=>{const b=n.getBoundingClientRect();return Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1;});});assert.equal(overlap,false);
  await page.getByRole('button',{name:'Pause simulation'}).waitFor();
  assert.equal(await page.locator('#operator-desk').getAttribute('data-running'),'true');
  await page.getByText('Simulation · Completeness check illustrated',{exact:true}).waitFor();
  await page.locator('[data-agent="communication"]').click();
  assert.equal(await page.locator('#operator-desk').getAttribute('data-stage'),'communication');
  await page.getByText('Communication: prepares a possible callback or message;', {exact:false}).waitFor();
  assert.equal(await page.locator('#desk-action').textContent(),'Illustrating headset callback and message preparation');
  await page.locator('[data-agent="admin"]').click();
  await page.waitForFunction(()=>Number(document.querySelector('#agent-map').dataset.cycles)>=1);
  await page.getByRole('button',{name:'Pause simulation'}).click();
  assert.equal(await page.locator('#operator-desk').getAttribute('data-running'),'false');
  await page.getByRole('button',{name:'Resume simulation'}).click();
  assert.equal(await page.locator('#operator-desk').getAttribute('data-running'),'true');
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.getByRole('button',{name:'Next stage'}).waitFor();
  assert.equal(await page.locator('#operator-desk').getAttribute('data-running'),'false');
  await page.locator('#agent-scenario-segments button[data-value="overdue"]').click();
  await page.getByText('Simulation · Overdue follow-up identified',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Next stage'}).click();
  assert.equal(await page.locator('#operator-desk').getAttribute('data-stage'),'triage');
  await page.locator('#metrics [data-metric="new"]').click();
  assert.equal(await page.locator('#bucket-filter').inputValue(),'new');
  assert.equal(await page.locator('#bucket-filter-segments button[data-value="new"]').getAttribute('aria-pressed'),'true');
  await page.locator('#bucket-filter-segments button[data-value="all"]').click();
  await page.getByRole('button',{name:'Manage lead'}).first().click();await page.getByText('Lead loaded.',{exact:true}).waitFor();
  await page.locator('#new-bucket-segments button[data-value="contacted"]').click();
  await page.getByRole('button',{name:'Preview update'}).click();await page.getByText('Preview: workflow selection only. No record updated.',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Incoming enquiries'}).click();
  await page.getByRole('button',{name:'Preview import'}).click();await page.getByText('Preview: enquiry would be imported into the lead directory. No record created.',{exact:true}).waitFor();
  await page.locator('#scope-select-segments button[data-value="physical"]').click();await page.getByRole('heading',{name:'Record physical enquiry'}).waitFor();
  assert.equal(await page.locator('#agent-scenario').inputValue(),'physical');assert.equal(await page.locator('#physical-adult').isDisabled(),true);await fit('physical CRM');
  await page.getByRole('button',{name:'Preview enquiry'}).click();await page.getByText('Preview: physical enquiry entry. No family data is collected or stored.',{exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>sessionStorage.getItem('admissions-crm-pending-v1')),null);assert.deepEqual(await page.evaluate(()=>({local:Object.keys(localStorage),session:Object.keys(sessionStorage)})),{local:[],session:[]});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await page.reload();await page.getByRole('heading',{name:'Command centre'}).waitFor();assert.equal(refreshChecks,1);assert.equal(identityChecks,2);assert.equal(ownerChecks,3);
  await page.goto(origin+'/surya/#video-library');await page.locator('#video-library').waitFor({state:'visible'});assert.equal(refreshChecks,2);assert.equal(identityChecks,2);assert.equal(ownerChecks,4);await page.getByRole('button',{name:'Open video library'}).click();await page.getByText('Draft saving available; publishing disabled.',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Sign out'}).click();await page.getByRole('heading',{name:'Administrator sign in'}).waitFor();assert.equal(await nav.isVisible(),false);assert.equal(await page.locator('#workspace').isVisible(),false);assert.equal(await page.locator('#display-name').textContent(),'');
  await page.goto(origin+'/surya/crm/');await page.getByRole('heading',{name:'Administrator sign in'}).waitFor();assert.equal(await page.locator('#workspace').isVisible(),false);assert.equal(ownerChecks,4);assert.equal(refreshChecks,2);
  assert.deepEqual(unexpected,[]);assert.deepEqual(errors,[]);results.push({width,height,desktopSidebar:width>=1100,responsiveNavigation:true,keyboardNavigation:true,historyNavigation:true,allModuleBounds:true,searchSnapshot:true,noPasswordOrWebStorageCredentials:true,persistentOwnerSession:true,refreshReverified:true,ownerGate:true,readOnly:true,noCrmNetwork:true,canvasWorkflow:true,reducedMotion:true,deskIllustration:true,communicationVisual:true,layoutNoOverlap:true,autoLoop:true,segments:true,previewActions:true,signInProgress:true,singleSignInNavigation:true,sessionCleared:true});await page.close();
 }
}finally{await browser.close();}
writeFileSync(new URL('browser-review-acceptance.json',root),JSON.stringify({mode:'INTERCEPTED_REVIEW_ONLY',results,productionAuthorized:false},null,2)+'\n');
