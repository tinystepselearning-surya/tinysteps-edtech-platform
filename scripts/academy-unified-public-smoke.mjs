// Test the actual unified student artifact under the exact candidate Hosting policy.
import assert from 'node:assert/strict';
import {verifyStickyHeader} from './public-sticky-header-smoke.mjs';
import {verifyDiscoveryLab} from './academy-discovery-smoke.mjs';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {verifyIndexablePage} from './academy-public-indexing.mjs';
import {coachingHub,coachingRoutes,coachingPageCount,enquiryHref,preparationOptions,coachingDecisionContent} from '../packages/academy/site/online-coaching-routes.mjs';
const dir=resolve(process.argv[2]??'release-evidence/academy-unified-public'),manifest=JSON.parse(readFileSync(join(dir,'manifest.json'),'utf8'));
const origin='http://127.0.0.1:5097';
assert.equal(manifest.mode,'UNIFIED_STUDENT_PUBLIC_CANDIDATE_NO_DEPLOYMENT');
assert.equal(manifest.deployAuthorized,false);assert.equal(manifest.routes,786+coachingPageCount);assert.equal(manifest.indexable,786+coachingPageCount);assert.deepEqual(manifest.coachingGuidanceRoutes,[coachingHub,...coachingRoutes.map(r=>r.path)]);assert.equal(manifest.held,0);assert.equal(manifest.ownerRequestedAllPublicRoutesIndexable,true);
const ctaProgrammes=coachingRoutes.filter(r=>r.id!=='bitsat-preparation').map(r=>r.id);
const ctaLevels=['completed-class-12','class-11','class-12','class-8-10','class-6-7'];
assert.deepEqual(manifest.onlineEnquiryCta,{mode:'VISUAL_SELECTION_ONLY',routes:[coachingHub,...coachingRoutes.filter(r=>r.id!=='bitsat-preparation').map(r=>r.path)],contactInputsEnabled:false,networkSubmission:false});
const route=p=>p==='index.html'?'/':p.endsWith('/index.html')?'/'+p.slice(0,-10):'/'+p;
for(const f of manifest.files){
 const res=await fetch(origin+route(f.path),{redirect:'manual'});assert.equal(res.status,f.path==='404.html'?404:200,f.path);
 const bytes=Buffer.from(await res.arrayBuffer());
 assert.equal(createHash('sha256').update(bytes).digest('hex'),f.sha256,f.path);
 if(f.path.endsWith('index.html')){assert.match(bytes.toString('utf8'),/<link rel="icon" type="image\/svg\+xml" href="\/assets\/tiny-steps-icon.svg">/);verifyIndexablePage(bytes.toString('utf8'),route(f.path));assert.doesNotMatch(res.headers.get('x-robots-tag')??'',/noindex|nofollow/i,f.path);}
 if(f.path==='sitemap.xml'){const locs=[...bytes.toString('utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);assert.deepEqual(locs,manifest.files.filter(x=>x.path.endsWith('index.html')).map(x=>'https://academy.tinystepslearning.com'+route(x.path)).sort());}
 assert.match(res.headers.get('content-security-policy')??'',/connect-src 'none'/);
}
for(const p of ['/owner-review/','/review/academic/','/ap-eapcet/faculty/','/bitsat/','/unknown-academy-route/'])assert.equal((await fetch(origin+p,{redirect:'manual'})).status,404,p);
const {chromium,webkit}=await import(pathToFileURL(resolve(process.env.EDX_TOOL_DIR,'node_modules/playwright/index.mjs')).href);
const rows=[],journeys=[],cspControls=[],visualEvidence=[],renderedIndexChecks=[],commercialMetrics=[],coldCommercialMetrics=[];
mkdirSync(join(dir,'screenshots'),{recursive:true});
const policy=(await fetch(origin+'/')).headers.get('content-security-policy');
assert.ok(policy&&/(?:^|;\s*)style-src 'self'(?:;|$)/.test(policy),'Expected exact strict stylesheet CSP');
assert.doesNotMatch(policy,/'unsafe-inline'|'unsafe-eval'/);
const saveDiagnostics=()=>writeFileSync(join(dir,'csp-diagnostics.json'),JSON.stringify({cspControls,visualEvidence,policy},null,2)+'\n');
const settings={viewport:{width:1440,height:900},reducedMotion:'reduce',serviceWorkers:'block',bypassCSP:false};
// Drain browser-side event delivery before collecting evidence. No injected stylesheet.
const settle=async page=>{await page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));await page.waitForTimeout(120);};
async function observe(context){
 const violations=[],faults=[],outside=[];
 await context.exposeBinding('reportAcademyCsp',(_source,detail)=>violations.push(detail));
 await context.addInitScript(()=>document.addEventListener('securitypolicyviolation',e=>{
  void window.reportAcademyCsp({path:e.documentURI||location.href,directive:e.effectiveDirective,blocked:e.blockedURI,source:e.sourceFile,line:e.lineNumber,column:e.columnNumber});
 }));
 const page=await context.newPage();
 page.on('pageerror',e=>faults.push({path:page.url(),message:e.message}));
 page.on('console',m=>{if(m.type()==='error'&&/hydrat|Minified React error|Content Security Policy|Refused to apply|Refused to load|Refused to execute|violates the following/i.test(m.text()))faults.push({path:page.url(),message:m.text()});});
 await context.route('**/*',r=>{if(new URL(r.request().url()).origin!==origin){outside.push(r.request().url());return r.abort();}return r.continue();});
 return {page,violations,faults,outside};
}
const fingerprint=events=>events.map(e=>({directive:e.directive,blocked:e.blocked}));
const screenshotViolation={directive:'style-src-elem',blocked:'inline'};
// Playwright 1.65.1 WebKit calls inPagePrepareForScreenshots with syncAnimations=true.
// Its temporary body {} style triggers CSP even in a document with no application code.
// Prove that in CI rather than filtering a generic console error from real student journeys.
async function probeScreenshot(browser,engine){
 const context=await browser.newContext(settings);
 try{
  const {page,violations,faults,outside}=await observe(context);
  const fixture=origin+'/__ci_csp_control__/';
  await context.route(fixture,r=>r.fulfill({status:200,contentType:'text/html',headers:{'Content-Security-Policy':policy},body:'<!doctype html><html lang="en"><head><meta charset="utf-8"><title>CSP control</title></head><body><h1>Static control</h1></body></html>'}));
  await page.goto(fixture);await page.getByRole('heading',{name:'Static control'}).waitFor();await settle(page);
  assert.equal(await page.locator('style,[style],script').count(),0,'Fixture must have no application styling or scripts');
  assert.deepEqual(violations,[],engine+' clean control CSP');assert.deepEqual(faults,[],engine+' clean control console');
  await page.screenshot({caret:'initial',animations:'allow'});await settle(page);
  const capture={events:fingerprint(violations),console:[...faults]};
  const expected=engine==='webkit'?[screenshotViolation]:[];
  cspControls.push({engine,browserVersion:browser.version(),cleanControl:true,screenshot:capture,expected,positiveControl:null});saveDiagnostics();
  assert.deepEqual(capture.events,expected,engine+' screenshot-only CSP reproduction');
  assert.equal(capture.console.length,expected.length,engine+' screenshot-only console count');
  assert.ok(capture.console.every(e=>/Refused to apply a stylesheet/i.test(e.message)),engine+' unexpected screenshot console error');
  // Positive control: an actual unauthorized stylesheet still MUST be detected and blocked.
  violations.length=0;faults.length=0;
  const prior=await page.locator('body').evaluate(e=>getComputedStyle(e).backgroundColor);
  await page.evaluate(()=>{const style=document.createElement('style');style.textContent='body { background-color: rgb(1, 2, 3) !important; }';document.head.appendChild(style);});
  await settle(page);
  const after=await page.locator('body').evaluate(e=>getComputedStyle(e).backgroundColor);
  cspControls.at(-1).positiveControl={events:fingerprint(violations),blocked:after===prior,console:[...faults]};saveDiagnostics();
  assert.deepEqual(fingerprint(violations),[screenshotViolation],engine+' real CSP violation must be detected');
  assert.equal(after,prior,engine+' unauthorized stylesheet must remain blocked');
  assert.deepEqual(outside,[],engine+' control unexpected network');
  return expected;
 }finally{await context.close();}
}
// Capture visual evidence only after the independent screenshot-free functional gate.
// Keep the same CSP and check the precise control fingerprint, not a blanket suppression.
async function captureVisuals(browser,engine,expected){
 const context=await browser.newContext({...settings,viewport:{width:390,height:844}});
 try{
  const {page,violations,faults,outside}=await observe(context);
  for(const p of manifest.programmes){
   await page.goto(origin+p.path);await page.getByRole('heading',{level:1}).first().waitFor();await page.waitForLoadState('networkidle');await settle(page);
   assert.deepEqual(violations,[],engine+' visual pre-capture CSP '+p.path);assert.deepEqual(faults,[],engine+' visual pre-capture errors '+p.path);
   await page.screenshot({path:join(dir,'screenshots',engine+'-'+p.id+'.png'),caret:'initial',animations:'allow'});
   await settle(page);
   const capture={engine,path:p.path,events:fingerprint(violations),console:[...faults],expected};
   visualEvidence.push(capture);saveDiagnostics();
   assert.deepEqual(capture.events,expected,engine+' unexpected visual capture CSP '+p.path);
   assert.equal(capture.console.length,expected.length,engine+' unexpected visual capture console count '+p.path);
   assert.ok(capture.console.every(e=>/Refused to apply a stylesheet/i.test(e.message)),engine+' unexpected visual capture error '+p.path);
   assert.deepEqual(outside,[],engine+' visual capture external requests');
   violations.length=0;faults.length=0;
  }
 }finally{await context.close();}
}

 // R07/R08: independent cold document measurements, not cumulative tab journeys.
 // Fresh contexts isolate cache and storage; interception also disables HTTP cache.
 // Resource Timing measures local emulator delivery only, not production CWV.
async function captureColdCommercialMetrics(browser,engine){
 const paths=['/',...manifest.programmes.map(p=>p.path),'/tg-eapcet/test-centre/'];
 for(const width of [390,1440]){
  for(const path of paths){
   const context=await browser.newContext({...settings,viewport:{width,height:900}});
   try{
    const {page,violations,faults,outside}=await observe(context);
    const response=await page.goto(origin+path,{waitUntil:'load'});
    assert.equal(response.status(),200,engine+' cold '+path);
    await page.getByRole('heading',{level:1}).first().waitFor({state:'visible'});
    await page.locator('.academy-static-fallback').waitFor({state:'detached'});
    await page.waitForLoadState('networkidle');
    await settle(page);
    const metrics=await page.evaluate(()=>{
     const n=performance.getEntriesByType('navigation')[0],resources=performance.getEntriesByType('resource');
     const fcp=performance.getEntriesByName('first-contentful-paint')[0];
     const scripts=resources.filter(r=>r.initiatorType==='script'||/\.(?:m?js)$/.test(new URL(r.name).pathname));
     const ids=new Map();
     for(const e of document.querySelectorAll('[id]'))ids.set(e.id,(ids.get(e.id)??0)+1);
     const bytes=entries=>({transferBytes:entries.reduce((s,r)=>s+r.transferSize,0),encodedBodyBytes:entries.reduce((s,r)=>s+r.encodedBodySize,0),decodedBodyBytes:entries.reduce((s,r)=>s+r.decodedBodySize,0),zeroBodyEntries:entries.filter(r=>r.decodedBodySize===0).length});
     const resourceDetails=r=>({path:new URL(r.name).pathname,type:r.initiatorType,encodedBodyBytes:r.encodedBodySize,decodedBodyBytes:r.decodedBodySize,startMs:Math.round(r.startTime),durationMs:Math.round(r.duration),renderBlockingStatus:r.renderBlockingStatus??'unavailable'});
     const imageDetails=[...document.images].filter(i=>i.currentSrc&&i.naturalWidth&&i.getBoundingClientRect().width>0).map(i=>({path:new URL(i.currentSrc).pathname,naturalWidth:i.naturalWidth,naturalHeight:i.naturalHeight,displayWidth:Math.round(i.getBoundingClientRect().width),displayHeight:Math.round(i.getBoundingClientRect().height),loading:i.loading,fetchPriority:i.fetchPriority??'unavailable'}));
     const uncrawlableAnchors=[...document.querySelectorAll('a')].filter(a=>{const h=a.getAttribute('href');if(h===null&&a.hasAttribute('name')&&!a.hasAttribute('role')&&!a.hasAttribute('aria-label'))return false;return h===null||!h.trim()||/^javascript\s*:/i.test(h.trim())}).map(a=>({text:(a.textContent??'').trim().slice(0,120),href:a.getAttribute('href')}));
     return {uncrawlableAnchors,resourceDetails:resources.map(resourceDetails),imageDetails,devicePixelRatio:devicePixelRatio,viewport:innerWidth,documentWidth:document.documentElement.scrollWidth,language:document.documentElement.lang,mainCount:document.querySelectorAll('main').length,headings:document.querySelectorAll('h1').length,duplicateIds:[...ids].filter(([,count])=>count>1).map(([id])=>id),missingAlt:[...document.images].filter(i=>!i.hasAttribute('alt')).map(i=>i.getAttribute('src')),structuredData:document.head.querySelectorAll('script[type="application/ld+json"]').length,resourceCount:resources.length,document:n?bytes([n]):null,resources:bytes(resources),scripts:bytes(scripts),scriptCount:scripts.length,largestScripts:scripts.map(r=>({path:new URL(r.name).pathname,decodedBodyBytes:r.decodedBodySize,encodedBodyBytes:r.encodedBodySize})).sort((a,b)=>b.decodedBodyBytes-a.decodedBodyBytes).slice(0,5),loadMs:n?Math.round(n.loadEventEnd):null,fcpMs:fcp?Math.round(fcp.startTime):null};
    });
    assert.ok(metrics.documentWidth<=width+1,engine+' cold overflow '+path);
    // These structural properties were zero-defect across the previous 32 cold loads.
    assert.equal(metrics.mainCount,1,engine+' main landmark '+path);
    assert.equal(metrics.headings,1,engine+' primary heading '+path);
    assert.match(metrics.language,/^[a-z]{2,3}(?:-[a-z0-9]+)*$/i,engine+' language '+path);
    assert.deepEqual(metrics.duplicateIds,[],engine+' duplicate ids '+path);
    assert.deepEqual(metrics.missingAlt,[],engine+' missing image alt '+path);
    assert.ok(metrics.structuredData>0,engine+' missing rendered structured data '+path);
    assert.deepEqual(metrics.uncrawlableAnchors,[],engine+' rendered uncrawlable anchors '+path);
    const skip=page.locator('.academy-shell-fixed .academy-global-skip');
    await skip.focus();
    assert.ok(await skip.evaluate(e=>{const b=e.getBoundingClientRect();return document.activeElement===e&&b.top>=0&&b.bottom<=innerHeight&&b.left>=0&&b.right<=innerWidth;}),engine+' visible keyboard skip '+path);
    const priorHash=new URL(page.url()).hash;
    await skip.press('Enter');
    assert.ok(await page.evaluate(()=>document.activeElement?.matches('main,[role="main"]')),engine+' skip focus main '+path);
    assert.equal(new URL(page.url()).hash,priorHash,engine+' skip altered workspace hash '+path);
    await page.evaluate(()=>window.scrollTo(0,0));
    assert.deepEqual(violations,[],engine+' cold CSP '+path);
    assert.deepEqual(faults,[],engine+' cold errors '+path);
    assert.deepEqual(outside,[],engine+' cold network '+path);
    assert.equal(await page.evaluate(()=>localStorage.length),0,engine+' cold persistent learner storage '+path);
    coldCommercialMetrics.push({engine,path,...metrics});
    if(path==='/neet/'&&width===390){
     const scriptPaths=()=>page.evaluate(()=>[...new Set(performance.getEntriesByType('resource').map(r=>new URL(r.name).pathname).filter(p=>/\.(?:m?js)$/.test(p)))].sort());
     const before=await scriptPaths();
     assert.equal(await page.locator('#chapter-select,#test-mode').count(),0,engine+' NEET learning data eagerly mounted');
     await page.getByRole('button',{name:'Open Biology learning library',exact:true}).click();
     await page.locator('#chapter-select').waitFor({state:'visible'});
     await page.locator('#lesson-select').waitFor({state:'visible'});
     await settle(page);
     const afterLibrary=await scriptPaths(),libraryAssets=afterLibrary.filter(p=>!before.includes(p));
     assert.ok(libraryAssets.length>0,engine+' NEET library did not defer scripts');
     await page.getByRole('navigation',{name:'NEET programme'}).getByRole('link',{name:'Test centre',exact:true}).click();
     await page.locator('#test-mode').waitFor({state:'visible'});
     await page.locator('#test-count').fill('2');
     await page.getByRole('button',{name:'Start free test',exact:true}).click();
     await page.getByRole('button',{name:'Submit test',exact:true}).waitFor({state:'visible'});
     await settle(page);
     const afterTest=await scriptPaths(),testAssets=afterTest.filter(p=>!afterLibrary.includes(p));
     assert.ok(testAssets.length>0,engine+' NEET test did not defer scripts');
     page.once('dialog',d=>d.accept());
     await page.getByRole('button',{name:'Submit test',exact:true}).click();
     await page.getByRole('heading',{name:'Your result',exact:true}).waitFor({state:'visible'});
     await page.goto(origin+'/');
     await page.goto(origin+'/neet/#neet-test-centre');
     await page.locator('#test-mode').waitFor({state:'visible'});
     assert.equal(await page.locator('#chapter-select').count(),0,engine+' NEET direct test link also opened library');
     assert.deepEqual(violations,[],engine+' deferred NEET CSP');
     assert.deepEqual(faults,[],engine+' deferred NEET errors');
     assert.deepEqual(outside,[],engine+' deferred NEET network');
     console.log('R08 deferred NEET workspace evidence '+JSON.stringify({engine,libraryAssets,testAssets}));
    }

    // Verify the cold TG dashboard does not request its two deferred UI chunks.
    // Exercise actual entry via both workspace controls in the same fresh context.
    if(path==='/tg-eapcet/'&&width===390){
     const scriptPaths=()=>page.evaluate(()=>[...new Set(performance.getEntriesByType('resource').map(r=>new URL(r.name).pathname).filter(p=>/\.(?:m?js)$/.test(p)))].sort());
     const before=await scriptPaths(),nav=page.getByRole('navigation',{name:'Academy navigation'});
     await nav.getByRole('button',{name:'Visual lab',exact:true}).click();
     await page.locator('.plot-legend-swatch').first().waitFor({state:'visible'});
     await settle(page);
     const afterLab=await scriptPaths(),labAssets=afterLab.filter(p=>!before.includes(p));
     assert.ok(labAssets.length>0,engine+' Visual Lab did not load a deferred script');
     await nav.getByRole('button',{name:'Free test centre',exact:true}).click();
     await page.getByRole('button',{name:'Start test',exact:true}).waitFor({state:'visible'});
     await settle(page);
     const afterTests=await scriptPaths(),testAssets=afterTests.filter(p=>!afterLab.includes(p));
     assert.ok(testAssets.length>0,engine+' Test Centre did not load a deferred script');
     await nav.getByRole('button',{name:'Overview',exact:true}).click();
     await page.getByRole('heading',{name:/Build understanding/}).waitFor({state:'visible'});
     assert.deepEqual(violations,[],engine+' deferred TG workspace CSP');
     assert.deepEqual(faults,[],engine+' deferred TG workspace errors');
     assert.deepEqual(outside,[],engine+' deferred TG workspace network');
     console.log('R08 deferred TG workspace evidence '+JSON.stringify({engine,labAssets,testAssets}));
    }

    if(path==='/')console.log('R10 Academy resource evidence '+JSON.stringify({engine,path,width,devicePixelRatio:metrics.devicePixelRatio,resources:metrics.resourceDetails.sort((a,b)=>b.encodedBodyBytes-a.encodedBodyBytes).slice(0,12),renderBlocking:metrics.resourceDetails.filter(r=>r.renderBlockingStatus==='blocking'),images:metrics.imageDetails.slice(0,15),uncrawlableAnchors:metrics.uncrawlableAnchors}));
    console.log('R08 cold diagnostic '+JSON.stringify({engine,path,width,scriptCount:metrics.scriptCount,scripts:metrics.scripts,largestScripts:metrics.largestScripts,mainCount:metrics.mainCount,headings:metrics.headings,duplicateIds:metrics.duplicateIds,missingAltCount:metrics.missingAlt.length,structuredData:metrics.structuredData,loadMs:metrics.loadMs,fcpMs:metrics.fcpMs}));
   }finally{await context.close();}
  }
 }
}

for(const [engine,type] of [['chromium',chromium],['webkit',webkit]]){
 const browser=await type.launch({headless:true});
 try{
  const expected=await probeScreenshot(browser,engine);
  const context=await browser.newContext(settings);
  const {page,violations,faults,outside}=await observe(context);
  const overflow=async(label)=>{for(const [width,height] of [[320,568],[390,844],[768,1024],[1024,768],[1440,900],[1920,1080]]){await page.setViewportSize({width,height});await page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),engine+' '+label+' '+width+' overflow');rows.push({engine,label,width,height});}};
  // A separate no-script context exercises the actual first document, not the settled React page.
  const firstPaint=await browser.newContext({...settings,javaScriptEnabled:false});
  try{
   const initial=await firstPaint.newPage();
   for(const path of ['/jee-advanced/chemistry/','/jee-advanced/mathematics/','/classes-6-10/','/tg-eapcet/','/ap-eapcet/practice/']){
    await initial.goto(origin+path);
    const hero=initial.locator('.academy-static-hero');
    await hero.waitFor({state:'visible'});
    assert.equal(await initial.locator('h1').count(),1,engine+' first-paint heading '+path);
    assert.notEqual(await hero.evaluate(e=>getComputedStyle(e).backgroundImage),'none',engine+' unstyled first paint '+path);
    assert.equal(await initial.getByRole('navigation',{name:'All Academy programmes',exact:true}).count(),1,engine+' first-paint navigation '+path);
    assert.equal(await initial.locator('.academy-shared-header .academy-brand-mark:visible').count(),1,engine+' initial Academy brand '+path);
    for(const width of [390,1440]){await initial.setViewportSize({width,height:900});assert.ok(await initial.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),engine+' first-paint overflow '+path);}
    const staticSkip=initial.locator('.academy-shell-fixed .academy-global-skip');assert.equal(await staticSkip.getAttribute('href'),'#academy-content-start');assert.equal(await initial.locator('#academy-content-start').count(),1);await staticSkip.focus();await staticSkip.press('Enter');await initial.waitForURL(origin+path+'#academy-content-start');
   }
  }finally{await firstPaint.close();}
  await page.goto(origin+'/');await page.locator('#academy-programmes [data-availability="available"]').first().waitFor();
  assert.equal(await page.locator('#academy-programmes [data-availability="available"]').count(),6);
  const globalNav=()=>page.getByRole('navigation',{name:'All Academy programmes',exact:true});
  const verifyCompactHeader=async()=>{const shell=page.locator('body > .academy-shell-fixed');assert.equal(await shell.locator('.academy-shared-cta,.academy-shared-edition').count(),0,engine+' redundant header actions');const geometry=await shell.evaluate(e=>{const brand=e.querySelector('.academy-shared-brand').getBoundingClientRect(),nav=e.querySelector('.academy-release-nav'),links=[...nav.querySelectorAll('a')].map(a=>a.getBoundingClientRect()),r=e.getBoundingClientRect();return {height:r.height,brandRight:brand.right,brandCenter:(brand.top+brand.bottom)/2,linkCenters:links.map(b=>(b.top+b.bottom)/2),first:links[0].left,last:links.at(-1).right,right:r.right,navOverflow:nav.scrollWidth>nav.clientWidth,viewport:innerWidth};});assert.ok(geometry.height<=80,engine+' compact desktop height '+JSON.stringify(geometry));assert.ok(geometry.linkCenters.every(y=>Math.abs(y-geometry.brandCenter)<=2)&&geometry.first>=geometry.brandRight&&geometry.last<=geometry.right+1&&!geometry.navOverflow,engine+' single-row header '+JSON.stringify(geometry));};
  const verifyNav=async(active)=>{const nav=globalNav();await nav.waitFor();assert.equal(await page.locator('body > .academy-shell-fixed:visible').count(),1,engine+' shared header');assert.equal(await page.locator('.academy-shared-header .academy-brand-mark:visible').count(),1,engine+' shared logo');assert.equal(await page.locator('link[rel="icon"]').getAttribute('href'),'/assets/tiny-steps-icon.svg');assert.equal(await nav.locator('[data-programme-nav] a').count(),6);for(const p of manifest.programmes)assert.equal(await nav.locator('[data-programme-nav="'+p.id+'"] a').getAttribute('href'),p.path);if(active){assert.equal(await nav.locator('[data-active="true"]').count(),1);assert.equal(await nav.locator('[data-active="true"]').getAttribute('data-programme-nav'),active);}else assert.equal(await nav.locator('[data-active="true"]').count(),0);};
  const verifyRenderedIndex=async()=>{await page.locator('.academy-static-fallback').waitFor({state:'detached'});await settle(page);const path=new URL(page.url()).pathname;const m=await page.evaluate(()=>({robots:[...document.head.querySelectorAll('meta[name="robots"]')].map(e=>e.content),canonical:[...document.head.querySelectorAll('link[rel="canonical"]')].map(e=>e.href),title:document.title,description:document.head.querySelector('meta[name="description"]')?.content??'',fallback:document.querySelector('.academy-static-fallback')!==null}));assert.deepEqual(m.robots,['index,follow'],engine+' runtime robots '+path);assert.deepEqual(m.canonical,['https://academy.tinystepslearning.com'+path],engine+' runtime canonical '+path);assert.ok(m.title&&m.description,engine+' runtime metadata '+path);assert.equal(m.fallback,false,engine+' application failed to replace static fallback '+path);renderedIndexChecks.push({engine,path});};
  await verifyRenderedIndex();
  await verifyNav(null);for(const width of [1200,1440,1920]){await page.setViewportSize({width,height:900});await verifyCompactHeader();}assert.equal(await page.getByRole('navigation',{name:'Academy website navigation'}).count(),0);assert.equal(await page.locator('.premium-hero .hero-secondary').getAttribute('href'),coachingHub);
  await overflow('Academy homepage');
  for(const width of [390,1440]){await page.setViewportSize({width,height:844});await verifyStickyHeader(page,'body > .academy-shell-fixed',engine+' Academy homepage '+width);}
  await page.setViewportSize({width:390,height:844});const mobileNav=globalNav();const lastTab=mobileNav.locator('a').last();await lastTab.focus();assert.ok(await lastTab.evaluate(a=>{const b=a.getBoundingClientRect(),n=a.closest('nav').getBoundingClientRect();return b.left>=n.left-1&&b.right<=n.right+1&&b.height>=44;}),engine+' mobile last tab reachable by keyboard');await mobileNav.evaluate(e=>{e.scrollLeft=0;});await page.locator('body > .academy-shell-fixed .academy-shared-brand').focus();
  await page.setViewportSize({width:1512,height:755});await page.evaluate(()=>window.scrollTo(0,0));await settle(page);
  const heroLayout=await page.locator('.home-hero').evaluate(el=>{const hero=el.getBoundingClientRect(),copy=el.querySelector('.premium-hero-copy').getBoundingClientRect(),lab=el.querySelector('.discovery-lab').getBoundingClientRect();return {bottom:hero.bottom,viewport:innerHeight,ratio:lab.width/(lab.width+copy.width),topDifference:Math.abs(copy.top-lab.top)};});
  assert.ok(Math.abs(heroLayout.ratio-.6)<.015&&heroLayout.topDifference<=2&&heroLayout.bottom<=heroLayout.viewport+1,engine+' unified desktop hero '+JSON.stringify(heroLayout));
  assert.equal(await page.locator('.academy-public-home .academy-programme-symbol,.academy-public-home .ecosystem-icon,.academy-public-home .tool-symbol,#available-jee-title,.academy-public-home .interactive-lab').count(),0);
  assert.equal(await page.locator('.home-learning-steps li').count(),4);
  assert.equal(await page.locator('.premium-edition:visible,.academy-shared-edition:visible').count(),0,engine+' redundant edition strip');
  assert.equal(await page.locator('[data-programme="school-stem"] h3').innerText(),'School STEM · Classes 6–7');
  const scope=page.getByRole('complementary',{name:'Academic scope and validation'});assert.match(await scope.innerText(),/faculty validation vary/);assert.match(await scope.innerText(),/Classes 8–10 are planned/);
  assert.equal(await page.locator('.academy-global-footer-grid .academy-footer-programmes a').count(),6);assert.equal(await page.locator('.academy-global-footer-grid h3').count(),1);
  assert.equal(await page.locator('.academy-public-home aside[aria-label="Historical institutional achievements"] a').getAttribute('href'),'https://admissions.tinystepslearning.com/sri-raama/achievements/');
  await verifyDiscoveryLab(page);
  await page.setViewportSize({width:390,height:844});await verifyDiscoveryLab(page);

  // Verify tab clicks and history preserve the actual header and document.
  await page.goto(origin+'/');await page.setViewportSize({width:1440,height:900});await page.waitForFunction(()=>window.__academyShell?.ready===true);await page.evaluate(()=>{window.__shellIdentity=document.querySelector('body > .academy-shell-fixed');window.__shellDocument=document;});
  const headerBounds=await page.locator('body > .academy-shell-fixed').boundingBox();
  for(const p of manifest.programmes){await globalNav().locator('[data-programme-nav="'+p.id+'"] a').click();await page.waitForURL(origin+p.path);await page.waitForFunction(()=>window.__academyShell?.ready===true);await page.locator('.academy-static-fallback').waitFor({state:'detached'});await verifyNav(p.id);await verifyCompactHeader();assert.ok(await page.evaluate(()=>window.__shellIdentity===document.querySelector('body > .academy-shell-fixed')&&window.__shellDocument===document),engine+' document/header replaced '+p.id);const bounds=await page.locator('body > .academy-shell-fixed').boundingBox();assert.ok(Math.abs(bounds.height-headerBounds.height)<=1,engine+' header height changed '+p.id);}
  await page.goBack();await page.waitForURL(origin+manifest.programmes.at(-2).path);await page.waitForFunction(()=>window.__academyShell?.ready===true);assert.ok(await page.evaluate(()=>window.__shellDocument===document),engine+' history back reloaded');await page.goForward();await page.waitForURL(origin+manifest.programmes.at(-1).path);await page.waitForFunction(()=>window.__academyShell?.ready===true);assert.ok(await page.evaluate(()=>window.__shellDocument===document),engine+' history forward reloaded');
  for(const p of manifest.programmes){
   await page.goto(origin+'/');const tile=page.locator('#academy-programmes [data-programme="'+p.id+'"] a');
   assert.equal(await tile.getAttribute('href'),p.path);await tile.click();await page.waitForURL(origin+p.path);
   await page.getByRole('heading',{level:1}).first().waitFor();await page.waitForLoadState('networkidle');
   assert.doesNotMatch(await page.locator('body').innerText(),/Unable to load interactive features|Master data management|Inspect structural capacity|Faculty authoring · simulation|Not for public release|Not a public student release/);
   await verifyNav(p.id);await verifyRenderedIndex();
   commercialMetrics.push(await page.evaluate(({engine,path})=>{const n=performance.getEntriesByType('navigation')[0],r=performance.getEntriesByType('resource');return {engine,path,viewport:innerWidth,source:'same-document programme journey; timing diagnostic only',resourceCount:r.length,transferBytes:(n?.transferSize??0)+r.reduce((s,x)=>s+x.transferSize,0),mainCount:document.querySelectorAll('main').length,missingAlt:[...document.images].filter(e=>!e.hasAttribute('alt')).length,structuredData:document.head.querySelectorAll('script[type="application/ld+json"]').length};},{engine,path:p.path}));
   await overflow(p.name);await page.setViewportSize({width:390,height:844});
   await verifyStickyHeader(page,'body > .academy-shell-fixed',engine+' '+p.id+' mobile');
   if(p.id==='jee-main'){await page.getByRole('heading',{name:'JEE Main learning and practice',exact:true}).waitFor();await page.getByRole('heading',{name:'Learn, apply and revise',exact:true}).waitFor();}
   if(p.id==='jee-advanced'){
    await page.getByRole('heading',{name:'JEE Advanced learning and practice',exact:true}).waitFor();
    assert.equal(await page.locator('h1').count(),1);
    const verifyAdvancedPublicCopy=async()=>{await page.locator('.academy-static-fallback').waitFor({state:'detached'});await settle(page);assert.equal(await page.locator('.ja-disclosure').count(),0);assert.doesNotMatch(await page.locator('body').innerText(),/development only|development preview|local development only|no indexing|no production release|development (browser )?bundle/i);};
    await verifyAdvancedPublicCopy();
    const header=page.locator('.ja-premium-header'),mainNav=header.getByRole('navigation',{name:'Programme navigation'});const shared=page.locator('body > .academy-shell-fixed');
    assert.equal(await header.count(),1);assert.equal(await page.locator('body > .academy-release-nav').count(),0);
    assert.equal(await globalNav().getByRole('link',{name:'JEE Advanced',exact:true}).getAttribute('aria-current'),'page');
    assert.equal(await mainNav.getByRole('link',{name:'JEE Advanced',exact:true}).count(),0);
    assert.equal(await shared.getByRole('link',{name:'Tiny Steps Academy home'}).getAttribute('href'),'/');
    assert.equal(await shared.locator('.academy-shared-cta').count(),0);assert.ok(await page.locator('.ja-premium-hero a[href="#subjects"]').isVisible());
    assert.equal(await header.locator('.ja-programme-switch').count(),0);
    assert.ok(await globalNav().getByRole('link',{name:'School STEM'}).isVisible());
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Mobile programme navigation overflow');

    assert.equal(await page.locator('.ja-subject-deck article').count(),3);
    assert.equal(await page.locator('.ja-workspace-grid article').count(),4);
    const curve=page.locator('[data-model-curve]'),before=await curve.getAttribute('d');
    const slider=page.getByRole('slider',{name:'Quadratic coefficient'});await slider.focus();await slider.press('End');
    assert.notEqual(await curve.getAttribute('d'),before);
    assert.match(await page.locator('.ja-hero-model .stem-equation').innerText(),/8\.0/);
    await page.setViewportSize({width:1440,height:900});
    assert.ok(await page.locator('.ja-premium-hero').evaluate(el=>{const a=el.querySelector('.premium-hero-copy').getBoundingClientRect(),b=el.querySelector('.ja-hero-model').getBoundingClientRect();return a.right<=b.left+1;}),'Desktop hero columns overlap');
    await page.setViewportSize({width:390,height:844});
    assert.ok(await page.locator('.ja-premium-hero').evaluate(el=>{const a=el.querySelector('.premium-hero-copy').getBoundingClientRect(),b=el.querySelector('.ja-hero-model').getBoundingClientRect();return a.bottom<=b.top+1;}),'Mobile hero order');
    await page.getByRole('link',{name:/^Explore physics/}).click();await page.getByRole('heading',{level:1}).first().waitFor();assert.match(await page.locator('h1').innerText(),/Physics/i);assert.equal(await page.locator('.ja-header-nav').getByRole('link',{name:'Physics',exact:true}).getAttribute('aria-current'),'page');await verifyAdvancedPublicCopy();
    for(const [path,heading] of [['/jee-advanced/lab/','Advanced scientific and mathematical lab'],['/jee-advanced/practice/','Advanced test centre']]){await page.goto(origin+path);await page.getByRole('heading',{name:heading,exact:true}).last().waitFor();await verifyAdvancedPublicCopy();await verifyRenderedIndex();}
    const key='tinysteps-advanced-revision-preview-v1';
    await page.evaluate(k=>localStorage.setItem(k,'legacy-test'),key);
    await page.reload();
    const remember=page.getByRole('checkbox',{name:'Remember practice summaries and card schedules in this tab'});
    await remember.waitFor({state:'visible'});
    assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),null,engine+' legacy Advanced progress remains');
    await remember.check();
    await page.waitForFunction(k=>sessionStorage.getItem(k)!==null,key);
    assert.equal(await page.evaluate(()=>localStorage.length),0,engine+' Advanced persisted beyond tab');
    await page.reload();await remember.waitFor({state:'visible'});assert.ok(await remember.isChecked());
    await remember.uncheck();await page.waitForFunction(k=>sessionStorage.getItem(k)===null,key);
   }
   if(p.id==='neet'){await page.getByRole('heading',{name:'NEET Test Centre'}).waitFor();await page.locator('button[data-subject="physics"]').click();await page.getByRole('heading',{name:'Physics practice',exact:true}).waitFor();await page.locator('#shared-unit').waitFor();}
   if(p.id==='tg-eapcet'){const picker=page.getByRole('group',{name:'Programme stream'});await picker.getByRole('button',{name:'BiPC',exact:true}).click();assert.equal(await picker.getByRole('button',{name:'BiPC',exact:true}).getAttribute('aria-pressed'),'true');await page.getByRole('button',{name:'Open Botany',exact:true}).waitFor();assert.equal(await page.getByRole('button',{name:'Open Mathematics',exact:true}).count(),0);await picker.getByRole('button',{name:'MPC',exact:true}).click();await page.getByRole('button',{name:'Open Mathematics',exact:true}).waitFor();await page.getByRole('button',{name:'Open Physics',exact:true}).click();await page.getByRole('heading',{name:'Understand every chapter'}).waitFor();assert.equal(await page.getByRole('combobox',{name:'Subject',exact:true}).inputValue(),'physics');await page.getByRole('navigation',{name:'Academy navigation'}).getByRole('button',{name:'Visual lab',exact:true}).click();await page.locator('.plot-legend-swatch').first().waitFor();assert.ok(await page.locator('.plot-legend-swatch rect').first().getAttribute('fill'));}
   if(p.id==='ap-eapcet'){await page.getByRole('link',{name:'Open free practice workspace'}).click();const apPicker=page.getByRole('group',{name:'Programme stream'});await apPicker.getByRole('button',{name:'BiPC',exact:true}).click();assert.equal(await apPicker.getByRole('button',{name:'BiPC',exact:true}).getAttribute('aria-pressed'),'true');await apPicker.getByRole('button',{name:'MPC',exact:true}).click();await page.getByRole('button',{name:/Question bank/}).click();await page.getByRole('button',{name:'Start practice',exact:true}).click();await page.locator('.options button').first().click();await page.locator('.feedback').waitFor();await page.getByRole('button',{name:/Mock examinations/}).click();await page.getByRole('button',{name:'Start practice mock'}).first().click();await page.locator('.options button').first().click();page.once('dialog',d=>d.accept());await page.getByRole('button',{name:'Submit examination'}).click();await page.getByRole('heading',{name:'My performance',exact:true}).waitFor();await page.locator('.distribution svg').waitFor({state:'visible'});await page.locator('.distribution svg rect').first().waitFor({state:'attached'});assert.ok(await page.locator('.distribution svg rect').evaluateAll(nodes=>nodes.every(e=>e.hasAttribute('width')&&Number.isFinite(Number(e.getAttribute('width')))&&Number(e.getAttribute('width'))>=0)));assert.equal(await page.locator('.distribution svg rect').count(),3);assert.equal(await page.locator('.distribution svg rect').evaluateAll(nodes=>nodes.reduce((n,e)=>n+Number(e.getAttribute('width')),0)),160);}
   if(p.id==='school-stem'){await page.getByRole('heading',{name:'School STEM foundations',exact:true}).waitFor();await page.getByRole('combobox',{name:'Class',exact:true}).selectOption('7');await page.getByRole('button',{name:'Practise',exact:true}).click();await page.getByRole('button',{name:'Learn concepts',exact:true}).click();await page.getByRole('heading',{name:'Concept learning',exact:true}).waitFor();const choice=page.locator('.stem-question-choice:visible').first();await choice.waitFor();assert.equal(await choice.evaluate(e=>getComputedStyle(e).display),'block');assert.equal(await choice.evaluate(e=>e.hasAttribute('style')),false);await choice.locator('input[type=radio]').check();}
   await verifyRenderedIndex();
   // The shared home link must be keyboard-accessible and return to the umbrella page.
   const homeLink=p.id==='jee-advanced'?page.getByRole('link',{name:'Tiny Steps Academy home',exact:true}):globalNav().getByRole('link',{name:'Academy home',exact:true});
   await homeLink.focus();await homeLink.press('Enter');await page.waitForURL(origin+'/');await page.locator('#academy-programmes').waitFor();await verifyNav(null);
   journeys.push({engine,id:p.id,path:p.path,globalNavigation:true});
  }
  await page.goto(origin+'/tg-eapcet/test-centre/');await page.getByRole('heading',{name:'Free test centre',exact:true}).waitFor();await page.getByRole('spinbutton',{name:'Question count'}).fill('2');await page.getByRole('spinbutton',{name:'Time limit (minutes)'}).fill('5');await page.getByRole('button',{name:'Start test',exact:true}).click();await page.getByRole('radio').first().check();await page.getByRole('button',{name:'Submit test',exact:true}).click();await page.getByRole('button',{name:'Confirm submission',exact:true}).click();await page.getByRole('heading',{name:'Your practice results',exact:true}).waitFor();await page.locator('.track svg:visible').first().waitFor({state:'visible'});const scoreRects=page.locator('.track svg:visible rect');await scoreRects.first().waitFor({state:'attached'});assert.ok(await scoreRects.evaluateAll(nodes=>nodes.length>0&&nodes.every(e=>e.hasAttribute('width')&&Number.isFinite(Number(e.getAttribute('width')))&&Number(e.getAttribute('width'))>=0&&Number(e.getAttribute('width'))<=100)),engine+' invalid score geometry');
  await verifyRenderedIndex();
  await page.goto(origin+'/tg-eapcet/study-guides/');await page.getByRole('heading',{level:1}).waitFor();await verifyRenderedIndex();
  // Verify fixed-precision conic path bytes agree across SSR and browser rendering, and the controls still work.
  await page.goto(origin+'/jee-main/mathematics/coordinate-geometry/');
  const conic=page.locator('figure').filter({has:page.getByRole('heading',{name:'Explore standard conic sections',exact:true})});
  await conic.waitFor();await settle(page);
  const curve=conic.locator('path[stroke="#10283f"]').first(),initialCurve=await curve.getAttribute('d');
  assert.match(initialCurve,/^M-?\d+\.\d{6} -?\d+\.\d{6}(?: L-?\d+\.\d{6} -?\d+\.\d{6}){160}$/);
  const staticHTML=readFileSync(join(dir,'site/jee-main/mathematics/coordinate-geometry/index.html'),'utf8');
  assert.ok(staticHTML.includes('d="'+initialCurve+'"'),'Conic SSR and browser path differ');
  await conic.getByRole('combobox',{name:'Conic type'}).selectOption('circle');assert.notEqual(await curve.getAttribute('d'),initialCurve);
  await conic.getByRole('combobox',{name:'Conic type'}).selectOption('ellipse');assert.equal(await curve.getAttribute('d'),initialCurve);
  await verifyRenderedIndex();
  // Previously held interactive JEE pages plus a representative Advanced chapter and objective.
  for(const path of [...manifest.staticFallbacks.filter(p=>!p.startsWith('/jee-advanced/')&&!manifest.programmes.some(r=>r.path===p)&&p!=='/tg-eapcet/test-centre/'&&p!=='/ap-eapcet/practice/'),...manifest.staticFallbacks.filter(p=>p.startsWith('/jee-advanced/')&&p.split('/').filter(Boolean).length===3).slice(0,1),...manifest.staticFallbacks.filter(p=>p.includes('/concepts/')&&p.startsWith('/jee-advanced/')).slice(0,1)]){await page.goto(origin+path);await page.locator('h1:visible').first().waitFor();await page.locator('.academy-static-fallback').waitFor({state:'detached'});await verifyRenderedIndex();}
  // Guidance remains usable without registering, tracking, or submitting a form.
  // Only the exact eleven native choice radios and three disabled contact
  // inputs may appear; keep the original zero-form/no-intake security gate.
  async function verifyEnquiryCta(preselected=null){
   const cta=page.locator('main #online-enquiry-preview');
   assert.equal(await cta.count(),1);assert.equal(await cta.getAttribute('data-enquiry-funnel'),'online');assert.equal(await cta.isVisible(),false);const opener=page.locator('.cf-hero button[popovertarget=online-enquiry-preview]').first();await opener.click();assert.ok(await cta.isVisible());
   assert.equal(await page.locator('main form').count(),0);
   assert.equal(await page.locator('main input').count(),14);
   assert.equal(await cta.locator('input').count(),14);
   assert.equal(await cta.locator('select,textarea,script,[contenteditable=true]').count(),0);
   assert.deepEqual(await cta.locator('input[type=radio][name=programme]').evaluateAll(xs=>xs.map(x=>x.value)),ctaProgrammes);
   assert.deepEqual(await cta.locator('input[type=radio][name=level]').evaluateAll(xs=>xs.map(x=>x.value)),ctaLevels);
   assert.equal(await cta.locator('input:not(:disabled)').count(),11);
   assert.equal(await cta.locator('input[name=adultName]:disabled').count(),1);
   assert.equal(await cta.locator('input[name=mobile]:disabled').count(),1);
   assert.equal(await cta.locator('input[type=checkbox][name=callbackRequested]:disabled').count(),1);
   assert.equal(await cta.locator('input[name=adultAttested],input[name=preparationNeed],input[name=stream]').count(),0);
   assert.equal(await cta.locator('button').count(),2);assert.equal(await cta.locator('.cf-form-fields').evaluate(e=>e.nextElementSibling.classList.contains('cf-choice-group')),true);
   assert.equal(await cta.getByRole('button',{name:'Submit enquiry',exact:true}).isDisabled(),true);
   const program=cta.locator('input[name=programme]:checked'),level=cta.locator('input[name=level]:checked'),classes=cta.locator('.cf-class-choices');
   assert.equal(await program.count(),preselected?1:0);
   if(preselected)assert.equal(await program.inputValue(),preselected);
   assert.equal(await classes.isVisible(),!!preselected);assert.equal(await level.count(),0);
   const verifyDraft=async(id)=>{const visible=cta.locator('.cf-modal-whatsapp:visible');assert.equal(await visible.count(),1);assert.equal(await visible.getAttribute('data-wa-programme'),id??'generic');const href=await visible.getAttribute('href');if(id)assert.equal(href,enquiryHref(coachingRoutes.find(r=>r.id===id)));else assert.match(new URL(href).searchParams.get('text'),/please share your online programmes/);};
   await verifyDraft(preselected);
   await page.waitForLoadState('networkidle');
   const calls=[],record=req=>{if(req.method()!=='GET'||['xhr','fetch','websocket','eventsource'].includes(req.resourceType())||new URL(req.url()).origin!==origin)calls.push(req.method()+' '+req.url());};
   const before=await page.evaluate(()=>[localStorage.length,sessionStorage.length]);
   const url=page.url();page.on('request',record);
   try{
    // Match the direct child within the label; a scoped `has` locator would
    // incorrectly search for the entire CTA ancestor inside each label.
    const pick=async(name,id)=>{
     const tile=cta.locator('label.cf-choice-button:has(> input[name="'+name+'"][value="'+id+'"]) > span');
     assert.equal(await tile.count(),1,engine+' unique enquiry choice '+name+'='+id);
     assert.ok(await tile.isVisible(),engine+' visible enquiry choice '+name+'='+id);
     await tile.click();
     assert.equal(await cta.locator('input[name='+name+']:checked').inputValue(),id);
    };
    for(const id of preselected?[ctaProgrammes.find(id=>id!==preselected),preselected]:ctaProgrammes){await pick('programme',id);assert.ok(await classes.isVisible());await verifyDraft(id);}
    for(const id of preselected?['class-12']:ctaLevels)await pick('level',id);
    for(const width of [390,1440]){await page.setViewportSize({width,height:900});await settle(page);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),engine+' enquiry CTA overflow '+width);assert.ok(await cta.evaluate(e=>e.scrollWidth<=e.clientWidth+1&&e.getBoundingClientRect().width<=innerWidth&&e.getBoundingClientRect().height<=innerHeight),engine+' enquiry overlay overflow '+width);}
    assert.equal(page.url(),url);assert.equal(await cta.getByRole('button',{name:'Submit enquiry',exact:true}).isDisabled(),true);
    await settle(page);assert.deepEqual(calls,[],engine+' enquiry CTA attempted network submission');assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length]),before,engine+' enquiry CTA persisted data');
   }finally{page.off('request',record);}
   await cta.getByRole('button',{name:'Close enquiry'}).click();assert.equal(await cta.isVisible(),false);await opener.click();assert.ok(await cta.isVisible());await page.keyboard.press('Escape');assert.equal(await cta.isVisible(),false);
  }
  await page.goto(origin+'/');await page.locator('#academy-programmes').waitFor();
  const heroCoaching=page.getByRole('link',{name:'Explore online coaching',exact:true});assert.ok(await heroCoaching.isVisible());assert.equal(await heroCoaching.getAttribute('href'),coachingHub);
  await heroCoaching.click();
  await page.waitForURL(origin+coachingHub);await page.getByRole('heading',{level:1,name:'Find the right online preparation pathway'}).waitFor();assert.equal(await page.locator('.cf-programme-card').count(),6);
  await verifyEnquiryCta();
  for(const r of coachingRoutes){
   await page.goto(origin+r.path);await page.getByRole('heading',{level:1,name:r.title,exact:true}).waitFor();await verifyRenderedIndex();
   assert.equal(await page.getByRole('link',{name:'Chat with Tiny Steps on WhatsApp',exact:true}).getAttribute('href'),enquiryHref(r));
   assert.equal(await page.getByRole('link',{name:'Chat on WhatsApp',exact:true}).getAttribute('href'),enquiryHref(r));
   if(r.id==='bitsat-preparation')assert.equal(await page.getByRole('link',{name:'Enquire about online coaching',exact:true}).getAttribute('href'),'#online-enquiry');else assert.equal(await page.getByRole('button',{name:'Enquire about online coaching',exact:true}).getAttribute('popovertarget'),'online-enquiry-preview');
   await page.locator('.cf-discovery summary').click();assert.ok(await page.locator('.cf-discovery p').isVisible());
   assert.equal(await page.locator('.cf-motif').count(),1);
   assert.equal(await page.locator('main a[href^="mailto:"]').count(),0);
   if(r.id==='bitsat-preparation'){assert.equal(await page.locator('main form,main input,#online-enquiry-preview').count(),0);}else await verifyEnquiryCta(r.id);
   if(r.id!=='bitsat-preparation'){assert.equal(await page.locator('.cf-admissions-art').count(),1);assert.ok(await page.locator('#online-courses .cf-course-card').count()>=1);assert.ok(await page.locator('#online-courses').getByText('Request course fees',{exact:true}).first().isVisible());const lab=page.locator('#learning-experience');await lab.getByText('Reveal the explanation',{exact:true}).click();assert.ok(await lab.locator('details[open] p').isVisible());}
   const decision=coachingDecisionContent(r);
   for(const [path,label] of decision.resources)assert.equal(await page.locator('#free-learning').getByRole('link',{name:label,exact:true}).getAttribute('href'),path);
   for(const [q] of decision.questions)assert.ok(await page.locator('#coaching-questions').getByRole('heading',{name:q,exact:true}).isVisible());
   const schema=await page.locator('script[data-academy-schema]').textContent();assert.ok(JSON.parse(schema)['@graph'].some(n=>n['@type']==='BreadcrumbList'));
   const options=preparationOptions(r);
   for(const option of options){
    const choice=page.locator('details.cf-choice').filter({has:page.getByText(option.title,{exact:true})});
    assert.equal(await choice.count(),1);
    await choice.locator('summary').click();
    assert.ok(await choice.getByText(option.nextStep,{exact:false}).isVisible());
    assert.equal(await choice.getByRole('link',{name:'Ask about this support',exact:true}).getAttribute('href'),enquiryHref(r,option.id));
   }
   if(r.offline)assert.equal(await page.getByRole('link',{name:'Explore offline admissions',exact:true}).getAttribute('href'),r.offline);
   for(const width of [390,1440]){await page.setViewportSize({width,height:900});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),engine+' coaching guide overflow '+r.path);}
   assert.equal(await page.locator('a:not([href]),a[href=""]').count(),0);
  }
  await settle(page);
  assert.equal(await page.evaluate(()=>localStorage.length),0,engine+' persistent storage after functional journeys');
  assert.deepEqual(violations,[],engine+' application CSP violations (no screenshots)');assert.deepEqual(faults,[],engine+' browser errors');assert.deepEqual(outside,[],engine+' unexpected network requests');
  await context.close();await captureColdCommercialMetrics(browser,engine);await captureVisuals(browser,engine,expected);
 }finally{await browser.close();}
}
assert.equal(coldCommercialMetrics.length,2*2*(manifest.programmes.length+2));
writeFileSync(join(dir,'hosting-verification.json'),JSON.stringify({mode:'ISOLATED_EMULATOR_ONLY',routes:manifest.routes,fileHashesVerified:manifest.files.length,rows,journeys,allPublicRoutesIndexable:true,staticIndexChecks:manifest.routes,renderedIndexChecks,commercialMetrics,coldCommercialMetrics,coldMetricsMode:'FRESH_CONTEXT_LOCAL_EMULATOR_ONLY',fieldCoreWebVitalsVerified:false,applicationCspViolations:0,publicEnquiryCtaVerified:true,publicEnquiryNetworkSubmission:false,screenshotFreeApplicationAcceptance:true,cspControls,visualEvidence,structuralAccessibilityGatePassed:true,keyboardBypassVerified:true,wcagConformanceVerified:false,physicalDeviceVerified:false,deployAuthorized:false},null,2)+'\n');
console.log('Unified public Hosting candidate: '+manifest.files.length+' hashes, '+rows.length+' viewport checks and '+journeys.length+' programme journeys passed.');
