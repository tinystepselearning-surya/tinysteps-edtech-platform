import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {spawn} from 'node:child_process';
const origin='http://127.0.0.1:4175';
const {chromium}=await import(pathToFileURL(resolve(process.env.EDX_TOOL_DIR,'node_modules/playwright/index.mjs')).href);
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','apps/master-data-lab','--host','127.0.0.1','--port','4175','--strictPort'],{stdio:'inherit'});
let browser;
try{
 for(let i=0;i<80;i++){if(server.exitCode!==null)throw Error('Lab server exited');try{if((await fetch(origin)).ok)break;}catch{}if(i===79)throw Error('Lab server unavailable');await new Promise(r=>setTimeout(r,250));}
 browser=await chromium.launch({headless:true});const context=await browser.newContext({viewport:{width:1440,height:900},serviceWorkers:'block'});const page=await context.newPage();const errors=[],external=[];
 page.on('pageerror',e=>errors.push(e.message));
 await context.route('**/*',r=>{if(new URL(r.request().url()).origin!==origin){external.push(r.request().url());return r.abort();}return r.continue();});
 await page.goto(origin);await page.getByRole('heading',{name:'Master data management'}).waitFor();
 const programme=page.locator('article').filter({has:page.getByRole('heading',{name:'Example STEM Programme (fictional)'})});
 await programme.getByRole('button',{name:'Submit for review'}).click();await programme.getByRole('button',{name:'Simulate approval'}).click();
 const w=page.locator('.workspace');await w.getByRole('button',{name:'Create curriculum draft'}).click();
 async function approve(id){const a=w.locator('article').filter({has:page.getByRole('heading',{name:id,exact:true})});await a.getByRole('button',{name:'Submit',exact:true}).click();await a.getByRole('button',{name:'Simulate approval'}).click();assert.match(await a.innerText(),/approved/i);}
 await approve('curriculum-1');
 await w.getByLabel('Approved curriculum').selectOption('curriculum-1');await w.getByRole('button',{name:'Create offering draft'}).click();await approve('offering-1');
 await w.getByLabel('Approved offering').selectOption('offering-1');await w.getByLabel('Illustrative fee (INR)').fill('5000');await w.getByRole('button',{name:'Create price draft'}).click();await approve('price-1');
 assert.equal(await w.locator('ol li').count(),9);
 const content=page.getByRole('region',{name:'Academic content lab'});
 await content.getByRole('button',{name:'Save content draft'}).click();
 const lesson=content.locator('.content-queue article').filter({has:page.getByRole('heading',{name:'Set operations and counting',exact:true})});
 await lesson.getByRole('button',{name:'Submit content'}).click();
 await lesson.getByRole('button',{name:'Simulate approval'}).click();
 assert.match(await lesson.innerText(),/approved/i);assert.match(await lesson.innerText(),/Publication blocked/);
 await lesson.getByRole('button',{name:'Withdraw content'}).click();
 assert.match(await lesson.innerText(),/withdrawn/i);
 await lesson.getByRole('button',{name:'Load for amendment'}).click();
 await content.getByRole('button',{name:'Save content draft'}).click();
 assert.match(await lesson.innerText(),/Version 2/);
 assert.equal(await content.locator('ol li').count(),5);
 await mkdir('release-evidence/browser',{recursive:true});await page.screenshot({path:'release-evidence/browser/academy-lab-desktop.png',fullPage:true});
 await page.setViewportSize({width:390,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'Mobile overflow');await page.screenshot({path:'release-evidence/browser/academy-lab-mobile.png',fullPage:true});
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 await page.reload();await page.getByRole('heading',{name:'Academy course governance'}).waitFor();assert.equal(await page.locator('.workspace ol li').count(),0);
 assert.equal(await page.getByRole('region',{name:'Academic content lab'}).locator('ol li').count(),0);
 console.log('Academy lab: curriculum, offering, price and content workflow, audit, mobile layout and reset PASS');
}finally{if(browser)await browser.close();server.kill('SIGTERM');}
