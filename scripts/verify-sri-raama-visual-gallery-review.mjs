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
   const imgs=section.locator('.srvg-image img');assert.ok(await imgs.count()>0);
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
 // Real motion: test enabled JS, autoplay, controls, independent lanes, and the full-size viewer.
 const motionContext=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'no-preference',serviceWorkers:'block'});
 await motionContext.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 const page=await motionContext.newPage();
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(origin+'/sri-rama/achievements/',{waitUntil:'load'});
 const lanes=page.locator('[data-gallery-lane]');
 assert.equal(await lanes.count(),2);
 const lane=lanes.first(),track=lane.locator('.srvg-carousel');
 await lane.scrollIntoViewIfNeeded();
 await page.mouse.move(0,0);
 await lane.locator('[data-active]').waitFor({state:'visible'});
 const initial=await lane.locator('.srvg-position').textContent();
 await page.waitForFunction(({initial})=>document.querySelector('[data-gallery-lane] .srvg-position')?.textContent!==initial,{initial},{timeout:12000});
 const pause=lane.locator('[data-pause]');await pause.click();assert.equal(await pause.textContent(),'Play');
 const paused=await lane.locator('.srvg-position').textContent();
 await page.mouse.move(0,0);await page.locator('h1').evaluate(e=>{e.setAttribute('tabindex','-1');e.focus({preventScroll:true})});
 await page.waitForTimeout(6200);assert.equal(await lane.locator('.srvg-position').textContent(),paused,'Paused carousel moved');
 await lane.locator('[data-next]').click();await page.waitForFunction(({paused})=>document.querySelector('[data-gallery-lane] .srvg-position')?.textContent!==paused,{paused});
 const image=lane.locator('[data-active] .srvg-image');await image.click();
 const dialog=page.locator('.srvg-dialog');assert.ok(await dialog.isVisible());await dialog.locator('[data-full]').evaluate(el=>el.decode());
 assert.ok((await dialog.locator('[data-original]').getAttribute('href')).endsWith('.webp'));
 await page.keyboard.press('Escape');assert.equal(await dialog.isVisible(),false);
 assert.ok(await image.evaluate(el=>document.activeElement===el),'Focus not restored');
 assert.equal(await track.evaluate(el=>el.clientWidth<el.scrollWidth),true);
 assert.deepEqual(errors,[]);
 await motionContext.close();
 const reduce=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce',serviceWorkers:'block'});
 const mobile=await reduce.newPage();
 await mobile.goto(origin+'/sri-rama/',{waitUntil:'load'});
 const mobileLane=mobile.locator('[data-gallery-lane]').first();
 await mobileLane.scrollIntoViewIfNeeded();
 assert.equal(await mobileLane.locator('[data-pause]').textContent(),'Motion off');
 assert.ok(await mobileLane.locator('[data-pause]').isDisabled());
 const bounds=await mobile.locator('html').evaluate(el=>[el.clientWidth,el.scrollWidth]);assert.ok(bounds[1]<=bounds[0]+2);
 await mobileLane.locator('[data-next]').click();assert.equal(await mobileLane.locator('.srvg-position').textContent(),'02 / 03');
 await reduce.close();
 console.log('PASS autoplay, pause, navigation, full-size viewer, focus restoration and reduced motion');
 assert.equal((await fetch(origin+'/surya/')).status,404);
 console.log('PASS all nine WebP files and 12 local browser route/viewport checks. No deployment.');
}finally{if(browser)await browser.close();await new Promise(ok=>server.close(ok));}
