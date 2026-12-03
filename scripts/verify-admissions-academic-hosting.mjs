// AR12 R02 output browser and raw HTTP acceptance: loopback only, no cloud.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync,statSync,writeFileSync} from 'node:fs';
import {resolve,extname,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';
import {datasetPath as oldDataset,insightCards,primary as oldPrimary} from './admissions-academic-publication.mjs';
import {migrateUrl,legacyPath} from './admissions-sri-raama-public-migration.mjs';
const datasetPath=migrateUrl(oldDataset),primary=migrateUrl(oldPrimary);
const root=resolve('release-evidence/admissions-hosting-release/site');
const manifest=JSON.parse(readFileSync(resolve(root,'../manifest.json'),'utf8'));
assert.equal(manifest.deployAuthorized,false);assert.equal(manifest.productionAuthorized,false);
assert.equal(manifest.academicPublication.mode,'AGGREGATE_ONLY');assert.equal(manifest.academicPublication.namedRecords,0);assert.equal(manifest.indexable,33);assert.equal(manifest.held,1);
// R06: verify final production-path links and the selected result presentation.
const commercialHtml=p=>readFileSync(resolve(root,p.slice(1)+'index.html'),'utf8');
const institutionalHome=commercialHtml('/sri-raama/');
assert.equal((institutionalHome.match(/id="achievements"/g)||[]).length,1);
assert.doesNotMatch(institutionalHome,/<div class="sr-results-band">|class="sr-brochure-link"/);
const faqPairs=new Set();
const sitemap=readFileSync(resolve(root,'sitemap.xml'),'utf8');
for(const slug of ['mpc','bipc','jee','neet','eapcet','mec','cec']){
 const path='/sri-raama/programmes/'+slug+'/',url='https://admissions.tinystepslearning.com'+path,html=commercialHtml(path);
 assert.ok(sitemap.includes('<loc>'+url+'</loc>'),path+' sitemap membership');
 assert.ok(html.includes('<link rel="canonical" href="'+url+'">'),path+' canonical');
 assert.match(html,/<meta name="robots" content="index,follow">/,path+' indexing policy');
 const faq=html.match(/<div class="sr-question-list">([\s\S]*?)<\/div>/)?.[1];assert.ok(faq,slug+' missing programme FAQ');
 const pairs=[...faq.matchAll(/<details><summary>([^<]+)<\/summary><p>([^<]+)<\/p><\/details>/g)];
 for(const [,question,answer] of pairs){const key=question.trim()+'\n'+answer.trim();assert.ok(!faqPairs.has(key),path+' duplicated FAQ');faqPairs.add(key);}
 const answers=pairs.map(m=>m[2]);assert.equal(answers.length,3,slug);assert.equal(new Set(answers).size,3,slug);assert.ok(answers.every(a=>a.length>80),slug);assert.doesNotMatch(faq,/Discuss this with admissions for the intended academic year and selected campus/);
}
assert.equal(faqPairs.size,21,'Distinct crawlable programme FAQs');
assert.match(institutionalHome,/<a href="\/sri-raama\/programmes\/eapcet\/" aria-label="Explore EAPCET \(TG &amp; AP\) preparation">/);
const academyPaths={
 '/sri-raama/digital-learning/':['/','/jee/','/jee-advanced/','/neet/','/neet/#lab','/tg-eapcet/','/ap-eapcet/','/classes-6-10/'],
 '/sri-raama/programmes/jee/':['/jee/','/jee-advanced/'],
 '/sri-raama/programmes/neet/':['/neet/','/neet/#lab'],
 '/sri-raama/programmes/eapcet/':['/tg-eapcet/','/ap-eapcet/']
};
for(const [path,links] of Object.entries(academyPaths)){
 const html=commercialHtml(path),block=html.match(/<section class="content-section" id="tiny-steps-academy">[\s\S]*?<\/section>/)?.[0];
 assert.ok(block,path+' Academy section');
 for(const href of links)assert.ok(block.includes('href="https://academy.tinystepslearning.com'+href+'"'),path+' '+href);
}
for(const path of ['/sri-raama/','/sri-raama/achievements/','/sri-raama/programmes/eapcet/']){
 const html=commercialHtml(path);
 assert.doesNotMatch(html,/<(?:a|img)\b[^>]*(?:sri-raama-eapcet-state-rank-174|sri-raama-ipe-2025-achievers|sri-raama-eapcet-extended-gallery)\.webp/i,path+' unresolved achievement panels');
}
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.js':'text/javascript; charset=utf-8','.ttf':'font/ttf','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.xml':'application/xml','.txt':'text/plain; charset=utf-8'};
const server=createServer((req,res)=>{try{const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);let file=resolve(root,'.'+path);assert.ok(file===root||file.startsWith(root+sep));if(statSync(file).isDirectory())file=resolve(file,'index.html');const data=readFileSync(file);res.writeHead(200,{'content-type':mime[extname(file)]??'application/octet-stream','x-content-type-options':'nosniff'});res.end(data);}catch{res.writeHead(404);res.end('Not found');}});
await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok);});
const origin='http://127.0.0.1:'+server.address().port,rows=[];let browser;
try{
 for(const path of [oldDataset,datasetPath]){const res=await fetch(origin+path,{redirect:'manual'});assert.equal(res.status,404,path);}
 assert.equal(manifest.academicPublication.publicDataset,null);
 assert.ok(!manifest.files.some(f=>f.path.endsWith('academic-results.v1.json')));
 for(const f of manifest.files){const bytes=readFileSync(resolve(root,f.path));assert.equal(createHash('sha256').update(bytes).digest('hex'),f.sha256);}
 for(const route of manifest.routes.filter(r=>!r.indexable)){const h=await(await fetch(origin+route.path)).text();assert.match(h,/noindex,nofollow/);assert.doesNotMatch(h,/id="academic-(?:insights|data-access)"/);}
 browser=await chromium.launch({headless:true});
 for(const width of [360,768,1440]){
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',javaScriptEnabled:false,serviceWorkers:'block'});
  await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  const page=await context.newPage();
  for(const path of manifest.academicPublication.changedRoutes){
   const response=await page.goto(origin+path,{waitUntil:'load'});assert.equal(response.status(),200,path);assert.equal(await page.locator('h1').count(),1,path);
   if(path==='/sri-raama/'){assert.equal(await page.locator('#achievements #academic-insights').count(),1);assert.equal(await page.locator('#achievements #visual-achievements').count(),1);}
   if(path==='/sri-raama/')await page.locator('.sr-achievement-extra > summary').click();
   const block=page.locator(path===primary?'#academic-data-access':'#academic-insights');assert.equal(await block.count(),1,path);assert.ok(await block.isVisible(),path);
   assert.ok(await block.getByRole('heading',{level:2}).isVisible(),path);
   const sizes=await block.evaluate(el=>({width:el.clientWidth,scroll:el.scrollWidth,viewport:document.documentElement.clientWidth,documentScroll:document.documentElement.scrollWidth}));
   assert.ok(sizes.scroll<=sizes.width+2,path+' academic overflow');assert.ok(sizes.documentScroll<=sizes.viewport+2,path+' viewport overflow');
   if(path===primary){assert.equal(await page.locator('a[href="'+datasetPath+'"]').count(),0);assert.ok(await block.locator('summary').isVisible());const graph=JSON.parse(await page.locator('script[type="application/ld+json"]').textContent())['@graph'];assert.equal(graph.filter(x=>x['@type']==='Dataset').length,0);assert.ok(!(await page.content()).includes('academic-results.v1.json'));}
   else{assert.equal(await block.locator('article').count(),insightCards(legacyPath(path)).length);assert.equal(await block.getByRole('link',{name:'Explore all our achievements'}).getAttribute('href'),primary);}
   rows.push({path,width,staticContentVisible:true});
  }
  await context.close();
 }
 assert.equal(rows.length,24);
 writeFileSync(resolve(root,'../academic-browser-acceptance.json'),JSON.stringify({mode:'LOOPBACK_NO_DEPLOYMENT',sourceHead:manifest.sourceHead,rows,datasetHttp404:true,manifestHashesVerified:true,liveFirebaseVerified:false},null,2)+'\n');
 console.log('AR12: 24 static browser checks; retired dataset HTTP 404 and exact manifest hashes.');
}finally{if(browser)await browser.close();await new Promise(ok=>server.close(ok));}
