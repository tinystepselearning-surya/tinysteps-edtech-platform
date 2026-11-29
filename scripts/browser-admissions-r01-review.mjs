import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildReview} from './build-admissions-r01-review.mjs';
const manifest=buildReview(),config=JSON.parse(readFileSync('firebase.admissions-r01-preview.json','utf8')),headers=Object.fromEntries(config.hosting.headers[0].headers.map(x=>[x.key,x.value]));
const allowed=new Set(manifest.files.map(x=>x.path)),types={html:'text/html',css:'text/css',js:'text/javascript',txt:'text/plain'};
const server=createServer((req,res)=>{const name=req.url==='/'?'index.html':req.url.slice(1),file=allowed.has(name)?name:'404.html';res.writeHead(allowed.has(name)?200:404,{...headers,'Content-Type':types[file.split('.').pop()]});res.end(readFileSync(resolve(config.hosting.public,file)));});
let browser;try{
 await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok);});
 const url='http://127.0.0.1:'+server.address().port,tool=process.env.EDX_TOOL_DIR;assert.ok(tool);
 const {chromium}=await import(pathToFileURL(resolve(tool,'node_modules/playwright/index.mjs')).href);browser=await chromium.launch({headless:true});
 const ctx=await browser.newContext(),p=await ctx.newPage(),errors=[],unexpected=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(!r.url().startsWith(url+'/')||r.method()!=='GET'||r.url().includes('/api/'))unexpected.push(r.url());});
 const response=await p.goto(url+'/');assert.equal(response.headers()['x-robots-tag'],'noindex, nofollow, noarchive');assert.match(response.headers()['content-security-policy'],/connect-src 'none'/);
 assert.equal(await p.locator('#navigation button').count(),21);assert.equal(await p.locator('input[type=password], form').count(),0);
 for(const width of [1440,768,390]){await p.setViewportSize({width,height:900});for(const scope of ['physical','online']){await p.locator('#scope').selectOption(scope);for(let i=0;i<21;i++){
  await p.locator('[data-section="'+i+'"]').click();assert.equal(await p.locator('#navigation [aria-current=page]').count(),1);
  const first=p.locator('#rows button').first();if(await first.count()){await first.click();assert.notEqual(await p.locator('#selected').textContent(),'Select a record');}
  assert.equal(await p.locator('#actions button:enabled').count(),0);
  const overflow=await p.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+1);assert.equal(overflow,false,'Overflow '+width+' '+scope+' '+i);
 }}}
 await p.locator('#scope').selectOption('online');await p.getByRole('button',{name:'Market research & pricing',exact:true}).click();assert.equal(await p.locator('#rows button').count(),9);await p.getByRole('button',{name:'TG EAPCET engineering crash',exact:false}).click();assert.match(await p.locator('#details').textContent(),/Not calculated/);assert.equal(await p.locator('#actions button:enabled').count(),0);
 await p.locator('#reset').click();assert.equal(await p.locator('#scope').inputValue(),'physical');assert.equal(await p.locator('#heading').textContent(),'Staff directory');
 await p.locator('#filter').fill('no such sample');assert.equal(await p.locator('#rows button').count(),0);assert.deepEqual(errors,[]);assert.deepEqual(unexpected,[]);
 console.log('R01 126 section/scope/viewport combinations passed; no API calls or enabled mutations.');
}finally{if(browser)await browser.close();await new Promise(ok=>server.close(ok));}
