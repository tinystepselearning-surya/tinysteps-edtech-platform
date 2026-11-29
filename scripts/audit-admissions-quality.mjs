// W07.9B — browser quality audit, never deploys or connects to production.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,rmSync} from 'node:fs';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {startPreview} from './serve-admissions-multibrand.mjs';
const require=createRequire(import.meta.url);
const root=new URL('../',import.meta.url),evidence=new URL('release-evidence/admissions-multibrand/',root);
const output=new URL('quality-audit/',evidence);rmSync(output,{recursive:true,force:true});mkdirSync(output,{recursive:true});
const screenshots=new URL('screenshots/',output);mkdirSync(screenshots);
const inventory=JSON.parse(readFileSync(new URL('seo-audit.json',evidence),'utf8')).routes;
assert.equal(inventory.length,29);
const axeSource=readFileSync(require.resolve('axe-core/axe.min.js'),'utf8');
const server=await startPreview(0),origin='http://127.0.0.1:'+server.address().port;
const result={mode:'LOCAL_LAB_ONLY',commit:execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),axeVersion:null,rows:[],keyboard:[],findings:[],lighthouse:[],limitations:['Automated WCAG-tagged tests are not WCAG certification; axe incomplete checks require human review','Screenshots are generated, not automatically visually accepted','Lighthouse simulated results on loopback, not field Core Web Vitals or production network data','No screen reader, real-device Safari, user acceptance or independent schema validation in this run'],productionAuthorized:false};
const write=()=>writeFileSync(new URL('quality-audit.json',output),JSON.stringify(result,null,2)+'\n');
let browser;
try{
 browser=await chromium.launch({headless:true});
 // Full-page screenshot only for representative pages; viewport evidence for every route.
 const representative=new Set(['/','/sri-rama/','/sri-rama/campuses/','/sri-rama/campuses/kukatpally/','/sri-rama/programmes/jee/','/sri-rama/achievements/','/sri-rama/apply/','/sri-rama/fees/']);
 const tags=['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice'];
 const node=n=>({target:n.target,summary:n.failureSummary??null});
 const saveFinding=(path,width,type,detail)=>result.findings.push({path,width,type,detail});
 for(const width of [320,390,768,1440]){
  // Test-only CSP bypass for axe injection. Production CSP is independently
  // exercised without bypass by verify-admissions-multibrand.mjs.
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',serviceWorkers:'block',bypassCSP:true});
  const tab=await context.newPage();let external=[],errors=[];
  await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():(external.push(r.request().url()),r.abort()));
  tab.on('pageerror',e=>errors.push(e.message));
  for(const {path} of inventory){
   external=[];errors=[];
   const response=await tab.goto(origin+path,{waitUntil:'load'});assert.equal(response.status(),200,path);
   await tab.evaluate(()=>document.fonts.ready);
   const id=path==='/'?'root':path.split('/').filter(Boolean).join('--');
   const metrics=await tab.evaluate(()=>{
    const n=performance.getEntriesByType('navigation')[0],resources=performance.getEntriesByType('resource');
    const main=document.querySelector('main');
    return {width:innerWidth,scrollWidth:document.documentElement.scrollWidth,h1:document.querySelectorAll('h1').length,mainCount:document.querySelectorAll('main').length,mainVisible:!!main?.getBoundingClientRect().height,transferBytes:n.transferSize+resources.reduce((sum,r)=>sum+r.transferSize,0),resources:resources.length,images:[...document.images].map(i=>({src:i.getAttribute('src'),altPresent:i.hasAttribute('alt'),width:i.getAttribute('width'),height:i.getAttribute('height'),lazy:i.loading==='lazy',loaded:i.complete&&i.naturalWidth>0})),tables:[...document.querySelectorAll('.table-scroll')].map(t=>({focusable:t.tabIndex===0,labelled:!!document.getElementById(t.getAttribute('aria-labelledby')),overflow:t.scrollWidth>t.clientWidth})),smallTargets:[...document.querySelectorAll('a[href],button,summary')].filter(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&(r.width<24||r.height<24)}).map(e=>({text:e.textContent.trim().slice(0,70),tag:e.tagName,href:e.getAttribute('href')}))};
   });
   if(metrics.scrollWidth>width+1)saveFinding(path,width,'HORIZONTAL_OVERFLOW',metrics.scrollWidth);
   if(metrics.h1!==1||metrics.mainCount!==1||!metrics.mainVisible)saveFinding(path,width,'LANDMARK_STRUCTURE',{h1:metrics.h1,mainCount:metrics.mainCount});
   if(metrics.images.some(i=>!i.altPresent))saveFinding(path,width,'MISSING_ALT',metrics.images.filter(i=>!i.altPresent));
   if(metrics.tables.some(t=>!t.focusable||!t.labelled))saveFinding(path,width,'TABLE_KEYBOARD_ACCESS',metrics.tables);
   // Inline text links can be exempt; record these as manual checks, not WCAG failures.
   await tab.evaluate(axeSource);
   const ax=await tab.evaluate(async tags=>{const r=await window.axe.run(document,{runOnly:{type:'tag',values:tags}});return {version:r.testEngine.version,passes:r.passes.length,violations:r.violations,incomplete:r.incomplete};},tags);
   result.axeVersion=ax.version;
   const simplify=x=>({id:x.id,impact:x.impact,help:x.help,helpUrl:x.helpUrl,nodes:x.nodes.map(node)});
   const violations=ax.violations.map(simplify),incomplete=ax.incomplete.map(simplify);
   for(const v of violations)saveFinding(path,width,'AXE_VIOLATION',v);
   if(external.length||errors.length)saveFinding(path,width,'RUNTIME_OR_EXTERNAL_REQUEST',{external:[...external],errors:[...errors]});
   const screenshot=id+'--'+width+'.png';
   await tab.screenshot({path:fileURLToPath(new URL(screenshot,screenshots)),animations:'disabled'});
   if(representative.has(path)&&[390,1440].includes(width))await tab.screenshot({path:fileURLToPath(new URL(id+'--'+width+'--full.png',screenshots)),fullPage:true,animations:'disabled'});
   result.rows.push({path,width,metrics,axe:{passes:ax.passes,violations,incomplete},screenshot});
   write();
  }
  // Real keyboard actions on the two distinct public shells.
  await tab.goto(origin+'/');await tab.keyboard.press('Tab');
  const rootSkip=await tab.locator('.ts-skip').evaluate(e=>e===document.activeElement);
  await tab.keyboard.press('Enter');
  const rootFocus=await tab.locator('#pathways').evaluate(e=>e===document.activeElement);
  if(!rootSkip||!rootFocus)saveFinding('/',width,'SKIP_LINK_KEYBOARD',{rootSkip,rootFocus});
  const menu=tab.locator('.ts-menu');let menuKeyboard=null;
  if(await menu.isVisible()){
   await menu.focus();await tab.keyboard.press('Enter');const opened=await menu.getAttribute('aria-expanded')==='true';
   await tab.keyboard.press('Tab');await tab.keyboard.press('Escape');
   menuKeyboard=opened&&await menu.getAttribute('aria-expanded')==='false'&&await menu.evaluate(e=>e===document.activeElement);
   if(!menuKeyboard)saveFinding('/',width,'MOBILE_MENU_KEYBOARD',false);
  }
  await tab.goto(origin+'/sri-rama/achievements/');await tab.keyboard.press('Tab');
  const skip=await tab.locator('.skip').evaluate(e=>e===document.activeElement);
  await tab.keyboard.press('Enter');const focus=await tab.locator('#content').evaluate(e=>e===document.activeElement);
  const table=tab.locator('.table-scroll').first();await table.focus();const tableFocus=await table.evaluate(e=>e===document.activeElement);
  if(!skip||!focus||!tableFocus)saveFinding('/sri-rama/achievements/',width,'INSTITUTION_KEYBOARD',{skip,focus,tableFocus});
  result.keyboard.push({width,rootSkip,rootFocus,menuKeyboard,institutionSkip:skip,institutionFocus:focus,tableFocus});
  await context.close();write();
 }
 assert.equal(result.rows.length,116);
}catch(error){await new Promise(ok=>server.close(ok));throw error;}finally{if(browser)await browser.close();write();}
// Lighthouse uses a fresh headless Chrome profile for each selected navigation;
// no live website, no cookies, no credentials, no report upload outside CI.
let chrome;
try{
 const {default:lighthouse}=await import('lighthouse');
 const {launch}=await import('chrome-launcher');
 const selected=[...representativePaths()];
 for(const [path,device] of selected){
  chrome=await launch({chromePath:chromium.executablePath(),chromeFlags:['--headless=new','--no-sandbox','--disable-dev-shm-usage','--disable-background-networking']});
  try{
   const options={port:chrome.port,output:'json',logLevel:'error',onlyCategories:['performance','accessibility','best-practices','seo']};
   const run=await lighthouse(origin+path,options);
   assert.ok(run?.lhr&&!run.lhr.runtimeError,path+' Lighthouse runtime failure '+JSON.stringify(run?.lhr?.runtimeError));
   const lhr=run.lhr,actual=lhr.configSettings.formFactor;
   assert.equal(actual,device);
   const id=(path==='/'?'root':path.split('/').filter(Boolean).join('--'))+'--'+device;
   writeFileSync(new URL('lighthouse-'+id+'.json',output),JSON.stringify(lhr));
   const number=id=>lhr.audits[id]?.numericValue??null;
   const row={path,device,scores:Object.fromEntries(Object.entries(lhr.categories).map(([k,v])=>[k,v.score])),lcpMs:number('largest-contentful-paint'),fcpMs:number('first-contentful-paint'),cls:number('cumulative-layout-shift'),tbtMs:number('total-blocking-time'),speedIndexMs:number('speed-index'),totalBytes:number('total-byte-weight'),report:'lighthouse-'+id+'.json'};
   // Lighthouse findings are separate from axe findings and must not disappear
   // behind a green summary. Preserve measured thresholds and detailed audits.
   row.followup=[];
   if(row.lcpMs>2500)row.followup.push({id:'LAB_LCP_ABOVE_REFERENCE',value:row.lcpMs});
   if(row.cls>0.1)row.followup.push({id:'LAB_CLS_ABOVE_REFERENCE',value:row.cls});
   for(const id of ['errors-in-console','label-content-name-mismatch','unsized-images']){
    const a=lhr.audits[id];if(a?.score!==null&&a?.score<1)row.followup.push({id,score:a.score,items:a.details?.items??[]});
   }
   result.lighthouse.push(row);write();
  }finally{await chrome.kill();chrome=null;}
 }
}finally{if(chrome)await chrome.kill();await new Promise(ok=>server.close(ok));write();}
function* representativePaths(){for(const path of ['/','/sri-rama/','/sri-rama/campuses/','/sri-rama/campuses/kukatpally/','/sri-rama/programmes/jee/','/sri-rama/achievements/','/sri-rama/apply/','/sri-rama/fees/'])yield [path,'mobile'];}
console.log('W07.9B.2 Lighthouse follow-up: '+result.lighthouse.reduce((n,r)=>n+r.followup.length,0)+' observations across '+result.lighthouse.length+' runs; lab thresholds not field acceptance.');
console.log('W07.9B quality audit: '+result.rows.length+' route/viewport observations, '+result.lighthouse.length+' Lighthouse runs, '+result.findings.length+' recorded findings (repeated by viewport). No production acceptance.');
