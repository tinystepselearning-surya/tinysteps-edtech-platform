import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const evidence=JSON.parse(readFileSync(process.argv[2],'utf8')),out=process.argv[3];
const origin='http://127.0.0.1:5095';
const paths=evidence.files.filter(f=>f.path.endsWith('index.html')).map(f=>f.path==='index.html'?'/':'/'+f.path.slice(0,-10));
const rows=[];
for(const p of paths){
 const r=await fetch(origin+p,{redirect:'manual'});assert.equal(r.status,200,p);
 assert.match(r.headers.get('content-security-policy')??'',/connect-src 'none'/);
 assert.equal(r.headers.get('x-content-type-options'),'nosniff');
 assert.ok(!/noindex/i.test(r.headers.get('x-robots-tag')??''),p);
 const h=await r.text();assert.match(h,/<title>[^<]+<\/title>/);
 rows.push({path:p,status:r.status});
}
for(const p of ['/review/academic/','/neet/','/jee-advanced/','/tg-eapcet/','/unknown-edx-page/','/ap-eapcet/faculty/']){
 const r=await fetch(origin+p,{redirect:'manual'});assert.equal(r.status,404,p);
}
const {chromium}=await import(pathToFileURL(resolve(process.env.EDX_TOOL_DIR,'node_modules/playwright/index.mjs')).href);
const browser=await chromium.launch({headless:true});
const journeys=[];
try{
 const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'}),page=await context.newPage();
 const errors=[],external=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error'&&/hydrat|Minified React error|Content Security Policy/i.test(m.text()))errors.push(m.text());});
 await context.route('**/*',r=>{if(new URL(r.request().url()).origin!==origin){external.push(r.request().url());return r.abort();}return r.continue();});
 await page.goto(origin+'/');await page.getByRole('link',{name:'AP EAPCET preparation and free practice'}).click();
 await page.waitForURL('**/ap-eapcet/');await page.getByRole('heading',{level:1}).waitFor();
 assert.equal(await page.getByRole('link',{name:'JEE Main',exact:true}).getAttribute('href'),'/jee/');
 await page.getByRole('link',{name:'Open free practice workspace'}).click();
 await page.waitForURL('**/ap-eapcet/practice/');await page.getByRole('heading',{level:1}).waitFor();
 assert.match(await page.locator('body').innerText(),/Faculty review and 2027 verification pending/);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Mobile AP overflow');
 await page.getByRole('button',{name:/Question bank/}).click();
 await page.getByRole('heading',{name:'Question bank',exact:true}).waitFor();
 assert.ok(await page.locator('.question-preview').count()>0);
 await page.getByRole('button',{name:'Start practice',exact:true}).click();
 await page.locator('.options button').first().click();
 await page.locator('.feedback').waitFor();
 await page.getByText('Why each option is correct or incorrect',{exact:true}).click();
 assert.equal(await page.locator('.feedback details li').count(),4);
 journeys.push('mobile-home-to-ap-guide-to-practice-and-option-feedback');
 await page.getByRole('button',{name:/Mock examinations/}).click();
 await page.getByRole('button',{name:'Start practice mock'}).first().click();
 await page.locator('.options button').first().click();
 await page.getByRole('button',{name:'Mark for review',exact:true}).click();
 page.once('dialog',d=>d.accept());await page.getByRole('button',{name:'Submit examination'}).click();
 await page.getByRole('heading',{name:'My performance',exact:true}).waitFor();
 assert.match(await page.locator('main').innerText(),/Score/);
 journeys.push('timed-mock-response-flag-submit-and-analytics');
 await page.getByRole('link',{name:'JEE Main',exact:true}).click();await page.waitForURL('**/jee/');
 await page.getByRole('heading',{level:1}).waitFor();
 assert.match(await page.locator('main').innerText(),/JEE Main/);
 journeys.push('ap-to-jee-main-return');
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
}finally{await browser.close();}
writeFileSync(out,JSON.stringify({mode:'DEMO_HOSTING_ONLY',routes:rows.length,rows,journeys,deployAuthorized:false},null,2)+'\n');
console.log('Combined hosting routes: '+rows.length+'; browser journeys: '+journeys.length);
