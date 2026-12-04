// W07.9A — local integration ONLY. No deploy config, cloud credentials or real identity requests.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,cpSync,mkdirSync,rmSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {resolve,sep,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
const root=new URL('../',import.meta.url),evidence=new URL('release-evidence/admissions-multibrand/',root),review=new URL('review-site/',evidence),out=new URL('integration-local/site/',evidence);
const manifest=JSON.parse(readFileSync(new URL('permanent-review-manifest.json',evidence),'utf8'));
const original=JSON.parse(readFileSync(new URL('firebase.admissions-owner-portal.json',root),'utf8'));
const reviewConfig=JSON.parse(readFileSync(new URL('firebase.admissions-permanent-review.json',root),'utf8'));
assert.equal(manifest.mode,'PERMANENT_PUBLIC_REVIEW_ONLY');assert.equal(manifest.productionAuthorized,false);assert.equal(manifest.routes.length,26);
assert.equal(original.hosting.site,'tiny-steps-admissions');assert.notEqual(original.hosting.site,reviewConfig.hosting.site);
assert.deepEqual(original.hosting.rewrites,[{source:'/surya/api/session',function:{functionId:'admissionsOwnerSession',region:'asia-south1'}}]);
const ownerHeaders=Object.fromEntries(original.hosting.headers.find(x=>x.source==='/surya/**').headers.map(x=>[x.key,x.value]));
const common=Object.fromEntries(original.hosting.headers[0].headers.map(x=>[x.key,x.value]));
const publicHeaders=Object.fromEntries(reviewConfig.hosting.headers[0].headers.map(x=>[x.key,x.value]));
const ownerPolicy={...common,...ownerHeaders};
assert.match(ownerPolicy['Content-Security-Policy'],/connect-src 'self' https:\/\/identitytoolkit.googleapis.com/);
assert.match(publicHeaders['Content-Security-Policy'],/connect-src 'none'/);
assert.match(ownerPolicy['X-Robots-Tag'],/noindex/);
assert.equal(ownerPolicy['Cache-Control'],'no-store');
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
rmSync(out,{recursive:true,force:true});mkdirSync(out,{recursive:true});cpSync(review,out,{recursive:true});
assert.ok(!existsSync(new URL('surya/',out)));assert.ok(!existsSync(new URL('sitemap.xml',out)));
mkdirSync(new URL('surya/',out));
const ownerFiles=['index.html','portal.js','portal.css'].map(name=>{
 const bytes=readFileSync(new URL('infrastructure/admissions/owner-portal/web/'+name,root));
 writeFileSync(new URL('surya/'+name,out),bytes);return {path:'surya/'+name,sha256:digest(bytes)};
});
for(const f of manifest.entries)assert.equal(digest(readFileSync(new URL(f.path,out))),f.sha256,'Public review changed: '+f.path);
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.jpg':'image/jpeg','.jpeg':'image/jpeg','.ttf':'font/ttf','.txt':'text/plain; charset=utf-8'};
const fileMap=new Map([...manifest.entries,...ownerFiles].map(f=>['/'+f.path,f]));
for(const p of manifest.routes)fileMap.set(p,fileMap.get(p+'index.html'));
fileMap.set('/surya/',fileMap.get('/surya/index.html'));
const server=createServer((req,res)=>{
 const path=new URL(req.url,'http://127.0.0.1').pathname;
 const owner=path==='/surya'||path.startsWith('/surya/');
 const headers=owner?ownerPolicy:publicHeaders;
 // No real authentication or backend available on this server. Browser tests
 // intercept fixed fixture requests; without interception every API fails closed.
 if(path==='/surya/api/session'||path.startsWith('/__/')){res.writeHead(403,{...headers,'Content-Type':'application/json'});return res.end(JSON.stringify({error:'Local integration only'}));}
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,headers);return res.end();}
 const f=fileMap.get(path);
 if(!f){res.writeHead(404,{...headers,'Content-Type':mime['.html']});return res.end(readFileSync(new URL('404.html',out)));}
 res.writeHead(200,{...headers,'Content-Type':mime[extname(f.path)]||'application/octet-stream'});
 res.end(req.method==='HEAD'?undefined:readFileSync(new URL(f.path,out)));
});
await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok);});
const origin='http://127.0.0.1:'+server.address().port;let browser;
try{
 for(const path of manifest.routes){
  const r=await fetch(origin+path);assert.equal(r.status,200);assert.match(r.headers.get('x-robots-tag'),/noindex/);assert.match(r.headers.get('content-security-policy'),/connect-src 'none'/);
 }
 for(const f of ownerFiles){const r=await fetch(origin+'/'+f.path);assert.equal(r.status,200);assert.equal(digest(Buffer.from(await r.arrayBuffer())),f.sha256);assert.match(r.headers.get('x-robots-tag'),/noindex/);}
 for(const path of ['/surya/api/session','/__/firebase/init.json'])assert.equal((await fetch(origin+path)).status,403);
 for(const path of ['/surya/academic/','/surya/institutions/','/sitemap.xml'])assert.equal((await fetch(origin+path)).status,404);
 browser=await chromium.launch({headless:true});
 const observations=[];
 for(const width of [390,768,1440]){
  const context=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block',reducedMotion:'reduce'});
  let allow=false,sessionRequests=0,blocked=[];
  await context.route('**/*',async route=>{
   const req=route.request(),u=new URL(req.url());
   if(u.origin===origin&&u.pathname==='/__/firebase/init.json')return route.fulfill({json:{projectId:'tiny-steps-admissions',appId:'1:528333125571:web:ab049091470bbdf383ef76',apiKey:'fictional-local-test-key'}});
   if(u.origin==='https://identitytoolkit.googleapis.com'&&u.pathname==='/v1/accounts:signInWithPassword'){
    assert.equal(req.method(),'POST');assert.equal(req.postDataJSON().email,'sample-owner@example.invalid');
    return route.fulfill({json:{idToken:'fictional.local.token'},headers:{'access-control-allow-origin':origin}});
   }
   if(u.origin===origin&&u.pathname==='/surya/api/session'){
    sessionRequests++;assert.equal(req.method(),'POST');assert.equal(req.headers().authorization,'Bearer fictional.local.token');
    return route.fulfill({status:allow?200:403,json:allow?{displayName:'Sample Owner',role:'Platform owner',capabilities:['owner-session'],staffManagementEnabled:false}:{error:'Access unavailable'}});
   }
   if(u.origin===origin)return route.continue();
   blocked.push(u.origin);return route.abort();
  });
  const tab=await context.newPage();
  await tab.goto(origin+'/');assert.match(await tab.locator('h1').innerText(),/Big ambitions/);
  await tab.goto(origin+'/sri-rama/');assert.equal(await tab.locator('#admissions-enquiry').count(),1);
  await tab.goto(origin+'/surya/');assert.ok(await tab.locator('#login').isVisible());assert.ok(!(await tab.locator('#workspace').isVisible()));
  const enter=async()=>{await tab.locator('#email').fill('sample-owner@example.invalid');await tab.locator('#password').fill('fictional-local-test-password');await tab.locator('#submit').click();};
  await enter();await tab.waitForFunction(()=>document.querySelector('#message').textContent.includes('Sign-in unavailable'));assert.ok(!(await tab.locator('#workspace').isVisible()));assert.equal(await tab.locator('#password').inputValue(),'');
  allow=true;await enter();await tab.locator('#workspace').waitFor({state:'visible'});assert.equal(await tab.locator('#display-name').textContent(),'Sample Owner');// Compact overview deliberately groups staff and institutions into one disclosure.
  assert.equal(await tab.locator('#workspace .modules > article').count(),2);
  assert.ok(await tab.getByRole('heading',{name:'Operations overview'}).isVisible());
  const nav=tab.getByRole('navigation',{name:'Administration'});
  assert.deepEqual(await nav.getByRole('link').allTextContents(),['Overview','CRM','Videos','Search intelligence']);
  assert.equal(await nav.getByRole('link',{name:'Overview',exact:true}).getAttribute('aria-current'),'page');
  assert.equal(await nav.getByRole('link',{name:'CRM',exact:true}).getAttribute('href'),'#crm-module');
  await nav.getByRole('link',{name:'CRM',exact:true}).click();
  assert.ok(await tab.locator('#crm-module').isVisible());
  assert.match(await tab.locator('#crm-module').innerText(),/Admissions enquiries[\s\S]*Not yet available in this release/);
  // This isolated legacy integration artifact intentionally excludes the CRM.
  assert.equal(await tab.locator('#crm-module a[href="/surya/crm/"]').count(),0);
  const held=tab.locator('#workspace .modules > article details');
  assert.equal(await held.count(),1);
  assert.equal(await held.evaluate(e=>e.open),false);
  await held.locator('summary').click();
  assert.equal(await held.evaluate(e=>e.open),true);
  assert.match(await held.innerText(),/Staff and permissions, institutions and campuses are not yet available/);
  await held.locator('summary').click();
  assert.equal(await held.evaluate(e=>e.open),false);
  assert.equal(await nav.getByRole('link',{name:'Videos'}).getAttribute('href'),'#video-library');
  assert.equal(await nav.getByRole('link',{name:'Search intelligence'}).getAttribute('href'),'#search-intelligence');
  await nav.getByRole('link',{name:'Search intelligence'}).click();
  assert.ok(await tab.locator('#search-intelligence').isVisible());
  assert.match(await tab.locator('#search-metrics').innerText(),/unavailable/i);
  const example={version:1,source:'Google Search Console',searchType:'web',from:'2026-11-01',to:'2026-11-27',rows:[{host:'academy.tinystepslearning.com',clicks:2,impressions:10,position:4}]};
  await tab.locator('#search-upload').setInputFiles({name:'aggregate.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(example))});
  await tab.waitForFunction(()=>document.querySelector('#search-status').textContent.startsWith('Snapshot loaded'));
  assert.match(await tab.locator('#search-metrics').innerText(),/CTR: 20.00%/);assert.match(await tab.locator('#search-metrics').innerText(),/Admissions[\s\S]*Unavailable/);
  const comparison={version:2,current:example,previous:{...example,from:'2026-10-05',to:'2026-10-31',rows:[{host:'academy.tinystepslearning.com',clicks:1,impressions:20,position:6}]},collectedAt:'2026-11-29T00:00:00.000Z'};
  await tab.locator('#search-upload').setInputFiles({name:'comparison.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(comparison))});
  await tab.waitForFunction(()=>document.querySelector('#search-period').textContent.includes('compared with'));
  assert.match(await tab.locator('#search-metrics').innerText(),/CTR \+15.00 pp/);
  await tab.locator('#search-clear').click();assert.match(await tab.locator('#search-metrics').innerText(),/unavailable/i);
  assert.ok(await tab.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Owner portal overflow '+width);
  await tab.locator('#sign-out').click();assert.ok(await tab.locator('#login').isVisible());assert.ok(!(await tab.locator('#workspace').isVisible()));assert.equal(await tab.locator('#display-name').textContent(),'');assert.equal(sessionRequests,2);assert.deepEqual(blocked,[]);
  observations.push({width,publicNavigation:true,mockedDenial:true,mockedOwnerSession:true,compactAdminNavigation:true,heldModulesDisclosure:true,logout:true,noOverflow:true});
  await context.close();
 }
 const result={mode:'LOCAL_FIXTURE_ONLY',publicCommit:manifest.commit,publicRoutes:26,publicFilesPreserved:manifest.entries.length,ownerFiles,observations,ownerRewrite:original.hosting.rewrites[0],productionAuthorized:false,hostedReviewVerified:false,administrationActivation:false,limitations:['Mocked identity and owner-session response; no live session verification','P05–P07 emulator workspaces excluded','No production hosting configuration generated','Actual deployed inventory, rollback and management acceptance pending']};
 writeFileSync(new URL('integration-local-evidence.json',evidence),JSON.stringify(result,null,2)+'\n');
 console.log('W07.9 local integration: 26 public routes, '+ownerFiles.length+' unchanged owner files, 3 viewport fixture journeys; no cloud access.');
}finally{if(browser)await browser.close();await new Promise(ok=>server.close(ok));}
