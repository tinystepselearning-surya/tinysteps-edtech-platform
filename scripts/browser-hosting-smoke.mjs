import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const division=process.argv[2];
const settings={academy:{port:5091,headline:'Build stronger academic foundations.',other:'Big ambitions. Limitless learning.'},admissions:{port:5092,headline:'Big ambitions. Limitless learning.',other:'Build stronger academic foundations.'}};
assert.ok(Object.hasOwn(settings,division),'Unknown division');
const {port,headline,other}=settings[division],origin='http://127.0.0.1:'+port;
const toolPath=process.env.EDX_TOOL_DIR;
assert.ok(toolPath,'EDX_TOOL_DIR required');
const {chromium}=await import(pathToFileURL(resolve(toolPath,'node_modules/playwright/index.mjs')).href);
await mkdir('release-evidence/browser',{recursive:true});
const browser=await chromium.launch({headless:true});
try {
 const response=await fetch(origin+'/');
 assert.equal(response.status,200);
 assert.match(response.headers.get('x-robots-tag')||'',/noindex/i);
 assert.match(response.headers.get('content-security-policy')||'',/connect-src 'none'/);
 assert.equal(response.headers.get('x-content-type-options'),'nosniff');
 const html=await response.text();
 assert.ok(html.replace(/<[^>]+>/g,'').includes(headline)&&!html.replace(/<[^>]+>/g,'').includes(other),'Wrong rendered division');
 const robots=await fetch(origin+'/robots.txt');
 assert.match(await robots.text(),/Disallow: \//);
 const missing=await fetch(origin+'/edx-missing-route');
 assert.equal(missing.status,404);
 assert.match(await missing.text(),/Page not found/);
 for(const [width,height] of [[1440,900],[390,844]]){
  const context=await browser.newContext({viewport:{width,height},serviceWorkers:'block'});
  const page=await context.newPage();
  const errors=[],external=[],failed=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errors.push(m.text());});
  page.on('requestfailed',r=>failed.push(r.url()));
  await context.route('**/*',r=>{if(new URL(r.request().url()).origin!==origin){external.push(r.request().url());return r.abort();}return r.continue();});
  await page.goto(origin+'/',{waitUntil:'networkidle'});
  assert.equal(await page.locator('h1').count(),1);
  assert.equal(await page.locator('h1').innerText(),headline);
  assert.equal(await page.locator('form, input, textarea').count(),0);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'Horizontal overflow');
  assert.ok(await page.evaluate(()=>performance.getEntriesByType('resource').some(e=>e.name.endsWith('.js'))),'No JS loaded');
  if(division==='admissions'){
   const group=page.getByRole('group',{name:'Learning pathway'});
   const actions=await page.locator('.ts-actions').boundingBox();
   const selector=await page.locator('.ts-console').boundingBox();
   const copy=await page.locator('.ts-copy').boundingBox();
   assert.ok(actions&&selector&&copy,'Missing hero layout elements');
   assert.ok(selector.y>=actions.y+actions.height-1,'Pathway selector must sit below primary CTAs');
   assert.ok(Math.abs(selector.x-copy.x)<=1&&selector.x+selector.width<=copy.x+copy.width+1,'Pathway selector must stay inside the hero copy column');
   await group.getByRole('button',{name:'English Learning'}).click();
   assert.equal(await group.getByRole('button',{name:'English Learning'}).getAttribute('aria-pressed'),'true');
   assert.equal(await page.getByRole('link',{name:'Explore English Learning',exact:true}).first().getAttribute('href'),'https://tinystepslearning.com/');
   await group.getByRole('button',{name:'Admissions'}).click();
   assert.equal(await group.getByRole('button',{name:'Admissions'}).getAttribute('aria-pressed'),'true');
   await page.getByRole('button',{name:'Pause motion'}).click();
   assert.equal(await page.getByRole('button',{name:'Resume motion'}).getAttribute('aria-pressed'),'true');
   await page.getByRole('button',{name:'Resume motion'}).click();
   await group.getByRole('button',{name:'Academy'}).click();
   if(width===390){await page.getByRole('button',{name:'Menu',exact:true}).click();assert.equal(await page.getByRole('navigation',{name:'Main navigation'}).isVisible(),true);await page.getByRole('button',{name:'Close',exact:true}).click();}
   assert.ok(await page.locator('.ts-scene img').evaluate(img=>img.complete&&img.naturalWidth>0),'Hero missing');
   for(const image of ['hero-master','hero-mobile','english','academy','admissions']){const response=await fetch(origin+'/images/homepage/'+image+'.webp');assert.equal(response.status,200);assert.match(response.headers.get('content-type')||'',/image\/webp/);}
  }
  assert.deepEqual(errors,[],'Browser or hydration errors');
  assert.deepEqual(external,[],'Unexpected external requests');
  assert.deepEqual(failed,[],'Failed browser resources');
  await page.screenshot({path:'release-evidence/browser/'+division+'-'+width+'.png',fullPage:true});
  await context.close();
 }
 const nojs=await browser.newContext({javaScriptEnabled:false});
 const page=await nojs.newPage();await page.goto(origin+'/');
 assert.equal(await page.locator('h1').innerText(),headline);
 await nojs.close();
 console.log(division+': Hosting emulator, headers, 404, desktop/mobile, no-JS, network isolation PASS');
}finally{await browser.close();}
