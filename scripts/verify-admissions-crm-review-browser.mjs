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
const browser=await chromium.launch({headless:true}),results=[];
try{
 for(const width of [1440,768,390]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[],unexpected=[];let permit=false,ownerChecks=0,identityChecks=0,releaseOwner=null;
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async route=>{
   const req=route.request(),u=new URL(req.url()),asset=u.origin===origin&&assets[u.pathname];
   if(asset)return route.fulfill({status:200,contentType:asset[1],body:readFileSync(new URL('site/'+asset[0],root))});
   if(u.origin===origin&&u.pathname==='/__/firebase/init.json')return route.fulfill({json:{projectId:'tiny-steps-admissions',appId:'1:528333125571:web:ab049091470bbdf383ef76',apiKey:'fictional'}});
   if(u.origin==='https://identitytoolkit.googleapis.com'&&u.pathname==='/v1/accounts:signInWithPassword'){identityChecks++;return route.fulfill({json:{idToken:'fictional-token'}});}
   if(u.origin===origin&&u.pathname==='/surya/api/session'&&req.method()==='POST'){ownerChecks++;assert.equal(req.headers().authorization,'Bearer fictional-token');if(permit&&ownerChecks===2)await new Promise(ok=>{releaseOwner=ok;});return route.fulfill({status:permit?200:403,json:permit?{displayName:'Sample Owner',role:'Platform owner',capabilities:['owner-session']}:{error:'Denied'}});}
   unexpected.push(u.pathname);return route.abort();
  });
  const signIn=async()=>{await page.locator('#email').fill('fictional@example.invalid');await page.locator('#password').fill('fictional-password');await page.locator('#sign-in-button').click();};
  await page.goto(origin+'/surya/');await page.getByText('Sign in to review the dashboard.',{exact:true}).waitFor();assert.equal(await page.locator('#workspace').isVisible(),false);
  await signIn();await page.getByText('Administrator authorization unavailable.',{exact:true}).waitFor();assert.equal(await page.locator('#workspace').isVisible(),false);
  permit=true;await signIn();await page.getByText('Verifying administrator access…',{exact:true}).waitFor();assert.equal(await page.locator('#login').isVisible(),true);assert.equal(await page.locator('#workspace').isVisible(),false);assert.equal(await page.locator('#sign-in-button').isDisabled(),true);while(!releaseOwner)await new Promise(ok=>setTimeout(ok,10));releaseOwner();
  await page.getByRole('heading',{name:'Operations overview'}).waitFor();assert.equal(await page.locator('#display-name').textContent(),'Sample Owner');assert.equal(await page.locator('#operator-desk').getAttribute('data-running'),'false');
  const nav=page.getByRole('navigation',{name:'Administration'});await nav.getByRole('link',{name:'CRM',exact:true}).click();await page.getByRole('button',{name:'Manage lead'}).first().waitFor();assert.equal(new URL(page.url()).pathname,'/surya/crm/');assert.equal(ownerChecks,2);assert.equal(identityChecks,2);
  await nav.getByRole('link',{name:'Overview',exact:true}).click();await page.getByRole('heading',{name:'Operations overview'}).waitFor();assert.equal(await page.locator('#operator-desk').getAttribute('data-running'),'false');await nav.getByRole('link',{name:'Search intelligence'}).click();await page.getByRole('heading',{name:'Search intelligence',exact:true}).waitFor();assert.match(await page.locator('#search-metrics').innerText(),/unavailable/i);await nav.getByRole('link',{name:'CRM',exact:true}).click();assert.equal(ownerChecks,2);assert.equal(identityChecks,2);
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
  assert.equal(await page.locator('#agent-scenario').inputValue(),'physical');assert.equal(await page.locator('#physical-adult').isDisabled(),true);
  await page.getByRole('button',{name:'Preview enquiry'}).click();await page.getByText('Preview: physical enquiry entry. No family data is collected or stored.',{exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>sessionStorage.getItem('admissions-crm-pending-v1')),null);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await page.getByRole('button',{name:'Sign out'}).click();await page.getByRole('heading',{name:'Administrator sign in'}).waitFor();assert.equal(await nav.isVisible(),false);assert.equal(await page.locator('#workspace').isVisible(),false);assert.equal(await page.locator('#display-name').textContent(),'');
  await page.goto(origin+'/surya/crm/');await page.getByRole('heading',{name:'Administrator sign in'}).waitFor();assert.equal(await page.locator('#workspace').isVisible(),false);assert.equal(ownerChecks,2);
  assert.deepEqual(unexpected,[]);assert.deepEqual(errors,[]);results.push({width,ownerGate:true,readOnly:true,noCrmNetwork:true,canvasWorkflow:true,reducedMotion:true,deskIllustration:true,communicationVisual:true,layoutNoOverlap:true,autoLoop:true,segments:true,previewActions:true,signInProgress:true,singleSignInNavigation:true,sessionCleared:true});await page.close();
 }
}finally{await browser.close();}
writeFileSync(new URL('browser-review-acceptance.json',root),JSON.stringify({mode:'INTERCEPTED_REVIEW_ONLY',results,productionAuthorized:false},null,2)+'\n');
