// ILP00-B.3: advisory performance observations and blocking interaction/security checks.
// Runs exclusively against the isolated unified Hosting emulator; no external or production access.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
const dir=resolve('release-evidence/academy-unified-public');
const origin='http://127.0.0.1:5097';
const manifest=JSON.parse(readFileSync(join(dir,'manifest.json'),'utf8'));
const head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
assert.equal(manifest.sourceHead,head,'Exact candidate required');
assert.equal(manifest.mode,'UNIFIED_STUDENT_PUBLIC_CANDIDATE_NO_DEPLOYMENT');
assert.equal(manifest.deployAuthorized,false);
assert.ok(process.env.EDX_TOOL_DIR,'Use existing isolated EDX browser toolchain');
const {chromium,webkit}=await import(pathToFileURL(resolve(process.env.EDX_TOOL_DIR,'node_modules/playwright/index.mjs')).href);
const response=await fetch(origin+'/',{redirect:'manual'});
assert.equal(response.status,200);
const policy=response.headers.get('content-security-policy')??'';
const directives=new Map(policy.split(';').map(s=>s.trim()).filter(Boolean).map(s=>{const [key,...values]=s.split(/\s+/);return [key,values];}));
for(const [key,expected] of [['default-src',["'self'"]],['script-src',["'self'"]],['style-src',["'self'"]],['connect-src',["'none'"]],['object-src',["'none'"]],['frame-ancestors',["'none'"]]])assert.deepEqual(directives.get(key),expected,'Unexpected security policy '+key);
for(const p of ['camera=()','microphone=()','geolocation=()'])assert.ok((response.headers.get('permissions-policy')??'').includes(p),p);
const rows=[];
const report={mode:'ILP00_ISOLATED_BROWSER_BASELINE',sourceHead:head,policy,rows,deployAuthorized:false,liveVerified:false,performanceThresholdsEnforced:false,limitations:['Headless CI browser timings are advisory, not real device or field performance.','Two animation frames measure interaction-to-observation latency, not INP or physical input latency.','Touch-capable context is not physical hardware.','Keyboard checks do not certify screen-reader or WCAG compliance.','Discovery homepage only; existing unified smoke retains full programme and CSP coverage.']};
const save=()=>writeFileSync(join(dir,'ilp-browser-baseline.json'),JSON.stringify(report,null,2)+'\n');
const profiles=[{name:'desktop-keyboard',viewport:{width:1440,height:900},hasTouch:false},{name:'compact-touch-capable',viewport:{width:390,height:844},hasTouch:true}];
for(const [engine,type] of [['chromium',chromium],['webkit',webkit]]){
 const browser=await type.launch({headless:true});
 try{
  for(const profile of profiles){
   const context=await browser.newContext({viewport:profile.viewport,hasTouch:profile.hasTouch,reducedMotion:'reduce',serviceWorkers:'block',bypassCSP:false});
   const row={engine,browserVersion:browser.version(),profile:profile.name,viewport:profile.viewport,touchCapable:profile.hasTouch,externalRequests:[],cspViolations:[],pageErrors:[],interactionSamplesMs:[],status:'started'};
   rows.push(row);save();
   try{
    // Block unexpected remote URLs before transmission; record attempted requests.
    await context.route('**/*',route=>{const url=new URL(route.request().url());if(url.origin===origin)return route.continue();row.externalRequests.push(url.origin);return route.abort();});
    await context.exposeBinding('ilpReportCsp',(_source,event)=>row.cspViolations.push(event));
    await context.addInitScript(()=>document.addEventListener('securitypolicyviolation',e=>{void window.ilpReportCsp({directive:e.effectiveDirective,blocked:e.blockedURI});}));
    const page=await context.newPage();page.on('pageerror',e=>row.pageErrors.push(e.message));
    await page.goto(origin+'/',{waitUntil:'load'});
    const lab=page.getByRole('region',{name:'Curiosity starts here.',exact:true});
    await lab.getByRole('button',{name:'Physics',exact:true}).waitFor();
    await lab.locator('button[aria-pressed="true"]:enabled').waitFor();
    assert.ok(await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches));
    const angle=lab.getByRole('slider',{name:'Launch angle',exact:true});
    const reset=lab.getByRole('button',{name:'Reset experiment',exact:true});
    await angle.focus();assert.ok(await angle.evaluate(el=>document.activeElement===el),'Slider not keyboard focusable');
    // Real keyboard events and matching scientific descriptions: 35 -> 40 -> 35.
    for(let i=0;i<6;i++){
     const expected=i%2===0?40:35;
     const start=await page.evaluate(()=>performance.now());
     await angle.press(i%2===0?'ArrowRight':'ArrowLeft');
     await lab.getByRole('img',{name:new RegExp('Projectile path at '+expected+' degrees')}).waitFor();
     const end=await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(performance.now())))));
     row.interactionSamplesMs.push(Math.round((end-start)*100)/100);
    }
    await angle.press('End');
    await lab.getByRole('img',{name:/Projectile path at 75 degrees/}).waitFor();
    if(profile.hasTouch)await reset.tap();else{await reset.focus();await reset.press('Enter');}
    await lab.getByRole('img',{name:/Projectile path at 35 degrees/}).waitFor();
    const geometry=await lab.evaluate(el=>({documentWidth:document.documentElement.scrollWidth,viewportWidth:innerWidth,labScrollWidth:el.scrollWidth,labClientWidth:el.clientWidth}));
    assert.ok(geometry.documentWidth<=geometry.viewportWidth+1&&geometry.labScrollWidth<=geometry.labClientWidth+1,'Lab overflow');
    row.geometry=geometry;
    row.observation=await page.evaluate(()=>({navigationMs:Math.round(performance.getEntriesByType('navigation')[0]?.duration??0),sameOriginResourceCount:performance.getEntriesByType('resource').filter(e=>new URL(e.name,location.href).origin===location.origin).length,resourceTransferBytes:performance.getEntriesByType('resource').reduce((n,e)=>n+(e.transferSize||0),0),devicePixelRatio:devicePixelRatio}));
    // Flush event callbacks; no screenshots, which can cause a WebKit harness CSP violation.
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
    assert.deepEqual(row.externalRequests,[],'Unexpected remote resource attempt');
    assert.deepEqual(row.cspViolations,[],'Application CSP violation');
    assert.deepEqual(row.pageErrors,[],'Application browser error');
    row.status='passed';
   }catch(error){row.status='failed';row.error=String(error);throw error;}
   finally{save();await context.close();}
  }
 }finally{await browser.close();}
}
console.log('ILP browser baseline: '+rows.length+' profile/engine observations; advisory timings, no deployment.');
