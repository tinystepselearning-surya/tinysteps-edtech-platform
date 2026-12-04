// Verify the derived Hosting artifact in an isolated emulator and browser.
// All third-party browser traffic is intercepted; no GA4 hits, credentials or live deployment.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {nativeSnippet} from './prepare-native-analytics-release.mjs';
const [mode,platform,directory]=process.argv.slice(2);
assert.ok(['prepare','verify'].includes(mode)&&['academy','admissions'].includes(platform)&&directory&&process.argv.length===5);
const dir=resolve(directory),json=p=>JSON.parse(readFileSync(join(dir,p),'utf8')),write=(p,v)=>writeFileSync(join(dir,p),JSON.stringify(v,null,2)+'\n');
const manifest=json('manifest.json'),review=json('analytics-review.json'),proposal=json('hosting-proposal.json');
const candidate=manifest.nativeAnalyticsCandidate;
assert.equal(manifest.deployAuthorized,false);assert.equal(review.deployAuthorized,false);assert.equal(candidate.platform,platform);
assert.equal(manifest.sourceHead,review.sourceHead);assert.deepEqual(candidate.routes,review.routes);
const port=platform==='academy'?5397:5398,origin='http://127.0.0.1:'+port;
if(mode==='prepare'){
 // Emulator-only configuration; live rewrites remain intact in the separate Hosting proposal.
 const {site,rewrites,...hosting}=proposal.hosting;
 write('firebase.analytics-emulator.json',{hosting,emulators:{hosting:{host:'127.0.0.1',port},ui:{enabled:false},singleProjectMode:true}});
}else{
 const routes=candidate.routes,excluded=platform==='academy'?'/learning-lab/':'/surya/';
 const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
 const files=new Map(manifest.files.map(f=>[f.path,f.sha256]));
 const fileFor=p=>p.slice(1)+'index.html';
 const cspFor=p=>proposal.hosting.headers.findLast(r=>r.source===p)?.headers.find(h=>h.key.toLowerCase()==='content-security-policy')?.value;
 const tag='<script>'+nativeSnippet(platform)+'</script>';
 assert.ok(routes.includes('/')&&routes.length>1&&!routes.includes(excluded)&&files.has(fileFor(excluded)));
 async function inspect(p,canonical,tagged){
  const r=await fetch(origin+p,{redirect:'follow',signal:AbortSignal.timeout(15000)});
  assert.equal(r.status,200,p);assert.equal(new URL(r.url).origin,origin);
  const bytes=Buffer.from(await r.arrayBuffer()),html=bytes.toString('utf8'),policy=r.headers.get('content-security-policy')??'';
  assert.equal(hash(bytes),files.get(fileFor(canonical)),p+' artifact hash');
  assert.equal(html.split(tag).length-1,tagged?1:0,p+' tag count');
  if(tagged){assert.equal(policy,cspFor(canonical),p+' effective CSP');assert.match(policy,/https:\/\/www\.googletagmanager\.com/);}
  else{assert.doesNotMatch(policy,/googletagmanager|google-analytics|analytics\.google\.com/,p);assert.doesNotMatch(html,/GTM-[A-Z0-9]+|googletagmanager\.com/,p);}
  return {path:p,canonical,tagged,headerVerified:true};
 }
 const rows=[];
 for(const p of routes)rows.push(await inspect(p,p,true));
 // Verify canonical and index aliases against the actual Hosting matcher.
 for(const p of routes.slice(0,2)){
  for(const alias of p==='/'?['/index.html']:[p.slice(0,-1),p+'index.html'])rows.push(await inspect(alias,p,true));
 }
 rows.push(await inspect(excluded,excluded,false));
 if(platform==='admissions'){
  for(const path of ['/sri-raama/apply/','/surya/crm/'])if(files.has(fileFor(path)))rows.push(await inspect(path,path,false));
 }
 const {chromium}=process.env.EDX_TOOL_DIR?await import(pathToFileURL(resolve(process.env.EDX_TOOL_DIR,'node_modules/playwright/index.mjs')).href):await import('playwright');
 const browser=await chromium.launch(),browserRows=[],navigationRows=[];
 try{
  for(const width of [360,1440]){
   const ctx=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block',bypassCSP:false});
   try{
    let loads=0;
    await ctx.route('**/*',async route=>{
     const u=new URL(route.request().url());
     if(u.origin===origin)return route.continue();
     if(u.origin==='https://www.googletagmanager.com'&&u.pathname==='/gtm.js'&&u.searchParams.get('id')===candidate.container){
      loads++;return route.fulfill({status:200,contentType:'application/javascript',body:'window.__nativeAnalyticsStubLoaded=true;'});
     }
     return route.abort();
    });
    const page=await ctx.newPage();
    for(const path of ['/',routes.find(p=>p!=='/'),excluded]){
     const before=loads,tagged=path!==excluded;
     await page.goto(origin+path,{waitUntil:'load'});
     if(tagged)await page.waitForFunction(()=>window.__nativeAnalyticsStubLoaded===true);
     const state=await page.evaluate(()=>({stub:window.__nativeAnalyticsStubLoaded===true,starts:(window.dataLayer??[]).filter(x=>x?.event==='gtm.js').length}));
     assert.deepEqual(state,{stub:tagged,starts:tagged?1:0},path);
     assert.equal(loads-before,tagged?1:0,path+' container request count');
     browserRows.push({path,width,tagged,containerRequests:loads-before});
    }
    if(width===1440){
     // Actual user navigation, not synthetic history changes. No personal data entered.
     await page.goto(origin+'/',{waitUntil:'load'});
     await page.waitForFunction(()=>window.__nativeAnalyticsStubLoaded===true);
     const state=()=>page.evaluate(()=>({stub:window.__nativeAnalyticsStubLoaded===true,sameDocument:window.__nativeAnalyticsJourneyDocument===document,starts:(window.dataLayer??[]).filter(x=>x?.event==='gtm.js').length}));
     const mark=()=>page.evaluate(()=>{window.__nativeAnalyticsJourneyDocument=document;});
     const step=async(path,link,ready)=>{
      const before=loads;await mark();await link.click();await page.waitForURL(origin+path);
      if(ready)await page.waitForFunction(()=>window.__academyShell?.ready===true);
      else await page.waitForLoadState('load');
      if(routes.includes(path))await page.waitForFunction(()=>window.__nativeAnalyticsStubLoaded===true);
      const observed=await state();const requests=loads-before;
      assert.ok(observed.starts<=1&&requests<=1,path+' duplicate native bootstrap');
      return {path,taggedDocument:routes.includes(path),containerRequests:requests,...observed};
     };
     if(platform==='academy'){
      await page.waitForFunction(()=>window.__academyShell?.ready===true);
      const nav=p=>page.locator('body > .academy-shell-fixed [data-programme-nav] a[href="'+p+'"]');
      const programme=await step('/neet/',nav('/neet/'),true);
      assert.equal(programme.starts,1);
      const stem=await step('/classes-6-10/',nav('/classes-6-10/'),true);
      // Report the actual boundary rather than rewriting the student router or
      // disabling GA at runtime. A persistent tag on an excluded surface holds release.
      navigationRows.push({from:'/',...programme},{from:'/neet/',...stem,excludedTagPersisted:stem.stub||stem.starts>0});
      const before=loads;await page.goBack();await page.waitForURL(origin+'/neet/');await page.waitForFunction(()=>window.__academyShell?.ready===true);
      await page.waitForFunction(()=>window.__nativeAnalyticsStubLoaded===true);
      const back=await state();assert.equal(back.starts,1);assert.ok(loads-before<=1);
      navigationRows.push({from:'/classes-6-10/',path:'/neet/',historyBack:true,containerRequests:loads-before,...back});
     }else{
      const link=p=>page.locator('a[href="'+p+'"]:visible').first();
      const institution=await step('/sri-raama/',link('/sri-raama/'),false);
      assert.equal(institution.stub,true);assert.equal(institution.starts,1);
      const apply=await step('/sri-raama/apply/',link('/sri-raama/apply/'),false);
      assert.equal(apply.stub,false);assert.equal(apply.starts,0);assert.equal(apply.sameDocument,false);assert.equal(apply.containerRequests,0);
      navigationRows.push({from:'/',...institution},{from:'/sri-raama/',...apply});
     }
    }
   }finally{await ctx.close();}
  }
 }finally{await browser.close();}
 write('offline-browser-acceptance.json',{sourceHead:manifest.sourceHead,platform,container:candidate.container,rows,browserRows,navigationRows,observedExcludedTagPersistence:navigationRows.some(r=>r.excludedTagPersisted===true),offlineChecksPassed:true,realGoogleRequestsSent:false,liveTransmissionVerified:false,spaBoundaryVerified:false,deployAuthorized:false});
 console.log('Native analytics offline candidate: '+rows.length+' HTTP header/HTML checks, '+browserRows.length+' isolated browser checks; no live Google requests.');
}
