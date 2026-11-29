import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createRequire} from 'node:module';
import {join} from 'node:path';
const require=createRequire(join(process.env.TG_TOOL_DIR,'package.json'));
const {chromium}=require('playwright');
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','apps/tg-eapcet-lab','--host','127.0.0.1','--port','4177','--strictPort'],{stdio:'inherit'});
let browser;
try{
 const url='http://127.0.0.1:4177';let ready=false;
 for(let i=0;i<50;i++){try{if((await fetch(url)).ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,200));}
 assert.ok(ready,'Preview server did not start');
 browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:390,height:844}});const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.goto(url);await page.getByRole('heading',{name:'Hyperbolic function explorer'}).waitFor();
 assert.equal(await page.locator('meta[name=robots]').getAttribute('content'),'noindex,nofollow');
 await page.getByRole('slider',{name:'Selected x'}).fill('1.5');await page.getByText('2.3524',{exact:false}).first().waitFor();
 await page.getByRole('combobox',{name:'Subject',exact:true}).selectOption('zoology');
 await page.getByRole('combobox',{name:'Choose an experience'}).selectOption('cockroach');
 await page.getByRole('button',{name:'3. Tracheae',exact:true}).click();await page.getByText('Branching air-filled tubes.',{exact:true}).waitFor();
 await page.getByRole('button',{name:/Revision \(/}).click();await page.getByRole('searchbox',{name:'Search revision'}).fill('digestion');await page.getByRole('button',{name:'Reveal answer'}).first().click();await page.getByText('Small intestine.',{exact:true}).waitFor();
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'Mobile horizontal overflow');
 assert.deepEqual(errors,[]);console.log('TG EAPCET visual and revision mobile smoke passed');
}finally{if(browser)await browser.close();server.kill();}
