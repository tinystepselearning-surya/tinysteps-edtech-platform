// Actual preview application, isolated from the public Hosting artifact.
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
const origin='http://127.0.0.1:5097',prefix='/__ilp_exam_studio__/';
const response=await fetch(origin+'/');assert.equal(response.status,200);
const policy=response.headers.get('content-security-policy');assert.ok(policy&&policy.includes("connect-src 'none'"));
const {chromium,webkit}=await import(pathToFileURL(resolve(process.env.EDX_TOOL_DIR,'node_modules/playwright/index.mjs')).href);
const out=await mkdtemp(join(tmpdir(),'ilp-exam-')),rows=[];
const save=()=>writeFile(join(dir,'ilp-exam-studio.json'),JSON.stringify({sourceHead:head,mode:'ISOLATED_PREVIEW_NOT_PUBLIC_ARTIFACT',rows,deployAuthorized:false,liveVerified:false},null,2)+'\n');
try{
 await build({configFile:false,root:resolve('apps/ilp-preview'),base:prefix,build:{outDir:out,emptyOutDir:true},logLevel:'warn'});
 for(const [engine,type] of [['chromium',chromium],['webkit',webkit]]){
  const browser=await type.launch({headless:true});
  try{for(const width of [1440,390]){
   const context=await browser.newContext({viewport:{width,height:900},hasTouch:width===390,reducedMotion:width===390?'reduce':'no-preference',serviceWorkers:'block',bypassCSP:false});
   const row={engine,width,status:'started',errors:[],violations:[],unexpected:[]};rows.push(row);await save();
   try{
    await context.exposeBinding('reportExamCsp',(_source,event)=>row.violations.push(event));
    await context.addInitScript(()=>document.addEventListener('securitypolicyviolation',e=>{void window.reportExamCsp(e.effectiveDirective);}));
    await context.route('**/*',async route=>{
     const url=new URL(route.request().url()),path=url.pathname.slice(prefix.length)||'index.html';
     if(url.origin!==origin||!url.pathname.startsWith(prefix)||!/^(?:index\.html|assets\/[A-Za-z0-9_.-]+)$/.test(path)){row.unexpected.push(url.pathname);return route.abort();}
     return route.fulfill({status:200,contentType:{'.html':'text/html','.js':'text/javascript','.css':'text/css'}[extname(path)],headers:{'Content-Security-Policy':policy},body:await readFile(join(out,path))});
    });
    const page=await context.newPage();page.on('pageerror',e=>row.errors.push(e.message));    const press=async name=>{const b=page.getByRole('button',{name,exact:true});await b.focus();await b.press('Enter');};
    await page.goto(origin+prefix+'?lab=exam');
    await page.getByRole('heading',{name:'Exam Concept Laboratories'}).waitFor();
    assert.match(await page.locator('meta[name="robots"]').getAttribute('content'),/noindex/);
    await page.getByRole('button',{name:'4',exact:true}).click();await press('Check prediction');
    await page.getByText(/Correct\. Equal roots require/).waitFor();
    await page.getByRole('button',{name:/Projectile motion/}).click();await press('Launch');
    await page.waitForFunction(()=>document.querySelector('input[aria-label="Flight progress"]').value==='100',null,{timeout:15000});
    await page.getByRole('button',{name:/Solution dilution/}).click();
    await press('Pour 50 mL');await press('Pour 50 mL');await press('Pour 50 mL');
    await page.getByText('0.4 mol/L',{exact:true}).waitFor();
    await page.getByRole('button',{name:'0.40 M',exact:true}).click();await press('Check prediction');await page.getByText(/Correct\. C₂/).waitFor();
    await page.getByRole('button',{name:/Forces and friction/}).click();
    await press('24 N');await press('Push block');
    await page.waitForFunction(()=>document.querySelector('input[aria-label="Experiment progress"]').value==='100');
    await page.getByText('6 m',{exact:true}).waitFor();
    await page.getByRole('button',{name:/Work and energy/}).click();await press('Release block');
    await page.waitForFunction(()=>document.querySelector('input[aria-label="Experiment progress"]').value==='100');
    await page.waitForFunction(()=>Array.from(document.querySelectorAll('.exam-metrics strong')).filter(el=>el.textContent==='60 J').length===2);
    await page.getByRole('button',{name:/Momentum and collisions/}).click();await press('Collide carts');
    await page.waitForFunction(()=>document.querySelector('input[aria-label="Experiment progress"]').value==='100');
    await page.getByText('v₁ = 0 m/s · v₂ = 4 m/s',{exact:true}).waitFor();
    await page.getByRole('button',{name:/Series and parallel circuits/}).click();await press('Parallel');
    await page.locator('.exam-metrics').getByText('4 A',{exact:true}).waitFor();
    await press('Open switch');await page.locator('.exam-metrics').getByText('0 A',{exact:true}).first().waitFor();
    await press('Close switch');await press('Series');await page.locator('.exam-metrics').getByText('12 Ω',{exact:true}).waitFor();
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Preview overflow');
    await page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));
    assert.deepEqual(row.errors,[]);assert.deepEqual(row.violations,[]);assert.deepEqual(row.unexpected,[]);row.status='passed';
   }catch(error){row.status='failed';row.error=String(error);throw error;}finally{await save();await context.close();}
  }}finally{await browser.close();}
 }
 console.log('ILP Exam Studio: '+rows.length+' engine/viewport learning journeys passed; no public publication.');
}finally{await rm(out,{recursive:true,force:true});}
