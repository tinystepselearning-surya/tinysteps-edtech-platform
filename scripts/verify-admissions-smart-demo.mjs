import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {startPreview} from './serve-admissions-multibrand.mjs';
import {demoPages} from './build-admissions-smart-demo.mjs';
const server=await startPreview(0,'smart-demo'),origin='http://127.0.0.1:'+server.address().port;
let browser;
try{
 browser=await chromium.launch({headless:true});
 for(const width of [390,1366]){
  const context=await browser.newContext({viewport:{width,height:900}});
  const page=await context.newPage();
  const external=[],errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():(external.push(r.request().url()),r.abort()));
  for(const p of demoPages){
   assert.equal((await page.goto(origin+p.path)).status(),200,p.path);
   const dialog=page.locator('#sr-smart-admission-demo');
   await page.locator('.sr-enquiry-actions [data-sr-demo-open]').click();
   assert.ok(await dialog.isVisible(),p.path);
   assert.equal(await dialog.locator('input[name="demo-programme"]:checked').inputValue(),p.programme?.slug??'jee');
   assert.equal(await dialog.locator('#sr-demo-campus').inputValue(),p.campus?.slug??'');
   assert.ok(await dialog.evaluate(d=>d.scrollWidth<=d.clientWidth+1),p.path+' modal horizontal overflow');
   assert.ok(await dialog.locator('.sr-demo-name-row').evaluate(row=>{const [a,b]=row.querySelectorAll('input');const x=a.getBoundingClientRect(),y=b.getBoundingClientRect();return Math.abs(x.top-y.top)<2&&x.right<=y.left;}),p.path+' name inputs must share a row');
   await dialog.locator('[data-sr-demo-close]').first().click();
   assert.equal(await dialog.isVisible(),false);
  }
  const programme=demoPages.find(p=>p.programme?.slug==='jee');
  assert.ok(programme);
  await page.goto(origin+programme.path);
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
  await form.locator('.sr-demo-choice').filter({hasText:'NEET UG'}).click();
  assert.equal(await form.locator('input[name="demo-programme"]:checked').inputValue(),'neet');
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
