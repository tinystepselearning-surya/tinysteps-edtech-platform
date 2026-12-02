// GA01G4: actual release HTML + local assets, intercepted in Chromium.
// Never serve externally, call Google, write a Hosting artifact or change CSP configuration.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {join,resolve,sep,extname} from 'node:path';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {reviewRelease} from './ga01-release-review.mjs';
import {insertCandidate} from './ga01-analytics-candidate.mjs';
import {platforms} from '../packages/analytics/ga01-policy.mjs';
const [platform,dir,manifestPath,configPath,reportPath]=process.argv.slice(2);
assert.equal(process.argv.length,7);
const root=resolve(dir),out=resolve(reportPath);
assert.ok(out!==root&&!out.startsWith(root+sep),'Keep reports outside Hosting');
const json=p=>JSON.parse(readFileSync(p,'utf8'));
const manifest=json(manifestPath),config=json(configPath);
const review=reviewRelease(platform,root,manifest,config),p=platforms[platform];
const hash=b=>createHash('sha256').update(b).digest('hex');
const assets=new Map(['ga01-browser.mjs','ga01-policy.mjs','ga01-contact-boundary.mjs','ga01.css'].map(n=>['/ga01-candidate/'+n,readFileSync(new URL('../packages/analytics/'+n,import.meta.url))]));
const known=new Map(manifest.files.map(f=>['/'+f.path,f.sha256]));
const contentTypes={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.jpeg':'image/jpeg','.woff2':'font/woff2','.ico':'image/x-icon','.txt':'text/plain'};
const {chromium}=createRequire(process.env.GA01_TOOL_DIR?join(process.env.GA01_TOOL_DIR,'package.json'):new URL('../package.json',import.meta.url))('playwright');
const browser=await chromium.launch({headless:true,args:['--disable-background-networking']});
const rows=[];
try{
 // Verify canonical mixed-learning documents without ever injecting the module.
 for(const path of review.heldMixedLearningPages??[]){
  const context=await browser.newContext({serviceWorkers:'block'}),url=p.origin+path;
  try{
   let vendorRequests=0;
   await context.route('**/*',async route=>{
    const u=new URL(route.request().url());
    if(u.origin!==p.origin){if(/googletagmanager\.com|google-analytics\.com|doubleclick\.net/i.test(u.hostname))vendorRequests++;return route.abort();}
    const key=u.pathname.endsWith('/')?u.pathname+'index.html':u.pathname;
    if(!known.has(key))return route.fulfill({status:404,body:''});
    const bytes=readFileSync(join(root,key.slice(1)));assert.equal(hash(bytes),known.get(key));
    const csp=config.hosting.headers.find(h=>h.source==='**')?.headers.find(h=>h.key==='Content-Security-Policy')?.value;
    return route.fulfill({status:200,contentType:contentTypes[extname(key)]??'application/octet-stream',headers:route.request().isNavigationRequest()?{'Content-Security-Policy':csp,'Referrer-Policy':'no-referrer'}:{},body:bytes});
   });
   const page=await context.newPage();await page.goto(url,{waitUntil:'load'});
   assert.equal(await page.getByRole('button',{name:'I am an adult — allow analytics',exact:true}).count(),0);
   assert.equal(await page.evaluate(()=>typeof window.dataLayer),'undefined');
   assert.equal(vendorRequests,0);
   rows.push({path,mode:'mixed-learning-held',passed:true,mockedTagRequests:0,actualVendorRequests:0});
  }finally{await context.close();}
 }
 for(const row of review.rows){
  const path=row.path,url=p.origin+path,held=row.contact.requiresSeparation,original=readFileSync(join(root,path.slice(1),'index.html'),'utf8');
  if(held)assert.throws(()=>insertCandidate(original),/Contact surface held/);
  const html=held?original:insertCandidate(original);
  if(!held)assert.equal(hash(html),row.proposedHtmlSha256);
  for(const mode of held?['held']:['decline','accept']){
   const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
   let tags=0;const unexpectedVendor=[];
   try{
    await context.route('**/*',async route=>{
     const u=new URL(route.request().url());
     if(u.href==='https://www.googletagmanager.com/gtm.js?id='+p.container){
      tags++;return route.fulfill({status:200,contentType:'text/javascript',body:'window.__ga01MockLoaded=true;'});
     }
     if(u.origin!==p.origin){
      if(/googletagmanager\.com|google-analytics\.com|doubleclick\.net|googlesyndication\.com/i.test(u.hostname))unexpectedVendor.push(u.hostname);
      return route.abort();
     }
     if(u.pathname===path&&route.request().isNavigationRequest())return route.fulfill({status:200,contentType:'text/html; charset=utf-8',headers:{'Content-Security-Policy':held?row.csp.baseline:row.csp.proposed,'Referrer-Policy':'no-referrer'},body:html});
     if(!held&&assets.has(u.pathname))return route.fulfill({status:200,contentType:contentTypes[extname(u.pathname)],body:assets.get(u.pathname)});
     const key=u.pathname.endsWith('/')?u.pathname+'index.html':u.pathname;
     if(!known.has(key))return route.fulfill({status:404,body:''});
     const bytes=readFileSync(join(root,key.slice(1)));
     assert.equal(hash(bytes),known.get(key),'Unexpected artifact modification: '+key);
     return route.fulfill({status:200,contentType:contentTypes[extname(key)]??'application/octet-stream',body:bytes});
    });
    const page=await context.newPage();
    await page.goto(url,{waitUntil:'load'});
    const yes=page.getByRole('button',{name:'I am an adult — allow analytics',exact:true});
    assert.equal(tags,0,path+' pre-consent tag');
    assert.equal(await page.evaluate(()=>typeof window.dataLayer),'undefined',path+' pre-consent dataLayer');
    assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'),url);
    if(held)assert.equal(await yes.count(),0,path+' held route exposed consent');
    else{
     await yes.waitFor({timeout:8000});
     assert.ok(await page.locator('h1').first().isVisible(),path+' missing content');
     if(mode==='decline'){
      await page.getByRole('button',{name:'Continue without analytics'}).click();
      assert.equal(tags,0);assert.equal(await page.evaluate(()=>typeof window.dataLayer),'undefined');
     }else{
      await yes.click();await page.waitForFunction(()=>window.__ga01MockLoaded===true);
      assert.equal(tags,1);
      const events=await page.evaluate(()=>window.dataLayer.filter(x=>x.event==='ts_page_view'));
      assert.equal(events.length,1);assert.equal(events[0].ts_page_location,url);
      assert.equal(events[0].ts_content_key,row.key);assert.equal(events[0].ts_page_kind,row.kind);
      await Promise.all([page.waitForNavigation({waitUntil:'load'}),page.getByRole('button',{name:'Withdraw analytics consent'}).click()]);
      await yes.waitFor();assert.equal(tags,1);assert.equal(await page.evaluate(()=>typeof window.dataLayer),'undefined');
     }
    }
    assert.deepEqual(unexpectedVendor,[]);
    rows.push({path,mode,passed:true,mockedTagRequests:tags,actualVendorRequests:0});
   }finally{await context.close();}
  }
 }
}finally{await browser.close();}
const result={mode:'FINAL_ARTIFACT_BROWSER_REHEARSAL_NO_DEPLOYMENT',platform,sourceHead:manifest.sourceHead,reviewablePages:review.reviewablePages,heldContactPages:review.heldContactPages,heldMixedLearningPages:review.heldMixedLearningPages,cases:rows.length,rows,actualVendorVerified:false,hostingHeaderPrecedenceVerified:false,deployAuthorized:false};
writeFileSync(out,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log('GA01 '+platform+': '+rows.length+' actual-artifact browser cases; '+review.heldContactPages.length+' held; zero live vendor requests.');
