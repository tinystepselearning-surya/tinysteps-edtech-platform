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
const origin='http://127.0.0.1:5097',prefix='/__ilp_block_builder__/';
const response=await fetch(origin+'/');assert.equal(response.status,200);
const policy=response.headers.get('content-security-policy');assert.ok(policy&&policy.includes("connect-src 'none'"));
const {chromium,webkit}=await import(pathToFileURL(resolve(process.env.EDX_TOOL_DIR,'node_modules/playwright/index.mjs')).href);
const out=await mkdtemp(join(tmpdir(),'ilp-builder-')),rows=[];
const save=()=>writeFile(join(dir,'ilp-block-builder.json'),JSON.stringify({sourceHead:head,mode:'ISOLATED_PREVIEW_NOT_PUBLIC_ARTIFACT',rows,deployAuthorized:false,liveVerified:false},null,2)+'\n');
try{
 await build({configFile:false,root:resolve('apps/ilp-preview'),base:prefix,build:{outDir:out,emptyOutDir:true},logLevel:'warn'});
 for(const [engine,type] of [['chromium',chromium],['webkit',webkit]]){
  const browser=await type.launch({headless:true});
  try{for(const width of [1440,390]){
   const context=await browser.newContext({viewport:{width,height:900},hasTouch:width===390,reducedMotion:'reduce',serviceWorkers:'block',bypassCSP:false});
   const row={engine,width,status:'started',errors:[],violations:[],unexpected:[]};rows.push(row);await save();
   try{
    await context.exposeBinding('reportBuilderCsp',(_source,event)=>row.violations.push(event));
    await context.addInitScript(()=>document.addEventListener('securitypolicyviolation',e=>{void window.reportBuilderCsp(e.effectiveDirective);}));
    await context.route('**/*',async route=>{
     const url=new URL(route.request().url()),path=url.pathname.slice(prefix.length)||'index.html';
     if(url.origin!==origin||!url.pathname.startsWith(prefix)||!/^(?:index\.html|assets\/[A-Za-z0-9_.-]+)$/.test(path)){row.unexpected.push(url.pathname);return route.abort();}
     return route.fulfill({status:200,contentType:{'.html':'text/html','.js':'text/javascript','.css':'text/css'}[extname(path)],headers:{'Content-Security-Policy':policy},body:await readFile(join(out,path))});
    });
    const page=await context.newPage();page.on('pageerror',e=>row.errors.push(e.message));await page.goto(origin+prefix);
    await page.getByRole('heading',{name:'Block Builder',exact:true}).waitFor();
    assert.match(await page.locator('meta[name="robots"]').getAttribute('content'),/noindex/);
    const button=name=>page.getByRole('button',{name,exact:true});
    const feedback=page.getByRole('region',{name:'Challenge feedback'});
    const press=async name=>{const b=button(name);await b.focus();await b.press('Enter');};
    const place=async(x,y,shape='square')=>{
     await page.getByLabel('Shape',{exact:true}).selectOption(shape);
     await page.getByLabel('Column',{exact:true}).selectOption(String(x));
     await page.getByLabel('Row',{exact:true}).selectOption(String(y));
     if(width===390)await button('Place block').tap();else await press('Place block');
    };
    await page.getByLabel('Choose activity').selectOption('three-square-row');
    await press('Check my build');await feedback.getByText('Use exactly three small square blocks.',{exact:true}).waitFor();
    await press('Show a hint');await feedback.getByText('Choose square blocks, not beams or plates.',{exact:true}).waitFor();
    await place(0,0);await place(1,0);await place(3,0);
    await press('Check my build');await feedback.getByText('Move the squares into the same row with no gaps.',{exact:true}).waitFor();
    await press('Move left');await press('Check my build');
    await feedback.getByText('You made a row of three touching squares with no gaps.',{exact:true}).waitFor();
    await press('Undo');assert.equal(await feedback.getByText('You made a row of three touching squares with no gaps.',{exact:true}).count(),0);
    await press('Redo');await press('Check my build');await feedback.getByText('You made a row of three touching squares with no gaps.',{exact:true}).waitFor();
    await place(0,0);await page.getByText('That space is occupied. Try another place.',{exact:true}).waitFor();
    await page.getByRole('heading',{name:'Blocks on the board (3)',exact:true}).waitFor();
    await page.getByLabel('Choose activity').selectOption('build-a-big-square');
    await press('Reset board');await place(2,2,'beam');await place(2,3);await place(3,3);
    await press('Check my build');await feedback.getByText('Your three pieces fill a square with two cells on each side.',{exact:true}).waitFor();
    await page.getByLabel('Choose activity').selectOption('block-builder-free');
    await press('Reflect on my build');await feedback.getByText('Explore your design. Explain what you made and what you could change.',{exact:true}).waitFor();
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Preview overflow');
    await page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));
    assert.deepEqual(row.errors,[]);assert.deepEqual(row.violations,[]);assert.deepEqual(row.unexpected,[]);row.status='passed';
   }catch(error){row.status='failed';row.error=String(error);throw error;}finally{await save();await context.close();}
  }}finally{await browser.close();}
 }
 console.log('ILP Block Builder: '+rows.length+' engine/viewport learning journeys passed; no public publication.');
}finally{await rm(out,{recursive:true,force:true});}
