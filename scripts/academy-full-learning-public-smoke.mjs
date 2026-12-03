// Real Hosting emulator, exact candidate. No intercepted preview routes.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {programmeQuestions,resourceHref,priorityCssPath} from '../packages/academy/site/programme-question-priorities.mjs';
import {subjectGroups,subjectAnswerPaths,subjectRoots,subjectPrioritySummary} from '../packages/academy/site/subject-question-priorities.mjs';
import {agricultureGroups,agriculturePaths,agricultureRoots,agricultureSummary} from '../packages/academy/site/agriculture-question-priorities.mjs';
import {stemPath,stemGroups,stemPrioritySummary} from '../packages/academy/site/stem-question-priorities.mjs';
import {commercialGroups,commercialPrioritySummary} from '../packages/academy/site/commercial-question-priorities.mjs';
import {academyCourseCatalogue} from '../packages/academy/site/online-coaching-routes.mjs';
import {conceptReview,reviewInventory} from '../packages/interactive-learning/assessment/concept-review.ts';
const dir=resolve(process.argv[2]??'release-evidence/academy-full-learning-public'),origin='http://127.0.0.1:5097',manifest=JSON.parse(readFileSync(join(dir,'manifest.json'),'utf8'));
assert.equal(manifest.sourceHead,execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim());assert.equal(manifest.routes,787);assert.equal(manifest.deployAuthorized,false);assert.deepEqual(manifest.subjectPriorityRelease,subjectPrioritySummary);assert.deepEqual(manifest.agriculturePriorityRelease,agricultureSummary);assert.deepEqual(manifest.stemPriorityRelease,stemPrioritySummary);assert.deepEqual(manifest.commercialPriorityRelease,commercialPrioritySummary);assert.deepEqual(manifest.conceptReviewRelease,reviewInventory());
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
   const assertSection=async group=>{
    const section=page.locator('.academy-priority-questions[data-priority-path="'+group.path+'"]');
    await section.getByRole('heading',{level:2}).waitFor();
    assert.equal(await section.getAttribute('data-priority-path'),group.path);
    assert.equal(await section.locator('[data-priority-question]').count(),10);
    assert.ok(await section.isVisible(),'Programme question section hidden: '+group.path);
    const shortcut=page.locator('.academy-priority-skip');assert.equal(await shortcut.count(),1);assert.equal(await shortcut.getAttribute('href'),'#academy-programme-priority-start');
    await shortcut.focus();await shortcut.press('Enter');assert.equal(await page.evaluate(()=>document.activeElement?.id),'academy-programme-priority-start');
    await page.waitForFunction(p=>[...document.styleSheets].some(s=>s.href&&new URL(s.href).pathname===p&&(!s.media.mediaText||matchMedia(s.media.mediaText).matches)),priorityCssPath);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Programme priority section overflow: '+group.path);
   };
   for(const group of programmeQuestions){
    const res=await page.goto(origin+group.path);assert.equal(res.status(),200);
    await assertSection(group);
    // Check actual rendered links against the data, then exercise each destination.
    for(const row of group.rows){
     const href=resourceHref(group,row);if(!href)continue;
     assert.equal(await page.locator('[data-priority-question="'+row.id+'"] a').getAttribute('href'),href);
    }
   }
   // R02: each canonical answer page serves exactly the selected subject questions.
   for(const path of subjectAnswerPaths){
    const res=await page.goto(origin+path);assert.equal(res.status(),200);
    const section=page.locator('[data-r02-path="'+path+'"]');await section.waitFor();
    const expected=subjectGroups.filter(g=>g.path===path);
    assert.equal(await section.locator('[data-r02-question]').count(),expected.length*10);
    for(const g of expected)for(const row of g.rows){
     const card=section.locator('[data-r02-question="'+row.bankId+'"]');
     assert.equal(await card.locator('a').getAttribute('href'),row.href);
     assert.ok((await card.textContent()).includes(row.answer));
    }
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Subject priority overflow: '+path);
   }
   for(const path of subjectRoots){
    await page.goto(origin+path);
    const nav=page.locator('[data-r02-path="'+path+'"] nav[aria-label="Subject practice priorities"]');await nav.waitFor();
    assert.equal(await nav.getByRole('link').count(),3);
   }
   // JEE uses React's own same-document subject navigation; no stale root or subject content.
   await page.goto(origin+'/jee/');
   await page.waitForFunction(()=>window.__academyShell?.ready===true);
   await page.evaluate(()=>{window.__r02NavigationProbe='same-document';});
   const subjectPath='/jee-main/mathematics/';
   await page.locator('#root a[href="'+subjectPath+'"]').first().click();
   await page.waitForURL(origin+subjectPath);
   await page.locator('[data-r02-path="'+subjectPath+'"]').waitFor();
   assert.equal(await page.locator('[data-r02-question]').count(),10);
   assert.equal(await page.evaluate(()=>window.__r02NavigationProbe),'same-document');
   const subjectSkip=page.locator('.academy-priority-skip');assert.equal(await subjectSkip.getAttribute('href'),'#academy-subject-priority-start');await subjectSkip.focus();await subjectSkip.press('Enter');assert.equal(await page.evaluate(()=>document.activeElement?.id),'academy-subject-priority-start');
   await page.goBack();await page.waitForURL(origin+'/jee/');
   await page.locator('[data-r02-path="/jee/"]').waitFor();
   assert.equal(await page.locator('[data-r02-question]').count(),0);
   await page.goForward();await page.waitForURL(origin+subjectPath);
   await page.locator('[data-r02-path="'+subjectPath+'"]').waitFor();
   assert.equal(await page.locator('[data-r02-question]').count(),10);
   assert.equal(await page.evaluate(()=>window.__r02NavigationProbe),'same-document');
   // Every subject association's actual lab destination on Chromium desktop;
   // one per subject group on WebKit desktop, in addition to all static links on both widths.
   if(width===1440)for(const g of subjectGroups)for(const row of engine==='chromium'?g.rows:g.rows.slice(0,1)){
    const res=await page.goto(origin+row.href);assert.equal(res.status(),200);
    await page.waitForFunction(title=>document.querySelector('.exam-current strong')?.textContent===title,row.title);
    assert.ok((await page.locator('.exam-current > span').first().textContent()).startsWith(g.programme+' · '+g.subject));
    assert.equal(await page.getByRole('button',{name:'Experiment',exact:true}).getAttribute('aria-pressed'),'true');
   }
   // R03: all four biology subjects, two stream guides and two programme roots.
   for(const path of agriculturePaths){
    const res=await page.goto(origin+path);assert.equal(res.status(),200);
    const section=page.locator('[data-r03-path="'+path+'"]');await section.waitFor();
    const g=agricultureGroups.find(x=>x.path===path);
    assert.equal(await section.locator('[data-r03-question]').count(),g?10:0);
    if(g)for(const row of g.rows){
     const card=section.locator('[data-r03-question="'+row.id+'"]');
     assert.equal(await card.locator('a').getAttribute('href'),row.href);
     assert.ok((await card.textContent()).includes(row.answer));
    }
    else assert.equal(await section.locator('nav a').count(),agricultureRoots.includes(path)?3:4);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Agriculture overflow: '+path);
   }
   if(width===1440)for(const g of agricultureGroups)for(const row of g.rows){
    const res=await page.goto(origin+row.href);assert.equal(res.status(),200);
    assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'),'https://academy.tinystepslearning.com'+row.href);
   }
   // R04: both grade sections contain source-backed answers, and every lesson link opens the correct workspace.
   await page.goto(origin+stemPath);
   const stem=page.locator('[data-r04-path="'+stemPath+'"]');await stem.waitFor();
   assert.equal(await stem.locator('[data-r04-question]').count(),20);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'STEM priority overflow');
   for(const g of stemGroups)for(const row of g.rows){
    const card=stem.locator('[data-r04-question="'+row.id+'"]');
    assert.equal(await card.locator('a').getAttribute('href'),row.href);
    assert.ok((await card.textContent()).includes(row.answer));
    const reveal=card.locator('details');assert.equal(await reveal.count(),1);assert.equal(await reveal.getAttribute('open'),null);assert.equal(await reveal.locator('p').first().isVisible(),false);
    if(row===g.rows[0]){const summary=reveal.locator('summary');await summary.focus();await summary.press('Enter');assert.equal(await reveal.locator('p').first().isVisible(),true);await summary.press('Enter');assert.equal(await reveal.locator('p').first().isVisible(),false);}
    if(width===1440||row===g.rows[0]){
     await card.locator('a').click();
     await page.waitForURL(origin+stemPath+row.href);
     await page.locator('article.stem-lesson').getByRole('heading',{name:row.title,exact:true}).waitFor();
     assert.equal(await page.getByLabel('Class',{exact:true}).inputValue(),String(g.grade));
     assert.equal(await page.getByLabel('Lesson view',{exact:true}).inputValue(),row.lessonId);
    }
   }
   const direct=stemGroups[1].rows[0];
   await page.goto(origin+'/');
   const directResponse=await page.goto(origin+stemPath+direct.href);assert.equal(directResponse.status(),200);
   await page.locator('article.stem-lesson').getByRole('heading',{name:direct.title,exact:true}).waitFor();
   assert.equal(await page.getByLabel('Class',{exact:true}).inputValue(),'7');
   assert.equal(await page.getByLabel('Lesson view',{exact:true}).inputValue(),direct.lessonId);
   const earlier=stemGroups[0].rows[0];
   await stem.locator('[data-r04-question="'+earlier.id+'"] a').click();
   await page.locator('article.stem-lesson').getByRole('heading',{name:earlier.title,exact:true}).waitFor();
   await page.goBack();
   await page.locator('article.stem-lesson').getByRole('heading',{name:direct.title,exact:true}).waitFor();
   await page.goForward();
   await page.locator('article.stem-lesson').getByRole('heading',{name:earlier.title,exact:true}).waitFor();
   // Unknown fragments on an already mounted workspace must preserve the current lesson.
   await page.evaluate(()=>{location.hash='#stem-lesson=not-a-real-lesson';});
   await page.waitForURL(origin+stemPath+'#stem-lesson=not-a-real-lesson');
   assert.equal(await page.getByLabel('Lesson view',{exact:true}).inputValue(),earlier.lessonId);
   // A fresh unknown-fragment entry retains the normal class-six default.
   await page.goto(origin+'/');
   const invalidResponse=await page.goto(origin+stemPath+'#stem-lesson=not-a-real-lesson');assert.equal(invalidResponse.status(),200);
   await page.getByLabel('Class',{exact:true}).waitFor();
   assert.equal(await page.getByLabel('Class',{exact:true}).inputValue(),'6');
   // R05: one visible decision-guide view, real study links and the unmodified enquiry handoff.
   async function assertCommercial(group){
    const panel=page.locator('[data-r05-view="'+group.view+'"]');await panel.waitFor();
    assert.equal(await page.locator('[data-r05-view]:visible').count(),1);
    assert.equal(await panel.locator('[data-r05-question]').count(),10);
    for(const row of group.rows){
     const card=panel.locator('[data-r05-question="'+row.id+'"]');
     assert.equal(await card.locator('a').getAttribute('href'),row.href);
     assert.ok((await card.textContent()).includes(row.answer));
    }
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Commercial guidance overflow');
   }
   for(const g of commercialGroups){
    const response=await page.goto(origin+g.path);assert.equal(response.status(),200);
    await assertCommercial(g);await page.waitForFunction(()=>window.__academyShell?.ready===true);
    if(g.view!=='home'){
     const course=academyCourseCatalogue.find(c=>c.programme===g.view);
     await page.locator('[data-course-id="'+course.id+'"] [data-academy-enquiry-open]').click();
     const d=page.locator('#academy-enquiry-dialog');await d.waitFor();
     assert.equal(await d.locator('[data-enquiry-course]').innerText(),'Interested in: '+course.title);
     assert.equal(await d.locator('[data-enquiry-programme][aria-pressed="true"]').getAttribute('data-enquiry-programme'),g.view);
     const send=d.locator('[data-enquiry-send]');assert.equal(await send.getAttribute('aria-disabled'),'true');
     await d.locator('[data-enquiry-class="'+(g.view==='school-stem'?'class-6-7':'class-12')+'"]').click();
     assert.equal(await send.getAttribute('aria-disabled'),'false');
     assert.ok(new URL(await send.getAttribute('href')).searchParams.get('text').includes(course.title));
     await d.locator('[data-enquiry-close]').click();await d.waitFor({state:'hidden'});
    }
   }
   // All six shared-header programme switches plus back/forward and JEE internal home transition.
   await page.goto(origin+'/');
   await page.evaluate(()=>{window.__r01NavigationProbe='same-document';});
   for(const group of programmeQuestions){
    await page.waitForFunction(()=>window.__academyShell?.ready===true);
    await page.locator('body > .academy-shell-fixed a[href="'+group.path+'"]').first().click();
    await page.waitForURL(origin+group.path);await assertSection(group);await assertCommercial(commercialGroups.find(g=>g.path===group.path));
    if(group.path===stemPath)await page.locator('[data-r04-path="'+stemPath+'"]').waitFor();
    else assert.equal(await page.locator('[data-r04-path]').count(),0);
    if(agricultureRoots.includes(group.path))await page.locator('[data-r03-path="'+group.path+'"]').waitFor();
    else assert.equal(await page.locator('[data-r03-path]').count(),0);
    assert.equal(await page.evaluate(()=>window.__r01NavigationProbe),'same-document','Unexpected full reload: '+group.path);
   }
   await page.goBack();await page.waitForURL(origin+'/ap-eapcet/');await assertSection(programmeQuestions[4]);
   await page.goForward();await page.waitForURL(origin+'/classes-6-10/');await assertSection(programmeQuestions[5]);
   await page.waitForFunction(()=>window.__academyShell?.ready===true);
   await page.locator('body > .academy-shell-fixed a[href="/"]').first().click();
   await page.waitForURL(origin+'/');await page.locator('.academy-priority-questions').waitFor({state:'detached'});await assertCommercial(commercialGroups[0]);
   await page.waitForFunction(()=>window.__academyShell?.ready===true);
   await page.locator('body > .academy-shell-fixed a[href="/jee/"]').first().click();
   await page.waitForURL(origin+'/jee/');await assertSection(programmeQuestions[0]);
   await page.goBack();await page.waitForURL(origin+'/');await page.locator('.academy-priority-questions').waitFor({state:'detached'});await assertCommercial(commercialGroups[0]);
   await page.goForward();await page.waitForURL(origin+'/jee/');await assertSection(programmeQuestions[0]);
   assert.equal(await page.evaluate(()=>window.__r01NavigationProbe),'same-document','Programme history lost same-document navigation');
   // Every new mapped exam link gets a programme-and-exact-lab assertion on both engines.
   // Run once per engine at desktop; the six landing checks still run at both widths.
   if(width===1440)for(const group of programmeQuestions)for(const row of group.rows){
    const href=resourceHref(group,row);if(!href)continue;
    const res=await page.goto(origin+href);assert.equal(res.status(),200);
    if(row.resourceTitle){
     await page.waitForFunction(title=>document.querySelector('.exam-current strong')?.textContent===title,row.resourceTitle);
     assert.ok((await page.locator('.exam-current > span').first().textContent()).startsWith(group.pathway+' · '));
     assert.equal(await page.getByRole('button',{name:'Experiment',exact:true}).getAttribute('aria-pressed'),'true');
    }else if(row.resource==='builder')await page.getByRole('heading',{name:'Block Builder',exact:true}).waitFor();
   
   }
   await page.goto(origin+'/');await page.locator('body > .academy-shell-fixed').getByRole('link',{name:'Learning Lab',exact:true}).click();await page.getByRole('heading',{name:'Interactive learning lab',exact:true}).waitFor();
   // R08: validate recall, answer reveal, navigation and filtered familiar assessment.
   const reviewCases=[['JEE Main','math'],['JEE Advanced','math'],['TG EAPCET','circuit'],['AP EAPCET','chemistry'],['NEET UG','mendelian-genetics']];
   for(const [pathway,lab] of reviewCases){
    const deck=conceptReview(pathway,lab);assert.ok(deck);
    await page.goto(origin+'/learning-lab/?lab=exam&pathway='+encodeURIComponent(pathway)+'&concept='+lab+'&view=review');
    await page.getByRole('heading',{name:'Concept revision cards',exact:true}).waitFor();
    for(let i=0;i<deck.cards.length;i++){
     const card=deck.cards[i],panel=page.locator('[data-review-card="'+card.id+'"]');
     await panel.waitFor();assert.equal(await panel.locator('[data-review-answer]').count(),0);assert.deepEqual(await panel.locator('ul[aria-label="Original question choices"] li').allTextContents(),card.options);
     await panel.getByRole('button',{name:'Reveal answer and explanation'}).click();
     const answer=panel.locator('[data-review-answer]');await answer.waitFor();
     assert.ok((await answer.textContent()).includes(card.answer));assert.ok((await answer.textContent()).includes(card.explanation));
     await panel.getByRole('button',{name:'Hide answer'}).click();assert.equal(await panel.locator('[data-review-answer]').count(),0);
     if(i<deck.cards.length-1)await panel.getByRole('button',{name:'Next card'}).click();
    }
    await page.getByRole('button',{name:'Check this concept',exact:true}).click();
    await page.getByRole('heading',{name:'Build a practice test',exact:true}).waitFor();
    assert.equal(await page.getByLabel('Programme',{exact:true}).inputValue(),pathway);
    assert.equal(await page.getByLabel('Subject',{exact:true}).inputValue(),deck.subject);
    assert.equal(await page.getByLabel('Concept',{exact:true}).inputValue(),lab);
    await page.getByRole('status').filter({hasText:'· 3 available question slots'}).waitFor();
    await page.getByRole('button',{name:'Return to revision cards',exact:true}).click();
    await page.getByRole('heading',{name:'Concept revision cards',exact:true}).waitFor();
    await page.getByRole('button',{name:'Open experiment',exact:true}).click();
    assert.equal(await page.getByRole('button',{name:'Experiment',exact:true}).getAttribute('aria-pressed'),'true');
    await page.getByRole('button',{name:'Practice',exact:true}).click();
    await page.getByRole('button',{name:'Revision cards',exact:true}).click();
    await page.getByRole('heading',{name:'Concept revision cards',exact:true}).waitFor();
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&document.documentElement.scrollHeight<=innerHeight+1),'Review overflow');
   }
   await page.goto(origin+'/learning-lab/?lab=exam&concept=unknown&view=review');
   await page.getByRole('button',{name:'Browse labs',exact:true}).waitFor();
   assert.equal(await page.getByRole('button',{name:'Browse labs',exact:true}).getAttribute('aria-pressed'),'true');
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
   rows.push({engine,width,slots:825,reviewDeckCases:5,reviewCardsVerified:15,conceptFilteredAssessmentVerified:true,programmePriorityPages:6,programmePriorityQuestions:60,programmeNavigationVerified:true,subjectPriorityGroups:15,subjectPriorityQuestions:150,subjectNavigationVerified:true,agriculturePriorityGroups:4,agriculturePriorityQuestions:40,stemPriorityGroups:2,stemPriorityQuestions:20,commercialPriorityPages:7,commercialPriorityQuestions:70,commercialEnquiryVerified:true,stemLessonDestinations:width===1440?20:2,agricultureChapterDestinations:width===1440?40:0,subjectLabDestinations:width===1440?(engine==='chromium'?150:15):0,mappedResourceDestinations:width===1440?51:0,errors,violations,unexpected,status:'passed'});
  }finally{await ctx.close();}
 }}finally{await browser.close();}
}
writeFileSync(join(dir,'full-learning-hosting-verification.json'),JSON.stringify({sourceHead:manifest.sourceHead,rows,deployAuthorized:false,liveVerified:false,facultyApproved:false},null,2)+'\n');
