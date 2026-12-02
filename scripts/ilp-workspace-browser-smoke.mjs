// Build an isolated test-only fixture; apply actual Academy CSP via local Playwright route fulfillment.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve,extname} from 'node:path';
import {pathToFileURL} from 'node:url';
import {build} from 'vite';
const dir=resolve('release-evidence/academy-unified-public'),manifest=JSON.parse(await readFile(join(dir,'manifest.json'),'utf8'));
const head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();assert.equal(manifest.sourceHead,head);assert.equal(manifest.deployAuthorized,false);
const origin='http://127.0.0.1:5097',prefix='/__ilp_workspace_probe__/';
const response=await fetch(origin+'/');assert.equal(response.status,200);
const policy=response.headers.get('content-security-policy');assert.ok(policy&&policy.includes("connect-src 'none'"));
const {chromium,webkit}=await import(pathToFileURL(resolve(process.env.EDX_TOOL_DIR,'node_modules/playwright/index.mjs')).href);
const out=await mkdtemp(join(tmpdir(),'ilp-workspace-')),rows=[];
const save=()=>writeFile(join(dir,'ilp-workspace-probe.json'),JSON.stringify({sourceHead:head,mode:'ISOLATED_FIXTURE_NOT_PUBLIC_ARTIFACT',rows,deployAuthorized:false,liveVerified:false},null,2)+'\n');
try{
 await build({configFile:false,root:resolve('tests/fixtures/ilp-workspace'),base:prefix,build:{outDir:out,emptyOutDir:true},logLevel:'warn'});
 for(const [engine,type] of [['chromium',chromium],['webkit',webkit]]){
  const browser=await type.launch({headless:true});
  try{for(const width of [800,390]){
   const context=await browser.newContext({viewport:{width,height:720},hasTouch:width===390,reducedMotion:'reduce',serviceWorkers:'block',bypassCSP:false});
   const row={engine,width,status:'started',errors:[],violations:[],unexpected:[]};rows.push(row);await save();
   try{
    await context.exposeBinding('reportIlpCsp',(_source,event)=>row.violations.push(event));
    await context.addInitScript(()=>document.addEventListener('securitypolicyviolation',e=>{void window.reportIlpCsp(e.effectiveDirective);}));
    await context.route('**/*',async route=>{
     const url=new URL(route.request().url()),path=url.pathname.slice(prefix.length)||'index.html';
     if(url.origin!==origin||!url.pathname.startsWith(prefix)||!/^(?:index\.html|assets\/[A-Za-z0-9_.-]+)$/.test(path)){row.unexpected.push(url.pathname);return route.abort();}
     return route.fulfill({status:200,contentType:{'.html':'text/html','.js':'text/javascript','.css':'text/css'}[extname(path)],headers:{'Content-Security-Policy':policy},body:await readFile(join(out,path))});
    });
    const page=await context.newPage();page.on('pageerror',e=>row.errors.push(e.message));await page.goto(origin+prefix);
    await page.waitForFunction(()=>document.querySelector('canvas')?.dataset.draws);
    const canvas=page.locator('canvas'),status=page.getByRole('status');
    const state=async()=>JSON.parse(await canvas.getAttribute('data-board'));
    const at=async(x,y,rotation=0)=>{await status.filter({hasText:'b1 at '+x+','+y+' rotation '+rotation}).waitFor();const b=(await state()).blocks.find(b=>b.id==='b1');assert.deepEqual([b.x,b.y,b.rotation],[x,y,rotation]);};
    const press=async name=>{const b=page.getByRole('button',{name,exact:true});await b.focus();await b.press('Enter');};
    const coord=async(x,y)=>{const b=await canvas.boundingBox(),s=Math.min(b.width/10,b.height/7);return {x:b.x+(b.width-10*s)/2+x*s,y:b.y+(b.height-7*s)/2+y*s};};
    const drag=async(from,to)=>{const a=await coord(...from),b=await coord(...to);await page.mouse.move(a.x,a.y);await page.mouse.down();await page.mouse.move(b.x,b.y,{steps:5});await page.mouse.up();};
    await at(1,1);await drag([1.5,1.5],[3.5,3.5]);await at(3,3);
    await press('Undo');await at(1,1);await press('Redo');await at(3,3);
    const before=await state(),past=await canvas.getAttribute('data-past');
    await drag([3.5,3.5],[4.5,1.5]);await status.filter({hasText:'Invalid drop'}).waitFor();
    assert.deepEqual(await state(),before);assert.equal(await canvas.getAttribute('data-past'),past);
    const a=await coord(3.5,3.5),b=await coord(1.5,4.5);
    await page.mouse.move(a.x,a.y);await page.mouse.down();await page.mouse.move(b.x,b.y,{steps:4});await page.keyboard.press('Escape');await page.mouse.up();
    await status.filter({hasText:'Drag cancelled'}).waitFor();assert.deepEqual(await state(),before);
    await press('Move left');await at(2,3);await press('Rotate');await at(2,3,90);
    await press('Undo');await at(2,3);await press('Redo');await at(2,3,90);
    if(width===390){await page.getByRole('button',{name:'Move right',exact:true}).tap();await at(3,3,90);}
    await press('Restore initial layout');await at(1,1);assert.equal(await canvas.getAttribute('data-past'),'0');assert.equal(await canvas.getAttribute('data-future'),'0');
    await press('Clear');assert.equal((await state()).blocks.length,0);await press('Undo');await at(1,1);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    await press('Dispose');assert.equal(await canvas.evaluate(c=>c.width),1);
    assert.deepEqual(row.errors,[]);assert.deepEqual(row.violations,[]);assert.deepEqual(row.unexpected,[]);row.status='passed';
   }catch(error){row.status='failed';row.error=String(error);throw error;}finally{await save();await context.close();}
  }}finally{await browser.close();}
 }
 console.log('ILP workspace fixture: '+rows.length+' engine/viewport cases passed; no deployment.');
}finally{await rm(out,{recursive:true,force:true});}
