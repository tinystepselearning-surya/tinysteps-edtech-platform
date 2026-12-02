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
   const context=await browser.newContext({viewport:{width,height:900},hasTouch:width===390,reducedMotion:width===390?'reduce':'no-preference',serviceWorkers:'block',bypassCSP:false});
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
    const feedback=page.locator('aside[aria-label="Challenge feedback"]');
    const press=async name=>{const b=button(name);await b.focus();await b.press('Enter');};
    const canvas=page.locator('canvas');
    await page.waitForFunction(()=>document.querySelector('canvas').width>300);
    const cell=async(x,y)=>{await canvas.scrollIntoViewIfNeeded();const b=await canvas.boundingBox();const s=Math.min(b.width/10,b.height/7);return {x:b.x+(b.width-10*s)/2+x*s,y:b.y+(b.height-7*s)/2+y*s};};
    const tapCell=async(x,y)=>{const p=await cell(x,y);if(width===390)await page.touchscreen.tap(p.x,p.y);else await page.mouse.click(p.x,p.y);};
    await press('Need a hint?');await feedback.getByText('A beam covers two spaces. How many beams cover six spaces?',{exact:true}).waitFor();
    await press('Next hint');await feedback.getByText('Look at the purple outlines on the board.',{exact:true}).waitFor();
    // Default auto-drive: place first beam without pressing Drive; stop at next gap.
    await tapCell(2.5,3.5);
    await page.waitForFunction(()=>{const c=document.querySelector('canvas');return c.dataset.crossing==='blocked'&&Number(c.dataset.roverX)>2;});
    const first=Number(await canvas.getAttribute('data-rover-x'));assert.ok(first<4);
    const coach=page.locator('.ilp-rover-chat');
    await coach.getByText('Can you place a piece in the highlighted gap? I can drive farther when it is covered.',{exact:true}).waitFor({timeout:10000});
    await button('Small square').click();await button('Help me build').click();
    assert.equal(await button('Beam').getAttribute('aria-pressed'),'true');
    await tapCell(4.5,3.5);
    await page.waitForFunction(previous=>{const c=document.querySelector('canvas');return c.dataset.crossing==='blocked'&&Number(c.dataset.roverX)>previous;},first);
    const second=Number(await canvas.getAttribute('data-rover-x'));assert.ok(second<6);
    await tapCell(6.5,3.5);
    await page.waitForFunction(()=>document.querySelector('canvas').dataset.crossing==='complete');
    assert.equal(Number(await canvas.getAttribute('data-rover-x')),9.5);
    assert.equal(await feedback.locator('.ilp-checklist .ilp-met').count(),3);
    await feedback.getByText('You connected the banks! Three beams cover six spaces.',{exact:true}).waitFor();
    await button('Small square').click();await tapCell(8.5,3.5);
    await page.waitForFunction(()=>{const c=document.querySelector('canvas');return c.dataset.crossing==='blocked'&&c.dataset.driveReason==='obstacle';});
    assert.ok(Number(await canvas.getAttribute('data-rover-x'))<8);
    await press('Remove');await page.waitForFunction(()=>document.querySelector('canvas').dataset.crossing==='complete');
    assert.equal(Number(await canvas.getAttribute('data-rover-x')),9.5);
    // Manual toggle: board changes do not start the rover until the learner asks.
    await page.getByLabel('Auto drive',{exact:true}).uncheck();
    await press('Reset');await button('Beam').click();await tapCell(2.5,3.5);
    await page.waitForFunction(()=>document.querySelector('canvas').dataset.crossing==='ready');
    assert.equal(Number(await canvas.getAttribute('data-rover-x')),.5);
    await press('Continue drive');await page.waitForFunction(()=>document.querySelector('canvas').dataset.crossing==='blocked');
    await page.getByLabel('Auto hints',{exact:true}).uncheck();
    await page.waitForTimeout(2700);
    assert.equal(await coach.getByText('Can you place a piece in the highlighted gap? I can drive farther when it is covered.',{exact:true}).count(),0);
    await page.getByLabel('Auto hints',{exact:true}).check();
    await page.getByLabel('Auto drive',{exact:true}).check();
    await press('Reset');await button('Beam').click();
    if(width!==390){const piece=button('Beam');const box=await piece.boundingBox();const dest=await cell(2.5,3.5);await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.mouse.move(dest.x,dest.y,{steps:8});await page.mouse.up();await page.getByText('1 piece',{exact:true}).waitFor();}
    await button('Next mission').click();await page.getByRole('button',{name:/Free building/}).getAttribute('aria-pressed').then(v=>assert.equal(v,'true'));await button('Next mission').click();
    await page.getByText('Keyboard and accessible board controls',{exact:true}).click();
    const place=async(x,y,shape='square')=>{
     await page.getByLabel('Shape',{exact:true}).selectOption(shape);
     await page.getByLabel('Column',{exact:true}).selectOption(String(x));
     await page.getByLabel('Row',{exact:true}).selectOption(String(y));
     if(width===390)await button('Place block').tap();else await press('Place block');
    };
    await press('Check my build');await feedback.getByText('Use exactly three small square blocks.',{exact:true}).waitFor();
    await press('Need a hint?');await feedback.getByText('Choose square blocks, not beams or plates.',{exact:true}).waitFor();
    await place(0,0);await place(1,0);await place(3,0);
    await press('Check my build');await feedback.getByText('Move the squares into the same row with no gaps.',{exact:true}).waitFor();
    await press('Move left');
    await feedback.getByText('You made a row of three touching squares with no gaps.',{exact:true}).waitFor();
    await press('Undo');assert.equal(await feedback.getByText('You made a row of three touching squares with no gaps.',{exact:true}).count(),0);
    await press('Redo');await feedback.getByText('You made a row of three touching squares with no gaps.',{exact:true}).waitFor();
    await place(0,0);await page.getByText('That space is occupied. Try another place.',{exact:true}).waitFor();
    await page.getByRole('heading',{name:'Blocks on the board (3)',exact:true}).waitFor();
    await place(5,5,'beam');await page.locator('.ilp-shape-coach').getByText('Shape found!',{exact:true}).waitFor();
    assert.equal(await feedback.getByText('Mission complete!',{exact:true}).count(),0);
    await press('Remove');await feedback.getByText('You made a row of three touching squares with no gaps.',{exact:true}).waitFor();
    await page.getByRole('button',{name:/Build a bigger square/}).click();
    await press('Reset');await place(2,2,'beam');await place(2,3);await place(3,3);
    await feedback.getByText('Your three pieces fill a square with two cells on each side.',{exact:true}).waitFor();
    await place(6,5,'plate');await page.locator('.ilp-shape-coach').getByText('Shape found!',{exact:true}).waitFor();
    await press('Remove');await feedback.getByText('Your three pieces fill a square with two cells on each side.',{exact:true}).waitFor();
    await page.getByRole('button',{name:/Free building/}).click();
    await press('Reflect on my build');await feedback.getByText('Explore your design. Explain what you made and what you could change.',{exact:true}).waitFor();
    await page.goto(origin+prefix+'?lab=exam');
    await page.getByRole('heading',{name:'Exam Concept Laboratories'}).waitFor();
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
    assert.equal(await page.locator('.exam-metrics').getByText('60 J',{exact:true}).count(),2);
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
 console.log('ILP Block Builder: '+rows.length+' engine/viewport learning journeys passed; no public publication.');
}finally{await rm(out,{recursive:true,force:true});}
