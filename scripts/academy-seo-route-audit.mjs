import assert from 'node:assert/strict';
import {readFileSync,readdirSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {reviewRoutes,reviewRouteFile} from '../packages/academy/site/review-routes.ts';
import {reviewMetadata} from '../packages/academy/site/metadata.ts';
import {isStaticReviewRoute} from '../packages/academy/site/static-review.ts';
import {sizeMetrics,textFingerprint,exactDuplicates,similarPairs} from './academy-seo-metrics.mjs';
const origin='http://127.0.0.1:5093',dist=resolve('apps/master-data-lab/dist');
const {chromium}=await import(pathToFileURL(resolve(process.env.EDX_TOOL_DIR,'node_modules/playwright/index.mjs')).href);
const browser=await chromium.launch({headless:true});
const output=resolve('release-evidence/browser/academy-seo-route-audit.json');
const findings=[],rows=[],texts=[];
const issue=(path,check,detail,severity='error')=>findings.push({path,check,detail,severity});
const assets=readdirSync(resolve(dist,'assets')).sort().map(name=>({name,...sizeMetrics(readFileSync(resolve(dist,'assets',name)))}));
const headerChecks=(path,response)=>{const h=response.headers; if(!/noindex/i.test(h.get('x-robots-tag')||'')||!/nofollow/i.test(h.get('x-robots-tag')||''))issue(path,'robots-header','Missing noindex/nofollow');if(!/connect-src 'none'/.test(h.get('content-security-policy')||''))issue(path,'csp','Missing review network isolation');};
try{
 const missing=await fetch(origin+'/edx-seo-not-a-real-route/');
 headerChecks('/edx-seo-not-a-real-route/',missing);
 if(missing.status!==404||!/(Page not found)/i.test(await missing.text()))issue('/edx-seo-not-a-real-route/','404','Unknown path did not return real 404');
 const robots=await fetch(origin+'/robots.txt');if(robots.status!==200||!/^Disallow:\s*\/\s*$/m.test(await robots.text()))issue('/robots.txt','robots','Missing review crawler block');
 const sitemap=await fetch(origin+'/sitemap.xml');if(sitemap.status!==404)issue('/sitemap.xml','sitemap','Unexpected review sitemap');
 // All registered paths: real HTTP responses and exact metadata of generated file.
 for(const r of reviewRoutes){const response=await fetch(origin+r.path,{redirect:'manual'});headerChecks(r.path,response);if(response.status!==200)issue(r.path,'http',String(response.status));const html=await response.text(),local=readFileSync(resolve(dist,reviewRouteFile(r.path)),'utf8');if(html!==local)issue(r.path,'served-html','Hosting response differs from built HTML');rows.push({id:r.id,path:r.path,static:isStaticReviewRoute(r.id),http:response.status,html:sizeMetrics(local)});}
 // Inspect desktop initial static content without JS; mobile live view for every route.
 for(const [width,js] of [[1440,false],[390,true]]){
  const context=await browser.newContext({viewport:{width,height:900},javaScriptEnabled:js,serviceWorkers:'block'});
  const page=await context.newPage();let errors=[],failed=[],external=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error'&&/hydrat|server.rendered|Minified React error #(?:418|423|425)/i.test(m.text()))errors.push(m.text());});
  page.on('requestfailed',r=>failed.push(r.url()));
  await context.route('**/*',r=>{if(new URL(r.request().url()).origin!==origin){external.push(r.request().url());return r.abort();}return r.continue();});
  for(const row of rows.filter(r=>js||r.static)){
   errors=[];failed=[];external=[];
   try{
    await page.goto(origin+row.path,{waitUntil:'load',timeout:30000});
    if(js)await page.locator('main[data-review-ready="true"]').waitFor({timeout:15000});
    const h1=await page.getByRole('heading',{level:1}).allTextContents();
    const snapshot=await page.evaluate(()=>{
     const visible=e=>!!e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden';
     const main=document.querySelector('main');
     const copy=main?.cloneNode(true);copy?.querySelectorAll('[hidden],.chapter-print-sheet,.revision-print-sheet').forEach(e=>e.remove());
     const nav=performance.getEntriesByType('navigation')[0];
     return {title:document.title,canonical:document.querySelector('link[rel="canonical"]')?.getAttribute('href'),lang:document.documentElement.lang,viewport:!!document.querySelector('meta[name="viewport"]'),overflow:document.documentElement.scrollWidth>innerWidth+1,mainText:copy?.textContent||'',imagesMissingAlt:[...document.querySelectorAll('main img')].filter(e=>visible(e)&&!e.hasAttribute('alt')).length,unlabelledSvg:[...document.querySelectorAll('main svg[role="img"]')].filter(e=>visible(e)&&!e.getAttribute('aria-label')&&!e.getAttribute('aria-labelledby')&&!e.querySelector('title')).length,navMs:nav?Math.round(nav.duration):null,domContentLoadedMs:nav?Math.round(nav.domContentLoadedEventEnd):null,resourceCount:performance.getEntriesByType('resource').length};
    });
    const {mainText,...record}=snapshot;row[js?'mobile':'desktopNoJs']={...record,visibleH1:h1,errors:[...errors],failed:[...failed],external:[...external]};
    if(h1.length!==1)issue(row.path,'visible-h1',width+': '+JSON.stringify(h1));
    if(snapshot.canonical!==reviewMetadata(row.id).canonical||snapshot.title!==reviewMetadata(row.id).title)issue(row.path,'browser-metadata','Mismatch at '+width);
    if(snapshot.overflow)issue(row.path,'horizontal-overflow',width+'px');
    if(!snapshot.lang||!snapshot.viewport)issue(row.path,'document-basics','Missing lang or viewport');
    if(snapshot.imagesMissingAlt||snapshot.unlabelledSvg)issue(row.path,'image-labels',JSON.stringify({width,images:snapshot.imagesMissingAlt,svg:snapshot.unlabelledSvg}));
    if(errors.length||failed.length||external.length)issue(row.path,'browser-errors',JSON.stringify({width,errors,failed,external}));
    if(!js){row.fingerprint=textFingerprint(mainText);if(/^(chapter|concept|solved)-/.test(row.id))texts.push({path:row.path,text:mainText});}
   }catch(e){issue(row.path,'browser-execution',width+': '+String(e));}
  }
  await context.close();
 }
}finally{
 await browser.close();
 const duplicates=exactDuplicates(rows),nearDuplicates=similarPairs(texts);
 for(const paths of duplicates)issue(paths[0],'exact-main-content-duplicate',paths.join(', '));
 const report={scope:'Local Firebase Hosting emulator; not live crawl, field Core Web Vitals, or WCAG certification',routes:rows.length,staticRoutes:rows.filter(r=>r.static).length,desktopNoJsChecked:rows.filter(r=>r.desktopNoJs).length,mobileChecked:rows.filter(r=>r.mobile).length,assets,findings,exactDuplicateGroups:duplicates,nearDuplicates,rows};
 mkdirSync(resolve('release-evidence/browser'),{recursive:true});writeFileSync(output,JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({routes:report.routes,staticRoutes:report.staticRoutes,desktopNoJsChecked:report.desktopNoJsChecked,mobileChecked:report.mobileChecked,assets,findings,nearDuplicateCount:nearDuplicates.length,largestHtmlBytes:Math.max(0,...rows.map(r=>r.html.bytes))},null,2));
}
assert.equal(rows.length,reviewRoutes.length);
assert.equal(rows.filter(r=>r.desktopNoJs).length,rows.filter(r=>r.static).length,'Incomplete desktop static audit');
assert.equal(rows.filter(r=>r.mobile).length,rows.length,'Incomplete mobile audit');
// R07 is diagnostic: publish findings without concealing defects. R08 promotes
// verified/fixed objective checks to blocking gates. Existing SEO/build gates remain.
