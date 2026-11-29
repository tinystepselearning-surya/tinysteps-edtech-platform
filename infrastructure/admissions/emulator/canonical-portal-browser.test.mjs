import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdir} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {openStaffEmulator} from './staff-service.mjs';
import {createCanonicalStaffService} from './canonical-staff-service.mjs';
import {createCanonicalPortalServer,createCanonicalReviewMailbox} from './canonical-portal-server.mjs';
import {seedCanonicalPilot} from './seed-canonical-pilot.mjs';
test('canonical workspace: reservation to archived record, proof, reconciliation and permissions held',{timeout:120000},async()=>{
 const env=openStaffEmulator();let server,browser;
 const origin='http://127.0.0.1:4178',email='sample-canonical-owner@example.invalid',password=randomUUID(),mailboxKey=randomUUID(),staffEmail='sample-canonical-workspace@example.invalid';
 const waitText=(page,id,part)=>page.waitForFunction(({id,part})=>document.getElementById(id)?.textContent.includes(part),{id,part});
 try{
  const {idToken}=await seedCanonicalPilot(env,{email,password});
  const mailbox=createCanonicalReviewMailbox(mailboxKey);
  const service=createCanonicalStaffService({...env,deliverInvitation:mailbox.deliverInvitation,enableActivationReview:true});
  server=createCanonicalPortalServer(service,{mailbox});await new Promise((ok,fail)=>{server.once('error',fail);server.listen(4178,'127.0.0.1',ok);});
  const post=(path,input,token=null,requestOrigin=origin)=>fetch(origin+'/surya/api/'+path,{method:'POST',headers:{origin:requestOrigin,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(input)});
  assert.equal((await post('list',{limit:8,after:null})).status,403);
  assert.equal((await post('list',{limit:8,after:null},idToken,'https://example.invalid')).status,403);
  assert.equal((await post('list',{limit:9,after:null},idToken)).status,403);
  assert.equal((await post('accept',{email:staffEmail,mailboxKey:'wrong'})).status,403);
  const tooling=process.env.EDX_BROWSER_TOOL_DIR;assert.ok(tooling);
  const {chromium}=await import(pathToFileURL(resolve(tooling,'node_modules/playwright/index.mjs')).href);
  browser=await chromium.launch({headless:true});
  const admin=await browser.newContext({viewport:{width:1440,height:900}}),recipient=await browser.newContext({viewport:{width:390,height:844}});
  for(const context of [admin,recipient])await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  const p=await admin.newPage(),r=await recipient.newPage(),errors=[];
  for(const page of [p,r])page.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
  await p.goto(origin+'/surya/');await p.locator('#email').fill(email);await p.locator('#password').fill(password);await p.locator('#signin').click();await waitText(p,'status','Signed in');
  await p.locator('#newStaff').click();await p.locator('#name').fill('Sample Staff Workspace');await p.locator('#staffEmail').fill(staffEmail);await p.locator('#reserve').click();await waitText(p,'meta','State: reserved');
  await p.locator('#recover').click();await waitText(p,'meta','State: provisioned-disabled');
  assert.equal(await p.locator('#activate').isDisabled(),true);
  const records=await service.workspaceList(idToken,{limit:8,after:null}),personId=records.people[0].personId;
  await p.locator('#issue').click();await waitText(p,'delivery','adapter-accepted');
  await r.goto(origin+'/surya/');await r.locator('details summary').click();await r.locator('#recipientEmail').fill(staffEmail);await r.locator('#mailboxKey').fill(mailboxKey);await r.locator('#accept').click();await waitText(r,'status','Synthetic proof recorded');
  assert.equal(await r.locator('#mailboxKey').inputValue(),'');
  await p.locator('#refresh').click();await waitText(p,'meta','State: proof-recorded');
  await p.locator('#review').click();await waitText(p,'meta','State: activation-held');
  // Explicit test fixture only, not real recipient proof or a browser credential-setting API.
  const user=await env.auth.getUserByEmail(staffEmail);assert.equal(user.disabled,true);assert.equal(user.emailVerified,false);
  await env.auth.updateUser(user.uid,{emailVerified:true,password:randomUUID()});
  await p.locator('#activate').click();await waitText(p,'meta','State: active-no-role');
  await p.locator('#preview').click();await waitText(p,'permissionResult','Assignment held');
  await p.locator('#reconcile').click();await waitText(p,'reconcileResult','consistent-observation');
  await p.locator('#audit').click();await waitText(p,'auditEvents','staff-review-');
  await p.locator('#search').fill('does-not-match');await waitText(p,'directory','No matching');await p.locator('#search').fill('');
  const evidence=resolve('release-evidence/admissions-staff-browser');await mkdir(evidence,{recursive:true});
  for(const width of [1440,768,390]){await p.setViewportSize({width,height:900});const d=await p.evaluate(()=>({scroll:document.documentElement.scrollWidth,width:document.documentElement.clientWidth}));assert.ok(d.scroll<=d.width+1,'Horizontal overflow '+width);await p.screenshot({path:resolve(evidence,'canonical-staff-'+width+'.png'),fullPage:true});}
  await p.locator('#revoke').click();await waitText(p,'meta','State: revoked');
  await p.locator('#restore').click();await waitText(p,'meta','State: restored-disabled');assert.equal(await p.locator('#activate').isDisabled(),true);
  await p.locator('#archive').click();await waitText(p,'meta','State: archived');assert.equal((await env.auth.getUser(user.uid)).disabled,true);
  assert.equal((await service.workspaceProfile(idToken,{personId})).profileStatus,'archived');
  const audit=await service.workspaceAudit(idToken,{personId,after:null});assert.ok(audit.events.length<=10);assert.doesNotMatch(JSON.stringify(audit),/providerSubject|secretDigest|example\\.invalid/);
  await p.locator('#logout').click();await p.locator('#login').waitFor({state:'visible'});assert.equal(await p.locator('#workspace').isHidden(),true);assert.deepEqual(errors,[]);
 }finally{if(browser)await browser.close();if(server)await new Promise(ok=>server.close(ok));await env.close();}
});
