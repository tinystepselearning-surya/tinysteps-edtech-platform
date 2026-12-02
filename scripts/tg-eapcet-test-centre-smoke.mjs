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
 browser=await chromium.launch({headless:true});const context=await browser.newContext({viewport:{width:390,height:844}});const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.goto(url);await page.getByRole('heading',{name:'Build your free test'}).waitFor();
 // The old learner-history key is removed without touching unrelated storage.
 await page.evaluate(()=>{localStorage.setItem('tg-eapcet-local-progress-v1','legacy-test');localStorage.setItem('unrelated-test','keep');});
 await page.reload();await page.getByRole('heading',{name:'Build your free test'}).waitFor();
 assert.equal(await page.evaluate(()=>localStorage.getItem('tg-eapcet-local-progress-v1')),null);
 assert.equal(await page.evaluate(()=>localStorage.getItem('unrelated-test')),'keep');
 await page.evaluate(()=>localStorage.removeItem('unrelated-test'));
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
 // Verify completed history survives a refresh in this tab, but not an independently opened tab.
 await page.getByRole('button',{name:'Create another test'}).click();
 await page.getByRole('combobox',{name:'History stream'}).selectOption('agriculture-pharmacy');
 await page.getByRole('heading',{name:'Attempt history & trends'}).waitFor();
 assert.equal(await page.locator('.trend-row').count(),2);
 await page.getByRole('button',{name:/Mistakes \(/}).click();
 await page.getByRole('button',{name:'Practise missed questions'}).click();
 await page.getByText(/selected revision questions/).waitFor();
 await page.getByRole('button',{name:'Clear revision selection'}).click();
 assert.ok(await page.evaluate(()=>sessionStorage.getItem('tg-eapcet-session-progress-v1')));
 assert.equal(await page.evaluate(()=>localStorage.length),0);
 const isolated=await context.newPage();isolated.on('pageerror',e=>errors.push(String(e)));
 await isolated.goto(url);await isolated.getByRole('heading',{name:'Learning progress'}).waitFor();
 await isolated.getByRole('combobox',{name:'History stream'}).selectOption('agriculture-pharmacy');
 await isolated.getByText('No completed attempts in this stream.').waitFor();
 assert.equal(await isolated.evaluate(()=>sessionStorage.getItem('tg-eapcet-session-progress-v1')),null);
 await isolated.close();
 const second=page;
 await second.reload();await second.getByRole('heading',{name:'Learning progress'}).waitFor();
 await second.getByRole('combobox',{name:'History stream'}).selectOption('agriculture-pharmacy');
 assert.equal(await second.locator('.trend-row').count(),2);
 await second.getByRole('button',{name:/Mistakes \(/}).click();
 await second.locator('.notebook summary').first().click();
 await second.getByRole('button',{name:'Bookmark question',exact:true}).first().click();
 await second.getByRole('button',{name:/Bookmarks \(/}).click();
 await second.getByRole('button',{name:'Practise bookmarks'}).click();
 await second.getByText('1 selected revision questions',{exact:false}).waitFor();
 await second.getByRole('button',{name:'Clear revision selection'}).click();
 await second.getByRole('combobox',{name:'Examination stream'}).selectOption('engineering');
 await second.getByRole('spinbutton',{name:'Question count'}).fill('12');
 await second.getByRole('combobox',{name:'Difficulty',exact:true}).selectOption('foundation');
 await second.getByRole('combobox',{name:'Subject distribution'}).selectOption('exam-proportional');
 await second.getByText('Mathematics: 6',{exact:true}).waitFor();
 for(const viewport of [{width:390,height:844},{width:820,height:1180},{width:1440,height:900}]){
  await second.setViewportSize(viewport);assert.ok(await second.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'Builder overflow '+viewport.width);
 }
 await second.getByRole('button',{name:'Start test'}).click();
 for(const viewport of [{width:390,height:844},{width:820,height:1180},{width:1440,height:900}]){
  await second.setViewportSize(viewport);assert.ok(await second.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'Exam overflow '+viewport.width);
 }
 await second.getByRole('button',{name:'Submit test',exact:true}).click();await second.getByRole('button',{name:'Confirm submission'}).click();await second.getByRole('heading',{name:'Your practice results'}).waitFor();
 for(const viewport of [{width:390,height:844},{width:820,height:1180},{width:1440,height:900}]){
  await second.setViewportSize(viewport);assert.ok(await second.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'Results overflow '+viewport.width);
 }
 await second.getByRole('button',{name:'Clear local history'}).click();await second.getByRole('button',{name:'Confirm clear history'}).click();
 await second.getByRole('heading',{name:'Build your free test'}).waitFor();
 await second.reload();await second.getByText('No completed attempts in this stream.').waitFor();
 assert.equal(await second.evaluate(()=>localStorage.length),0);
 assert.deepEqual(errors,[]);console.log('TG EAPCET advanced test centre mobile, tablet and desktop smoke passed');
}finally{if(browser)await browser.close();server.kill();}
