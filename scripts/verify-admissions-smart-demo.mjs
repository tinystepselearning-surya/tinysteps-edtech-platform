import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {startPreview} from './serve-admissions-multibrand.mjs';
import {demoPages,demoScriptIntegrity,demoAssetPaths} from './build-admissions-smart-demo.mjs';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {migrateUrl} from './admissions-sri-raama-public-migration.mjs';
const hosting=process.argv.includes('--hosting');
const routePath=p=>hosting?migrateUrl(p.path):p.path;
const server=await startPreview(0,hosting?'hosting-demo':'smart-demo'),origin='http://127.0.0.1:'+server.address().port;
let browser;
try{
 if(hosting){
  const root=new URL('../release-evidence/admissions-hosting-release/',import.meta.url);
  const manifest=JSON.parse(readFileSync(new URL('manifest.json',root),'utf8'));
  assert.deepEqual(manifest.smartAdmissionDemo,{mode:'LOCAL_INTERACTION_ONLY',routes:demoPages.map(routePath).sort(),files:[...demoAssetPaths],scriptIntegrity:demoScriptIntegrity,networkSubmission:false,firestoreWrites:false,whatsappDelivery:false});
  assert.equal('sha256-'+createHash('sha256').update(readFileSync(new URL('site/'+demoAssetPaths[1],root))).digest('base64'),demoScriptIntegrity);
  for(const path of demoAssetPaths){const entry=manifest.files.find(x=>x.path===path);assert.ok(entry,path);assert.equal(createHash('sha256').update(readFileSync(new URL('site/'+path,root))).digest('hex'),entry.sha256);}
  for(const route of ['/', '/surya/'])assert.doesNotMatch(await(await fetch(origin+route)).text(),/sr-smart-admission-demo|sr-admissions-smart-demo/);
 }
 browser=await chromium.launch({headless:true});
 for(const width of [390,1366]){
  const context=await browser.newContext({viewport:{width,height:900}});
  const page=await context.newPage();
  const external=[],errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error'&&/Content Security Policy|integrity/i.test(m.text()))errors.push(m.text());});
  await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():(external.push(r.request().url()),r.abort()));
  for(const p of demoPages){
   const response=await page.goto(origin+routePath(p));assert.equal(response.status(),200,p.path);
   if(hosting){const csp=response.headers()['content-security-policy'];assert.ok(csp.includes("'"+demoScriptIntegrity+"'"),p.path);assert.match(csp,/connect-src 'none'/);assert.match(csp,/form-action 'none'/);}
   const dialog=page.locator('#sr-smart-admission-demo');
   const trigger=page.locator('.sr-enquiry-actions [data-sr-demo-open]');
   assert.ok(await trigger.isVisible(),p.path+' enquiry CTA');await trigger.focus();await trigger.press('Enter');
   assert.ok(await dialog.isVisible(),p.path);
   assert.deepEqual(await dialog.locator('#sr-demo-form input').evaluateAll(nodes=>nodes.map(n=>n.id)),['sr-demo-parent','sr-demo-student','sr-demo-mobile']);
   assert.equal(await dialog.locator('#sr-demo-form select,#sr-demo-form textarea,#sr-demo-form fieldset').count(),0);
   assert.equal(await dialog.locator('.sr-demo-context').count(),p.programme||p.campus?1:0);
   if(p.campus){
    // Hosting normalizes the two distinct Miyapur campus names after demo enrichment.
    const publishedNames={'miyapur-ac':'Miyapur Boys A/C Residential Campus','miyapur-girls':'Miyapur Girls Residential Campus'};
    const expected=hosting?(publishedNames[p.campus.slug]??p.campus.name):p.campus.name;
    assert.equal(await dialog.locator('.sr-demo-context').innerText(),'You are exploring '+expected+'.',p.path+' campus context');
   }
   assert.equal(await dialog.locator('#sr-demo-form button').count(),1);
   assert.ok(await dialog.evaluate(d=>d.scrollWidth<=d.clientWidth+1),p.path+' modal horizontal overflow');
   assert.ok(await dialog.locator('.sr-demo-name-row').evaluate(row=>{const [a,b]=row.querySelectorAll('input');const x=a.getBoundingClientRect(),y=b.getBoundingClientRect();return Math.abs(x.top-y.top)<2&&x.right<=y.left;}),p.path+' name inputs must share a row');
   assert.equal(await dialog.locator('#sr-demo-parent').evaluate(e=>document.activeElement===e),true,p.path+' initial focus');
   await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});
   await page.waitForFunction(()=>document.activeElement?.matches('.sr-enquiry-actions [data-sr-demo-open]'));
   assert.equal(await dialog.isVisible(),false);
  }
  const programme=demoPages.find(p=>p.programme?.slug==='jee');
  assert.ok(programme);
  await page.goto(origin+routePath(programme));
  await page.locator('.sr-demo-whatsapp').click();
  assert.ok(await page.locator('#sr-demo-wa-note').isVisible());
  const form=page.locator('#sr-demo-form');
  await form.locator('#sr-demo-parent').fill('Sample Parent');
  await form.locator('#sr-demo-student').fill('Sample Student');
  await form.locator('#sr-demo-mobile').fill('123');
  await form.locator('button[type=submit]').click();
  assert.ok(await form.isVisible());
  assert.equal(await form.locator('#sr-demo-mobile').evaluate(e=>e.validity.valid),false);
  await form.locator('#sr-demo-mobile').fill('9876543210');
  assert.equal(await form.locator('input').count(),3);
  const requests=[];const onRequest=r=>requests.push(r.url());
  page.on('request',onRequest);
  await form.locator('button[type=submit]').click();
  await page.locator('#sr-demo-success').waitFor({state:'visible'});
  assert.equal(await form.locator('#sr-demo-parent').inputValue(),'');
  assert.equal(await form.locator('#sr-demo-student').inputValue(),'');
  assert.equal(await form.locator('#sr-demo-mobile').inputValue(),'');
  assert.deepEqual(requests,[]);
  page.off('request',onRequest);
  await page.locator('#sr-demo-success button').click();
  assert.equal(await page.locator('#sr-smart-admission-demo').isVisible(),false);
  assert.deepEqual(errors,[]);
  assert.deepEqual(external,[]);
  await context.close();
 }
 console.log('Smart demo: all institutional routes verified at mobile and desktop widths; validation, local confirmation and zero outbound delivery verified.');
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
