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
  const page=await context.newPage(),faults=[],outside=[];
  page.on('pageerror',e=>faults.push(e.message));
  page.on('console',m=>{if(m.type()==='error'&&/hydrat|Minified React error|Content Security Policy|Refused to apply|Refused to load/i.test(m.text()))faults.push(m.text());});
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
   if(p.id==='tg-eapcet'){await page.getByRole('button',{name:'Open Physics',exact:true}).click();await page.getByRole('heading',{name:'Understand every chapter'}).waitFor();assert.equal(await page.getByRole('combobox',{name:'Subject',exact:true}).inputValue(),'physics');}
   if(p.id==='ap-eapcet'){await page.getByRole('link',{name:'Open free practice workspace'}).click();await page.getByRole('button',{name:/Question bank/}).click();await page.getByRole('button',{name:'Start practice',exact:true}).click();await page.locator('.options button').first().click();await page.locator('.feedback').waitFor();}
   if(p.id==='school-stem'){await page.getByRole('heading',{name:'School STEM foundations'}).waitFor();await page.getByRole('combobox',{name:'Class',exact:true}).selectOption('7');await page.getByRole('button',{name:'Practise',exact:true}).click();await page.getByRole('button',{name:'Learn concepts',exact:true}).click();await page.getByRole('heading',{name:'Concept learning',exact:true}).waitFor();}
   journeys.push({engine,id:p.id,path:p.path});
  }
  await page.goto(origin+'/tg-eapcet/test-centre/');await page.getByRole('heading',{name:'Free test centre',exact:true}).waitFor();
  await page.goto(origin+'/tg-eapcet/study-guides/');await page.getByRole('heading',{level:1}).waitFor();
  assert.deepEqual(faults,[],engine+' browser errors');assert.deepEqual(outside,[],engine+' unexpected network requests');await context.close();
 }finally{await browser.close();}
}
writeFileSync(join(dir,'hosting-verification.json'),JSON.stringify({mode:'ISOLATED_EMULATOR_ONLY',routes:manifest.routes,fileHashesVerified:manifest.files.length,rows,journeys,physicalDeviceVerified:false,deployAuthorized:false},null,2)+'\n');
console.log('Unified public Hosting candidate: '+manifest.files.length+' hashes, '+rows.length+' viewport checks and '+journeys.length+' programme journeys passed.');
