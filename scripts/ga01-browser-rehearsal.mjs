// All HTTP requests are intercepted. No real Google tags, data collection or production website calls.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {platforms,analyticsCookieNames} from '../packages/analytics/ga01-policy.mjs';
import {proposedPolicy,readBaseline} from './ga01-csp-review.mjs';
const toolDir=process.env.GA01_TOOL_DIR;assert.ok(toolDir,'Set GA01_TOOL_DIR to isolated Playwright installation');
const {chromium}=createRequire(join(toolDir,'package.json'))('playwright');
const browser=await chromium.launch({headless:true,args:['--disable-background-networking']});
const assets=new Map(['ga01-browser.mjs','ga01-policy.mjs','ga01-contact-boundary.mjs','ga01.css'].map(name=>[name,readFileSync(new URL('../packages/analytics/'+name,import.meta.url),'utf8')]));
let cases=0;
try{
 for(const [platform,path] of [['academy','/online-coaching/'],['admissions','/'],['admissions','/sri-raama/']]){
  const p=platforms[platform],url=p.origin+path,csp=proposedPolicy(platform,path,readBaseline(platform)).proposed;
  for(const mode of platform==='academy'?['academy-held','private','query']:['accept','decline','query','private','duplicate','navigation','engagement','contact','late-contact','post-consent-contact','cookie-isolation']){
   const context=await browser.newContext({viewport:{width:375,height:812},serviceWorkers:'block'});
   const tags=[],unexpected=[],errors=[];
   try{
    await context.route('**/*',async route=>{
     const u=new URL(route.request().url());
     if(u.origin===p.origin){
      if(u.pathname.startsWith('/ga01-candidate/')){
       const name=u.pathname.split('/').at(-1);if(!assets.has(name)){unexpected.push(u.href);return route.abort();}
       return route.fulfill({status:200,contentType:name.endsWith('.css')?'text/css':'text/javascript',body:assets.get(name)});
      }
      if(route.request().isNavigationRequest())return route.fulfill({status:200,contentType:'text/html',headers:{'Content-Security-Policy':csp,'Referrer-Policy':'no-referrer'},body:'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Rehearsal</title></head><body><main><h1>Information</h1><a id="engage" href="'+(platform==='academy'?'/online-coaching/jee-main/':'/sri-raama/campuses/miyapur-ac/')+'">Explore</a>'+ (mode==='contact'?'<section popover><input name="adultName" disabled></section>':'') +'</main><script type="module" src="/ga01-candidate/ga01-browser.mjs"></script></body></html>'});
     }
     if(u.href==='https://www.googletagmanager.com/gtm.js?id='+p.container){tags.push(u.href);return route.fulfill({status:200,contentType:'text/javascript',body:'window.__ga01MockLoaded=true;'});}
     if(u.pathname==='/favicon.ico')return route.fulfill({status:204,body:''});
     unexpected.push(u.href);return route.abort();
    });
    const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
    const target=mode==='query'?url+'?email=synthetic%40example.test':mode==='private'?p.origin+(platform==='academy'?'/jee/':'/surya/'):url;
    await page.goto(target,{waitUntil:'load'});
    const yes=page.getByRole('button',{name:'I am an adult — allow analytics',exact:true});
    if(['academy-held','query','private','contact'].includes(mode)){assert.equal(await yes.count(),0);assert.equal(tags.length,0);assert.equal(await page.evaluate(()=>typeof window.dataLayer),'undefined');}
    else{
     await yes.waitFor();assert.equal(tags.length,0);assert.equal(await page.evaluate(()=>typeof window.dataLayer),'undefined');
     assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Horizontal overflow');
     if(mode==='decline'){
      await page.getByRole('button',{name:'Continue without analytics'}).click();assert.equal(tags.length,0);assert.equal(await yes.count(),0);
     }else if(mode==='late-contact'){
      await page.evaluate(()=>{const field=document.createElement('input');field.type='tel';field.disabled=true;document.body.append(field);});
      await yes.click();assert.equal(tags.length,0);assert.equal(await yes.isDisabled(),true);assert.equal(await page.evaluate(()=>typeof window.dataLayer),'undefined');
     }else if(mode==='duplicate'){
      await page.evaluate(()=>{window.dataLayer=[];});await yes.click();assert.equal(tags.length,0);assert.equal(await yes.isDisabled(),true);
     }else{
      if(mode==='engagement'){
       await page.locator('#engage').evaluate(el=>el.addEventListener('click',e=>e.preventDefault()));
       await page.locator('#engage').click();assert.equal(await page.evaluate(()=>typeof window.dataLayer),'undefined');
      }
      await yes.click();await page.waitForFunction(()=>window.__ga01MockLoaded===true);assert.equal(tags.length,1);
      const data=await page.evaluate(()=>window.dataLayer.map(x=>x&&x[0]==='consent'?Array.from(x):x));
      assert.equal(data.filter(x=>x.event==='ts_page_view').length,1);assert.equal(data.find(x=>x.event==='ts_page_view').ts_page_location,url);
      assert.equal(data[0][2].analytics_storage,'denied');assert.equal(data[1][2].analytics_storage,'granted');assert.equal(data[1][2].ad_storage,'denied');assert.equal(await yes.isDisabled(),true);
      if(mode==='post-consent-contact'){
       await Promise.all([page.waitForNavigation({waitUntil:'load'}),page.evaluate(()=>{const form=document.createElement('form');const input=document.createElement('input');input.name='studentName';form.append(input);document.body.append(form);})]);
       await yes.waitFor();assert.equal(tags.length,1);assert.equal(await page.evaluate(()=>typeof window.dataLayer),'undefined');
      }else if(mode==='cookie-isolation'){
       const own=analyticsCookieNames(platform);
       await context.addCookies([...own.map(name=>({name,value:'synthetic',url:p.origin+'/'})),{name:'_ga',value:'synthetic-main',domain:'.tinystepslearning.com',path:'/',secure:true},{name:'app_session',value:'synthetic-other',url:p.origin+'/'}]);
       const cookieNames=async()=>new Set((await context.cookies(p.origin+'/')).map(c=>c.name));
       assert.ok((await cookieNames()).has(own[0]));assert.ok((await cookieNames()).has(own[1]));
       await Promise.all([page.waitForNavigation({waitUntil:'load'}),page.getByRole('button',{name:'Withdraw analytics consent'}).click()]);
       await yes.waitFor();const remaining=await cookieNames();
       assert.ok(own.every(name=>!remaining.has(name)));assert.ok(remaining.has('_ga'));assert.ok(remaining.has('app_session'));assert.equal(tags.length,1);
      }else if(mode==='engagement'){
       await page.locator('#engage').click();await page.locator('#engage').click();
       await page.locator('#engage').evaluate(el=>el.click());
       const events=await page.evaluate(()=>window.dataLayer.filter(x=>x.event==='ts_programme_select'||x.event==='ts_campus_select'));
       assert.equal(events.length,1);assert.equal(events[0].ts_target_key,platform==='academy'?'jee-main':'miyapur-ac');assert.equal(tags.length,1);
      }else if(mode==='navigation'){
       await page.evaluate(()=>{location.hash='private';});await page.waitForFunction(id=>window['ga-disable-'+id]===true,p.measurement);assert.equal(tags.length,1);
      }else{
       await Promise.all([page.waitForNavigation({waitUntil:'load'}),page.getByRole('button',{name:'Withdraw analytics consent'}).click()]);
       await yes.waitFor();assert.equal(tags.length,1);assert.equal(await page.evaluate(()=>typeof window.dataLayer),'undefined');
      }
     }
    }
    assert.deepEqual(unexpected,[]);assert.deepEqual(errors,[]);cases++;
   }finally{await context.close();}
  }
 }
 console.log('GA01 mocked browser rehearsal: '+cases+' cases passed; no real tag loaded.');
}finally{await browser.close();}
