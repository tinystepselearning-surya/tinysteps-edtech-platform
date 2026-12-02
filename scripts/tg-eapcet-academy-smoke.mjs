import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createRequire} from 'node:module';
import {join} from 'node:path';
const require=createRequire(join(process.env.TG_TOOL_DIR,'package.json')), {chromium}=require('playwright');
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','apps/tg-eapcet-academy','--host','127.0.0.1','--port','4179','--strictPort'],{stdio:'inherit'});
let browser;
try{
 const url='http://127.0.0.1:4179';let ready=false;
 for(let i=0;i<80;i++){try{if((await fetch(url)).ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,250));}assert.ok(ready);
 browser=await chromium.launch({headless:true});const context=await browser.newContext({viewport:{width:390,height:844}});const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));
 const go=async name=>{await page.getByRole('navigation',{name:'Academy navigation'}).getByRole('button',{name,exact:true}).click();};
 const noOverflow=async()=>{for(const width of [320,390,820,1440]){await page.setViewportSize({width,height:900});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'Horizontal overflow '+width);}};
 await page.goto(url);await page.getByRole('heading',{name:/Build understanding/}).waitFor();
 assert.equal(await page.locator('meta[name=robots]').getAttribute('content'),'noindex,nofollow');
 assert.equal(await page.locator('.subject-card').count(),3);await page.getByText('638',{exact:true}).waitFor();await noOverflow();
 await page.getByRole('button',{name:'Open Physics',exact:true}).click();await page.getByRole('heading',{name:'Understand every chapter'}).waitFor();assert.equal(await page.getByRole('combobox',{name:'Subject',exact:true}).inputValue(),'physics');await page.getByText('30 matching chapters',{exact:true}).waitFor();
 await page.getByRole('searchbox',{name:'Search chapters and topics'}).fill('zzzz-no-result');await page.getByText('No chapters match.',{exact:false}).waitFor();assert.equal(await page.getByRole('region',{name:'Selected chapter'}).count(),0);
 await page.getByRole('searchbox',{name:'Search chapters and topics'}).fill('potentiometer');await page.getByText('1 matching chapters',{exact:true}).waitFor();
 await page.locator('.chapter-grid .chapter-card').first().click();await page.getByRole('region',{name:'Selected chapter'}).getByRole('heading',{name:/current electricity/i,exact:true}).waitFor();await noOverflow();
 const topic=page.locator('.topic-card').filter({hasText:'potentiometer'});await topic.getByRole('button',{name:'Practise topic'}).click();
 await page.getByRole('heading',{name:'Build your free test'}).waitFor();assert.equal(await page.getByRole('combobox',{name:'Test mode'}).inputValue(),'topic');
 assert.equal(await page.getByRole('spinbutton',{name:'Question count'}).inputValue(),'1');
 await page.getByRole('spinbutton',{name:'Time limit (minutes)'}).fill('5');
 await page.getByRole('button',{name:'Start test'}).click();await page.getByRole('radio').first().check();
 await go('Overview');await page.getByRole('button',{name:'Resume attempt'}).waitFor();
 await page.getByRole('group',{name:'Programme stream'}).getByRole('button',{name:'BiPC',exact:true}).click();await page.getByRole('alert').filter({hasText:'Finish or submit'}).waitFor();assert.equal(await page.getByRole('group',{name:'Programme stream'}).getByRole('button',{name:'MPC',exact:true}).getAttribute('aria-pressed'),'true');
 await page.getByRole('button',{name:'Resume attempt'}).click();assert.ok(await page.getByRole('radio').first().isChecked());await noOverflow();
 await page.getByRole('button',{name:'Submit test',exact:true}).click();await page.getByRole('button',{name:'Confirm submission'}).click();await page.getByRole('heading',{name:'Your practice results'}).waitFor();await noOverflow();
 await go('Overview');await page.locator('.stat').filter({hasText:'Completed attempts'}).getByText('1',{exact:true}).waitFor();
 await page.getByRole('group',{name:'Programme stream'}).getByRole('button',{name:'BiPC',exact:true}).click();await page.getByText('661',{exact:true}).waitFor();assert.equal(await page.locator('.subject-card').count(),4);assert.equal(await page.locator('.subject-mathematics').count(),0);
 await go('Visual lab');await page.getByRole('heading',{name:'Make the invisible visible'}).waitFor();const lab=page.locator('.tg-lab-workspace');assert.equal(await lab.getByRole('combobox',{name:'Subject',exact:true}).locator('option[value=mathematics]').count(),0);
 await lab.getByRole('combobox',{name:'Subject',exact:true}).selectOption('zoology');await lab.getByRole('combobox',{name:'Choose an experience'}).selectOption('cockroach');await lab.getByRole('button',{name:/trache/i}).first().click();await noOverflow();
 await go('Revision centre');await page.getByRole('heading',{name:'Recall before you reveal'}).waitFor();await page.getByRole('searchbox',{name:'Search revision'}).fill('zzzz-no-result');await page.getByText('No revision resources match.',{exact:false}).waitFor();await page.getByRole('searchbox',{name:'Search revision'}).fill('pleiotropy');await page.locator('.recall-card summary').first().click();assert.ok(await page.locator('.recall-card[open]').first().getByText('Answer:',{exact:true}).isVisible());await noOverflow();
 await page.reload();await page.getByRole('heading',{name:'Recall before you reveal'}).waitFor();assert.equal(await page.getByRole('group',{name:'Programme stream'}).getByRole('button',{name:'BiPC',exact:true}).getAttribute('aria-pressed'),'true');
 // Keyboard skip link must focus content without mutating the current view.
 await page.getByText('Skip to workspace',{exact:true}).focus();await page.keyboard.press('Enter');
 assert.equal(await page.evaluate(()=>document.activeElement?.id),'workspace-content');assert.equal(new URL(page.url()).hash,'#revision');
 // Storage writes deliberately fail in this isolated context; mounted exam must not lose responses when navigating away.
 const isolated=await browser.newContext({viewport:{width:390,height:844}});await isolated.addInitScript(()=>{const original=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='tg-eapcet-draft-attempt-v1')throw new Error('Test storage failure');return original.call(this,k,v);};});
 const q=await isolated.newPage();q.on('pageerror',e=>errors.push(String(e)));await q.goto(url+'/#tests');
 await q.getByRole('heading',{name:'Build your free test'}).waitFor();await q.getByRole('spinbutton',{name:'Question count'}).fill('2');await q.getByRole('spinbutton',{name:'Time limit (minutes)'}).fill('5');await q.getByRole('button',{name:'Start test'}).click();await q.getByRole('radio').first().check();await q.getByText(/Browser storage is unavailable/).waitFor();
 await q.getByRole('navigation',{name:'Academy navigation'}).getByRole('button',{name:'Overview',exact:true}).click();await q.getByRole('button',{name:'Resume attempt'}).waitFor();await q.getByRole('group',{name:'Programme stream'}).getByRole('button',{name:'BiPC',exact:true}).click();await q.getByRole('alert').filter({hasText:'Finish or submit'}).waitFor();
 await q.getByRole('button',{name:'Resume attempt'}).click();assert.ok(await q.getByRole('radio').first().isChecked());await q.getByRole('button',{name:'Next question'}).click();await q.getByRole('button',{name:'Previous',exact:true}).click();assert.ok(await q.getByRole('radio').first().isChecked());
 await isolated.close();
 const perf=await page.evaluate(()=>{const n=performance.getEntriesByType('navigation')[0];return {domContentLoadedMs:n?.domContentLoadedEventEnd,loadMs:n?.loadEventEnd,resourceCount:performance.getEntriesByType('resource').length,transferBytes:performance.getEntriesByType('resource').reduce((s,r)=>s+(r.transferSize??0),0)};});
 console.log('Local preview navigation metrics (not field Core Web Vitals):',JSON.stringify(perf));
 assert.deepEqual(errors,[]);console.log('Integrated TG Academy workspace 320/390/820/1440 browser smoke passed');
}finally{if(browser)await browser.close();server.kill();}
