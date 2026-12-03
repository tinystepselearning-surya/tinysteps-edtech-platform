// Shared browser acceptance helper invoked from the actual Firebase persistence test.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createEditorialPortalServer,origin} from './editorial-portal-server.mjs';
export async function verifyEditorialBrowser({service,admin,founder,d,e}){
 const output=resolve('release-evidence/admissions-dal-r02e');await mkdir(output,{recursive:true});
 const server=createEditorialPortalServer(service);let browser;
 const report={mode:'EMULATOR_ONLY',deployAuthorized:false,steps:[],errors:[]};
 try{
  await new Promise((ok,fail)=>{server.once('error',fail);server.listen(4183,'127.0.0.1',ok);});
  const post=(op,input,token,requestOrigin=origin)=>fetch(origin+'/surya/blogs/api/'+op,{method:'POST',headers:{origin:requestOrigin,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(input)});
  assert.equal((await post('session',{},null)).status,403);
  assert.equal((await post('session',{},admin.token,'https://example.invalid')).status,403);
  assert.equal((await post('admin-list',{status:'draft',limit:20,after:null},founder.token)).status,403);
  assert.equal((await post('founder-list',{limit:20,after:null},admin.token)).status,403);
  assert.equal((await post('admin-list',{status:'draft',limit:20,after:null,role:'platform-admin'},admin.token)).status,403);
  report.steps.push('HTTP authentication, Origin and role denial');
  const {chromium}=await import(pathToFileURL(resolve(process.env.EDX_BROWSER_TOOL_DIR,'node_modules/playwright/index.mjs')).href);
  browser=await chromium.launch({headless:true});
  const ac=await browser.newContext({viewport:{width:1440,height:900}}),fc=await browser.newContext({viewport:{width:390,height:844}});
  for(const c of [ac,fc])await c.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  const a=await ac.newPage(),f=await fc.newPage();
  for(const p of [a,f]){p.on('pageerror',err=>report.errors.push(err.message));p.on('dialog',dlg=>dlg.accept());}
  const wait=async(p,id,part)=>{await p.waitForFunction(({id,part})=>document.querySelector('main').getAttribute('aria-busy')!=='true'&&document.getElementById(id)?.textContent.includes(part),{id,part},{timeout:20000});};
  const login=async(p,user,title)=>{await p.goto(origin+'/surya/blogs/');await p.locator('#email').fill(user.email);await p.locator('#password').fill(user.password);await p.locator('#signin').click();await wait(p,'status','Signed in.');await wait(p,'workspaceTitle',title);assert.equal(await p.locator('#password').inputValue(),'');};
  await login(a,admin,'Blog Management');await login(f,founder,'Blog Approval Queue');
  assert.equal(await f.locator('#newBlog').isVisible(),false);assert.equal(await f.locator('#filterLabel').isVisible(),false);
  report.steps.push('Admin and Founder routed automatically');
  await a.locator('#newBlog').click();await a.locator('#newTitle').fill('Browser fixture article');await a.locator('#newTopic').selectOption(d.topic);await a.locator('#newFounder').selectOption(founder.personId);await a.locator('#create').click();await wait(a,'status','Draft created.');
  await a.locator('#save').click();await wait(a,'status','Changes saved.');await wait(a,'articleMeta','Draft');
  await a.locator('#editPanel > summary').click();
  await a.locator('#summary').fill('Unsaved recovery fixture');
  let intercepted=0;
  const saveRoute='**/surya/blogs/api/admin-command';
  let signalRequest,releaseRequest,uncertainAttempts=0;
  const arrived=new Promise(resolve=>{signalRequest=resolve;}),pending=new Promise(resolve=>{releaseRequest=resolve;});
  const uncertain=async route=>{uncertainAttempts++;signalRequest();await pending;await route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({code:'REQUEST_UNCONFIRMED',error:'The request could not be confirmed. Check the saved revision before retrying.'})});};
  await a.route(saveRoute,uncertain);
  try{
   await a.locator('#save').click();await arrived;
   assert.equal(await a.locator('#summary').isDisabled(),true);assert.equal(await a.locator('#examMode').isDisabled(),true);
   assert.equal(await a.locator('#main').evaluate(el=>el.inert),true);
  }finally{releaseRequest();}
  await wait(a,'status','could not be confirmed');await a.unroute(saveRoute,uncertain);
  assert.equal(await a.locator('#summary').isDisabled(),false);assert.equal(await a.locator('#summary').inputValue(),'Unsaved recovery fixture');assert.equal(uncertainAttempts,1);
  assert.equal(await a.locator('#main').evaluate(el=>el.inert),false);
  report.steps.push('Pending save freezes fields and navigation; uncertain outcome preserves draft without replay');
  const expired=async route=>{intercepted++;await route.fulfill({status:401,contentType:'application/json',body:JSON.stringify({code:'REAUTH_REQUIRED',error:'Sign in again to continue.'})});};
  await a.route(saveRoute,expired);await a.locator('#save').click();await wait(a,'status','Sign in again');
  assert.equal(await a.locator('#workspace').isVisible(),false);
  await a.unroute(saveRoute,expired);
  await a.locator('#email').fill(founder.email);await a.locator('#password').fill(founder.password);await a.locator('#signin').click();await wait(a,'status','same authorised account');assert.equal(await a.locator('#workspace').isVisible(),false);
  await a.locator('#email').fill(admin.email);await a.locator('#password').fill(admin.password);await a.locator('#signin').click();await wait(a,'status','Session restored');
  assert.equal(await a.locator('#summary').inputValue(),'Unsaved recovery fixture');assert.equal(intercepted,1);
  assert.equal(await a.locator('#articleMeta').textContent(),'Draft · Revision 3');
  assert.equal(await a.evaluate(()=>localStorage.length+sessionStorage.length),0);
  report.steps.push('Expired session locks workspace; different account denied; same account restores unsaved draft without automatic save');
  await a.locator('#summary').fill(d.summary);await a.locator('#answer').fill(e.answer);
  for(const [h,t] of d.sections){await a.locator('#addSection').click();await a.locator('#sections .entry').last().locator('input').fill(h);await a.locator('#sections .entry').last().locator('textarea').fill(t);}
  await a.getByText('Research and additional guidance',{exact:true}).click();await a.locator('#application').fill(e.application);await a.locator('#limitations').fill(e.limitations);
  for(const id of e.sourceIds)await a.locator('#references input[value="'+id+'"]').check();
  await a.locator('#examMode').selectOption('year-specific');await a.locator('#examYear').fill('2027');await a.locator('#examYear').dispatchEvent('change');
  await a.locator('#examFacts input[value="jee-advanced-2027-exam-date"]').check();
  await a.locator('#save').click();await wait(a,'status','Changes saved.');await wait(a,'preview','Official examination evidence');
  await a.locator('#editPanel > summary').click();
  if(!(await a.locator('#examMode').isVisible()))await a.getByText('Research and additional guidance',{exact:true}).click();
  assert.equal(await a.locator('#examYear').inputValue(),'2027');
  assert.equal(await a.locator('#examFacts input[value="jee-advanced-2027-exam-date"]').isChecked(),true);
  await a.locator('#examMode').selectOption('evergreen');
  await a.locator('#resourcePicker').selectOption('force');await a.locator('#addResource').click();
  await a.locator('#resourceSelections .resourceStage').selectOption('learn');await a.locator('#resourceSelections .resourceReason').fill('Review the force relationship before correcting a calculation.');
  report.steps.push('Year-specific registered evidence saved and visible; evergreen scope clears selected facts');
  for(const q of e.questions){await a.locator('#addQuestion').click();await a.locator('#questions .entry').last().locator('input').fill(q.q);await a.locator('#questions .entry').last().locator('textarea').fill(q.a);}
  await a.locator('#save').click();await wait(a,'status','Changes saved.');await wait(a,'articleMeta','Draft');
  assert.ok((await a.locator('#preview').textContent()).includes('Review the force relationship before correcting a calculation.'));
  await a.screenshot({path:resolve(output,'admin-desktop.png'),fullPage:true,animations:'disabled'});
  await a.locator('#submit').click();await wait(a,'articleMeta','Awaiting approval');
  await f.locator('#refresh').click();await wait(f,'list','Browser fixture article');await f.locator('#list').getByRole('button',{name:/Browser fixture article/}).click();await wait(f,'articleTitle','Browser fixture article');
  assert.equal(await f.locator('#adminEditor').isVisible(),false);assert.ok((await f.locator('#preview').textContent()).includes(e.answer));assert.ok((await f.locator('#preview').textContent()).includes('Review the force relationship before correcting a calculation.'));assert.equal(await f.locator('#preview a[href="https://academy.tinystepslearning.com/jee-main/physics/laws-of-motion/"]').count(),1);
  await f.screenshot({path:resolve(output,'founder-mobile.png'),fullPage:true,animations:'disabled'});
  await f.locator('#approve').click();await wait(f,'status','Blog approved.');await wait(f,'list','No blogs awaiting your approval.');
  report.steps.push('Admin creates, edits and submits; Founder reads and approves');
  await a.locator('#filter').selectOption('approved');await wait(a,'list','Browser fixture article');await a.locator('#list').getByRole('button',{name:/Browser fixture article/}).click();await wait(a,'approvalLabel','Approved directly by founder');
  await a.locator('#prepare').click();await wait(a,'articleMeta','Ready for release');
  await a.locator('#editPanel > summary').click();await a.locator('#title').fill('Browser revised article');await a.locator('#resourceSelections .resourceReason').fill('Revised reason requires fresh founder approval.');await a.locator('#save').click();await wait(a,'articleMeta','Draft');
  assert.equal(await a.locator('#approvalLabel').textContent(),'');
  assert.equal(await a.locator('#proxy').isVisible(),false);
  await a.locator('#submit').click();await wait(a,'articleMeta','Awaiting approval');
  await f.locator('#refresh').click();await wait(f,'list','Browser revised article');await f.locator('#list').getByRole('button',{name:/Browser revised article/}).click();await wait(f,'articleTitle','Browser revised article');
  await f.locator('#delegate').click();await wait(f,'status','Delegated consent recorded.');
  await a.locator('#refresh').click();await wait(a,'list','Browser revised article');await a.locator('#list').getByRole('button',{name:/Browser revised article/}).click();await wait(a,'articleMeta','Awaiting approval');
  await a.locator('#proxy').click();await wait(a,'approvalLabel','Approved on behalf of founder');await a.locator('#prepare').click();await wait(a,'articleMeta','Ready for release');
  await a.locator('#delete').click();await wait(a,'status','Blog deleted from active list.');assert.equal(await a.locator('#detail').isVisible(),false);
  report.steps.push('Approved revision edit resets approval; delegated approval, release preparation and delete');
  for(const p of [a,f])assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
  await a.locator('#signout').click();await wait(a,'status','Signed out.');assert.equal(await a.locator('#title').inputValue(),'');assert.equal(await a.locator('#workspace').isVisible(),false);
  await f.locator('#signout').click();await wait(f,'status','Signed out.');assert.deepEqual(report.errors,[]);
  report.steps.push('Responsive layout and sign-out data clearing');
  report.result='PASS';
 }catch(e){report.result='FAIL';report.failure=String(e.stack||e);throw e;}
 finally{await writeFile(resolve(output,'acceptance.json'),JSON.stringify(report,null,2)+'\n');if(browser)await browser.close();await new Promise(ok=>server.close(ok));}
}
