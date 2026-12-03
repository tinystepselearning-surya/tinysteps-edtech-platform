import assert from 'node:assert/strict';
import {once} from 'node:events';
import {chromium} from 'playwright';
import {routes as oldRoutes,assets,prefix,integrity} from './sri-raama-approved-gallery.mjs';
import {createServer} from 'node:http';
import {readFileSync,statSync} from 'node:fs';
import {resolve,sep,extname} from 'node:path';
import {createHash} from 'node:crypto';
import {migrateUrl} from './admissions-sri-raama-public-migration.mjs';
const routes=oldRoutes.map(migrateUrl);
const root=resolve('release-evidence/admissions-hosting-release/site');
const manifest=JSON.parse(readFileSync(resolve(root,'../manifest.json'),'utf8'));
const config=JSON.parse(readFileSync('firebase.admissions-multibrand-public.json','utf8')).hosting;
assert.equal(manifest.visualGallery.approvedImageCount,9);assert.equal(manifest.visualGallery.scriptIntegrity,integrity);assert.deepEqual(manifest.visualGallery.routes,[...routes].sort());assert.equal(manifest.visualGallery.files.length,11);assert.equal(manifest.academicPublication.namedRecords,0);
for(const f of manifest.visualGallery.files){const row=manifest.files.find(x=>x.path===f);assert.ok(row,f);assert.equal(createHash('sha256').update(readFileSync(resolve(root,f))).digest('hex'),row.sha256);}
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.webp':'image/webp','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml','.ttf':'font/ttf','.json':'application/json','.xml':'application/xml','.txt':'text/plain; charset=utf-8'};
const server=createServer((req,res)=>{try{const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);let file=resolve(root,'.'+path);assert.ok(file===root||file.startsWith(root+sep));if(statSync(file).isDirectory())file=resolve(file,'index.html');const bytes=readFileSync(file);const headers=Object.fromEntries(config.headers.filter(h=>h.source==='**'||h.source===path||h.source.endsWith('/**')&&path.startsWith(h.source.slice(0,-2))).flatMap(h=>h.headers.map(x=>[x.key,x.value])));res.writeHead(200,{...headers,'Content-Type':mime[extname(file)]??'application/octet-stream'});res.end(bytes);}catch{res.writeHead(404);res.end('Not found');}});
server.listen(0,'127.0.0.1');if(!server.listening)await once(server,'listening');const origin='http://127.0.0.1:'+server.address().port;
let browser;
try{
 for(const a of assets){const r=await fetch(origin+prefix+a.file);assert.equal(r.status,200,a.file);assert.equal(r.headers.get('content-type'),'image/webp');assert.equal(r.headers.get('x-content-type-options'),'nosniff');assert.equal(createHash('sha256').update(Buffer.from(await r.arrayBuffer())).digest('hex'),manifest.files.find(f=>f.path===prefix.slice(1)+a.file).sha256);}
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
   if(path==='/sri-raama/achievements/'){const hero=page.locator('.sra-hero');assert.ok(await hero.isVisible());assert.equal(await hero.locator('.sr-results-hero-number').count(),0);assert.equal(await hero.locator('.sra-hero-stages a').count(),4);const chart=page.locator('#score-curve');assert.ok(await chart.isVisible());assert.equal(await chart.locator('.sra-tier').count(),5);assert.deepEqual(await chart.locator('.sra-tier-count strong').allTextContents(),['42','40','38','34','13']);assert.equal(await chart.locator('polyline,polygon').count(),0);await chart.locator('summary').click();assert.equal(await chart.locator('.sra-thresholds>div:visible').count(),5);assert.equal(await page.locator('#academic-growth .sra-path-grid>a').count(),4);assert.equal(await section.locator('.srvg-image img').count(),6);assert.ok(await section.evaluate(el=>Boolean(el.compareDocumentPosition(document.querySelector('#section-2'))&Node.DOCUMENT_POSITION_FOLLOWING)));assert.doesNotMatch(await page.locator('body').innerText(),/not Tiny Steps Academy|published historical student outcomes|Historical results do not guarantee future performance/i);}
   assert.equal(await section.locator('[data-image-id="eapcet-rank"],[data-image-id="ipe25"],[data-image-id="eapcet-panel"]').count(),0,path+' unresolved panels must not be featured');
   const imgs=section.locator('.srvg-image img');assert.ok(await imgs.count()>0);
   for(let i=0;i<await imgs.count();i++){
    const im=imgs.nth(i);await im.scrollIntoViewIfNeeded();
    await im.evaluate(el=>el.decode());
    assert.ok(await im.evaluate(el=>el.naturalWidth>0&&Math.abs(el.naturalWidth/el.naturalHeight-16/9)<.01));
   }
   assert.equal(await section.locator('.srvg-image').count(),await imgs.count());
   const original=await section.locator('[data-original]').getAttribute('href');
   assert.equal(original,await section.locator('.srvg-image').first().getAttribute('href'),path+' static original link');
   assert.equal(await section.locator('a:not([href]),a[href=""]').count(),0,path+' uncrawlable gallery anchors');
   console.log('PASS',width,path);
  }
  await context.close();
 }
 // Motion and layout acceptance on real Chromium.
 const motionContext=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'no-preference',serviceWorkers:'block'});
 await motionContext.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 const page=await motionContext.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(origin+'/sri-raama/achievements/',{waitUntil:'load'});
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
 assert.equal(await dialog.locator('[data-original]').evaluate(e=>e.href),await image.evaluate(e=>e.href),'Viewer must link to selected original, not the initial fallback');
 assert.equal(await dialog.locator('[data-full]').evaluate(e=>e.src),await image.evaluate(e=>e.href));
 assert.equal(await dialog.locator('a:not([href]),a[href=""]').count(),0);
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
 const mobile=await reduce.newPage();await mobile.goto(origin+'/sri-raama/',{waitUntil:'load'});
 const mobileRail=mobile.locator('#visual-achievements [data-rail]');await mobileRail.scrollIntoViewIfNeeded();
 assert.equal(await mobileRail.locator('[data-pause]').textContent(),'Motion off');assert.ok(await mobileRail.locator('[data-pause]').isDisabled());
 const bounds=await mobile.locator('html').evaluate(el=>[el.clientWidth,el.scrollWidth]);assert.ok(bounds[1]<=bounds[0]+2);
 await mobileRail.locator('[data-next]').click();assert.ok(await mobileRail.locator('.srvg-window').evaluate(el=>el.scrollLeft>0));
 const values=mobile.locator('#whole-student-life');assert.equal(await values.locator('.sr-value-card img').count(),6);
 for(const image of await values.locator('.sr-value-card img').all()){await image.scrollIntoViewIfNeeded();await image.evaluate(el=>el.decode());assert.ok(await image.evaluate(el=>el.naturalWidth>0));}
 await values.locator('[data-values-prev]').click();
 assert.ok(await values.locator('[data-values-pause]').isDisabled());
 assert.equal(await mobile.locator('#merit-scholarships .award-card').count(),3);
 assert.equal(await mobile.locator('.sr-audience-card').count(),2);
 assert.equal(await mobile.locator('.sr-finder-locality').count(),5);
 assert.equal(await mobile.locator('.sr-family-card').count(),4);
 assert.equal(await mobile.locator('.sr-value-visual span').count(),6);
 assert.equal(await mobile.locator('.breadcrumbs').count(),0);
 assert.match(await mobile.locator('.sr-hero-promise').innerText(),/Empowered Minds\. Enriched Lives\. Extraordinary Futures\./);
 assert.deepEqual(await mobile.locator('.sr-journey-nav a').allTextContents(),['Your future','Results','Student life','Leadership','Find a campus','For parents','Videos','About us','Admissions']);
 assert.equal(await mobile.locator('#institution-at-a-glance').count(),1);
 assert.equal(await mobile.locator('#academic-pathways .sr-undecided').count(),1);
 assert.ok(await mobile.locator('#campuses .sr-finder-locality').last().locator('summary').isVisible());
 await mobile.locator('#campuses .sr-finder-locality').last().locator('summary').click();
 assert.equal(await mobile.locator('#campuses .sr-finder-locality').last().locator('.sr-finder-campus:visible').count(),2);
 assert.ok(await mobile.locator('html').evaluate(el=>el.scrollWidth<=el.clientWidth+2));

 assert.doesNotMatch(await mobile.locator('#merit-scholarships').innerText(),/Owner review|proposed initiative|regulatory clearance/i);

 await reduce.close();console.log('PASS editorial transitions, pause, filmstrip coverage, viewer and reduced motion');
 const owner=await fetch(origin+'/surya/');assert.equal(owner.status,200);assert.match(owner.headers.get('x-robots-tag'),/noindex/);assert.equal(owner.headers.get('cache-control'),'no-store');for(const route of manifest.routes.filter(r=>!routes.includes(r.path))){const html=await(await fetch(origin+route.path)).text();assert.doesNotMatch(html,/id="visual-achievements"|\/images\/sri-raama\/gallery\.js/);}
 console.log('PASS all nine WebP files and 12 production-artifact browser route/viewport checks under configured CSP. No deployment.');
}finally{if(browser)await browser.close();await new Promise(ok=>server.close(ok));}
