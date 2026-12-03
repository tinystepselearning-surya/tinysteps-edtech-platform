// Actual review artifact, intercepted owner sign-in only; no live network.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {chromium} from 'playwright';
const root=new URL('../release-evidence/admissions-crm-production/review/',import.meta.url),origin='https://admissions.tinystepslearning.com';
const assets={'/surya/crm/':['index.html','text/html'],'/surya/crm/crm.js':['crm.js','text/javascript'],'/surya/crm/crm.css':['crm.css','text/css']};
const browser=await chromium.launch({headless:true}),results=[];
try{
 for(const width of [1440,768,390]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[],unexpected=[];let permit=false,ownerChecks=0;
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async route=>{
   const req=route.request(),u=new URL(req.url()),asset=u.origin===origin&&assets[u.pathname];
   if(asset)return route.fulfill({status:200,contentType:asset[1],body:readFileSync(new URL('site/surya/crm/'+asset[0],root))});
   if(u.origin===origin&&u.pathname==='/__/firebase/init.json')return route.fulfill({json:{projectId:'tiny-steps-admissions',appId:'1:528333125571:web:ab049091470bbdf383ef76',apiKey:'fictional'}});
   if(u.origin==='https://identitytoolkit.googleapis.com'&&u.pathname==='/v1/accounts:signInWithPassword')return route.fulfill({json:{idToken:'fictional-token'}});
   if(u.origin===origin&&u.pathname==='/surya/api/session'&&req.method()==='POST'){ownerChecks++;assert.equal(req.headers().authorization,'Bearer fictional-token');return route.fulfill({status:permit?200:403,json:permit?{role:'Platform owner',capabilities:['owner-session']}:{error:'Denied'}});}
   unexpected.push(u.pathname);return route.abort();
  });
  const signIn=async()=>{await page.locator('#email').fill('fictional@example.invalid');await page.locator('#password').fill('fictional-password');await page.locator('#sign-in-button').click();};
  await page.goto(origin+'/surya/crm/');await page.getByText('Sign in to review the dashboard.',{exact:true}).waitFor();assert.equal(await page.locator('#workspace').isVisible(),false);
  await signIn();await page.getByText('Administrator authorization unavailable.',{exact:true}).waitFor();assert.equal(await page.locator('#workspace').isVisible(),false);
  permit=true;await signIn();await page.getByRole('button',{name:'Manage lead'}).first().waitFor();assert.equal(ownerChecks,2);
  await page.getByRole('heading',{name:'Admissions command centre'}).waitFor();
  assert.equal(await page.locator('#agent-map [data-agent]').count(),6);
  assert.equal(await page.locator('#operator-desk svg').isVisible(),true);
  const overlap=await page.evaluate(()=>{const a=document.querySelector('#operator-desk').getBoundingClientRect();return [...document.querySelectorAll('#agent-map [data-agent]')].some(n=>{const b=n.getBoundingClientRect();return Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1;});});assert.equal(overlap,false);
  await page.locator('[data-agent="communication"]').click();await page.getByText('Communication: prepares a possible callback or message;', {exact:false}).waitFor();
  await page.getByRole('button',{name:'Play simulation'}).click();await page.getByText('Simulation · Online enquiry received',{exact:true}).waitFor();
  await page.getByText('Simulation · Completeness check illustrated',{exact:true}).waitFor();
  assert.equal(await page.locator('[data-agent="triage"]').getAttribute('data-active'),'true');
  assert.equal(await page.locator('#operator-desk').getAttribute('data-stage'),'triage');
  await page.getByText('Simulation · Callback draft illustrated',{exact:true}).waitFor();
  assert.equal(await page.locator('#operator-desk').getAttribute('data-stage'),'communication');
  assert.equal(await page.locator('#operator-desk').getAttribute('data-running'),'true');
  assert.equal(await page.locator('#desk-action').textContent(),'Illustrating headset callback and message preparation');
  await page.getByRole('button',{name:'Pause simulation'}).click();await page.getByText('Simulation paused. Play to restart.',{exact:true}).waitFor();assert.equal(await page.locator('#operator-desk').getAttribute('data-running'),'false');
  await page.emulateMedia({reducedMotion:'reduce'});await page.getByRole('button',{name:'Play simulation'}).click();await page.getByText('Simulation complete · reduced motion',{exact:true}).waitFor();assert.equal(await page.locator('#agent-events li').count(),6);assert.equal(await page.locator('#operator-desk').getAttribute('data-stage'),'admin');assert.equal(await page.locator('#operator-desk').getAttribute('data-running'),'false');
  await page.getByRole('button',{name:'Manage lead'}).first().click();await page.getByText('Lead loaded.',{exact:true}).waitFor();assert.equal(await page.locator('#save').isDisabled(),true);
  await page.getByRole('button',{name:'Incoming enquiries'}).click();await page.getByRole('button',{name:'Import lead'}).waitFor();assert.equal(await page.getByRole('button',{name:'Import lead'}).isDisabled(),true);
  await page.locator('#scope-select').selectOption('physical');await page.getByRole('heading',{name:'Record physical enquiry'}).waitFor();assert.equal(await page.locator('#agent-scenario').inputValue(),'physical');assert.equal(await page.locator('#physical-adult').isDisabled(),true);assert.equal(await page.getByRole('button',{name:'Create physical lead'}).isDisabled(),true);
  assert.equal(await page.evaluate(()=>sessionStorage.getItem('admissions-crm-pending-v1')),null);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await page.getByRole('button',{name:'Sign out'}).click();await page.getByRole('heading',{name:'Administrator sign in'}).waitFor();
  assert.deepEqual(unexpected,[]);assert.deepEqual(errors,[]);results.push({width,ownerGate:true,readOnly:true,noCrmNetwork:true,canvasWorkflow:true,reducedMotion:true,deskIllustration:true,communicationVisual:true,layoutNoOverlap:true});await page.close();
 }
}finally{await browser.close();}
writeFileSync(new URL('browser-review-acceptance.json',root),JSON.stringify({mode:'INTERCEPTED_REVIEW_ONLY',results,productionAuthorized:false},null,2)+'\n');
