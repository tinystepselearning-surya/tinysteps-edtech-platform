// P05.5: browser evidence on a fresh, isolated Auth/Firestore emulator only.
import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdir} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {openStaffEmulator,createStaffService,collections} from './staff-service.mjs';
import {createPortalServer} from './portal-server.mjs';
import {createSyntheticMailbox} from './synthetic-mailbox.mjs';

test('responsive owner and synthetic recipient browser workflow', {timeout:120000}, async()=>{
 const tooling=process.env.EDX_BROWSER_TOOL_DIR;
 assert.ok(tooling,'Isolated browser tooling path required');
 const {chromium}=await import(pathToFileURL(resolve(tooling,'node_modules/playwright/index.mjs')).href);
 const env=openStaffEmulator();
 let browser,server;
 const origin='http://127.0.0.1:4177';
 const ownerEmail='sample-browser-owner@example.invalid',ownerPassword=randomUUID(),mailboxKey=randomUUID();
 const staffEmail='sample-browser-staff@example.invalid',staffPassword=randomUUID();
 const waitText=(page,id,part)=>page.waitForFunction(({id,part})=>document.getElementById(id)?.textContent.includes(part),{id,part});
 try{
  const owner=await env.auth.createUser({email:ownerEmail,password:ownerPassword,emailVerified:true});
  const scope={tenant:'tenant-browser',organisation:'org-browser'};
  const mailbox=createSyntheticMailbox(mailboxKey);
  const svc=createStaffService({...env,bootstrapPolicy:{uid:owner.uid,...scope},deliverInvitation:mailbox.deliverInvitation});
  const response=await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:ownerEmail,password:ownerPassword,returnSecureToken:true})});
  assert.equal(response.status,200);await svc.bootstrapOwner((await response.json()).idToken);
  server=createPortalServer(svc,{mailbox});await new Promise((ok,fail)=>{server.once('error',fail);server.listen(4177,'127.0.0.1',ok);});
  browser=await chromium.launch({headless:true});
  const ctx=await browser.newContext({viewport:{width:1440,height:900}});
  const recipientCtx=await browser.newContext({viewport:{width:390,height:844}});
  for(const context of [ctx,recipientCtx])await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  const page=await ctx.newPage(),recipient=await recipientCtx.newPage(),errors=[];
  for(const p of [page,recipient])p.on('pageerror',e=>errors.push(e.message));
  page.on('dialog',d=>d.accept());
  await page.goto(origin+'/surya/');
  await page.locator('#email').fill(ownerEmail);await page.locator('#password').fill(ownerPassword);await page.locator('#signin').click();
  await page.locator('#workspace').waitFor({state:'visible'});await waitText(page,'status','Signed in');
  await page.locator('#newStaff').click();
  await page.locator('#name').fill('Sample Staff Browser');await page.locator('#staffEmail').fill(staffEmail);await page.locator('#create').click();
  await waitText(page,'selected','Sample Staff Browser');await waitText(page,'inviteState','not-issued');
  await page.locator('#role').selectOption('central-admissions');await page.locator('#funnel').selectOption('physical');await page.locator('#map').click();
  await waitText(page,'mappings','central-admissions');await waitText(page,'inviteState','not-issued');
  await page.locator('#issueInvite').click();await waitText(page,'inviteState','adapter-accepted');
  assert.equal(await page.locator('[data-action="activate"]').isDisabled(),true);
  await recipient.goto(origin+'/surya/');await recipient.locator('details.recipient summary').click();
  await recipient.locator('#recipientEmail').fill(staffEmail);await recipient.locator('#mailboxKey').fill(mailboxKey);await recipient.locator('#recipientPassword').fill(staffPassword);
  await recipient.locator('#acceptInvite').click();await waitText(recipient,'status','Synthetic invitation accepted');
  assert.equal(await recipient.locator('#mailboxKey').inputValue(),'');assert.equal(await recipient.locator('#recipientPassword').inputValue(),'');
  assert.equal((await env.auth.getUserByEmail(staffEmail)).disabled,true);
  await page.locator('#refreshInvite').click();await waitText(page,'inviteState','completed');
  await page.waitForFunction(()=>!document.querySelector('[data-action="activate"]').disabled);
  await page.locator('[data-action="activate"]').click();await waitText(page,'profileMeta','Login: active');
  await waitText(page,'inviteState','completed');
  await page.locator('#auditRefresh').click();await waitText(page,'auditEvents','invitation-completed');
  await page.locator('#staffSearch').fill('does-not-exist');await waitText(page,'directory','No matching');
  await page.locator('#staffSearch').fill('Browser');await waitText(page,'directory','Sample Staff Browser');
  const evidence=resolve('release-evidence/admissions-staff-browser');await mkdir(evidence,{recursive:true});
  for(const width of [1440,768,390]){
   await page.setViewportSize({width,height:900});
   const dimensions=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,width:document.documentElement.clientWidth}));
   assert.ok(dimensions.scroll<=dimensions.width+1,'Horizontal overflow at '+width);
   await page.screenshot({path:resolve(evidence,'staff-'+width+'.png'),fullPage:true});
  }
  await page.locator('#logout').click();await page.locator('#login').waitFor({state:'visible'});
  assert.equal(await page.locator('#workspace').isHidden(),true);
  assert.deepEqual(errors,[]);
 }finally{
  if(browser)await browser.close();
  if(server)await new Promise(ok=>server.close(ok));
  await env.close();
 }
});
