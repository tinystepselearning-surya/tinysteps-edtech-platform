// Actual release-template rehearsal, using fictional approvals and the built Admissions shell.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {chromium} from 'playwright';
import {drafts} from './admissions-dal01-preview.mjs';
import {evidenceByArticle} from './admissions-dal02-evidence.mjs';
import {createEditorialRecord,transition} from './admissions-dal05-workflow.mjs';
import {planEditorialCandidate,hub,assertEditorialHold} from './admissions-dal06-release.mjs';
import {approveTranslation,sampleTranslation} from './admissions-dal10-regional.mjs';
import {editorialCss,integrateEditorialNav} from './admissions-dal-r03-design.mjs';
import {auditEditorialSearch} from './admissions-dal-r05-search.mjs';
import {sitemapUrls} from './search-release.mjs';
const out=resolve('release-evidence/admissions-dal-r03'),site=resolve('release-evidence/admissions-hosting-release/site');
mkdirSync(join(out,'screenshots'),{recursive:true});
const manifest=JSON.parse(readFileSync(resolve(site,'../manifest.json'),'utf8')),sitemap=readFileSync(resolve(site,'sitemap.xml'),'utf8');
assertEditorialHold(site,{routes:manifest.routes,sitemap});
const asOf='2026-12-02',author={id:'fixture-author',name:'Synthetic academic author',designation:'Synthetic designation',bio:'Fictional profile for browser acceptance only.',slug:'fixture-author',approved:true,approvedAt:asOf};
const admin={id:'fixture-admin',role:'platform-admin'},founder={id:author.id,role:'founder'};
const records=drafts.map(d=>{let r=createEditorialRecord(d,evidenceByArticle[d.slug]);const go=(action,actor,extra={})=>r=transition(r,{action,...extra},actor,{expectedVersion:r.version,asOf});go('assign-author',admin,{author});go('submit',admin,{note:'Synthetic review',confirmEvidence:true});go('approve',founder,{confirmAttribution:true});go('prepare-release',admin);return r;});
const te=approveTranslation(records[0],sampleTranslation,{asOf,admin,founder,confirmMeaning:true,confirmAttribution:true});
const plan=planEditorialCandidate(records,{asOf,translations:[{path:hub+drafts[0].topic+'/'+drafts[0].slug+'/',candidate:te}]});
const paths=plan.routes.map(r=>r.path),publicPaths=new Set(manifest.routes.map(r=>r.path));
assert.equal(paths.length,29);assert.equal(plan.measurementCatalogue.length,21);
const root=readFileSync(join(site,'sri-raama/index.html'),'utf8'),integrated=integrateEditorialNav(root,paths);
assert.ok(integrated.includes('href="'+hub+'"'));assert.equal(integrateEditorialNav(root,[]),root);
assert.equal(root,readFileSync(join(site,'sri-raama/index.html'),'utf8'));
const baseline=Object.fromEntries(sitemapUrls(sitemap,'https://admissions.tinystepslearning.com').map(u=>[u,readFileSync(join(site,new URL(u).pathname.slice(1)+'index.html'),'utf8')]));
baseline['https://admissions.tinystepslearning.com/sri-raama/']=integrated;
const search=auditEditorialSearch(plan,{baseHtml:baseline,baseSitemap:sitemap,baseFiles:manifest.files.map(f=>f.path),robots:readFileSync(join(site,'robots.txt'),'utf8'),asOf});
writeFileSync(join(out,'search-acceptance.json'),JSON.stringify(search,null,2)+'\n');
const html=new Map(plan.files.map(f=>['/'+f.path.replace(/index\.html$/,''),f.html.replace('content="index,follow"','content="noindex,nofollow,noarchive"')]));
// The real institutional page remains unmodified; only its copied nav is inspected here.
const assets=new Map([['/assets/site.css',readFileSync(join(site,'assets/site.css'))],['/assets/dal-editorial.css',Buffer.from(editorialCss)],['/assets/sri-raama-logo.jpg',readFileSync(join(site,'assets/sri-raama-logo.jpg'))]]);
const headers={'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow, noarchive','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; style-src 'self'; img-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"};
const server=createServer((req,res)=>{if(req.method!=='GET'||(!html.has(req.url)&&!assets.has(req.url))){res.writeHead(404,headers);res.end();return;}res.writeHead(200,{...headers,'Content-Type':html.has(req.url)?'text/html; charset=utf-8':req.url.endsWith('.jpg')?'image/jpeg':'text/css; charset=utf-8'});res.end(html.get(req.url)||assets.get(req.url));});
const report={mode:'LOCAL_SYNTHETIC_RELEASE_REHEARSAL',deployAuthorized:false,routeCount:paths.length,viewports:[390,768,1440],visits:[],errors:[],navigation:'Copied institution shell only',productionHold:true};
let browser;
try{
 await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok);});
 const origin='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({headless:true});
 for(const width of report.viewports){
  const ctx=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',serviceWorkers:'block'});
  try{
   await ctx.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
   const p=await ctx.newPage();p.on('pageerror',e=>report.errors.push(e.message));
   for(const path of paths){
    const response=await p.goto(origin+path,{waitUntil:'load'});assert.equal(response.status(),200,path);assert.match(response.headers()['x-robots-tag'],/noindex/);
    const m=await p.evaluate(()=>({title:document.title,h1:document.querySelectorAll('h1').length,main:document.querySelectorAll('main').length,width:document.documentElement.scrollWidth,lang:document.documentElement.lang,logo:document.querySelector('.dal-brand img')?.naturalWidth,robots:document.querySelector('meta[name=robots]')?.content,links:[...document.querySelectorAll('a[href]')].map(a=>a.getAttribute('href')),badFragments:[...document.querySelectorAll('a[href^="#"]')].filter(a=>!document.getElementById(a.hash.slice(1))).length,forms:document.forms.length,executable:[...document.scripts].filter(s=>s.type!=='application/ld+json').length}));
    assert.equal(m.h1,1,path);assert.equal(m.main,1,path);assert.ok(m.title&&m.logo>0,path);assert.ok(m.width<=width+2,path+' overflow '+m.width);assert.equal(m.robots,'noindex,nofollow,noarchive');assert.equal(m.badFragments,0,path);assert.equal(m.forms,0);assert.equal(m.executable,0);assert.equal(m.lang,path.includes('/insights/te/')?'te-IN':'en-IN');
    for(const href of m.links)if(href.startsWith('/'))assert.ok(paths.includes(href)||publicPaths.has(href),path+' unresolved '+href);
    if(path.includes('/weekly-error-review/')){assert.ok(await p.locator('.dal-toc a').count()>0);await p.locator('.dal-toc a').first().click();assert.ok(new URL(p.url()).hash.startsWith('#dal-section-'));}
    report.visits.push({path,width,documentWidth:m.width,language:m.lang});
    if(width!==768&&[hub,hub+'jee/',hub+'jee/weekly-error-review/',hub+'te/jee/weekly-error-review/','/sri-raama/leadership/fixture-author/'].includes(path))await p.screenshot({path:join(out,'screenshots',path.slice(1,-1).replaceAll('/','-')+'-'+width+'.png'),animations:'disabled'});
   }
  }finally{await ctx.close();}
 }
 assert.equal(report.visits.length,87);assert.deepEqual(report.errors,[]);assertEditorialHold(site,{routes:manifest.routes,sitemap});report.result='PASS';
}catch(e){report.result='FAIL';report.failure=String(e.stack||e);throw e;}
finally{writeFileSync(join(out,'acceptance.json'),JSON.stringify(report,null,2)+'\n');if(browser)await browser.close();if(server.listening)await new Promise(ok=>server.close(ok));}
