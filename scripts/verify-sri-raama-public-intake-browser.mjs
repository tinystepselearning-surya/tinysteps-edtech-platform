// Intercepted fictional browser responses only; never submit to the live API.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {chromium} from 'playwright';
const root=resolve('release-evidence/admissions-campus-intake-review'),site=join(root,'site'),config=JSON.parse(readFileSync(join(root,'firebase.campus-intake.review.json'),'utf8')),manifest=JSON.parse(readFileSync(join(root,'manifest.json'),'utf8')),origin='https://admissions.tinystepslearning.com';
const csp=config.hosting.headers.find(r=>r.source==='/sri-raama/**').headers.find(h=>h.key==='Content-Security-Policy').value;
const results=[],browser=await chromium.launch({headless:true});
try{
 for(const [width,path] of [[1440,'/sri-raama/'],[390,'/sri-raama/apply/'],[390,'/sri-raama/campuses/kukatpally/']]){
  assert.ok(manifest.publicEnquiry.routes.includes(path));const ctx=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block'}),page=await ctx.newPage(),receipt=randomUUID(),requests=[];
  await ctx.route('**/*',async route=>{
   const req=route.request(),url=new URL(req.url());
   if(url.origin!==origin){await route.abort();return;}
   if(url.pathname==='/api/public-enquiry'){
    assert.equal(req.method(),'POST');assert.equal(req.headers()['origin'],origin);assert.equal(req.headers()['x-firebase-appcheck'],undefined);
    const body=req.postDataJSON();requests.push(body);
    await route.fulfill({status:requests.length===1?503:201,contentType:'application/json',body:JSON.stringify(requests.length===1?{error:'INTAKE_UNAVAILABLE'}:{state:'received',receipt})});return;
   }
   const name=url.pathname.endsWith('/')?url.pathname.slice(1)+'index.html':url.pathname.slice(1);
   const file=join(site,name);if(!existsSync(file)||!manifest.files.some(f=>f.path===name)){await route.abort();return;}
   const type=name.endsWith('.html')?'text/html':name.endsWith('.js')?'text/javascript':name.endsWith('.css')?'text/css':name.endsWith('.webp')?'image/webp':'application/octet-stream';
   await route.fulfill({status:200,contentType:type,headers:name.endsWith('.html')?{'Content-Security-Policy':csp}:{},body:readFileSync(file)});
  });
  await page.goto(origin+path);await page.locator('[data-sr-public-enquire]').first().click();
  const form=page.locator('#sr-public-form');await form.locator('input[name=adultName]').fill('Fictional Parent');await form.locator('input[name=studentName]').fill('Fictional Student');await form.locator('input[name=mobile]').fill('9999999998');
  await form.locator('select[name=programme]').selectOption('jee');await form.locator('select[name=stream]').selectOption('mpc');await form.locator('select[name=campusPreference]').selectOption('kukatpally');
  await form.getByRole('button',{name:'Submit enquiry'}).click();assert.equal(requests.length,0);await form.locator('input[name=callbackRequested]').check();
  await form.getByRole('button',{name:'Submit enquiry'}).click();await page.getByText('Enquiry not confirmed.',{exact:false}).waitFor();
  await form.getByRole('button',{name:'Submit enquiry'}).click();await page.getByText('Enquiry received. Reference: '+receipt,{exact:true}).waitFor();
  assert.equal(requests.length,2);assert.deepEqual(requests[0],requests[1]);assert.equal(requests[0].landingPath,path);assert.equal(requests[0].campusPreference,'kukatpally');assert.equal(requests[0].stream,'mpc');
  const link=page.getByRole('link',{name:'Prefer WhatsApp? Contact Tiny Steps admissions'});assert.equal(await link.getAttribute('href'),'https://wa.me/919618398383');
  await page.getByRole('button',{name:'Close enquiry'}).click();assert.equal(await form.locator('input[name=adultName]').inputValue(),'');assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  results.push({width,path,consent:true,sameRequestRetry:true,receipt:true,whatsappFallback:true});await ctx.close();
 }
}finally{await browser.close();}
writeFileSync(join(root,'browser-acceptance.json'),JSON.stringify({mode:'FICTIONAL_INTERCEPTED_BROWSER',productionAuthorized:false,results},null,2)+'\n');
