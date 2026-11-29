// Six entry-point browser acceptance, no screenshots or cloud access.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const manifest=JSON.parse(readFileSync(process.argv[2],'utf8')),out=process.argv[3];
assert.equal(manifest.mode,'OWNER_REVIEW_PREVIEW_ONLY');assert.equal(manifest.deployAuthorized,false);
const origin='http://127.0.0.1:5096';
const digest=b=>createHash('sha256').update(b).digest('hex');
const route=p=>p==='index.html'?'/':p.endsWith('/index.html')?'/'+p.slice(0,-10):'/'+p;
for(const f of manifest.files){
 const r=await fetch(origin+route(f.path),{redirect:'manual'});
 assert.equal(r.status,f.path==='404.html'?404:200,f.path);assert.match(r.headers.get('x-robots-tag')??'',/noindex/i);
 assert.equal(digest(Buffer.from(await r.arrayBuffer())),f.sha256,f.path);
}
for(const p of ['/review/academic/','/ap-eapcet/faculty/','/sitemap.xml','/unrecognised-owner-route/'])assert.equal((await fetch(origin+p,{redirect:'manual'})).status,404,p);
const {chromium}=await import(pathToFileURL(resolve(process.env.EDX_TOOL_DIR,'node_modules/playwright/index.mjs')).href);
const browser=await chromium.launch({headless:true}),journeys=[];
try{
 for(const width of [390,1440]){
  const context=await browser.newContext({viewport:{width,height:844},serviceWorkers:'block'}),page=await context.newPage(),errors=[],external=[];
  page.on('pageerror',e=>errors.push(e.message));
  await context.route('**/*',r=>{if(new URL(r.request().url()).origin!==origin){external.push(r.request().url());return r.abort();}return r.continue();});
  for(const p of manifest.programmes){
   await page.goto(origin+'/owner-review/');
   await page.getByRole('link',{name:p.name,exact:true}).click();
   await page.waitForURL(origin+p.path);
   await page.getByRole('heading',{level:1}).first().waitFor();
   await page.waitForLoadState('networkidle');
   assert.ok((await page.locator('body').innerText()).length>200,p.name+' body');
   assert.doesNotMatch(await page.locator('body').innerText(),/Unable to load interactive features|Master data management|Inspect expanded academic review|Faculty authoring · simulation|Inspect structural capacity/);
   assert.match(await page.locator('meta[name="robots"]').first().getAttribute('content'),/noindex/);
   assert.equal(await page.locator('link[rel="canonical"]').count(),0,p.name+' runtime canonical');assert.equal(await page.locator('script[type="application/ld+json"]').count(),0,p.name+' runtime structured data');
   if(p.name==='JEE Advanced'){await page.getByRole('link',{name:/^Explore physics/}).click();await page.getByRole('heading',{level:1}).first().waitFor();assert.match(await page.locator('h1').innerText(),/Physics/i);}
   if(p.name==='NEET UG')await page.getByRole('heading',{name:'NEET Test Centre'}).waitFor();
   if(p.name==='School STEM')await page.getByRole('heading',{name:'School STEM foundations'}).waitFor();
   journeys.push({width,programme:p.name,path:p.path});
  }
  await page.goto(origin+'/tg-eapcet/test-centre/');await page.getByRole('heading',{level:1}).first().waitFor();await page.waitForLoadState('networkidle');
  journeys.push({width,programme:'TG EAPCET test centre',path:'/tg-eapcet/test-centre/'});
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);await context.close();
 }
}finally{await browser.close();}
writeFileSync(out,JSON.stringify({mode:'OWNER_REVIEW_DEMO_HOSTING_ONLY',files:manifest.files.length,journeys,deployAuthorized:false},null,2)+'\n');
console.log('Owner preview: '+manifest.files.length+' file hashes verified; '+journeys.length+' mobile/desktop entry journeys passed.');
