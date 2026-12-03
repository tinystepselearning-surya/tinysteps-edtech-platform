// DAL-R01: local-only browser and rehearsal acceptance; no network requests to production.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {spawn,execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {chromium} from 'playwright';
import {previewRoutes,base,leadership,leadershipMedia,regionalSample} from './admissions-dal01-preview.mjs';
import {regionalRoot} from './admissions-dal10-regional.mjs';
execFileSync(process.execPath,['scripts/build-admissions-dal01-preview.mjs'],{stdio:'inherit'});
const out=resolve('release-evidence/admissions-dal-r01'),site=resolve('release-evidence/admissions-dal01-preview/site');
mkdirSync(join(out,'screenshots'),{recursive:true});
const allowed=new Set([...previewRoutes,'/','/robots.txt','/assets/dal01.css']);
const headers={'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow, noarchive','Content-Security-Policy':"default-src 'none'; style-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",'X-Content-Type-Options':'nosniff'};
const server=createServer((req,res)=>{
 if(!allowed.has(req.url)||req.method!=='GET'){res.writeHead(404,headers);res.end();return;}
 const route=req.url,file=resolve(site,route.slice(1)+(route.endsWith('/')?'index.html':''));
 res.writeHead(200,{...headers,'Content-Type':route.endsWith('.css')?'text/css; charset=utf-8':route.endsWith('.txt')?'text/plain; charset=utf-8':'text/html; charset=utf-8'});res.end(readFileSync(file));
});
await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok);});
const origin='http://127.0.0.1:'+server.address().port,rows=[],errors=[],studioOrigin='http://127.0.0.1:4182';
let browser,studio;
const report={mode:'LOCAL_PREVIEW_ONLY',deployAuthorized:false,expectedRoutes:previewRoutes.length,viewportWidths:[390,768,1440],rows,errors,studio:null};
try{
 assert.equal(previewRoutes.length,34);
 assert.equal((await fetch(origin+'/sitemap.xml')).status,404);
 assert.match(await (await fetch(origin+'/robots.txt')).text(),/Disallow: \//);
 browser=await chromium.launch({headless:true});
 for(const width of report.viewportWidths){
  const ctx=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',serviceWorkers:'block'});
  try{
   await ctx.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
   const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));
   const titles=new Set();
   for(const path of previewRoutes){
    const response=await page.goto(origin+path,{waitUntil:'load'});assert.equal(response.status(),200,path);
    const metrics=await page.evaluate(()=>{
     const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);
     const skip=document.querySelector('.dal-skip');
     const lang=document.documentElement.lang;
     return {title:document.title,description:document.querySelector('meta[name="description"]')?.content,robots:document.querySelector('meta[name="robots"]')?.content,lang,h1:document.querySelectorAll('h1').length,main:document.querySelectorAll('main').length,width:innerWidth,documentWidth:document.documentElement.scrollWidth,duplicateIds:ids.length-new Set(ids).size,brokenFragments:[...document.querySelectorAll('a[href^="#"]')].filter(a=>!document.getElementById(a.hash.slice(1))).length,scriptCount:document.scripts.length,forms:document.forms.length,canonical:!!document.querySelector('link[rel="canonical"]'),skip:!!skip&&!!document.getElementById(skip.hash.slice(1)),links:[...document.querySelectorAll('a[href]')].map(a=>a.getAttribute('href')),bodyText:document.querySelector('main')?.innerText.length||0};
    });
    assert.equal(metrics.h1,1,path);assert.equal(metrics.main,1,path);
    assert.ok(metrics.title&&metrics.description&&!titles.has(metrics.title),path+' missing or duplicate title');titles.add(metrics.title);
    assert.equal(metrics.robots,'noindex,nofollow,noarchive',path);
    assert.equal(metrics.lang,[regionalRoot,regionalSample].includes(path)?'te-IN':'en',path);
    assert.ok(metrics.documentWidth<=width+2,path+' horizontal overflow at '+width+': '+metrics.documentWidth);
    assert.equal(metrics.duplicateIds,0,path);assert.equal(metrics.brokenFragments,0,path);assert.equal(metrics.scriptCount,0,path);assert.equal(metrics.forms,0,path);assert.equal(metrics.canonical,false,path);assert.ok(metrics.skip&&metrics.bodyText>100,path);
    for(const href of metrics.links)if(href.startsWith('/'))assert.ok(allowed.has(href),path+' '+href);
    const {links,...record}=metrics;rows.push({path,...record});
    if([base,leadership,leadershipMedia,regionalSample,base+'jee/weekly-error-review/'].includes(path)&&width!==768){
     await page.screenshot({path:join(out,'screenshots',path.slice(1,-1).replaceAll('/','-')+'-'+width+'.png'),animations:'disabled'});
    }
   }
  }finally{await ctx.close();}
 }
 // Run local studio through the browser with synthetic identities, never authenticate or use real data.
 studio=spawn(process.execPath,['scripts/serve-admissions-dal05-studio.mjs'],{stdio:['ignore','pipe','pipe']});
 await new Promise((ok,fail)=>{const timer=setTimeout(()=>fail(Error('Studio startup timeout')),10000);studio.once('error',e=>{clearTimeout(timer);fail(e);});studio.once('exit',code=>{clearTimeout(timer);fail(Error('Studio exited '+code));});studio.stdout.on('data',d=>{if(String(d).includes('DAL05 local rehearsal only')){clearTimeout(timer);ok();}});});
 const c=await browser.newContext({viewport:{width:390,height:900},reducedMotion:'reduce',serviceWorkers:'block'});
 try{
  await c.route('**/*',r=>new URL(r.request().url()).origin===studioOrigin?r.continue():r.abort());
  const page=await c.newPage();page.on('pageerror',e=>errors.push(e.message));
  const response=await page.goto(studioOrigin+'/');assert.equal(response.status(),200);assert.match(response.headers()['x-robots-tag'],/noindex/);
  const state=async s=>{await page.getByText(new RegExp('State: '+s+' ·')).waitFor({state:'visible',timeout:10000});};
  const post=async button=>{const response=page.waitForResponse(r=>r.request().method()==='POST'&&r.url()===studioOrigin+'/');await button.click();const result=await response;assert.equal(result.status(),303,'Studio transition failed: '+await result.text().catch(()=>''));await page.waitForLoadState('domcontentloaded');};
  await state('draft');
  await post(page.getByRole('button',{name:'Assign synthetic founder · admin'}));await page.getByText(/Author: Synthetic author/).waitFor({state:'visible'});await state('draft');
  const review=page.locator('form').filter({has:page.getByRole('button',{name:'Submit for founder approval'})});
  await review.locator('input[type=checkbox]').check();await post(review.getByRole('button'));await state('reviewed');
  await page.getByRole('link',{name:'Open founder approval queue'}).click();
  await page.getByRole('heading',{name:'Awaiting my approval (1)'}).waitFor({state:'visible'});
  const approve=page.locator('form').filter({has:page.getByRole('button',{name:'Approve article · founder'})});
  await approve.locator('input[type=checkbox]').check();await post(approve.getByRole('button'));
  await page.getByRole('heading',{name:'Approved (1)',exact:true}).waitFor({state:'visible'});
  await page.goto(studioOrigin+'/');await state('approved');
  await post(page.getByRole('button',{name:'Prepare local candidate · admin'}));await state('release-ready');
  assert.ok(await page.getByRole('heading',{name:'Local metadata candidate'}).isVisible());
  const edit=page.locator('form').filter({has:page.getByRole('button',{name:'Save revision · admin'})});await edit.locator('input[name=title]').fill('Revised fixture title');await post(edit.getByRole('button'));await state('draft');
  const reReview=page.locator('form').filter({has:page.getByRole('button',{name:'Submit for founder approval'})});await reReview.locator('input[type=checkbox]').check();await post(reReview.getByRole('button'));await state('reviewed');
  await page.getByRole('link',{name:'Open founder approval queue'}).click();
  const delegation=page.locator('form').filter({has:page.getByRole('button',{name:'Authorize delegation · founder'})});await delegation.locator('input[type=checkbox]').check();await post(delegation.getByRole('button'));
  await page.goto(studioOrigin+'/');await state('reviewed');
  const proxy=page.locator('form').filter({has:page.getByRole('button',{name:'Approve on behalf of founder'})});await proxy.locator('input[type=checkbox]').check();await post(proxy.getByRole('button'));await state('approved');
  await page.getByText('Approval: Recorded by admin on behalf of founder',{exact:true}).waitFor({state:'visible'});
  await post(page.getByRole('button',{name:'Prepare local candidate · admin'}));await state('release-ready');
  const deletion=page.locator('form').filter({has:page.getByRole('button',{name:'Delete blog'})});await deletion.locator('input[type=checkbox]').check();await post(deletion.getByRole('button'));await state('deleted');
  await page.getByText('Add new blog',{exact:true}).click();const add=page.locator('form').filter({has:page.getByRole('button',{name:'Add blog',exact:true})});await add.locator('input[name=title]').fill('Synthetic new blog');await post(add.getByRole('button'));await state('draft');await page.getByRole('heading',{name:'Synthetic new blog',exact:true}).waitFor({state:'visible'});
  const wrongOrigin=await fetch(studioOrigin+'/',{method:'POST',headers:{origin:'https://example.com','content-type':'application/x-www-form-urlencoded'},body:'action=submit'});
  assert.equal(wrongOrigin.status,403);
  const badToken=await fetch(studioOrigin+'/',{method:'POST',headers:{origin:studioOrigin,'content-type':'application/x-www-form-urlencoded'},body:'csrf='+encodeURIComponent('é'.repeat(64))});
  assert.equal(badToken.status,403);
  report.studio={workflow:'PASS',invalidOrigin:403,invalidToken:403,synthetic:true};
 }finally{await c.close();}
 assert.equal(rows.length,102);assert.deepEqual(errors,[]);report.result='PASS';
} catch(e){report.result='FAIL';report.failure=String(e.stack||e);throw e;}
finally{writeFileSync(join(out,'acceptance.json'),JSON.stringify(report,null,2)+'\n');if(studio)studio.kill();if(browser)await browser.close();await new Promise(ok=>server.close(ok));}
