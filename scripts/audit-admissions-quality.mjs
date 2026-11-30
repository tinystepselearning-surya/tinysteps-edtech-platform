// W07.9B — browser quality audit, never deploys or connects to production.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,rmSync} from 'node:fs';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {chromium} from 'playwright';
import {startPreview} from './serve-admissions-multibrand.mjs';
const require=createRequire(import.meta.url);
const root=new URL('../',import.meta.url),evidence=new URL('release-evidence/admissions-multibrand/',root);
const output=new URL('quality-audit/',evidence);rmSync(output,{recursive:true,force:true});mkdirSync(output,{recursive:true});
const inventory=JSON.parse(readFileSync(new URL('seo-audit.json',evidence),'utf8')).routes;
assert.equal(inventory.length,26);
const axeSource=readFileSync(require.resolve('axe-core/axe.min.js'),'utf8');
const server=await startPreview(0),origin='http://127.0.0.1:'+server.address().port;
const result={mode:'LOCAL_LAB_ONLY',commit:execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),axeVersion:null,rows:[],keyboard:[],findings:[],lighthouse:[],limitations:['Automated WCAG-tagged tests are not WCAG certification; axe incomplete checks require human review','Visual acceptance is performed on localhost or dedicated Firebase review by the owner; no screenshot capture or storage','Lighthouse simulated results on loopback, not field Core Web Vitals or production network data','No screen reader, real-device Safari, user acceptance or independent schema validation in this run'],productionAuthorized:false};
const write=()=>writeFileSync(new URL('quality-audit.json',output),JSON.stringify(result,null,2)+'\n');
let browser;
try{
 browser=await chromium.launch({headless:true});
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
   const metrics=await tab.evaluate(()=>{
    const n=performance.getEntriesByType('navigation')[0],resources=performance.getEntriesByType('resource');
    const main=document.querySelector('main');
    return {width:innerWidth,scrollWidth:document.documentElement.scrollWidth,h1:document.querySelectorAll('h1').length,mainCount:document.querySelectorAll('main').length,mainVisible:!!main?.getBoundingClientRect().height,transferBytes:n.transferSize+resources.reduce((sum,r)=>sum+r.transferSize,0),resources:resources.length,images:[...document.images].map(i=>({src:i.getAttribute('src'),altPresent:i.hasAttribute('alt'),width:i.getAttribute('width'),height:i.getAttribute('height'),lazy:i.loading==='lazy',loaded:i.complete&&i.naturalWidth>0})),tables:[...document.querySelectorAll('.table-scroll')].map(t=>({focusable:t.tabIndex===0,labelled:!!document.getElementById(t.getAttribute('aria-labelledby')),overflow:t.scrollWidth>t.clientWidth})),smallTargets:[...document.querySelectorAll('a[href],button,summary')].filter(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&(r.width<24||r.height<24)}).map(e=>({text:e.textContent.trim().slice(0,70),tag:e.tagName,href:e.getAttribute('href')}))};
   });
   // LS34: explicitly exercise the expanded public quick guide, not just the page shell.
   const quickGuide=await tab.evaluate(()=>{
    const guide=document.querySelector('#search-answer');
    if(!guide)return null;
    const nav=guide.querySelector('nav'),links=[...guide.querySelectorAll('nav a,.sr-parent-guidance article>p:last-child a')];
    return {scrollWidth:guide.scrollWidth,clientWidth:guide.clientWidth,navLabel:nav?.getAttribute('aria-label')??null,linkCount:links.length,smallLinks:links.filter(a=>a.getBoundingClientRect().height<43.5).map(a=>a.getAttribute('href')),questionCount:guide.querySelectorAll('.sr-parent-guidance h3').length};
   });
   metrics.quickGuide=quickGuide;
   if(path!=='/'){
    if(!quickGuide||!quickGuide.navLabel||!quickGuide.linkCount)saveFinding(path,width,'QUICK_GUIDE_STRUCTURE',quickGuide);
    else{
     if(quickGuide.scrollWidth>quickGuide.clientWidth+1)saveFinding(path,width,'QUICK_GUIDE_REFLOW',quickGuide);
     if(quickGuide.smallLinks.length)saveFinding(path,width,'QUICK_GUIDE_TOUCH_TARGET',quickGuide.smallLinks);
    }
   }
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
   result.rows.push({path,width,metrics,axe:{passes:ax.passes,violations,incomplete}});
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
  // AR13: the detailed score tables are now inside native disclosure widgets.
  // Exercise the actual keyboard path, rather than focusing hidden descendants.
  const tableJourneys=[];
  for(const id of ['section-2','section-4']){
   const disclosure=tab.locator('#'+id+' details');
   const summary=disclosure.locator('summary');
   const table=disclosure.locator('.table-scroll');
   const initiallyClosed=!(await disclosure.evaluate(e=>e.open))&&!(await table.isVisible());
   await summary.focus();
   const summaryFocus=await summary.evaluate(e=>e===document.activeElement);
   await tab.keyboard.press('Enter');
   const opened=await disclosure.evaluate(e=>e.open);
   const visible=await table.isVisible();
   await tab.keyboard.press('Tab');
   const tableFocus=await table.evaluate(e=>e===document.activeElement);
   const labelled=await table.evaluate(e=>e.tabIndex===0&&!!document.getElementById(e.getAttribute('aria-labelledby')));
   await summary.focus();
   await tab.keyboard.press('Space');
   const closed=!(await disclosure.evaluate(e=>e.open))&&!(await table.isVisible());
   const returnedFocus=await summary.evaluate(e=>e===document.activeElement);
   tableJourneys.push({id,initiallyClosed,summaryFocus,opened,visible,tableFocus,labelled,closed,returnedFocus});
  }
  const tableFocus=tableJourneys.every(t=>t.tableFocus);
  const disclosuresAccessible=tableJourneys.every(({id,...checks})=>Object.values(checks).every(Boolean));
  if(!skip||!focus||!disclosuresAccessible)saveFinding('/sri-rama/achievements/',width,'INSTITUTION_KEYBOARD',{skip,focus,tableFocus,tableJourneys});
  result.keyboard.push({width,rootSkip,rootFocus,menuKeyboard,institutionSkip:skip,institutionFocus:focus,tableFocus,tableJourneys});
  await context.close();write();
 }
 assert.equal(result.rows.length,inventory.length*4);
 assert.equal(new Set(result.rows.map(r=>r.path+'|'+r.width)).size,inventory.length*4);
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
   // Keep numerical results and actionable findings only. Never persist LHR
   // filmstrips, final-screenshot, data URLs or large trace payloads.
   const number=id=>lhr.audits[id]?.numericValue??null;
   const row={path,device,scores:Object.fromEntries(Object.entries(lhr.categories).map(([k,v])=>[k,v.score])),lcpMs:number('largest-contentful-paint'),fcpMs:number('first-contentful-paint'),cls:number('cumulative-layout-shift'),tbtMs:number('total-blocking-time'),speedIndexMs:number('speed-index'),totalBytes:number('total-byte-weight')};
   // Lighthouse findings are separate from axe findings and must not disappear
   // behind a green summary. Preserve measured thresholds and detailed audits.
   row.followup=[];
   // Lighthouse details.items may be an array, a structured object, or absent.
   const auditItems=a=>Array.isArray(a?.details?.items)?a.details.items:[];
   const actionableItem=item=>({url:typeof item.url==='string'&&!item.url.startsWith('data:')?item.url.slice(0,1000):undefined,selector:item.node?.selector??undefined,snippet:item.node?.snippet?.slice(0,240)??undefined,label:item.node?.nodeLabel??undefined,explanation:item.node?.explanation?.slice(0,500)??undefined,description:typeof item.description==='string'?item.description.slice(0,500):undefined,source:item.source?.url??undefined,wastedBytes:item.wastedBytes??undefined,wastedMs:item.wastedMs??undefined});
   if(row.lcpMs>2500)row.followup.push({id:'LAB_LCP_ABOVE_REFERENCE',value:row.lcpMs});
   if(row.cls>0.1)row.followup.push({id:'LAB_CLS_ABOVE_REFERENCE',value:row.cls});
   for(const id of ['errors-in-console','label-content-name-mismatch','unsized-images']){
    const a=lhr.audits[id];if(a?.score!==null&&a?.score<1)row.followup.push({id,score:a.score,items:auditItems(a).map(actionableItem)});
   }
   row.actionableAudits=Object.entries(lhr.audits).filter(([id,a])=>a.score!==null&&a.score<1&&a.scoreDisplayMode!=='informative'&&!['is-crawlable','robots-txt','canonical','screenshot-thumbnails','final-screenshot','full-page-screenshot'].includes(id)).map(([id,a])=>({id,score:a.score,title:a.title,displayValue:a.displayValue??null,numericValue:a.numericValue??null,items:auditItems(a).slice(0,12).map(actionableItem)}));
   result.lighthouse.push(row);write();
   console.log('W07.9B.3 LAB '+JSON.stringify({path,device,scores:row.scores,lcpMs:row.lcpMs,cls:row.cls,tbtMs:row.tbtMs,totalBytes:row.totalBytes,followup:row.followup.map(x=>x.id)}));
  }finally{await chrome.kill();chrome=null;}
 }
}finally{if(chrome)await chrome.kill();await new Promise(ok=>server.close(ok));write();}
function* representativePaths(){for(const path of ['/','/sri-rama/','/sri-rama/campuses/','/sri-rama/campuses/kukatpally/','/sri-rama/programmes/jee/','/sri-rama/achievements/','/sri-rama/apply/','/sri-rama/fees/'])yield [path,'mobile'];}
// This gate is for engineering triage only, not owner or production approval.
const blocking=result.lighthouse.flatMap(r=>r.followup.filter(f=>['LAB_CLS_ABOVE_REFERENCE','errors-in-console','label-content-name-mismatch','unsized-images'].includes(f.id)).map(f=>({path:r.path,id:f.id})));
result.disposition={automatedFindings:result.findings.length,blockingLabObservations:blocking,performanceFollowup:result.lighthouse.flatMap(r=>r.followup.filter(f=>f.id==='LAB_LCP_ABOVE_REFERENCE').map(f=>({path:r.path,lcpMs:f.value}))),humanVisualAcceptance:'PENDING_OWNER_REVIEW',productionAuthorized:false,screenshotFiles:0};
assert.equal(result.lighthouse.length,8);
write();
console.log('W07.9B.3 quality disposition '+JSON.stringify(result.disposition));
console.log('W07.9B.2 Lighthouse follow-up: '+result.lighthouse.reduce((n,r)=>n+r.followup.length,0)+' observations across '+result.lighthouse.length+' runs; lab thresholds not field acceptance.');
console.log('W07.9B quality audit: '+result.rows.length+' route/viewport observations, '+result.lighthouse.length+' Lighthouse runs, '+result.findings.length+' recorded findings (repeated by viewport). No production acceptance.');

// Report remaining performance targets without presenting them as field CWV.
assert.equal(result.findings.length,0,'Automated quality regression; inspect compact report');
