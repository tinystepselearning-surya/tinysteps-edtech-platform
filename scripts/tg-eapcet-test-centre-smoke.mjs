import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createRequire} from 'node:module';
import {join} from 'node:path';
const require=createRequire(join(process.env.TG_TOOL_DIR,'package.json'));
const {chromium}=require('playwright');
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','apps/tg-eapcet-test-centre','--host','127.0.0.1','--port','4178','--strictPort'],{stdio:'inherit'});
let browser;
try{
 const url='http://127.0.0.1:4178';let ready=false;
 for(let i=0;i<80;i++){try{if((await fetch(url)).ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,250));}
 assert.ok(ready);
 browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:390,height:844}});const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.goto(url);await page.getByRole('heading',{name:'Build your free test'}).waitFor();
 assert.equal(await page.locator('meta[name=robots]').getAttribute('content'),'noindex,nofollow');
 await page.getByRole('combobox',{name:'Examination stream'}).selectOption('agriculture-pharmacy');
 await page.getByRole('combobox',{name:'Test mode'}).selectOption('mock');
 await page.getByText('160/160',{exact:true}).waitFor();await page.getByText('03:00:00',{exact:true}).waitFor();
 await page.getByRole('combobox',{name:'Test mode'}).selectOption('mixed');
 await page.getByRole('spinbutton',{name:'Question count'}).fill('3');
 await page.getByRole('spinbutton',{name:'Time limit (minutes)'}).fill('1');
 await page.getByRole('button',{name:'Start test'}).click();
 await page.getByRole('radio').first().check();await page.getByRole('button',{name:'Mark for review'}).click();
 await page.getByRole('button',{name:'Next question'}).click();
 await page.reload();await page.getByText(/Question 2 of 3/).waitFor();
 await page.getByRole('button',{name:'Previous',exact:true}).click();
 assert.ok(await page.getByRole('radio').first().isChecked());
 await page.getByRole('button',{name:'Remove review mark'}).waitFor();
 await page.getByRole('button',{name:'Submit test',exact:true}).click();await page.getByRole('button',{name:'Continue test'}).click();
 await page.getByRole('button',{name:'Submit test',exact:true}).click();await page.getByRole('button',{name:'Confirm submission'}).click();
 await page.getByRole('heading',{name:'Your practice results'}).waitFor();
 await page.locator('.review-toggle').first().click();await page.getByText(/Correct answer:/).first().waitFor();
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'Mobile horizontal overflow');
 await page.getByRole('button',{name:'Practise topic'}).first().click();await page.getByRole('heading',{name:'Build your free test'}).waitFor();
 assert.equal(await page.getByRole('combobox',{name:'Test mode'}).inputValue(),'topic');
 await page.getByRole('spinbutton',{name:'Time limit (minutes)'}).fill('1');await page.getByRole('button',{name:'Start test'}).click();
 // Advance the browser clock, not stored question data or marks.
 await page.clock.install({time:new Date()});await page.clock.fastForward(61000);
 await page.getByRole('heading',{name:'Your practice results'}).waitFor();await page.getByText(/Time expired/).waitFor();
 assert.deepEqual(errors,[]);console.log('TG EAPCET test centre mobile smoke passed');
}finally{if(browser)await browser.close();server.kill();}
