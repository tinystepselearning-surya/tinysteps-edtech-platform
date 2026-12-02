// Browser exercises the actual integrated candidate via Firebase emulator responses,
// with public origin preserved in Chromium and all vendor requests intercepted.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';
import {verifyManifestFiles} from './search-release.mjs';
import {platforms} from '../packages/analytics/ga01-policy.mjs';
const root=resolve('release-evidence/ga01-admissions-integrated-review'),json=p=>JSON.parse(readFileSync(join(root,p),'utf8'));
const manifest=json('manifest.review.json'),review=json('integration-review.json'),config=json('target-config.review.json');
const hash=b=>createHash('sha256').update(b).digest('hex');
assert.equal(hash(JSON.stringify(manifest)),review.candidateManifestSha256);
assert.equal(hash(JSON.stringify(config.configuration)),review.reviewedTargetConfigSha256);
assert.equal(hash(JSON.stringify(json('firebase.local-emulator.json'))),review.emulatorConfigSha256);
assert.equal(manifest.deployAuthorized,false);assert.equal(config.deployAuthorized,false);
const files=verifyManifestFiles(join(root,'site'),manifest.files);
const p=platforms.admissions,local='http://127.0.0.1:5199',routes=manifest.analytics.routes;
const vendor=/googletagmanager\.com|google-analytics\.com|doubleclick\.net|googlesyndication\.com/i;
const moduleUrl='/ga01-candidate/ga01-browser.mjs';
const expectedCsp=path=>config.configuration.hosting.headers.filter(h=>h.source===path).at(-1)?.headers.find(h=>h.key==='Content-Security-Policy')?.value;
const localFetch=path=>fetch(local+path,{redirect:'manual',signal:AbortSignal.timeout(10000)});
for(const path of routes){
 const res=await localFetch(path);assert.equal(res.status,200,path);
 assert.equal(res.headers.get('content-security-policy'),expectedCsp(path),path);
 assert.equal(res.headers.get('referrer-policy'),'no-referrer',path);
 assert.equal(hash(Buffer.from(await res.arrayBuffer())),files.get(path.slice(1)+'index.html'),path);
 for(const alias of path==='/'?['/index.html']:[path.slice(0,-1),path+'index.html']){
  const a=await localFetch(alias);
  assert.ok([200,301,302,307,308].includes(a.status),alias+' status '+a.status);
  if(a.status===200){assert.equal(a.headers.get('content-security-policy'),expectedCsp(alias));assert.equal(hash(Buffer.from(await a.arrayBuffer())),files.get(path.slice(1)+'index.html'));}
  else{const target=new URL(a.headers.get('location'),local+alias);assert.equal(target.origin,local);assert.equal(target.pathname,path);}
 }
}
const excluded=manifest.routes.filter(r=>!routes.includes(r.path)).map(r=>r.path);
for(const path of [...new Set([...excluded,'/surya/','/robots.txt','/sitemap.xml','/404.html'])]){
 const r=await localFetch(path);assert.ok([200,404].includes(r.status),path+' status '+r.status);
 assert.doesNotMatch(r.headers.get('content-security-policy')??'',vendor,path);
 assert.ok(!(await r.text()).includes(moduleUrl),path);
 if(path==='/surya/'){assert.equal(r.headers.get('cache-control'),'no-store');assert.match(r.headers.get('x-robots-tag')??'',/noindex/);}
}
const browser=await chromium.launch({headless:true,args:['--disable-background-networking']});
const cases=[];
try{
 for(const path of routes){
  for(const choice of ['decline','accept-withdraw','query-excluded']){
   const ctx=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});let tags=0;const unexpected=[];
   try{
    await ctx.route('**/*',async route=>{
     const url=new URL(route.request().url());
     if(url.href==='https://www.googletagmanager.com/gtm.js?id='+p.container){tags++;return route.fulfill({contentType:'text/javascript',body:'window.__ga01MockLoaded=true;'});}
     if(url.origin!==p.origin){if(vendor.test(url.hostname))unexpected.push(url.hostname);return route.abort();}
     const response=await localFetch(url.pathname+url.search);
     const headers=Object.fromEntries(response.headers);delete headers['content-encoding'];delete headers['content-length'];delete headers['transfer-encoding'];
     // A local redirect never changes browser origin.
     if(headers.location){const u=new URL(headers.location,local+url.pathname);assert.equal(u.origin,local);headers.location=p.origin+u.pathname+u.search;}
     return route.fulfill({status:response.status,headers,body:Buffer.from(await response.arrayBuffer())});
    });
    const page=await ctx.newPage();
    await page.goto(p.origin+path+(choice==='query-excluded'?'?synthetic=private':''),{waitUntil:'load'});
    const yes=page.getByRole('button',{name:'I am an adult — allow analytics',exact:true});
    assert.equal(tags,0);assert.equal(await page.evaluate(()=>typeof window.dataLayer),'undefined');
    if(choice==='query-excluded')assert.equal(await yes.count(),0);
    else{
     await yes.waitFor({timeout:8000});
     assert.ok(await page.locator('h1').first().isVisible());
     if(choice==='decline')await page.getByRole('button',{name:'Continue without analytics'}).click();
     else{
      await yes.click();await page.waitForFunction(()=>window.__ga01MockLoaded===true);assert.equal(tags,1);
      const events=await page.evaluate(()=>window.dataLayer.filter(x=>x.event==='ts_page_view'));
      assert.equal(events.length,1);assert.equal(events[0].ts_page_location,p.origin+path);
      await Promise.all([page.waitForNavigation({waitUntil:'load'}),page.getByRole('button',{name:'Withdraw analytics consent'}).click()]);
      await yes.waitFor();assert.equal(await page.evaluate(()=>typeof window.dataLayer),'undefined');
     }
    }
    assert.equal(tags,choice==='accept-withdraw'?1:0);assert.deepEqual(unexpected,[]);
    cases.push({path,choice,passed:true,mockedTagRequests:tags,actualVendorRequests:0});
   }finally{await ctx.close();}
  }
 }
}finally{await browser.close();}
writeFileSync(join(root,'browser-emulator-review.json'),JSON.stringify({mode:'INTEGRATED_ARTIFACT_EMULATOR_BROWSER_NO_DEPLOYMENT',sourceHead:manifest.sourceHead,eligiblePages:routes.length,excludedPages:excluded.length,cases,actualEmulatorHeadersVerified:true,actualVendorVerified:false,deployAuthorized:false},null,2)+'\n',{flag:'wx'});
console.log('GA01G7: '+cases.length+' actual generated artifact / emulator browser cases; vendor mocked; no deployment.');
