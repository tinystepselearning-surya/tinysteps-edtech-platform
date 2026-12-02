// Isolated browser-only fixture: never included in a public Hosting artifact.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve,extname} from 'node:path';
import {pathToFileURL} from 'node:url';
import {build} from 'vite';
const dir=resolve('release-evidence/academy-unified-public');
const manifest=JSON.parse(await readFile(join(dir,'manifest.json'),'utf8'));
const head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
assert.equal(manifest.sourceHead,head);assert.equal(manifest.deployAuthorized,false);
const origin='http://127.0.0.1:5097',prefix='/__ilp_canvas_probe__/';
const response=await fetch(origin+'/');assert.equal(response.status,200);
const policy=response.headers.get('content-security-policy');assert.ok(policy&&policy.includes("connect-src 'none'"));
const {chromium,webkit}=await import(pathToFileURL(resolve(process.env.EDX_TOOL_DIR,'node_modules/playwright/index.mjs')).href);
const out=await mkdtemp(join(tmpdir(),'ilp-canvas-probe-')),rows=[];
const save=()=>writeFile(join(dir,'ilp-canvas-probe.json'),JSON.stringify({sourceHead:head,mode:'ISOLATED_FIXTURE_NOT_PUBLIC_ARTIFACT',rows,deployAuthorized:false,liveVerified:false},null,2)+'\n');
try{
 await build({configFile:false,root:resolve('tests/fixtures/ilp-canvas'),base:prefix,build:{outDir:out,emptyOutDir:true},logLevel:'warn'});
 for(const [engine,type] of [['chromium',chromium],['webkit',webkit]]){
  const browser=await type.launch({headless:true});
  try{
   for(const reducedMotion of ['no-preference','reduce']){
    const context=await browser.newContext({viewport:{width:800,height:600},deviceScaleFactor:3,reducedMotion,serviceWorkers:'block',bypassCSP:false});
    const row={engine,reducedMotion,status:'started',errors:[],violations:[],unexpected:[]};rows.push(row);await save();
    try{
     await context.exposeBinding('ilpCsp',(_source,event)=>row.violations.push(event));
     await context.addInitScript(()=>document.addEventListener('securitypolicyviolation',e=>{void window.ilpCsp(e.effectiveDirective);}));
     await context.route('**/*',async route=>{
      const url=new URL(route.request().url());
      if(url.origin!==origin||!url.pathname.startsWith(prefix)){row.unexpected.push(url.origin+url.pathname);return route.abort();}
      const path=url.pathname.slice(prefix.length)||'index.html';
      if(!/^(?:index\.html|assets\/[A-Za-z0-9_.-]+)$/.test(path)){row.unexpected.push(path);return route.abort();}
      const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css'}[extname(path)];
      return route.fulfill({status:200,contentType:mime,headers:{'Content-Security-Policy':policy},body:await readFile(join(out,path))});
     });
     const page=await context.newPage();page.on('pageerror',e=>row.errors.push(e.message));
     await page.goto(origin+prefix);await page.waitForFunction(()=>document.querySelector('canvas')?.dataset.draws);
     const canvas=page.locator('canvas');
     const pixel=()=>canvas.evaluate(c=>Array.from(c.getContext('2d').getImageData(Number(c.dataset.sampleX),Number(c.dataset.sampleY),1,1).data));
     await page.waitForFunction(()=>{const c=document.querySelector('canvas');if(!c?.dataset.sampleX)return false;const p=c.getContext('2d').getImageData(Number(c.dataset.sampleX),Number(c.dataset.sampleY),1,1).data;return p[0]===34&&p[1]===68&&p[2]===102&&p[3]===255;},null,{timeout:5000});
     assert.deepEqual(await pixel(),[34,68,102,255]);
     assert.ok(await canvas.evaluate(c=>c.width*c.height<=4194304&&c.width<=4096&&c.height<=4096&&c.width<=c.clientWidth*2+1));
     const step=page.getByRole('button',{name:'Move right'});await step.focus();await step.press('Enter');
     await page.getByRole('status').filter({hasText:'Position 30'}).waitFor();
     await page.waitForFunction(()=>Number(document.querySelector('canvas').dataset.draws)>=2);
     const before=await canvas.evaluate(c=>c.width);
     await page.setViewportSize({width:390,height:640});await page.waitForFunction(old=>document.querySelector('canvas').width<old,before);
     await page.waitForFunction(()=>{const c=document.querySelector('canvas'),p=c.getContext('2d').getImageData(Number(c.dataset.sampleX),Number(c.dataset.sampleY),1,1).data;return p[3]===255;});
     assert.deepEqual(await pixel(),[34,68,102,255]);
     const box=await canvas.boundingBox();assert.ok(box);
     // The center of the aspect-fitted world maps to world x=50.
     await page.mouse.click(box.x+box.width/2,box.y+box.height/2);
     await page.getByRole('status').filter({hasText:'Position 50'}).waitFor();
     await page.getByRole('button',{name:'Start',exact:true}).click();
     if(reducedMotion==='no-preference')await page.waitForFunction(()=>Number(document.querySelector('canvas').dataset.elapsed)>0);
     else{await page.waitForTimeout(120);assert.equal(await canvas.getAttribute('data-elapsed'),'0');}
     await page.getByRole('button',{name:'Pause',exact:true}).click();await page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));
     const paused=await canvas.getAttribute('data-draws');await page.waitForTimeout(100);assert.equal(await canvas.getAttribute('data-draws'),paused);
     await page.getByRole('button',{name:'Reset',exact:true}).click();await page.getByRole('status').filter({hasText:'Position 20'}).waitFor();await page.waitForFunction(()=>document.querySelector('canvas').dataset.elapsed==='0');
     await page.getByRole('button',{name:'Dispose',exact:true}).click();assert.equal(await canvas.evaluate(c=>c.width),1);
     const disposed=await canvas.getAttribute('data-draws');await page.setViewportSize({width:450,height:640});await page.waitForTimeout(100);assert.equal(await canvas.getAttribute('data-draws'),disposed);
     assert.deepEqual(row.errors,[]);assert.deepEqual(row.violations,[]);assert.deepEqual(row.unexpected,[]);row.status='passed';
    }catch(error){row.status='failed';row.error=String(error);throw error;}finally{await save();await context.close();}
   }
  }finally{await browser.close();}
 }
 console.log('ILP Canvas fixture: '+rows.length+' engine/motion cases passed; no public route or deployment.');
}finally{await rm(out,{recursive:true,force:true});}
