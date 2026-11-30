// R03: real browser layout evidence for public Academy Hosting; no deployment.
import assert from 'node:assert/strict';
import {verifyDiscoveryLab} from './academy-discovery-smoke.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {routeFor} from '../packages/academy/site/review-routes.ts';
const {chromium,webkit}=await import(pathToFileURL(resolve(process.env.EDX_TOOL_DIR,'node_modules/playwright/index.mjs')).href);
const origin='http://127.0.0.1:5094';
const viewports=[[320,568],[375,667],[390,844],[430,932],[667,375],[768,1024],[820,1180],[1024,600],[1024,768],[1024,1366],[1280,720],[1366,768],[1440,900],[1512,755],[1512,982],[1920,1080],[2560,1440]];
const representative=['jee','resources','subject-physics','chapter-physics-11','revision','question-bank','test-centre','performance'];
const out='release-evidence/academy-responsive';
mkdirSync(out,{recursive:true});
const results=[];
for(const [engine,type] of [['chromium',chromium],['webkit',webkit]]){
 const browser=await type.launch({headless:true});
 try{
  const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce',serviceWorkers:'block'});
  const page=await context.newPage(),errors=[],external=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error'&&/hydrat|server.rendered|Minified React error #(?:418|423|425)/i.test(m.text()))errors.push(m.text());});
  await context.route('**/*',r=>{if(new URL(r.request().url()).origin!==origin){external.push(r.request().url());return r.abort();}return r.continue();});
  const settled=()=>page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));
  assert.equal((await page.goto(origin+'/')).status(),200);
  await page.locator('.discovery-lab input[aria-label="Launch angle"]:enabled').waitFor();
  await page.evaluate(()=>document.fonts.ready);
  for(const [width,height] of viewports){
   await page.setViewportSize({width,height});await settled();
   const layout=await page.evaluate(()=>{
    const hero=document.querySelector('.academy-public-home>.premium-hero'),copy=hero.querySelector('.premium-hero-copy'),h1=copy.querySelector('h1'),model=hero.querySelector('.discovery-lab');
    const box=e=>{const r=e.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height};};
    const textRects=[];
    const walker=document.createTreeWalker(h1,NodeFilter.SHOW_TEXT);
    while(walker.nextNode()){
     if(!walker.currentNode.textContent.trim())continue;
     const range=document.createRange();range.selectNodeContents(walker.currentNode);
     textRects.push(...Array.from(range.getClientRects()).filter(r=>r.width>0).map(r=>({left:r.left,right:r.right,top:r.top,bottom:r.bottom})));
    }
    const lines=new Set(textRects.map(r=>Math.round(r.top))).size;
    const cards=[...document.querySelectorAll('.academy-programme-card')].map(box);
    const ecosystem=[...document.querySelectorAll('.ecosystem-grid article')].map(box);
    return {viewport:innerWidth,scrollWidth:document.documentElement.scrollWidth,hero:box(hero),copy:box(copy),model:box(model),heading:box(h1),lines,textRects,cards,ecosystem,fontSize:parseFloat(getComputedStyle(h1).fontSize),actions:[...hero.querySelectorAll('.premium-actions a')].map(box)};
   });
   const label=engine+' '+width+'x'+height;
   assert.ok(layout.scrollWidth<=width+1,label+' homepage horizontal overflow '+JSON.stringify(layout));
   assert.equal(layout.lines,2,label+' expected two headline lines '+JSON.stringify(layout));
   assert.ok(layout.textRects.every(r=>r.left>=layout.copy.left-1&&r.right<=layout.copy.right+1),label+' clipped headline');
   assert.ok(layout.hero.left>=0&&layout.hero.right<=width+1&&layout.hero.width>=Math.min(width,1800)*.90,label+' hero width');
   assert.ok(layout.model.left>=layout.hero.left&&layout.model.right<=layout.hero.right+1,label+' model clipped');
   assert.equal(layout.cards.length,6,label+' programme directory');
   assert.equal(layout.ecosystem.length,2,label+' ecosystem cards');
   assert.ok(layout.ecosystem.every(r=>r.left>=0&&r.right<=width+1),label+' ecosystem card clipped');
   assert.ok(layout.cards.every(r=>r.left>=0&&r.right<=width+1),label+' programme card clipped');
   assert.ok(layout.actions.every(r=>r.left>=layout.hero.left&&r.right<=layout.hero.right+1&&r.height>=40),label+' action clipped');
   if(width>920){
    assert.ok(layout.model.left>=layout.copy.right-1,label+' desktop columns overlap');
    const fraction=layout.model.width/(layout.model.width+layout.copy.width);
    assert.ok(Math.abs(fraction-.6)<.015,label+' expected 40/60 hero split '+fraction);
    assert.ok(Math.abs(layout.model.top-layout.copy.top)<=2,label+' hero copy must align to lab top');
    if(width>=1280&&height>=720)assert.ok(layout.hero.bottom<=height+1,label+' hero extends below first viewport '+JSON.stringify(layout.hero));
   }
   else assert.ok(layout.model.top>=layout.copy.bottom-1,label+' stacked model overlaps');
   results.push({engine,route:'/',width,height,layout});
   if([320,390,820,1024,1512,1920].includes(width))await page.screenshot({path:out+'/'+engine+'-home-'+width+'x'+height+'.png',animations:'disabled'});
  }
  // Verify every subject at narrow, compact and desktop sizes on both browser engines.
  for(const width of [320,390,1440]){
   await page.setViewportSize({width,height:844});await settled();
   await verifyDiscoveryLab(page);
  }
  for(const id of representative){
   const path=routeFor(id).path;
   assert.equal((await page.goto(origin+path)).status(),200,path);
   await page.locator('main h1:visible').first().waitFor();
   await page.waitForLoadState('networkidle');
   for(const [width,height] of [[320,568],[390,844],[820,1180],[1024,768],[1440,900],[1920,1080]]){
    await page.setViewportSize({width,height});await settled();
    const measured=await page.evaluate(()=>({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,overflow:[...document.querySelectorAll('main *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.right>innerWidth+1;}).slice(0,8).map(e=>({tag:e.tagName,cls:String(e.className).slice(0,100)}))}));
    assert.ok(measured.scrollWidth<=width+1,engine+' '+path+' '+width+' overflow '+JSON.stringify(measured));
    results.push({engine,route:path,width,height,scrollWidth:measured.scrollWidth});
   }
  }
  assert.deepEqual(errors,[],engine+' browser errors');assert.deepEqual(external,[],engine+' external requests');
  await context.close();
 }finally{await browser.close();}
}
writeFileSync(out+'/layout-report.json',JSON.stringify({mode:'LOCAL_BROWSER_VIEWPORT_TESTS',engines:['chromium','webkit'],results,physicalDeviceVerified:false,productionDeployed:false},null,2)+'\n');
console.log('Responsive layout verified: '+results.length+' engine/route/viewport combinations. Physical device acceptance remains separate.');
