// Test the actual unified student artifact under the exact candidate Hosting policy.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const dir=resolve(process.argv[2]??'release-evidence/academy-unified-public'),manifest=JSON.parse(readFileSync(join(dir,'manifest.json'),'utf8'));
const origin='http://127.0.0.1:5097';
assert.equal(manifest.mode,'UNIFIED_STUDENT_PUBLIC_CANDIDATE_NO_DEPLOYMENT');
assert.equal(manifest.deployAuthorized,false);assert.equal(manifest.routes,786);assert.equal(manifest.indexable,185);
const route=p=>p==='index.html'?'/':p.endsWith('/index.html')?'/'+p.slice(0,-10):'/'+p;
for(const f of manifest.files){
 const res=await fetch(origin+route(f.path),{redirect:'manual'});assert.equal(res.status,f.path==='404.html'?404:200,f.path);
 assert.equal(createHash('sha256').update(Buffer.from(await res.arrayBuffer())).digest('hex'),f.sha256,f.path);
 assert.match(res.headers.get('content-security-policy')??'',/connect-src 'none'/);
}
for(const p of ['/owner-review/','/review/academic/','/ap-eapcet/faculty/','/bitsat/','/unknown-academy-route/'])assert.equal((await fetch(origin+p,{redirect:'manual'})).status,404,p);
const {chromium,webkit}=await import(pathToFileURL(resolve(process.env.EDX_TOOL_DIR,'node_modules/playwright/index.mjs')).href);
const rows=[],journeys=[];mkdirSync(join(dir,'screenshots'),{recursive:true});
for(const [engine,type] of [['chromium',chromium],['webkit',webkit]]){
 const browser=await type.launch({headless:true});
 try{
  const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce',serviceWorkers:'block'});
  const page=await context.newPage(),faults=[],outside=[],styleViolations=[];
  await context.exposeBinding('reportAcademyStyleViolation',({page},detail)=>styleViolations.push({path:page.url(),...detail}));
  await context.addInitScript(()=>document.addEventListener('securitypolicyviolation',e=>{if(e.effectiveDirective.startsWith('style-src'))void window.reportAcademyStyleViolation({directive:e.effectiveDirective,blocked:e.blockedURI});}));
  page.on('pageerror',e=>faults.push(e.message));
  page.on('console',m=>{if(m.type()==='error'&&/hydrat|Minified React error|Content Security Policy|Refused to apply|Refused to load/i.test(m.text()))faults.push(page.url()+' '+m.text());});
  await context.route('**/*',r=>{if(new URL(r.request().url()).origin!==origin){outside.push(r.request().url());return r.abort();}return r.continue();});
  const overflow=async(label)=>{for(const [width,height] of [[320,568],[390,844],[768,1024],[1024,768],[1440,900],[1920,1080]]){await page.setViewportSize({width,height});await page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),engine+' '+label+' '+width+' overflow');rows.push({engine,label,width,height});}};
  await page.goto(origin+'/');await page.locator('#academy-programmes [data-availability="available"]').first().waitFor();
  assert.equal(await page.locator('#academy-programmes [data-availability="available"]').count(),6);
  await overflow('Academy homepage');
  for(const p of manifest.programmes){
   await page.goto(origin+'/');const tile=page.locator('#academy-programmes [data-programme="'+p.id+'"] a');
   assert.equal(await tile.getAttribute('href'),p.path);await tile.click();await page.waitForURL(origin+p.path);
   await page.getByRole('heading',{level:1}).first().waitFor();await page.waitForLoadState('networkidle');
   assert.doesNotMatch(await page.locator('body').innerText(),/Unable to load interactive features|Master data management|Inspect structural capacity|Faculty authoring · simulation|Not for public release|Not a public student release/);
   await overflow(p.name);await page.setViewportSize({width:390,height:844});await page.screenshot({path:join(dir,'screenshots',engine+'-'+p.id+'.png')});
   if(p.id==='jee-main'){await page.getByRole('heading',{name:'JEE Main learning and practice',exact:true}).waitFor();await page.getByRole('heading',{name:'Learn, apply and revise',exact:true}).waitFor();}
   if(p.id==='jee-advanced'){await page.getByRole('link',{name:/^Explore physics/}).click();await page.getByRole('heading',{level:1}).first().waitFor();assert.match(await page.locator('h1').innerText(),/Physics/i);}
   if(p.id==='neet'){await page.getByRole('heading',{name:'NEET Test Centre'}).waitFor();await page.locator('button[data-subject="physics"]').click();await page.getByRole('heading',{name:'Physics practice',exact:true}).waitFor();await page.locator('#shared-unit').waitFor();}
   if(p.id==='tg-eapcet'){await page.getByRole('button',{name:'Open Physics',exact:true}).click();await page.getByRole('heading',{name:'Understand every chapter'}).waitFor();assert.equal(await page.getByRole('combobox',{name:'Subject',exact:true}).inputValue(),'physics');await page.getByRole('navigation',{name:'Academy navigation'}).getByRole('button',{name:'Visual lab',exact:true}).click();await page.locator('.plot-legend-swatch').first().waitFor();assert.ok(await page.locator('.plot-legend-swatch rect').first().getAttribute('fill'));}
   if(p.id==='ap-eapcet'){await page.getByRole('link',{name:'Open free practice workspace'}).click();await page.getByRole('button',{name:/Question bank/}).click();await page.getByRole('button',{name:'Start practice',exact:true}).click();await page.locator('.options button').first().click();await page.locator('.feedback').waitFor();await page.getByRole('button',{name:/Mock examinations/}).click();await page.getByRole('button',{name:'Start practice mock'}).first().click();await page.locator('.options button').first().click();page.once('dialog',d=>d.accept());await page.getByRole('button',{name:'Submit examination'}).click();await page.getByRole('heading',{name:'My performance',exact:true}).waitFor();await page.locator('.distribution svg').waitFor({state:'visible'});await page.locator('.distribution svg rect').first().waitFor({state:'attached'});assert.ok(await page.locator('.distribution svg rect').evaluateAll(nodes=>nodes.every(e=>e.hasAttribute('width')&&Number.isFinite(Number(e.getAttribute('width')))&&Number(e.getAttribute('width'))>=0)));assert.equal(await page.locator('.distribution svg rect').count(),3);assert.equal(await page.locator('.distribution svg rect').evaluateAll(nodes=>nodes.reduce((n,e)=>n+Number(e.getAttribute('width')),0)),160);}
   if(p.id==='school-stem'){await page.getByRole('heading',{name:'School STEM foundations'}).waitFor();await page.getByRole('combobox',{name:'Class',exact:true}).selectOption('7');await page.getByRole('button',{name:'Practise',exact:true}).click();await page.getByRole('button',{name:'Learn concepts',exact:true}).click();await page.getByRole('heading',{name:'Concept learning',exact:true}).waitFor();const choice=page.locator('.stem-question-choice:visible').first();await choice.waitFor();assert.equal(await choice.evaluate(e=>getComputedStyle(e).display),'block');assert.equal(await choice.evaluate(e=>e.hasAttribute('style')),false);await choice.locator('input[type=radio]').check();}
   journeys.push({engine,id:p.id,path:p.path});
  }
  await page.goto(origin+'/tg-eapcet/test-centre/');await page.getByRole('heading',{name:'Free test centre',exact:true}).waitFor();await page.getByRole('spinbutton',{name:'Question count'}).fill('2');await page.getByRole('spinbutton',{name:'Time limit (minutes)'}).fill('5');await page.getByRole('button',{name:'Start test',exact:true}).click();await page.getByRole('radio').first().check();await page.getByRole('button',{name:'Submit test',exact:true}).click();await page.getByRole('button',{name:'Confirm submission',exact:true}).click();await page.getByRole('heading',{name:'Your practice results',exact:true}).waitFor();await page.locator('.track svg:visible').first().waitFor({state:'visible'});const scoreRects=page.locator('.track svg:visible rect');await scoreRects.first().waitFor({state:'attached'});assert.ok(await scoreRects.evaluateAll(nodes=>nodes.length>0&&nodes.every(e=>e.hasAttribute('width')&&Number.isFinite(Number(e.getAttribute('width')))&&Number(e.getAttribute('width'))>=0&&Number(e.getAttribute('width'))<=100)),engine+' invalid score geometry');
  await page.goto(origin+'/tg-eapcet/study-guides/');await page.getByRole('heading',{level:1}).waitFor();
  assert.deepEqual(styleViolations,[],engine+' stylesheet CSP violations');assert.deepEqual(faults,[],engine+' browser errors');assert.deepEqual(outside,[],engine+' unexpected network requests');await context.close();
 }finally{await browser.close();}
}
writeFileSync(join(dir,'hosting-verification.json'),JSON.stringify({mode:'ISOLATED_EMULATOR_ONLY',routes:manifest.routes,fileHashesVerified:manifest.files.length,rows,journeys,physicalDeviceVerified:false,deployAuthorized:false},null,2)+'\n');
console.log('Unified public Hosting candidate: '+manifest.files.length+' hashes, '+rows.length+' viewport checks and '+journeys.length+' programme journeys passed.');
