// Real Hosting emulator, exact candidate. No intercepted preview routes.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {programmeQuestions} from '../packages/academy/site/programme-question-priorities.mjs';
const dir=resolve(process.argv[2]??'release-evidence/academy-full-learning-public'),origin='http://127.0.0.1:5097',manifest=JSON.parse(readFileSync(join(dir,'manifest.json'),'utf8'));
assert.equal(manifest.sourceHead,execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim());assert.equal(manifest.routes,787);assert.equal(manifest.deployAuthorized,false);
const response=await fetch(origin+'/learning-lab/');assert.equal(response.status,200);assert.match(response.headers.get('content-security-policy')??'',/connect-src 'none'/);
const html=await response.text();assert.match(html,/825 original question slots/);assert.match(html,/76 interactive concept laboratories/);
const {chromium,webkit}=await import(pathToFileURL(resolve(process.env.EDX_TOOL_DIR,'node_modules/playwright/index.mjs')).href),rows=[];
const slots=[['JEE Main',162],['JEE Advanced',159],['AP EAPCET',162],['TG EAPCET',162],['NEET UG',180]];
for(const [engine,driver] of Object.entries({chromium,webkit})){
 const browser=await driver.launch();
 try{for(const width of [390,1440]){
  const ctx=await browser.newContext({viewport:{width,height:width===390?844:900},serviceWorkers:'block',reducedMotion:'reduce',bypassCSP:false});
  const errors=[],violations=[],unexpected=[];await ctx.exposeBinding('recordIlpCsp',(_source,d)=>violations.push(d));await ctx.addInitScript(()=>document.addEventListener('securitypolicyviolation',e=>void window.recordIlpCsp(e.effectiveDirective)));
  const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!r.url().startsWith(origin+'/')&&!r.url().startsWith('data:'))unexpected.push(r.url());});
  try{
   for(const group of programmeQuestions){
    const res=await page.goto(origin+group.path);assert.equal(res.status(),200);
    const section=page.locator('.academy-priority-questions');await section.getByRole('heading',{level:2}).waitFor();
    assert.equal(await section.locator('[data-priority-question]').count(),10);
    assert.ok(await section.isVisible(),'Programme question section hidden: '+group.path);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Programme priority section overflow: '+group.path);
   }
   await page.goto(origin+'/');await page.locator('body > .academy-shell-fixed').getByRole('link',{name:'Learning Lab',exact:true}).click();await page.getByRole('heading',{name:'Interactive learning lab',exact:true}).waitFor();
   const conceptCases=[["math","Quadratic roots"],["physics","Projectile motion"],["friction","Forces and friction"],["energy","Work and energy"],["collision","Momentum and collisions"],["circuit","Series and parallel circuits"],["chemistry","Solution dilution"],["matrix-transform","Matrix transformations and determinants"],["membrane-transport","Membrane transport and diffusion"]];
   for(const [concept,title] of conceptCases){
    await page.goto(origin+'/learning-lab/?lab=exam&concept='+concept+(concept==='membrane-transport'?'&pathway=NEET%20UG':''));
    await page.getByRole('heading',{name:'Exam Concept Laboratories',exact:true}).waitFor();
    await page.locator('.exam-current strong').filter({hasText:title}).waitFor();
    assert.equal(await page.getByRole('button',{name:'Experiment',exact:true}).getAttribute('aria-pressed'),'true');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1),'Public exam workspace exceeds viewport');
   }
   await page.goto(origin+'/learning-lab/?lab=exam&concept=not-a-real-lab&pathway=unknown');
   await page.getByRole('button',{name:'Practice assessment',exact:true}).waitFor();
   assert.equal(await page.getByRole('button',{name:'Browse labs',exact:true}).getAttribute('aria-pressed'),'true');
   await page.getByRole('button',{name:'Practice assessment',exact:true}).click();
   await page.getByRole('heading',{name:'Build a practice test',exact:true}).waitFor();
   await page.goto(origin+'/learning-lab/');
   await page.getByRole('link',{name:'Explore practice assessments',exact:true}).click();
   await page.getByRole('heading',{name:'Build a practice test',exact:true}).waitFor();
   for(const [pathway,count] of slots){
    await page.getByLabel('Programme',{exact:true}).selectOption(pathway);
    await page.getByRole('checkbox',{name:'Include supplementary topics (not primary syllabus links)'}).check();
    await page.getByRole('status').filter({hasText:new RegExp('· '+count+' available question slots')}).waitFor();
   }
   await page.getByRole('button',{name:'Start assessment',exact:true}).click();await page.getByRole('heading',{name:/Question 1 of/}).waitFor();
   await page.getByRole('button',{name:'Submit assessment',exact:true}).click();await page.getByRole('button',{name:'Confirm submission',exact:true}).click();await page.getByRole('heading',{name:'Assessment results',exact:true}).waitFor();
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&document.documentElement.scrollHeight<=innerHeight+1),'Assessment overflow');
   await page.getByRole('navigation',{name:'Learning Lab navigation'}).getByRole('link',{name:'Block Builder',exact:true}).click();await page.getByRole('heading',{name:'Block Builder',exact:true}).waitFor();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Builder overflow');
   assert.deepEqual(errors,[]);assert.deepEqual(violations,[]);assert.deepEqual(unexpected,[]);assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);
   rows.push({engine,width,slots:825,errors,violations,unexpected,status:'passed'});
  }finally{await ctx.close();}
 }}finally{await browser.close();}
}
writeFileSync(join(dir,'full-learning-hosting-verification.json'),JSON.stringify({sourceHead:manifest.sourceHead,rows,deployAuthorized:false,liveVerified:false,facultyApproved:false},null,2)+'\n');
