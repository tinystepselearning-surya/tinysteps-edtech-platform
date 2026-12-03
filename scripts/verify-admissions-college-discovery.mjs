import assert from 'node:assert/strict';
import {readFileSync,existsSync,statSync} from 'node:fs';
import {resolve,extname,sep} from 'node:path';
import {createServer} from 'node:http';
import {chromium} from 'playwright';
import {discoveryRoutes,origin,base,discoveryContact} from './admissions-college-discovery.mjs';
import {checkHtml,checkPublicContent,sitemapUrls} from './search-release.mjs';
import {regionalGuides,neighbourhoodTargets,localIntentSummary} from './admissions-regional-search-intents.mjs';
const root=resolve('release-evidence/admissions-hosting-release/site');
const manifest=JSON.parse(readFileSync(resolve(root,'../manifest.json'),'utf8'));
const read=path=>readFileSync(resolve(root,path.slice(1)+'index.html'),'utf8');
const urls=sitemapUrls(readFileSync(resolve(root,'sitemap.xml'),'utf8'),origin);
assert.equal(manifest.indexable,33);assert.equal(manifest.held,1);assert.deepEqual(manifest.regionalSearchRelease,localIntentSummary);
for(const g of regionalGuides){const route=discoveryRoutes.find(r=>r.path===g.path);assert.equal(route.questions.length,10);const html=read(g.path);for(const [q] of route.questions)assert.ok(html.includes(q.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll("'","&#39;")),q);}
for(const p of [...neighbourhoodTargets.map(c=>c.path),base+'campuses/'])for(const g of regionalGuides)assert.ok(read(p).includes('href="'+g.path+'"'),p+' regional backlink');
assert.deepEqual(manifest.discoveryRoutes,discoveryRoutes.map(({path,indexable,hold})=>({path,indexable,hold})));
const titles=new Set(),descriptions=new Set();
for(const r of manifest.routes.filter(r=>r.indexable)){
 const html=read(r.path), row=checkPublicContent(html,origin+r.path);
 if(discoveryRoutes.some(d=>d.path===r.path)){
  checkHtml(html,origin+r.path);assert.ok(urls.includes(origin+r.path));assert.ok(row.structuredData);
  assert.ok(!titles.has(row.title)&&!descriptions.has(row.description));
  assert.doesNotMatch(html,/<(?:form|input|iframe)\b|<script\b(?! type="application\/ld\+json")/i);
  assert.ok(manifest.routes.some(p=>p.indexable&&!discoveryRoutes.some(d=>d.path===p.path)&&read(p.path).includes('href="'+r.path+'"')),r.path+' orphan');
  for(const link of html.matchAll(/href="(\/sri-raama\/[^"#?]*)"/g)){assert.ok(existsSync(resolve(root,link[1].slice(1)+'index.html')),link[1]);}
 }
 titles.add(row.title);descriptions.add(row.description);
}
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.ttf':'font/ttf'};
const server=createServer((req,res)=>{try{let path=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));assert.ok(path===root||path.startsWith(root+sep));if(statSync(path).isDirectory())path=resolve(path,'index.html');res.writeHead(200,{'content-type':mime[extname(path)]??'application/octet-stream'});res.end(readFileSync(path));}catch{res.writeHead(404);res.end('Not found');}});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));const local='http://127.0.0.1:'+server.address().port;let browser;
try{
 browser=await chromium.launch();
 for(const width of [360,768,1440]){
  const context=await browser.newContext({viewport:{width,height:900},javaScriptEnabled:false,reducedMotion:'reduce'});
  await context.route('**/*',r=>new URL(r.request().url()).origin===local?r.continue():r.abort());
  const page=await context.newPage();
  for(const r of discoveryRoutes){
   assert.equal((await page.goto(local+r.path,{waitUntil:'load'})).status(),200,r.path);
   assert.ok(await page.locator('h1').isVisible());assert.equal(await page.locator('h1').count(),1);
   assert.ok(await page.getByRole('heading',{name:'Frequently asked questions'}).isVisible());
   if(regionalGuides.some(g=>g.path===r.path)){for(const [q] of r.questions)assert.ok(await page.getByRole('heading',{name:q,exact:true}).isVisible(),q);}
   const contact=discoveryContact(r);
   assert.equal(await page.getByRole('link',{name:'Call admissions',exact:true}).getAttribute('href'),contact.phone);
   assert.equal(await page.getByRole('link',{name:'Prepare email enquiry',exact:true}).getAttribute('href'),contact.email);
   const cta=page.locator('main a[href="'+base+'apply/"]').first();assert.ok(await cta.isVisible());
   await cta.focus();assert.ok(await cta.evaluate(e=>document.activeElement===e),r.path+' keyboard focus');
   await cta.press('Enter');await page.waitForURL(local+base+'apply/');assert.equal(await page.locator('h1').count(),1,r.path+' admission destination');
   await page.goto(local+r.path,{waitUntil:'load'});
   assert.ok(await page.locator('html').evaluate(e=>e.scrollWidth<=e.clientWidth+2),r.path+' '+width+' overflow');
  }
  await context.close();
 }
 console.log('PASS eight discovery routes, sitemap, inbound and outbound links, static content and 24 responsive browser checks.');
}finally{if(browser)await browser.close();await new Promise(ok=>server.close(ok));}
