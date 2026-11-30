import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {chromium} from 'playwright';
const dir=resolve('release-evidence/admissions-hosting-release'),json=p=>JSON.parse(readFileSync(p,'utf8')),manifest=json(resolve(dir,'manifest.json')),config=json('firebase.admissions-multibrand-public.json');
if(process.argv[2]==='prepare'){
 const {site,rewrites,...hosting}=config.hosting;
 writeFileSync(resolve(dir,'firebase.migration-emulator.json'),JSON.stringify({hosting:{...hosting,public:'site'},emulators:{hosting:{host:'127.0.0.1',port:5198},ui:{enabled:false}}},null,2)+'\n');
}else{
 assert.equal(process.argv[2],'verify');const origin='http://127.0.0.1:5198',publicOrigin='https://admissions.tinystepslearning.com';
 const fetchLocal=p=>fetch(origin+p,{redirect:'manual'});
 for(const {from,to,indexable} of manifest.urlMigration.oldRoutes){
  for(const alias of [from,from.replace(/\/$/,'')]){const old=await fetchLocal(alias);assert.equal(old.status,301,alias);assert.equal(new URL(old.headers.get('location'),origin).pathname,to,alias);}
  const fresh=await fetchLocal(to);assert.equal(fresh.status,200,to);const html=await fresh.text();assert.ok(!html.includes('/sri-rama/'),to);
  if(indexable){assert.ok(html.includes('rel="canonical" href="'+publicOrigin+to+'"'),to);assert.doesNotMatch(html,/name="robots" content="noindex/);}
  else{assert.match(html,/name="robots" content="noindex/);assert.doesNotMatch(html,/rel="canonical"/);}
  assert.match(fresh.headers.get('content-security-policy')??'',/default-src 'none'/,to);
 }
 for(const from of ['/sri-rama','/sri-rama/programmes/tg-eapcet','/sri-raama/programmes/tg-eapcet/','/sri-raama/programmes/ap-eapcet/']){const old=await fetchLocal(from);assert.equal(old.status,301,from);assert.equal(new URL(old.headers.get('location'),origin).pathname,from==='/sri-rama'?'/sri-raama/':'/sri-raama/programmes/eapcet/');}
 const xml=await(await fetchLocal('/sitemap.xml')).text();assert.equal((xml.match(/<loc>/g)||[]).length,23);assert.doesNotMatch(xml,/\/sri-rama\/|\/sri-raama\/programmes\/tg-eapcet\//);
 const dataset=await fetchLocal('/sri-rama/achievements/academic-results.v1.json');assert.equal(dataset.status,301);assert.equal(new URL(dataset.headers.get('location'),origin).pathname,'/sri-raama/achievements/academic-results.v1.json');
 const browser=await chromium.launch();try{for(const width of [360,1440]){const ctx=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});await ctx.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());const page=await ctx.newPage();await page.goto(origin+'/',{waitUntil:'networkidle'});assert.ok(await page.locator('a[href="/sri-raama/"]').count());assert.equal(await page.locator('a[href^="/sri-rama/"]').count(),0);
 for(const {to} of manifest.urlMigration.oldRoutes){await page.goto(origin+to,{waitUntil:'load'});assert.equal(await page.locator('a[href^="/sri-rama/"]').count(),0,to);if(!to.endsWith('/brochures/'))assert.equal(await page.locator('a[href*="sriraama.in"][href$=".pdf"]').count(),0,to);if(to.includes('/programmes/eapcet/')){assert.match(await page.locator('h1').innerText(),/EAPCET.*TG.*AP/);assert.equal(await page.locator('#eapcet-achievements img').count(),2);for(const im of await page.locator('#eapcet-achievements img').all()){const src=await im.getAttribute('src');assert.ok(src?.startsWith('/images/sri-raama/'),src);const asset=manifest.files.find(f=>f.path===src.slice(1));assert.ok(asset,src);const response=await fetchLocal(src);assert.equal(response.status,200,src);assert.match(response.headers.get('content-type')??'',/^image\/webp\b/i,src);assert.equal(createHash('sha256').update(Buffer.from(await response.arrayBuffer())).digest('hex'),asset.sha256,src);await im.scrollIntoViewIfNeeded();await page.waitForFunction(src=>{const img=Array.from(document.querySelectorAll('#eapcet-achievements img')).find(e=>e.getAttribute('src')===src);return img?.complete&&img.naturalWidth>0;},src,{timeout:15000});await im.evaluate(e=>e.decode());assert.ok(await im.evaluate(e=>e.naturalWidth>0&&Math.abs(e.naturalWidth/e.naturalHeight-16/9)<.01),src);}assert.ok(await page.locator('html').evaluate(e=>e.scrollWidth<=e.clientWidth+2));}}
 await ctx.close();}}finally{await browser.close();}
 const owner=await fetchLocal('/surya/');assert.equal(owner.status,200);assert.match(owner.headers.get('x-robots-tag')??'',/noindex/);assert.equal(owner.headers.get('cache-control'),'no-store');console.log('PASS 25 legacy routes, combined EAPCET aliases, dataset redirect, sitemap, CSP, hydrated root, commercial PDF removal and responsive browser checks. No deployment.');
}
