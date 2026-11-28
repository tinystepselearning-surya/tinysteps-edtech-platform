// Run only on loopback, against actual prerendered internal pages; no network or Firebase.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync,statSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {pages} from '../apps/admissions-review/src/catalogue.ts';
const root=fileURLToPath(new URL('../apps/admissions-review/dist/',import.meta.url));
const out=fileURLToPath(new URL('../release-evidence/admissions-review/',import.meta.url));
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.txt':'text/plain'};
const server=createServer((req,res)=>{try{const path=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);let f=resolve(root,'.'+path);if(f!==root.slice(0,-1)&&!f.startsWith(root))throw Error('outside root');if(statSync(f).isDirectory())f=resolve(f,'index.html');const data=readFileSync(f);res.writeHead(200,{'content-type':types[extname(f)]??'application/octet-stream'});res.end(data);}catch{res.writeHead(404,{'content-type':'text/plain'});res.end('Not found');}});
await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok);});
const origin='http://127.0.0.1:'+server.address().port;
let browser;const results=[];
try{
 browser=await chromium.launch({headless:true});
 mkdirSync(out,{recursive:true});
 for(const width of [360,768,1440]){
  const ctx=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',serviceWorkers:'block'});
  const external=[];await ctx.route('**/*',route=>{if(new URL(route.request().url()).origin!==origin){external.push(route.request().url());return route.abort();}return route.continue();});
  const tab=await ctx.newPage();const errors=[];tab.on('pageerror',e=>errors.push(String(e)));tab.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text());});
  for(const p of pages){
   const response=await tab.goto(origin+p.path,{waitUntil:'networkidle'});assert.equal(response.status(),200,p.path);
   assert.equal(await tab.locator('h1').count(),1,p.path);assert.equal(await tab.locator('meta[name=robots]').getAttribute('content'),'noindex,nofollow');
   assert.equal(await tab.locator('link[rel=canonical],script[type="application/ld+json"]').count(),0);
   assert.equal(await tab.locator('html').getAttribute('lang'),'en');
   assert.equal(await tab.locator('main').count(),1);
   assert.ok(await tab.locator('h1').isVisible());
   const overflow=await tab.evaluate(()=>Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-innerWidth);assert.ok(overflow<=1,p.path+' '+width+' overflow '+overflow);
   const nav=tab.getByRole('navigation',{name:'Institution navigation'});if(p.partner)assert.ok(await nav.isVisible());
   const summary=tab.locator('details.review-disclosure > summary').last();assert.ok(await summary.isVisible());await summary.focus();await tab.keyboard.press('Enter');assert.equal(await summary.evaluate(el=>el.parentElement.open),true);await tab.keyboard.press('Enter');assert.equal(await summary.evaluate(el=>el.parentElement.open),false);
   if(['/sri-rama/','/sri-rama/campuses/kukatpally/','/sri-rama/campuses/gokul-ac/','/sri-rama/programmes/jee/'].includes(p.path))await tab.screenshot({path:resolve(out,'preview-'+p.path.replace(/^\/|\/$/g,'').replaceAll('/','-')+'-'+width+'.png'),fullPage:false});
   results.push({path:p.path,width,status:200,overflow,keyboardDisclosure:true});
   assert.deepEqual(errors,[],p.path+' browser errors');assert.deepEqual(external,[],p.path+' external requests');
  }
  await tab.goto(origin+'/sri-rama/apply/',{waitUntil:'networkidle'});
  const review=tab.locator('[data-enquiry-review]');
  assert.equal(await review.locator('select').count(),5);
  assert.equal(await review.getByRole('button',{name:'Submit',exact:true}).count(),1);
  assert.equal(await review.getByRole('button',{name:'Preview WhatsApp message'}).count(),0);
  assert.equal(await review.getByRole('button',{name:'Continue',exact:true}).count(),0);
  await review.getByRole('button',{name:'Submit',exact:true}).click();assert.match(await review.getByRole('alert').textContent(),/sample parent/);
  await review.getByLabel('Parent name',{exact:true}).selectOption('sample-parent-a');await review.getByLabel('Student name',{exact:true}).selectOption('sample-student-a');await review.getByLabel('Parent mobile number',{exact:true}).selectOption('sample-mobile-a');await review.getByLabel('Academic programme',{exact:true}).selectOption('jee');
  await review.screenshot({path:resolve(out,'enquiry-review-'+width+'.png')});
  await review.getByRole('button',{name:'Submit',exact:true}).click();assert.match(await review.getByRole('status').textContent(),/No request was transmitted or stored/);
  assert.equal(await review.getByRole('button',{name:'Submit',exact:true}).count(),0);
  await review.getByRole('button',{name:'Preview WhatsApp message'}).click();assert.ok(await review.locator('.enquiry-message').isVisible());assert.match(await review.locator('.enquiry-message').textContent(),/Sample student A/);assert.equal(await review.locator('a').count(),0);
  assert.equal(await tab.evaluate(()=>localStorage.length+sessionStorage.length),0);assert.deepEqual(external,[]);assert.deepEqual(errors,[]);assert.ok(await tab.evaluate(()=>Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-innerWidth)<=1);
  await review.getByRole('button',{name:'Start another sample'}).click();assert.equal(await review.getByLabel('Parent name',{exact:true}).inputValue(),'');assert.equal(await review.getByLabel('Academic programme',{exact:true}).inputValue(),'');
  await tab.reload({waitUntil:'networkidle'});assert.equal(await review.getByLabel('Parent name',{exact:true}).inputValue(),'');
  await tab.goto(origin+'/sri-rama/campuses/kukatpally/',{waitUntil:'networkidle'});assert.equal(await review.getByLabel('Preferred campus').inputValue(),'campus-kukatpally');
  await tab.goto(origin+'/sri-rama/programmes/jee/',{waitUntil:'networkidle'});assert.equal(await review.getByLabel('Academic programme',{exact:true}).inputValue(),'jee');
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  const missing=await tab.request.get(origin+'/unknown-route/');assert.equal(missing.status(),404);
  await ctx.close();
 }
 writeFileSync(resolve(out,'browser-checks.json'),JSON.stringify({mode:'loopback-internal-review',checks:results,externalRequests:0,pageErrors:0,enquiryFlowWidths:[360,768,1440],notFoundCheck:'local static harness only'},null,2)+'\n');
 console.log('W04: '+results.length+' route/viewport checks passed.');
}finally{if(browser)await browser.close();await new Promise(ok=>server.close(ok));}
