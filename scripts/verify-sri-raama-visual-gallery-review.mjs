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
 // Motion and layout acceptance on real Chromium.
 const motionContext=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'no-preference',serviceWorkers:'block'});
 await motionContext.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 const page=await motionContext.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(origin+'/sri-rama/achievements/',{waitUntil:'load'});
 const stage=page.locator('[data-stage]'),rail=page.locator('[data-rail]');
 assert.equal(await stage.count(),1);assert.equal(await rail.count(),1);
 await stage.scrollIntoViewIfNeeded();await page.mouse.move(0,0);
 await stage.locator('[data-active]').waitFor({state:'visible'});
 const initial=await stage.locator('[data-active]').getAttribute('data-index');
 await page.waitForFunction(i=>document.querySelector('[data-stage] [data-active]')?.dataset.index!==i,initial,{timeout:12000});
 const pause=stage.locator('[data-pause]');await pause.click();assert.equal(await pause.textContent(),'Play');
 const paused=await stage.locator('[data-active]').getAttribute('data-index');
 await page.mouse.move(0,0);await page.locator('h1').evaluate(e=>{e.setAttribute('tabindex','-1');e.focus({preventScroll:true})});
 await page.waitForTimeout(5700);assert.equal(await stage.locator('[data-active]').getAttribute('data-index'),paused);
 await stage.locator('[data-next]').click();
 assert.notEqual(await stage.locator('[data-active]').getAttribute('data-index'),paused);
 const image=stage.locator('[data-active] .srvg-image');await image.click();
 const dialog=page.locator('.srvg-dialog');assert.ok(await dialog.isVisible());await dialog.locator('[data-full]').evaluate(el=>el.decode());
 assert.ok((await dialog.locator('[data-original]').getAttribute('href')).endsWith('.webp'));
 await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});assert.ok(await image.evaluate(el=>document.activeElement===el));
 // Seamless belt fills its viewport even at the cycle boundary.
 await rail.scrollIntoViewIfNeeded();await page.mouse.move(0,0);
 const belt=rail.locator('.srvg-belt');
 await page.waitForFunction(()=>document.querySelector('.srvg-belt')?.getAnimations()[0]?.playState==='running');
 const t=await belt.evaluate(e=>Number(e.getAnimations()[0].currentTime));await page.waitForTimeout(550);
 assert.ok(await belt.evaluate((e,t)=>Number(e.getAnimations()[0].currentTime)>t,t));
 const railPause=rail.locator('[data-pause]');await railPause.click();assert.equal(await railPause.textContent(),'Play');
 const geometry=await belt.evaluate(e=>{const a=e.getAnimations()[0],win=e.parentElement;const duration=a.effect.getTiming().duration;return [0,.5,.999].map(p=>{a.currentTime=duration*p;const r=e.getBoundingClientRect(),w=win.getBoundingClientRect();return {left:r.left<=w.left+2,right:r.right>=w.right-2}})});
 assert.ok(geometry.every(x=>x.left&&x.right),'Filmstrip blank edge');
 assert.ok(await rail.locator('[data-clone]').count()>0);
 const cloneLinks=await rail.locator('[data-clone] a').evaluateAll(es=>es.every(e=>e.tabIndex===-1));assert.ok(cloneLinks);
 assert.deepEqual(errors,[]);
 await motionContext.close();
 const reduce=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce',serviceWorkers:'block'});
 await reduce.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 const mobile=await reduce.newPage();await mobile.goto(origin+'/sri-rama/',{waitUntil:'load'});
 const mobileStage=mobile.locator('[data-stage]');await mobileStage.scrollIntoViewIfNeeded();
 assert.equal(await mobileStage.locator('[data-pause]').textContent(),'Motion off');assert.ok(await mobileStage.locator('[data-pause]').isDisabled());
 const bounds=await mobile.locator('html').evaluate(el=>[el.clientWidth,el.scrollWidth]);assert.ok(bounds[1]<=bounds[0]+2);
 await mobileStage.locator('[data-next]').click();assert.equal(await mobileStage.locator('[data-active]').getAttribute('data-index'),'1');
 await reduce.close();console.log('PASS editorial transitions, pause, filmstrip coverage, viewer and reduced motion');
 assert.equal((await fetch(origin+'/surya/')).status,404);
 console.log('PASS all nine WebP files and 12 local browser route/viewport checks. No deployment.');
}finally{if(browser)await browser.close();await new Promise(ok=>server.close(ok));}
