import assert from 'node:assert/strict';
import {once} from 'node:events';
import {chromium} from 'playwright';
import {start,routes,assets} from './review-sri-raama-visual-gallery.mjs';
const server=start();if(!server.listening)await once(server,'listening');
const origin='http://127.0.0.1:4188';
let browser;
try{
 for(const a of assets){const r=await fetch(origin+'/__gallery_review/'+a.file);assert.equal(r.status,200,a.file);assert.equal(r.headers.get('content-type'),'image/webp');assert.equal(r.headers.get('x-robots-tag'),'noindex, nofollow, noarchive');}
 browser=await chromium.launch({headless:true});
 for(const width of [360,768,1440]){
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',javaScriptEnabled:false,serviceWorkers:'block'});
  await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  const page=await context.newPage();
  for(const path of routes){
   const r=await page.goto(origin+path,{waitUntil:'load'});assert.equal(r.status(),200,path);
   assert.equal(await page.locator('h1').count(),1,path);
   const section=page.locator('#visual-achievements');assert.ok(await section.isVisible(),path);
   await section.scrollIntoViewIfNeeded();
   const size=await page.locator('html').evaluate(e=>[e.clientWidth,e.scrollWidth]);assert.ok(size[1]<=size[0]+2,path+' viewport overflow at '+width);
   const imgs=section.locator('img');assert.ok(await imgs.count()>0);
   for(let i=0;i<await imgs.count();i++){
    const im=imgs.nth(i);await im.scrollIntoViewIfNeeded();
    await im.evaluate(el=>el.decode());
    assert.ok(await im.evaluate(el=>el.naturalWidth>0&&Math.abs(el.naturalWidth/el.naturalHeight-16/9)<.01));
   }
   assert.equal(await section.locator('.srvg-image').count(),await imgs.count());
   console.log('PASS',width,path);
  }
  await context.close();
 }
 assert.equal((await fetch(origin+'/surya/')).status,404);
 console.log('PASS all nine WebP files and 12 local browser route/viewport checks. No deployment.');
}finally{if(browser)await browser.close();await new Promise(ok=>server.close(ok));}
