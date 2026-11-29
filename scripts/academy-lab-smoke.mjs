import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {spawn} from 'node:child_process';
import {allDrafts} from '../packages/academy/content/draft-inventory.ts';
import {academicReference} from '../packages/academy/site/academic-pages.ts';
import {chapterPages} from '../packages/academy/site/knowledge-pages.ts';
const belowTen=academicReference.units.filter(u=>allDrafts.filter(d=>d.body.kind==='question'&&d.conceptIds.some(id=>academicReference.mappings.some(m=>m.unitId===u.id&&m.conceptId===id))).length<10).length;
const origin='http://127.0.0.1:4175';
const {chromium}=await import(pathToFileURL(resolve(process.env.EDX_TOOL_DIR,'node_modules/playwright/index.mjs')).href);
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js',...(process.env.EDX_REVIEW_BUILT?['preview','apps/master-data-lab']:['apps/master-data-lab']),'--host','127.0.0.1','--port','4175','--strictPort'],{stdio:'inherit'});
let browser;
try{
 for(let i=0;i<80;i++){if(server.exitCode!==null)throw Error('Lab server exited');try{if((await fetch(origin)).ok)break;}catch{}if(i===79)throw Error('Lab server unavailable');await new Promise(r=>setTimeout(r,250));}
 browser=await chromium.launch({headless:true});const context=await browser.newContext({viewport:{width:1440,height:900},serviceWorkers:'block'});const page=await context.newPage();const errors=[],external=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error'&&/hydrat|server.rendered|Minified React error #(?:418|423|425)/i.test(m.text()))errors.push(m.text());});
 await context.route('**/*',r=>{if(new URL(r.request().url()).origin!==origin){external.push(r.request().url());return r.abort();}return r.continue();});
 if(process.env.EDX_REVIEW_BUILT){
  const staticContext=await browser.newContext({javaScriptEnabled:false,viewport:{width:1280,height:900},serviceWorkers:'block'});
  try{const staticPage=await staticContext.newPage();
   await staticPage.goto(origin+'/jee-main/physics/electrostatics/');
   await staticPage.getByRole('heading',{name:'Electrostatics',exact:true,level:1}).waitFor();
   assert.equal(await staticPage.locator('h1').count(),1);
   const schema=JSON.parse(await staticPage.locator('head script[data-academy-schema]').textContent());assert.equal(schema['@graph'][1]['@type'],'BreadcrumbList');assert.deepEqual(schema['@graph'][1].itemListElement.map(x=>x.name),['Study materials','JEE Main Physics','Electrostatics']);
   await staticPage.getByRole('heading',{name:'What does electrostatics study?',exact:true}).waitFor();
   const evidence=staticPage.getByRole('region',{name:'Academic source and review status',exact:true});assert.match(await evidence.innerText(),/Independent faculty approval and current-cycle reconciliation pending/);assert.match(await evidence.getByRole('link',{name:'National Testing Agency — historical 2026 syllabus (PDF)'}).getAttribute('href'),/#page=4$/);
   await staticPage.getByText('Coulomb force, electric field and flux',{exact:true}).filter({visible:true}).first().waitFor();
   await staticPage.locator('details.chapter-note').filter({hasText:'Coulomb force, electric field and flux'}).locator('summary').click();
   assert.match(await staticPage.locator('details.chapter-note[open]').innerText(),/Gauss's law.*closed surface/s);
   await staticPage.getByRole('navigation',{name:'Chapter breadcrumb'}).getByRole('link',{name:'JEE Main Physics',exact:true}).click();
   await staticPage.getByRole('heading',{name:'JEE Main Physics',exact:true,level:1}).waitFor();
   await staticPage.goto(origin+'/jee-main/revision/');
   await staticPage.getByRole('heading',{name:'Formula and revision centre',exact:true,level:1}).waitFor();
   assert.ok(await staticPage.getByText('Spin-only magnetic moment',{exact:true}).first().isVisible());
  }finally{await staticContext.close();}
 }
 if(process.env.EDX_REVIEW_BUILT){await page.goto(origin+'/jee-main/physics/electrostatics/');await page.getByRole('link',{name:'Capacitors',exact:true}).click();await page.getByRole('heading',{name:'Capacitors',exact:true,level:1}).waitFor();assert.match(await page.locator('main').innerText(),/Capacitance C=Q\/V/);await page.getByRole('link',{name:'Energy of capacitors in series',exact:true}).click();await page.getByRole('heading',{name:'Worked solution',exact:true}).waitFor();assert.match(await page.locator('main').innerText(),/600 μJ/);await page.getByRole('link',{name:'Understand Capacitors',exact:true}).click();await page.getByRole('button',{name:'Practise this concept',exact:true}).click();assert.match(await page.getByRole('region',{name:'Practice assessment lab'}).innerText(),/2 available questions/);}
 if(process.env.EDX_REVIEW_BUILT){
  await page.goto(origin+'/study-materials/');const directory=page.getByRole('region',{name:'Study material directory',exact:true});
  await directory.getByRole('link',{name:'Open Electrostatics chapter',exact:true}).click();
  await page.getByRole('heading',{name:'Electrostatics',exact:true,level:1}).waitFor();
  assert.equal(await page.locator('head link[rel="canonical"]').getAttribute('href'),'https://academy.tinystepslearning.com/jee-main/physics/electrostatics/');
  assert.match(await page.locator('head meta[name="description"]').getAttribute('content'),/electrostatic|Coulomb/i);
  assert.match(await page.title(),/Electrostatics.*JEE Main Physics/);
  await page.getByRole('link',{name:'Capacitors',exact:true}).click();
  await page.getByRole('heading',{name:'Capacitors',level:1,exact:true}).waitFor();
  assert.equal(await page.locator('head link[rel="canonical"]').getAttribute('href'),'https://academy.tinystepslearning.com/jee-main/physics/electrostatics/concepts/capacitance/');
  assert.equal(JSON.parse(await page.locator('head script[data-academy-schema]').textContent())['@graph'][0].name,'Capacitors');
  await page.goBack();await page.getByRole('heading',{name:'Electrostatics',exact:true,level:1}).waitFor();
  assert.equal(await page.locator('head link[rel="canonical"]').getAttribute('href'),'https://academy.tinystepslearning.com/jee-main/physics/electrostatics/');
 }
 if(process.env.EDX_REVIEW_BUILT){for(const [path,title,concept,count] of [['/jee-main/mathematics/vector-algebra/','Vector algebra','Vector components',3],['/jee-main/physics/current-electricity/','Current electricity','Current and resistance',2],['/jee-main/chemistry/coordination-compounds/','Coordination compounds','Coordination structures',2]]){await page.goto(origin+path);await page.getByRole('heading',{name:title,exact:true,level:1}).waitFor();await page.getByRole('link',{name:concept,exact:true}).click();await page.getByRole('heading',{name:concept,exact:true,level:1}).waitFor();assert.ok(await page.getByRole('region',{name:'Quick academic answer'}).isVisible());assert.ok(await page.getByRole('region',{name:'Academic source and review status'}).isVisible());await page.getByRole('button',{name:'Practise this concept',exact:true}).click();assert.match(await page.getByRole('region',{name:'Practice assessment lab'}).innerText(),new RegExp(count+' available questions'));}}
 if(process.env.EDX_REVIEW_BUILT){for(const [path,title,concept,count] of [['/jee-main/mathematics/statistics-probability/','Statistics and probability','Data summaries',1],['/jee-main/physics/magnetic-effects-current-magnetism/','Magnetic effects of current and magnetism','Magnetic fields',2],['/jee-main/chemistry/organic-purification-characterisation/','Purification and characterisation of organic compounds','Purification methods',3]]){await page.goto(origin+path);await page.getByRole('heading',{name:title,exact:true,level:1}).waitFor();await page.getByRole('link',{name:concept,exact:true}).click();await page.getByRole('heading',{name:concept,exact:true,level:1}).waitFor();assert.ok(await page.getByRole('region',{name:'Quick academic answer'}).isVisible());assert.ok(await page.getByRole('region',{name:'Academic source and review status'}).isVisible());await page.getByRole('button',{name:'Practise this concept',exact:true}).click();assert.match(await page.getByRole('region',{name:'Practice assessment lab'}).innerText(),new RegExp(count+' available questions'));}}
 if(process.env.EDX_REVIEW_BUILT){for(const [path,title,concept,count] of [['/jee-main/mathematics/trigonometry/','Trigonometry','Trigonometric functions',2],['/jee-main/physics/electromagnetic-induction-alternating-current/','Electromagnetic induction and alternating current','AC circuits',2],['/jee-main/chemistry/general-organic-chemistry/','General organic chemistry','Organic classification',2]]){await page.goto(origin+path);await page.getByRole('heading',{name:title,exact:true,level:1}).waitFor();await page.getByRole('link',{name:concept,exact:true}).click();await page.getByRole('heading',{name:concept,exact:true,level:1}).waitFor();assert.ok(await page.getByRole('region',{name:'Quick academic answer'}).isVisible());assert.ok(await page.getByRole('region',{name:'Academic source and review status'}).isVisible());await page.getByRole('button',{name:'Practise this concept',exact:true}).click();assert.match(await page.getByRole('region',{name:'Practice assessment lab'}).innerText(),new RegExp(count+' available questions'));}}
 if(process.env.EDX_REVIEW_BUILT){for(const [path,title,concept,count] of [['/jee-main/physics/electromagnetic-waves/','Electromagnetic waves','Electromagnetic spectrum',3],['/jee-main/chemistry/hydrocarbons/','Hydrocarbons','Alkane conformations',2]]){await page.goto(origin+path);await page.getByRole('heading',{name:title,exact:true,level:1}).waitFor();await page.getByRole('link',{name:concept,exact:true}).click();await page.getByRole('heading',{name:concept,exact:true,level:1}).waitFor();assert.ok(await page.getByRole('region',{name:'Quick academic answer'}).isVisible());assert.ok(await page.getByRole('region',{name:'Academic source and review status'}).isVisible());await page.getByRole('button',{name:'Practise this concept',exact:true}).click();assert.match(await page.getByRole('region',{name:'Practice assessment lab'}).innerText(),new RegExp(count+' available questions'));}}
 if(process.env.EDX_REVIEW_BUILT){for(const [path,title,concept,count] of [['/jee-main/physics/ray-wave-optics/','Ray optics and wave optics','Ray optics',2],['/jee-main/chemistry/halogen-containing-organic-compounds/','Halogen-containing organic compounds','Carbon-halogen bonding',3]]){await page.goto(origin+path);await page.getByRole('heading',{name:title,exact:true,level:1}).waitFor();await page.getByRole('link',{name:concept,exact:true}).click();await page.getByRole('heading',{name:concept,exact:true,level:1}).waitFor();assert.ok(await page.getByRole('region',{name:'Quick academic answer'}).isVisible());assert.ok(await page.getByRole('region',{name:'Academic source and review status'}).isVisible());await page.getByRole('button',{name:'Practise this concept',exact:true}).click();assert.match(await page.getByRole('region',{name:'Practice assessment lab'}).innerText(),new RegExp(count+' available questions'));}}
 if(process.env.EDX_REVIEW_BUILT){for(const [path,title,concept,count] of [['/jee-main/physics/dual-nature-matter-radiation/','Dual nature of matter and radiation','Photoelectric effect',3],['/jee-main/chemistry/oxygen-containing-organic-compounds/','Oxygen-containing organic compounds','Alcohols and phenols',2]]){await page.goto(origin+path);await page.getByRole('heading',{name:title,exact:true,level:1}).waitFor();await page.getByRole('link',{name:concept,exact:true}).click();await page.getByRole('heading',{name:concept,exact:true,level:1}).waitFor();assert.ok(await page.getByRole('region',{name:'Quick academic answer'}).isVisible());assert.ok(await page.getByRole('region',{name:'Academic source and review status'}).isVisible());await page.getByRole('button',{name:'Practise this concept',exact:true}).click();assert.match(await page.getByRole('region',{name:'Practice assessment lab'}).innerText(),new RegExp(count+' available questions'));}}
 if(process.env.EDX_REVIEW_BUILT){for(const [path,title,concept,count] of [['/jee-main/physics/atoms-and-nuclei/','Atoms and nuclei','Atomic spectra',3],['/jee-main/chemistry/nitrogen-containing-organic-compounds/','Nitrogen-containing organic compounds','Amine classification',3]]){await page.goto(origin+path);await page.getByRole('heading',{name:title,exact:true,level:1}).waitFor();await page.getByRole('link',{name:concept,exact:true}).click();await page.getByRole('heading',{name:concept,exact:true,level:1}).waitFor();assert.ok(await page.getByRole('region',{name:'Quick academic answer'}).isVisible());assert.ok(await page.getByRole('region',{name:'Academic source and review status'}).isVisible());await page.getByRole('button',{name:'Practise this concept',exact:true}).click();assert.match(await page.getByRole('region',{name:'Practice assessment lab'}).innerText(),new RegExp(count+' available questions'));}}
 if(process.env.EDX_REVIEW_BUILT){for(const [path,title,concept,count] of [['/jee-main/physics/electronic-devices-semiconductors/','Electronic devices and semiconductors','Semiconductor diode',2],['/jee-main/chemistry/biomolecules/','Biomolecules','Carbohydrates',1]]){await page.goto(origin+path);await page.getByRole('heading',{name:title,exact:true,level:1}).waitFor();await page.getByRole('link',{name:concept,exact:true}).click();await page.getByRole('heading',{name:concept,exact:true,level:1}).waitFor();assert.ok(await page.getByRole('region',{name:'Quick academic answer'}).isVisible());assert.ok(await page.getByRole('region',{name:'Academic source and review status'}).isVisible());await page.getByRole('button',{name:'Practise this concept',exact:true}).click();assert.match(await page.getByRole('region',{name:'Practice assessment lab'}).innerText(),new RegExp(count+' available questions'));}}
 if(process.env.EDX_REVIEW_BUILT){for(const [path,title,concept,count] of [['/jee-main/physics/experimental-skills/','Experimental skills','Instrument readings',2],['/jee-main/chemistry/practical-chemistry/','Principles related to practical chemistry','Titration analysis',1]]){await page.goto(origin+path);await page.getByRole('heading',{name:title,exact:true,level:1}).waitFor();await page.getByRole('link',{name:concept,exact:true}).click();await page.getByRole('heading',{name:concept,exact:true,level:1}).waitFor();assert.ok(await page.getByRole('region',{name:'Quick academic answer'}).isVisible());assert.ok(await page.getByRole('region',{name:'Academic source and review status'}).isVisible());await page.getByRole('button',{name:'Practise this concept',exact:true}).click();assert.match(await page.getByRole('region',{name:'Practice assessment lab'}).innerText(),new RegExp(count+' available questions'));}}
 await page.goto(origin);
 const nav=page.getByRole('navigation',{name:'Main navigation'});
 await page.getByRole('heading',{name:/Prepare for your next academic milestone/}).waitFor();
 const webnav=page.getByRole('navigation',{name:'Academy website navigation'});
 for(const [path,title] of [['/jee/','JEE preparation'],['/neet/','NEET preparation'],['/classes-6-10/','School STEM foundations'],['/online-courses/live-programmes/','Structured online preparation'],['/blog/','Study smarter, one concept at a time'],['/about-us/','An Academy built around understanding'],['/results/','Results with transparent attribution'],['/counselling/','Find your preparation pathway']]){if(process.env.EDX_REVIEW_BUILT){const response=await page.goto(origin+path);assert.equal(response.status(),200);await page.getByRole('heading',{name:title,exact:true,level:1}).waitFor();}}
 if(process.env.EDX_REVIEW_BUILT){
  await page.goto(origin+'/classes-6-10/');
  await page.getByRole('heading',{name:'School STEM foundations',exact:true,level:1}).waitFor();
  // Validate the default student experience before opting into the legacy comprehensive review.
  assert.equal(await page.locator('.stem-lesson').count(),1);
  assert.equal(await page.getByRole('combobox',{name:'Chapter filter',exact:true}).inputValue(),'g6-math-1');
  assert.equal(await page.locator('#stem-evidence').isVisible(),false);
  assert.equal(await page.locator('#stem-practice').isVisible(),false);
  await page.getByRole('combobox',{name:'Chapter filter',exact:true}).selectOption('g6-math-7');
  await page.getByRole('heading',{name:'Fractions of the same whole',exact:true}).waitFor();
  assert.equal(await page.locator('.stem-lesson').count(),1);
  const studentNav=page.getByRole('navigation',{name:'STEM student workspace navigation',exact:true});
  await studentNav.getByRole('button',{name:'Practise',exact:true}).click();
  await page.locator('#stem-practice').waitFor({state:'visible'});
  await page.waitForFunction(()=>document.activeElement?.id==='stem-practice');
  assert.equal(await page.locator('#stem-learning').isVisible(),false);
  await studentNav.getByRole('button',{name:'Learn concepts',exact:true}).click();
  await page.getByRole('heading',{name:'Fractions of the same whole',exact:true}).waitFor();
  await page.getByRole('button',{name:'Next lesson',exact:true}).click();
  assert.equal(await page.locator('.stem-lesson').count(),1);
  assert.notEqual(await page.getByRole('combobox',{name:'Lesson view',exact:true}).inputValue(),'stem-fractions');
  await page.getByRole('button',{name:'Previous lesson',exact:true}).click();
  await page.getByRole('heading',{name:'Fractions of the same whole',exact:true}).waitFor();
  await page.setViewportSize({width:390,height:844});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'Chapter workspace mobile overflow');
  await page.setViewportSize({width:1440,height:900});
  await page.getByRole('button',{name:'Open full review catalogue',exact:true}).click();
  assert.equal(await page.locator('.stem-lesson').count(),70);
  assert.equal(await page.locator('#stem-evidence').isVisible(),true);
  const lab=page.getByRole('region',{name:'Interactive fraction model'});
  await lab.getByRole('slider',{name:'Equal parts',exact:true}).fill('8');
  await lab.getByRole('slider',{name:'Selected parts',exact:true}).fill('4');
  await lab.getByRole('img',{name:'4 of 8 equal parts shaded'}).waitFor();
  await lab.getByRole('slider',{name:'Equal parts',exact:true}).fill('2');
  await lab.getByRole('img',{name:'2 of 2 equal parts shaded'}).waitFor();
  const lesson=page.locator('article').filter({has:page.getByRole('heading',{name:'Fractions of the same whole',exact:true})});
  await lesson.getByRole('radio',{name:'6/4',exact:true}).check();
  assert.match(await lesson.getByRole('status').innerText(),/Try another approach/);
  await lesson.getByRole('radio',{name:'4/6',exact:true}).check();
  assert.match(await lesson.getByRole('status').innerText(),/^Correct/);
  await lesson.getByRole('button',{name:'Try again',exact:true}).click();
  assert.equal(await lesson.getByRole('radio',{name:'4/6',exact:true}).isChecked(),false);
  const inventory=page.getByRole('region',{name:'Chapter inventory',exact:true});
  assert.match(await inventory.innerText(),/22 of 22 chapters/);
  const angle=page.getByRole('region',{name:'Interactive angle model',exact:true});
  await angle.getByRole('slider',{name:'Turn in degrees',exact:true}).fill('135');
  await angle.getByRole('img',{name:'135 degree obtuse angle',exact:true}).waitFor();
  await angle.getByRole('slider',{name:'Turn in degrees',exact:true}).fill('0');
  await angle.getByRole('img',{name:'0 degree zero angle',exact:true}).waitFor();
  await page.getByRole('combobox',{name:'Class',exact:true}).selectOption('7');
  await page.getByRole('heading',{name:'Decimals as parts of a unit',exact:true}).waitFor();
  assert.match(await inventory.innerText(),/27 of 27 chapters/);
  await inventory.getByText('Ganita Prakash Part II · 7 chapter slots',{exact:true}).click();
  await inventory.getByText('Finding unknown quantities',{exact:true}).waitFor();
  const balance=page.getByRole('region',{name:'Virtual equation balance',exact:true});
  await balance.getByRole('slider',{name:'Remove from both sides',exact:true}).fill('3');
  await balance.getByText('Solved: x = 5',{exact:true}).waitFor();
  await balance.getByRole('button',{name:'New equation',exact:true}).click();
  await balance.getByText('x + 3 = 9',{exact:true}).waitFor();
  const mirror=page.getByRole('region',{name:'Virtual mirror reflection',exact:true});
  await mirror.getByRole('slider',{name:'Incidence in degrees',exact:true}).fill('60');
  await mirror.getByRole('img',{name:'Incidence 60 degrees, reflection 60 degrees',exact:true}).waitFor();
  await page.getByRole('combobox',{name:'Learning strand',exact:true}).selectOption('stem-g7-1');
  await page.getByRole('heading',{name:'Keep an equation balanced',exact:true}).waitFor();
  assert.equal(await mirror.count(),0);
  await page.getByRole('combobox',{name:'Learning strand',exact:true}).selectOption('all');
  await mirror.waitFor();
  await page.getByRole('img',{name:'Simplified human respiratory system showing nose, windpipe, two bronchi, lungs and diaphragm',exact:true}).waitFor();
  const circuit=page.getByRole('region',{name:'Virtual electric circuit'});
  await circuit.getByRole('img',{name:'Open circuit, lamp off'}).waitFor();
  await circuit.getByRole('checkbox',{name:'Switch closed',exact:true}).check();
  await circuit.getByRole('img',{name:'Complete circuit, lamp glowing'}).waitFor();
  await circuit.getByRole('checkbox',{name:'Wire connected',exact:true}).uncheck();
  await circuit.getByRole('img',{name:'Open circuit, lamp off'}).waitFor();
  assert.equal(await circuit.locator('[data-stem-wire]').getAttribute('d'),'M278 110 V150 H130 M90 150 H42 V104');
  await circuit.getByRole('checkbox',{name:'Wire connected',exact:true}).check();
  await circuit.getByRole('img',{name:'Complete circuit, lamp glowing'}).waitFor();
  await page.setViewportSize({width:390,height:844});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'Grade 7 STEM mobile overflow');
  async function verifyStemCheckpoint(title){
    const check=page.getByRole('region',{name:title,exact:true});
    const submit=check.getByRole('button',{name:'Check answers',exact:true});
    const reset=check.getByRole('button',{name:'Try checkpoint again',exact:true});
    assert.equal(await check.locator('fieldset').count(),4);
    assert.equal(await submit.isEnabled(),false);
    await check.locator('fieldset').nth(0).getByRole('radio').nth(0).check();
    assert.equal(await submit.isEnabled(),false);
    for(const [i,answer] of [0,2,0,3].entries())await check.locator('fieldset').nth(i).getByRole('radio').nth(answer).check();
    await submit.click();
    assert.match(await check.getByRole('status').innerText(),/3 of 4 correct/);
    assert.equal(await check.getByText(/Review this idea\./).count(),1);
    assert.equal(await check.getByRole('radio').first().isEnabled(),false);
    await reset.click();
    assert.equal(await submit.isEnabled(),false);
    assert.equal(await check.locator('input:checked').count(),0);
    for(const [i,answer] of [1,2,0,3].entries())await check.locator('fieldset').nth(i).getByRole('radio').nth(answer).check();
    await submit.click();
    assert.match(await check.getByRole('status').innerText(),/4 of 4 correct/);
    await reset.click();
  }
  await verifyStemCheckpoint('Heat transfer: concept checkpoint');
  const checkpoint=page.getByRole('region',{name:'Electric circuits: concept checkpoint',exact:true});
  assert.equal(await checkpoint.getByRole('button',{name:'Check answers',exact:true}).isEnabled(),false);
  for(const [i,answer] of [1,2,0,3].entries())await checkpoint.locator('fieldset').nth(i).getByRole('radio').nth(answer).check();
  await checkpoint.getByRole('button',{name:'Check answers',exact:true}).click();
  assert.match(await checkpoint.getByRole('status').innerText(),/4 of 4 correct/);
  await checkpoint.getByRole('button',{name:'Try checkpoint again',exact:true}).click();
  assert.equal(await checkpoint.getByRole('button',{name:'Check answers',exact:true}).isEnabled(),false);
  const assessment=page.getByRole('region',{name:'School STEM assessment engine',exact:true});
  assert.match(await assessment.innerText(),/27 chapter banks available/);
  const chapterChoice=assessment.getByRole('combobox',{name:'Assessment chapter',exact:true});
  await chapterChoice.selectOption('g7-math-2-7');
  await assessment.getByRole('button',{name:'Add chapter',exact:true}).click();
  await chapterChoice.selectOption('g7-science-8');
  await assessment.getByRole('button',{name:'Add chapter',exact:true}).click();
  await assessment.getByRole('button',{name:'Start chapter assessment',exact:true}).click();
  assert.equal(await assessment.locator('fieldset').count(),6);
  await assessment.locator('fieldset').nth(0).getByRole('radio',{name:'They have the same value',exact:true}).check();
  await assessment.locator('fieldset').nth(1).getByRole('radio',{name:'Kilograms per metre',exact:true}).check();
  await assessment.getByRole('button',{name:'Review submission',exact:true}).click();
  await assessment.getByText('4 unanswered. You may return to your questions or submit now.',{exact:true}).waitFor();
  await assessment.getByRole('button',{name:'Continue answering',exact:true}).click();
  assert.equal(await assessment.locator('fieldset').nth(0).getByRole('radio',{name:'They have the same value',exact:true}).isChecked(),true);
  await assessment.getByRole('button',{name:'Review submission',exact:true}).click();
  await assessment.getByRole('button',{name:'Submit assessment',exact:true}).click();
  const results=assessment.getByRole('region',{name:'Assessment results',exact:true});
  assert.match(await results.getByRole('status').innerText(),/1 correct · 1 to review · 4 unanswered · 6 total/);
  await assessment.getByRole('button',{name:'Retry missed and unanswered questions',exact:true}).click();
  assert.equal(await assessment.locator('fieldset').count(),5);
  await assessment.getByText('Leave this assessment',{exact:true}).click();
  await assessment.getByRole('button',{name:'Discard attempt',exact:true}).click();
  await assessment.getByRole('combobox',{name:'Thinking focus',exact:true}).selectOption('reason');
  assert.match(await assessment.innerText(),/2 questions in this assessment/);
  await assessment.getByRole('button',{name:'Start chapter assessment',exact:true}).click();
  assert.equal(await assessment.locator('fieldset').count(),2);
  await assessment.getByText('Leave this assessment',{exact:true}).click();
  await assessment.getByRole('button',{name:'Discard attempt',exact:true}).click();
  const journey=page.getByRole('region',{name:'Two-stage journey speed model',exact:true});
  await journey.getByRole('slider',{name:'Stage 1 seconds',exact:true}).fill('10');
  await journey.getByRole('slider',{name:'Stage 2 seconds',exact:true}).fill('20');
  await journey.getByText('Total: 90 m ÷ 30 s = 3.00 m/s average speed.',{exact:true}).waitFor();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'STEM assessment mobile overflow');
  const mixed=page.getByRole('region',{name:'Expanded STEM assessment engine',exact:true});
  assert.match(await mixed.innerText(),/27 expanded chapter banks · 288 eligible bank items/);
  await mixed.getByRole('combobox',{name:'Question format',exact:true}).selectOption('numeric');
  assert.equal(await mixed.getByRole('combobox',{name:'Expanded assessment chapter',exact:true}).locator('option[value="g7-science-6"]').count(),0);
  await mixed.getByRole('combobox',{name:'Expanded assessment chapter',exact:true}).selectOption('g7-math-2-7');
  await mixed.getByRole('button',{name:'Add chapter to mixed practice',exact:true}).click();
  await mixed.getByRole('button',{name:'Start mixed practice',exact:true}).click();
  await mixed.getByRole('textbox',{name:'Numerical response 1',exact:true}).fill('7.0');
  await mixed.getByRole('button',{name:'Review mixed submission',exact:true}).click();
  await mixed.getByRole('button',{name:'Submit mixed practice',exact:true}).click();
  const mixedResult=mixed.getByRole('region',{name:'Mixed assessment results',exact:true});
  assert.match(await mixedResult.getByRole('status').innerText(),/1 correct · 0 to review · 0 unanswered · 0 written responses/);
  await mixed.getByRole('button',{name:'Choose mixed chapters again',exact:true}).click();
  await mixed.getByRole('combobox',{name:'Question format',exact:true}).selectOption('written');
  await mixed.getByRole('button',{name:'Start mixed practice',exact:true}).click();
  await mixed.getByRole('textbox',{name:'Written response 1',exact:true}).fill('I isolate the unknown and check by substitution.');
  await mixed.getByRole('textbox',{name:'Written response 2',exact:true}).fill('Divide each term and both sides by six.');
  await mixed.getByRole('button',{name:'Review mixed submission',exact:true}).click();
  await mixed.getByRole('button',{name:'Submit mixed practice',exact:true}).click();
  assert.match(await mixedResult.getByRole('status').innerText(),/0 correct · 0 to review · 0 unanswered · 2 written responses/);
  assert.match(await mixed.innerText(),/No automated written score is assigned/);
  assert.match(await mixedResult.innerText(),/Helpful prerequisites/);
  assert.equal(await mixed.getByRole('button',{name:'Retry missed mixed questions',exact:true}).isEnabled(),false);
  const revision=page.getByRole('region',{name:'STEM revision centre',exact:true});
  await revision.getByRole('button',{name:'Start recommended revision',exact:true}).click();
  const recall=revision.getByRole('region',{name:'Recall session',exact:true});
  await recall.getByRole('button',{name:'Reveal recall answer',exact:true}).click();
  await recall.getByRole('button',{name:'Practise again',exact:true}).click();
  await recall.getByRole('button',{name:'Reveal recall answer',exact:true}).click();
  await recall.getByRole('button',{name:'I remembered',exact:true}).click();
  assert.match(await recall.getByText(/cards marked remembered/).innerText(),/1 of \d+ cards marked remembered/);
  await recall.getByRole('button',{name:'Restart recall session',exact:true}).click();
  assert.match(await recall.getByText(/cards marked remembered/).innerText(),/0 of \d+ cards marked remembered/);
  await recall.getByRole('button',{name:'End recall session',exact:true}).click();
  assert.equal(await recall.count(),0);
  await revision.getByText('Formula and scientific concept references',{exact:true}).click();
  await revision.getByRole('combobox',{name:'Reference chapter',exact:true}).selectOption('g7-science-11');
  await revision.getByRole('heading',{name:'Point-source shadow height',exact:true}).waitFor();
  assert.equal(await revision.getByRole('heading',{name:'Average speed',exact:true}).count(),0);
  await revision.getByText('Formula and scientific concept references',{exact:true}).click();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'STEM revision mobile overflow');
  const outlier=page.getByRole('region',{name:'Mean and median outlier model',exact:true});
  await outlier.getByRole('slider',{name:'Final data value',exact:true}).fill('36');
  await outlier.getByText('Mean: 10.0 · Median: 4',{exact:true}).waitFor();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'Mixed STEM mobile overflow');
  const shadow=page.getByRole('region',{name:'Point-source shadow model',exact:true});
  await shadow.getByRole('slider',{name:'Shadow object distance',exact:true}).fill('10');
  await shadow.getByRole('img',{name:'Ideal shadow height 8.00 centimetres',exact:true}).waitFor();
  const motionGraph=page.getByRole('region',{name:'Distance time graph model',exact:true});
  await motionGraph.getByRole('slider',{name:'Journey pause duration',exact:true}).fill('20');
  await motionGraph.getByText('Total: 60 m in 40 s · Average speed: 1.50 m/s.',{exact:true}).waitFor();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'New Grade 7 lab overflow');
  const qa7=page.getByRole('region',{name:'STEM curriculum quality review',exact:true});
  await qa7.getByText('Inspect faculty acceptance handoff',{exact:true}).click();
  await qa7.getByText(/27 chapter review packages · 536 assessment items/).waitFor();
  await qa7.getByText('Inspect faculty acceptance handoff',{exact:true}).click();
  assert.match(await qa7.getByRole('status').innerText(),/16 of 27 chapter references.*18 of 18 numerical answers/);
  await qa7.getByText('Inspect science starter MCQ re-solve',{exact:true}).click();
  await qa7.getByText(/36 of 36 starter science MCQs match/).waitFor();
  await qa7.getByText('Inspect science starter MCQ re-solve',{exact:true}).click();
  await qa7.getByText('Inspect full question inventory quality',{exact:true}).click();
  await qa7.getByText(/536 authored items · 482 AI re-solved or recalculated/).waitFor();
  await qa7.getByText('Inspect full question inventory quality',{exact:true}).click();
  await qa7.getByText('Inspect expanded academic review',{exact:true}).click();
  await qa7.getByText(/27 of 27 expanded MCQs match/).waitFor();
  await qa7.getByText('Inspect expanded academic review',{exact:true}).click();
  await qa7.getByText('Inspect scenario and completion bank review',{exact:true}).click();
  await qa7.getByText(/108 of 108 remaining-bank MCQs match/).waitFor();
  await qa7.getByText('Inspect scenario and completion bank review',{exact:true}).click();
  await qa7.getByText('Inspect lesson and checkpoint MCQ re-solve',{exact:true}).click();
  await qa7.getByText(/248 of 248 lesson and checkpoint MCQs match/).waitFor();
  await qa7.getByText('Inspect lesson and checkpoint MCQ re-solve',{exact:true}).click();
  await qa7.getByText('Inspect supplementary curriculum reconciliation',{exact:true}).click();
  await qa7.getByText(/11 of 11 provisional chapter titles corroborated/).waitFor();
  await qa7.getByText('Inspect supplementary curriculum reconciliation',{exact:true}).click();
  await qa7.getByText('Inspect lesson-library quality',{exact:true}).click();
  await qa7.getByText(/150 lessons structurally inspected across Grades 6–7 · 0 findings/).waitFor();
  await qa7.getByText('Inspect lesson-library quality',{exact:true}).click();
  await qa7.getByText('Inspect Grades 6–7 release readiness',{exact:true}).click();
  await qa7.getByText('Release blocked — review-only candidate. Faculty approval is not recorded.',{exact:true}).waitFor();
  await qa7.getByText('Inspect Grades 6–7 release readiness',{exact:true}).click();
  await page.getByRole('combobox',{name:'Chapter filter',exact:true}).selectOption('g7-science-8');
  await page.getByRole('heading',{name:'Convert speed units before comparing motion',exact:true}).waitFor();
  await page.getByRole('combobox',{name:'Chapter filter',exact:true}).selectOption('all');
  const litmus=page.getByRole('region',{name:'Litmus reference lab',exact:true});
  await litmus.getByRole('combobox',{name:'Ideal reference',exact:true}).selectOption('base');
  await litmus.getByRole('img',{name:'Red paper becomes blue; blue paper becomes blue',exact:true}).waitFor();
  const moon=page.getByRole('region',{name:'Lunar illumination lab',exact:true});
  await moon.getByRole('combobox',{name:'Lunar phase',exact:true}).selectOption('2');
  await moon.getByRole('img',{name:'Full Moon: 100 percent illuminated',exact:true}).waitFor();
  const triangle=page.getByRole('region',{name:'Triangle angle constraint lab',exact:true});
  await triangle.getByRole('slider',{name:'First angle',exact:true}).fill('120');
  await triangle.getByText('No nondegenerate triangle for this selection.',{exact:true}).waitFor();
  await triangle.getByRole('slider',{name:'First angle',exact:true}).fill('1');
  await triangle.getByRole('slider',{name:'Second angle',exact:true}).fill('178');
  await triangle.getByRole('img',{name:'Triangle angles 1, 178, 1 degrees',exact:true}).waitFor();
  const vertices=(await triangle.locator('[data-stem-triangle]').getAttribute('points')).split(' ').map(p=>p.split(',').map(Number));
  assert.equal(vertices.length,3);for(const [x,y] of vertices)assert.ok(x>=29.99&&x<=290.01&&y>=25.99&&y<=154.01);
  const thermal=page.getByRole('region',{name:'Ideal thermal equilibrium lab',exact:true});
  await thermal.getByRole('slider',{name:'First temperature Celsius',exact:true}).fill('30');
  await thermal.getByRole('img',{name:'Final temperature 35 Celsius',exact:true}).waitFor();
  await page.getByRole('combobox',{name:'Chapter filter',exact:true}).selectOption('g7-science-2');
  assert.equal(await moon.count(),0);await litmus.waitFor();
  await page.getByRole('combobox',{name:'Chapter filter',exact:true}).selectOption('all');
  await moon.waitFor();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'Quality review Grade 7 mobile overflow');
  await page.screenshot({path:'release-evidence/browser/academy-school-stem-grade7-mobile.png',fullPage:false});
  await page.setViewportSize({width:1440,height:900});
  await page.getByRole('combobox',{name:'Class',exact:true}).selectOption('10');
  await page.getByText('Lessons and assessments for this class are not yet available.',{exact:true}).waitFor();
  assert.equal(await page.getByRole('heading',{name:'Fractions of the same whole',exact:true}).count(),0);
  await page.getByRole('combobox',{name:'Class',exact:true}).selectOption('6');
  await page.getByRole('heading',{name:'Fractions of the same whole',exact:true}).waitFor();
  const rectangle=page.getByRole('region',{name:'Fixed perimeter area model',exact:true});
  await rectangle.getByRole('slider',{name:'Rectangle length',exact:true}).fill('5');
  await rectangle.getByRole('img',{name:'5 by 5 rectangle, area 25 square units',exact:true}).waitFor();
  const line=page.getByRole('region',{name:'Signed number line model',exact:true});
  await line.getByRole('button',{name:'Swap positions',exact:true}).click();
  await line.getByText('Signed change: -7 · Distance: 7 units.',{exact:true}).waitFor();
  assert.match(await page.getByRole('region',{name:'Expanded STEM assessment engine',exact:true}).innerText(),/22 expanded chapter banks · 232 eligible bank items/);
  await page.setViewportSize({width:390,height:844});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'School STEM mobile overflow');
  const product=page.getByRole('region',{name:'Fraction product area model',exact:true});
  await product.getByRole('slider',{name:'Product columns',exact:true}).fill('3');
  await product.getByRole('slider',{name:'Product rows',exact:true}).fill('2');
  await product.getByRole('img',{name:'6 of 12 cells overlap',exact:true}).waitFor();
  const ruler=page.getByRole('region',{name:'Ruler offset model',exact:true});
  await ruler.getByRole('slider',{name:'Ruler start mark',exact:true}).fill('8');
  await ruler.getByRole('img',{name:'Object from 8 to 15 centimetres',exact:true}).waitFor();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'New Grade 6 lab overflow');
  await verifyStemCheckpoint('Fractions: concept checkpoint');
  await verifyStemCheckpoint('Lines and angles: concept checkpoint');
  const workspaceNav=page.getByRole('navigation',{name:'STEM student workspace navigation',exact:true});
  await workspaceNav.getByRole('button',{name:'Learn concepts',exact:true}).focus();
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(()=>document.activeElement?.id),'stem-learning');
  await workspaceNav.getByRole('button',{name:'Practise',exact:true}).click();
  assert.equal(await page.evaluate(()=>document.activeElement?.id),'stem-practice');
  const search=page.getByRole('searchbox',{name:'Search concepts',exact:true});
  await search.fill('zzzz-no-matching-concept');
  await page.getByText('No lessons match these filters.',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Clear lesson filters',exact:true}).click();
  assert.equal(await search.inputValue(),'');
  await search.fill('fractions');
  const focus=page.getByRole('combobox',{name:'Lesson view',exact:true});
  await focus.selectOption('stem-fractions');
  await page.getByRole('heading',{name:'Fractions of the same whole',exact:true}).waitFor();
  assert.equal(await page.locator('.stem-lesson').count(),1);
  const progress=page.getByRole('progressbar',{name:'Questions attempted in Fractions of the same whole',exact:true});
  assert.equal(await progress.getAttribute('value'),'0');
  await page.locator('.stem-lesson fieldset').first().getByRole('radio').first().check();
  assert.equal(await progress.getAttribute('value'),'1');
  await page.getByRole('button',{name:'Next lesson',exact:true}).click();
  assert.notEqual(await focus.inputValue(),'stem-fractions');
  assert.equal(await page.locator('.stem-lesson').count(),1);
  await page.getByRole('button',{name:'Show all matching lessons',exact:true}).click();
  await search.fill('');
  assert.equal(await page.locator('.stem-lesson').count(),70);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'STEM search workspace overflow');
  const qa6=page.getByRole('region',{name:'STEM curriculum quality review',exact:true});
  await qa6.getByText('Inspect faculty acceptance handoff',{exact:true}).click();
  await qa6.getByText(/22 chapter review packages · 450 assessment items/).waitFor();
  await qa6.getByText('Inspect faculty acceptance handoff',{exact:true}).click();
  assert.match(await qa6.getByRole('status').innerText(),/19 of 22 chapter references.*12 of 12 numerical answers/);
  await qa6.getByText('Inspect supplementary curriculum reconciliation',{exact:true}).click();
  await qa6.getByText(/3 of 3 provisional chapter titles corroborated/).waitFor();
  await qa6.getByText('Inspect supplementary curriculum reconciliation',{exact:true}).click();
  await qa6.getByText('Inspect full question inventory quality',{exact:true}).click();
  await qa6.getByText(/450 authored items · 406 AI re-solved or recalculated/).waitFor();
  await qa6.getByText('Inspect full question inventory quality',{exact:true}).click();
  await page.getByRole('combobox',{name:'Chapter filter',exact:true}).selectOption('g6-math-1');
  await page.getByRole('heading',{name:'Build triangular numbers by adding rows',exact:true}).waitFor();
  await page.getByRole('combobox',{name:'Chapter filter',exact:true}).selectOption('all');
  const factors=page.getByRole('region',{name:'Factor array lab',exact:true});
  await factors.getByRole('slider',{name:'Number of counters',exact:true}).fill('36');
  await factors.getByRole('combobox',{name:'Factor pair',exact:true}).selectOption('4');
  await factors.getByRole('img',{name:'6 rows of 6 counters',exact:true}).waitFor();
  const magnet=page.getByRole('region',{name:'Magnetic pole interaction lab',exact:true});
  await magnet.getByRole('combobox',{name:'Right facing pole',exact:true}).selectOption('N');
  await magnet.getByRole('img',{name:'N facing N: repel',exact:true}).waitFor();
  const storage=page.getByRole('region',{name:'Water storage budget lab',exact:true});
  await storage.getByRole('slider',{name:'Demand litres',exact:true}).fill('100');
  await storage.getByRole('img',{name:'0 litres remaining in 100 litre tank',exact:true}).waitFor();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'Quality review Grade 6 mobile overflow');
  await page.screenshot({path:'release-evidence/browser/academy-school-stem-mobile.png',fullPage:false});
  await page.setViewportSize({width:1440,height:900});
 }
 if(process.env.EDX_REVIEW_BUILT){await page.goto(origin+'/jee-main/mathematics/matrices-determinants/');await page.getByRole('heading',{name:'Matrices and determinants',level:1,exact:true}).waitFor();await page.getByRole('button',{name:'Practise this chapter'}).click();assert.match(await page.getByRole('region',{name:'Practice assessment lab'}).innerText(),/7 available questions/);await page.goto(origin+'/jee-main/physics/');await page.getByRole('heading',{name:'JEE Main Physics',level:1,exact:true}).waitFor();await page.goto(origin+'/jee-main/exam/');await page.getByRole('heading',{name:'JEE Main examination guide',level:1,exact:true}).waitFor();}
 if(process.env.EDX_REVIEW_BUILT){
 await page.goto(origin+'/jee-main/question-bank/');const bank=page.getByRole('region',{name:'Question bank'});await bank.getByRole('heading',{name:'JEE Main question bank',level:1}).waitFor();assert.match(await bank.innerText(),new RegExp(allDrafts.filter(d=>d.body.kind==='question').length+' matching questions'));
 await bank.getByLabel('Bank subject').selectOption('chemistry');await bank.getByLabel('Bank chapter').selectOption('jm26-chemistry-04');assert.match(await bank.innerText(),new RegExp(allDrafts.filter(d=>d.body.kind==='question'&&d.conceptIds.some(id=>academicReference.mappings.some(m=>m.unitId==='jm26-chemistry-04'&&m.conceptId===id))).length+' matching questions'));await bank.getByLabel('Maximum questions').selectOption('5');await bank.getByRole('button',{name:'Prepare selected practice'}).click();const custom=page.getByRole('region',{name:'Practice assessment lab'});assert.match(await custom.innerText(),/5 available questions/);await custom.getByRole('button',{name:'Start sample practice'}).click();await custom.getByRole('button',{name:'Submit sample practice'}).click();await custom.getByRole('button',{name:'Prepare missed-question revision'}).click();assert.match(await custom.innerText(),/5 available questions/);
 await page.goto(origin+'/jee-main/daily-practice/');const daily=page.getByRole('region',{name:'Daily practice centre'});await daily.getByRole('heading',{name:'Daily practice problems',level:1}).waitFor();assert.match(await daily.innerText(),/9 matching questions · 9 selected/);}
 if(process.env.EDX_REVIEW_BUILT){await page.goto(origin+'/jee-main/test-centre/');const exam=page.getByRole('region',{name:'Timed test centre'});await exam.getByRole('heading',{name:'Timed test centre',level:1}).waitFor();await exam.getByLabel('Test chapter').selectOption('jm26-mathematics-05');await exam.getByLabel('Maximum questions').selectOption('5');await exam.getByRole('button',{name:'Start timed test'}).click();await exam.getByRole('button',{name:'Mark for review',exact:true}).click();assert.match(await exam.innerText(),/Marked 1/);await exam.getByRole('button',{name:'Next question'}).click();await exam.getByRole('button',{name:'Previous question'}).click();await exam.getByRole('button',{name:'Review and submit'}).click();await exam.getByRole('button',{name:'Continue test'}).click();await exam.getByRole('button',{name:'Review and submit'}).click();await exam.getByRole('button',{name:'Confirm submission'}).click();assert.match(await exam.getByRole('region',{name:'Timed test result'}).innerText(),/Score: 0 \/ 20/);await page.getByRole('navigation',{name:'Academy website navigation'}).getByRole('link',{name:'My learning',exact:true}).click();const performance=page.getByRole('region',{name:'Student performance workspace'});assert.match(await performance.innerText(),/5 unresolved questions/);assert.match(await performance.innerText(),/No lesson steps viewed yet/);const personalised=performance.getByRole('region',{name:'Personalised revision planner',exact:true});await personalised.getByRole('combobox',{name:'Revision strategy',exact:true}).selectOption('retry');assert.match(await personalised.getByRole('status').innerText(),/5 of 5 requested questions selected · 5 eligible unique questions/);await personalised.getByRole('combobox',{name:'Revision practice subject',exact:true}).selectOption('chemistry');assert.match(await personalised.getByRole('status').innerText(),/0 of 5 requested questions selected/);assert.equal(await personalised.getByRole('button',{name:'Prepare personalised revision',exact:true}).isEnabled(),false);await personalised.getByRole('combobox',{name:'Revision practice subject',exact:true}).selectOption('all');await personalised.getByRole('button',{name:'Prepare personalised revision',exact:true}).click();assert.match(await page.getByRole('region',{name:'Practice assessment lab'}).innerText(),/5 available questions/);await page.getByRole('navigation',{name:'Academy website navigation'}).getByRole('link',{name:'My learning',exact:true}).click();await performance.getByRole('button',{name:'Practise unresolved questions (up to 30)'}).click();assert.match(await page.getByRole('region',{name:'Practice assessment lab'}).innerText(),/5 available questions/);}
 if(process.env.EDX_REVIEW_BUILT){await page.goto(origin+'/jee-main/mathematics/limits-differentiation/');await page.getByRole('heading',{name:'Limits, continuity and differentiation',exact:true,level:1}).waitFor();assert.equal(await page.locator('math mfrac').count(),1);await page.getByLabel('Tangent point x').fill('-1');assert.ok((await page.getByText(/Tangent slope:/).innerText()).includes('Tangent slope: -2.0'));await page.goto(origin+'/jee-main/physics/materials-fluids-thermal/');await page.getByLabel('Water depth in metres').fill('3.5');assert.ok((await page.getByText(/Gauge pressure: /).innerText()).includes('35.0 kPa'));await page.goto(origin+'/jee-main/chemistry/redox-electrochemistry/');await page.getByRole('img',{name:/Zinc anode/}).waitFor();assert.equal(await page.locator('math mfrac').count(),3);}
 if(process.env.EDX_REVIEW_BUILT){await page.goto(origin+'/jee-main/mathematics/integral-calculus/');await page.getByRole('heading',{name:'Integral calculus',level:1,exact:true}).waitFor();await page.getByLabel('Integral upper limit').fill('3');assert.ok((await page.getByText(/Area: /).innerText()).includes('9.000'));await page.getByRole('button',{name:'Print / save revision sheet'}).waitFor();await page.emulateMedia({media:'print'});await page.getByRole('region',{name:'Printable chapter revision sheet'}).waitFor();assert.equal(await webnav.isVisible(),false);await page.emulateMedia({media:'screen'});await page.goto(origin+'/jee-main/physics/thermodynamics/');await page.getByLabel('Final gas volume').fill('4');assert.ok((await page.getByText(/Pressure: /).innerText()).includes('25.00 kPa'));await page.goto(origin+'/jee-main/chemistry/chemical-kinetics/');await page.getByLabel('Reaction time').fill('20');assert.ok((await page.getByText(/Zero order: /).innerText()).includes('First order: 0.250 M'));}
 if(process.env.EDX_REVIEW_BUILT){await page.goto(origin+'/jee-main/mathematics/coordinate-geometry/');await page.getByRole('heading',{name:'Explore standard conic sections'}).waitFor();const conic=page.getByRole('figure').filter({has:page.getByRole('heading',{name:'Explore standard conic sections'})});await conic.getByLabel('Conic type').selectOption('parabola');await conic.getByLabel('Conic parameter a').fill('3');assert.match(await conic.getByRole('status').innerText(),/Eccentricity: 1\.000.*Focus: \(3\.0, 0\)/);await conic.getByLabel('Conic type').selectOption('hyperbola');assert.match(await conic.getByRole('status').innerText(),/Eccentricity: 1\.166/);const lines=page.getByRole('figure').filter({has:page.getByRole('heading',{name:'Explore straight lines and intersections'})});await lines.getByRole('heading').waitFor();assert.match(await lines.getByRole('status').innerText(),/Relationship: perpendicular.*Intersection: \(1\.000, 1\.000\)/);await lines.getByLabel('Line 2 slope').selectOption('1');assert.match(await lines.getByRole('status').innerText(),/Relationship: parallel/);await lines.getByLabel('Line 2 intercept').fill('0');assert.match(await lines.getByRole('status').innerText(),/Relationship: coincident/);await lines.getByLabel('Line 1 slope').selectOption('vertical');await lines.getByLabel('Line 2 slope').selectOption('0');assert.match(await lines.getByRole('status').innerText(),/Relationship: perpendicular.*Intersection: \(0\.000, 0\.000\).*Distance to line 1: 2\.000/);await lines.getByLabel('Distance point x').fill('3');assert.match(await lines.getByRole('status').innerText(),/Distance to line 1: 3\.000/);}
 if(process.env.EDX_REVIEW_BUILT){await page.goto(origin+'/jee-main/physics/oscillations-waves/');const shm=page.getByRole('figure').filter({has:page.getByRole('heading',{name:'Explore simple harmonic motion'})});await shm.getByRole('heading',{name:'Explore simple harmonic motion',exact:true,level:3}).waitFor();assert.match(await shm.getByRole('status').innerText(),/Period: 1\.000 s.*Displacement: 0\.200 m.*Velocity: 0\.000 m\/s/);await shm.getByLabel('SHM time',{exact:true}).fill('0.25');assert.match(await shm.getByRole('status').innerText(),/Displacement: 0\.000 m.*Velocity: -1\.257 m\/s.*Acceleration: 0\.000/);await shm.getByLabel('SHM graph quantity').selectOption('acceleration');await shm.getByRole('img',{name:'Acceleration versus time in m/s²'}).waitFor();await shm.getByLabel('SHM frequency',{exact:true}).fill('2');assert.match(await shm.getByRole('status').innerText(),/Period: 0\.500 s.*Displacement: -0\.200 m/);await shm.getByRole('button',{name:'Reset oscillator'}).click();assert.match(await shm.getByRole('status').innerText(),/Period: 1\.000 s.*Displacement: 0\.200 m/);}
 if(process.env.EDX_REVIEW_BUILT){await page.goto(origin+'/jee-main/physics/oscillations-waves/');const waves=page.getByRole('figure').filter({has:page.getByRole('heading',{name:'Explore waves and superposition'})});await waves.getByRole('heading').waitFor();assert.match(await waves.getByRole('status').innerText(),/Wave speed: 1\.000 m\/s/);await waves.getByLabel('Wave wavelength',{exact:true}).fill('2');assert.match(await waves.getByRole('status').innerText(),/Wave speed: 2\.000 m\/s/);await waves.getByLabel('Wave model').selectOption('interference');assert.match(await waves.getByRole('status').innerText(),/Resultant amplitude: 0\.200 m/);await waves.getByLabel('Wave phase difference').fill('180');assert.match(await waves.getByRole('status').innerText(),/Resultant amplitude: 0\.000 m/);await waves.getByLabel('Wave model').selectOption('standing');await waves.getByLabel('Standing harmonic').fill('3');assert.match(await waves.getByRole('status').innerText(),/Harmonic: 3.*Frequency: 1\.500 Hz.*Nodes: 4.*Antinodes: 3/);await waves.getByRole('button',{name:'Reset waves'}).click();assert.match(await waves.getByRole('status').innerText(),/Wave speed: 1\.000 m\/s/);}
 if(process.env.EDX_REVIEW_BUILT){await page.goto(origin+'/jee-main/chemistry/chemical-bonding/');const mol=page.getByRole('figure').filter({has:page.getByRole('heading',{name:'Explore molecular geometry and polarity',exact:true})});await mol.getByRole('heading',{name:'Explore molecular geometry and polarity',exact:true}).waitFor();await mol.getByLabel('VSEPR molecule').selectOption('h2o');assert.match(await mol.getByRole('status').innerText(),/Molecular shape: Bent.*Electron domains: 4.*Lone pairs: 2.*Polar/);await mol.getByLabel('VSEPR molecule').selectOption('ch4');assert.match(await mol.getByRole('status').innerText(),/Molecular shape: Tetrahedral.*Nonpolar/);await page.goto(origin+'/jee-main/chemistry/periodic-classification/');const periodic=page.getByRole('figure').filter({has:page.getByRole('heading',{name:'Explore periodic trends',exact:true})});await periodic.getByLabel('Periodic trend element').selectOption('B');assert.match(await periodic.getByRole('status').innerText(),/First ionisation energy: 8\.30 eV/);await periodic.getByLabel('Periodic trend period').selectOption('3');await periodic.getByLabel('Periodic trend element').selectOption('Al');assert.match(await periodic.getByRole('status').innerText(),/First ionisation energy: 5\.99 eV/);await page.goto(origin+'/jee-main/chemistry/p-block-elements/');const pblock=page.getByRole('figure').filter({has:page.getByRole('heading',{name:'Explore p-block configurations',exact:true})});await pblock.getByRole('combobox',{name:'P-block group',exact:true}).selectOption('17');assert.match(await pblock.getByRole('status').innerText(),/Group 17.*ns²np⁵.*Valence electrons: 7/);}
 if(process.env.EDX_REVIEW_BUILT){
  for(const [unitId,title,label,key,expected,modelId] of [
   ['jm26-mathematics-12','Explore the dot product and signed projection','Vector angle','End',/a · b = -6/,'vector-projection'],
   ['jm26-physics-02','Explore ideal projectile motion','Launch speed','End',/Range: 90 m/,'projectile'],
   ['jm26-physics-03','Explore static and kinetic friction','Applied horizontal force','End',/Acceleration: 7 m\/s²/,'friction'],
   ['jm26-physics-12','Explore a parallel resistor circuit','Second branch resistance','Home',/Total: 8 A/,'parallel-circuit'],
   ['jm26-chemistry-05','Explore dilution at fixed solute amount','Final solution volume','End',/Concentration: 0\.2 mol\/L/,'dilution'],
   ['jm26-chemistry-04','Explore temperature and Gibbs energy','Reaction temperature','End',/ΔG: -20 kJ\/mol/,'gibbs']
  ]){
   const chapter=chapterPages.find(p=>p.unitId===unitId);assert.ok(chapter,unitId);
   const response=await page.goto(origin+chapter.path);assert.equal(response.status(),200);
   const figure=page.locator('figure.academic-figure').filter({has:page.getByRole('heading',{name:title,exact:true})});
   await figure.getByRole('slider',{name:label,exact:true}).press(key);
   assert.match(await figure.getByRole('status').innerText(),expected);
   await page.getByRole('article',{name:'Guided experiment '+modelId,exact:true}).getByRole('button',{name:'Record prediction'}).waitFor();
   await page.setViewportSize({width:390,height:844});
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),modelId+' mobile overflow');
   await page.setViewportSize({width:1440,height:900});
  }
 }
 if(process.env.EDX_REVIEW_BUILT){await page.goto(origin+'/jee-main/mathematics/coordinate-geometry/');const exp=page.getByRole('article',{name:'Guided experiment straight-lines',exact:true});await exp.getByRole('button',{name:'Record prediction'}).waitFor();assert.equal(await exp.getByRole('button',{name:'Record prediction'}).isEnabled(),false);await exp.getByRole('group',{name:'Your prediction'}).getByRole('radio',{name:'Parallel',exact:true}).check();await exp.getByRole('button',{name:'Record prediction'}).click();assert.equal(await exp.getByRole('group',{name:'Your prediction'}).getByRole('radio',{name:'Parallel',exact:true}).isEnabled(),false);await exp.getByRole('group',{name:'Your observation'}).getByRole('radio',{name:'Perpendicular',exact:true}).check();await exp.getByRole('button',{name:'Check observation'}).click();assert.match(await exp.getByRole('status').innerText(),/Observation correct.*differs/);await exp.getByRole('button',{name:'Try concept-linked questions (2)',exact:true}).click();assert.match(await page.getByRole('region',{name:'Practice assessment lab'}).innerText(),/2 available questions/);}
 if(process.env.EDX_REVIEW_BUILT){await page.goto(origin+'/jee-main/test-centre/');const targeted=page.getByRole('region',{name:'Timed test centre',exact:true});await targeted.getByLabel('Test format').selectOption('concept');await targeted.getByLabel('Test chapter').selectOption('jm26-mathematics-10');await targeted.getByLabel('Test concept').selectOption('math-conic-forms');await targeted.getByLabel('Maximum questions').selectOption('3');assert.match(await targeted.getByRole('alert').innerText(),/1 questions unavailable/);assert.equal(await targeted.getByRole('button',{name:'Start timed test'}).isEnabled(),false);await targeted.getByLabel('Maximum questions').selectOption('2');await targeted.getByRole('button',{name:'Start timed test'}).click();await targeted.getByRole('button',{name:'Review and submit'}).click();await targeted.getByRole('button',{name:'Confirm submission'}).click();assert.match(await targeted.getByRole('region',{name:'Timed test result'}).innerText(),/Score: 0 \/ 8/);await targeted.getByLabel('Exclude all completed timed-test questions in this session').check();assert.equal(await targeted.getByRole('button',{name:'Start timed test'}).isEnabled(),false);await targeted.getByLabel('Exclude all completed timed-test questions in this session').uncheck();assert.equal(await targeted.getByRole('button',{name:'Start timed test'}).isEnabled(),true);}
 if(process.env.EDX_REVIEW_BUILT){await page.goto(origin+'/jee-main/test-centre/');const dx=page.getByRole('region',{name:'Timed test centre',exact:true});await dx.getByLabel('Test chapter').selectOption('jm26-mathematics-05');await dx.getByLabel('Maximum questions').selectOption('5');await dx.getByRole('button',{name:'Start timed test'}).click();await dx.getByRole('button',{name:'Review and submit'}).click();await dx.getByRole('button',{name:'Confirm submission'}).click();const diagnostic=dx.getByRole('region',{name:'Assessment diagnostics',exact:true});assert.match(await diagnostic.innerText(),/Not available.*Attempted accuracy/s);assert.match(await diagnostic.innerText(),/0\.0%.*Question completion/s);assert.match(await diagnostic.innerText(),/0 incorrect questions · 5 unanswered questions/);assert.equal(await diagnostic.getByRole('button',{name:'Retry incorrect responses (up to 30)',exact:true}).isEnabled(),false);await diagnostic.getByRole('button',{name:'Attempt unanswered responses (up to 30)',exact:true}).click();assert.match(await page.getByRole('region',{name:'Practice assessment lab'}).innerText(),/5 available questions/);}
 if(process.env.EDX_REVIEW_BUILT){await page.goto(origin+'/jee-main/revision/');const rev=page.getByRole('region',{name:'Formula and revision centre'});await rev.getByRole('heading',{name:'Formula and revision centre',exact:true,level:1}).waitFor();await rev.getByLabel('Revision subject').selectOption('physics');await rev.getByLabel('Revision chapter').selectOption('jm26-physics-09');await rev.getByLabel('Search formulas').fill('RMS speed');assert.match(await rev.innerText(),/1 matching revision entries/);await page.emulateMedia({media:'print'});await page.getByRole('region',{name:'Printable formula selection'}).waitFor();assert.equal(await webnav.isVisible(),false);await page.emulateMedia({media:'screen'});await page.goto(origin+'/jee-main/concepts/');const concepts=page.getByRole('region',{name:'Concept and prerequisite explorer'});await concepts.getByLabel('Search concepts').fill('separable');await concepts.getByRole('button',{name:'Separable equations · mathematics',exact:true}).click();await concepts.getByRole('button',{name:'Antiderivatives',exact:true}).click();assert.match(await concepts.getByRole('article',{name:'Selected concept'}).innerText(),/Antiderivatives/);await concepts.getByLabel('Search concepts').fill('molecular shape');await concepts.getByRole('button',{name:'Molecular shape · chemistry',exact:true}).click();const prerequisite=concepts.getByRole('region',{name:'Prerequisite diagnostic plan',exact:true});assert.match(await prerequisite.getByRole('status').innerText(),/3 prerequisite concepts · 4 of 4 concepts with draft questions · 4 unique diagnostic questions/);assert.match(await prerequisite.innerText(),/Quantum orbitals/);assert.match(await prerequisite.innerText(),/No submitted evidence/);await prerequisite.getByRole('button',{name:'Prepare prerequisite check (4 questions)',exact:true}).click();assert.match(await page.getByRole('region',{name:'Practice assessment lab'}).innerText(),/4 available questions/);await page.goto(origin+'/review/academic-coverage/');await page.getByRole('heading',{name:'Academic coverage review',level:1}).waitFor();const inventory=page.getByRole('region',{name:'Assessment inventory readiness',exact:true});assert.match(await inventory.getByRole('status').innerText(),/0 of 54 units below chapter target/);await inventory.getByRole('combobox',{name:'Questions per concept target',exact:true}).selectOption('1');assert.match(await inventory.getByRole('status').innerText(),/0 of 205 concepts below concept target/);assert.match(await inventory.innerText(),/physics: MCQ shortfall 0; numerical shortfall 0/);await inventory.getByRole('combobox',{name:'Questions per chapter target',exact:true}).selectOption('10');assert.match(await inventory.getByRole('status').innerText(),new RegExp(belowTen+' of 54 units below chapter target'));await inventory.getByRole('combobox',{name:'MCQ per subject',exact:true}).selectOption('15');assert.match(await inventory.innerText(),/Counts feasible/);await page.setViewportSize({width:390,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'Mobile inventory overflow');await page.setViewportSize({width:1280,height:900});}
 if(process.env.EDX_REVIEW_BUILT){
  await page.clock.install();await page.goto(origin+'/practice/');const guarded=page.getByRole('region',{name:'Practice assessment lab',exact:true});await guarded.getByRole('button',{name:'Start sample practice',exact:true}).click();await guarded.getByLabel('Numerical response').fill('0.25');await guarded.getByRole('button',{name:'Save numerical response'}).click();await webnav.getByRole('link',{name:'Test centre',exact:true}).click();const other=page.getByRole('region',{name:'Timed test centre',exact:true});assert.equal(await other.getByRole('button',{name:'Start timed test',exact:true}).isEnabled(),false);await webnav.getByRole('link',{name:'Question bank',exact:true}).click();const bank=page.getByRole('region',{name:'Question bank',exact:true});await bank.getByRole('button',{name:'Prepare selected practice',exact:true}).click();assert.match(await page.getByRole('alert').innerText(),/saved responses have been preserved/);assert.match(await guarded.innerText(),/3 available questions/);assert.match(await guarded.innerText(),/Saved: 0.25/);await page.clock.fastForward(301000);const expired=guarded.getByRole('region',{name:'Practice result',exact:true});await expired.waitFor();assert.match(await expired.innerText(),/Score: 4 \/ 12/);assert.match(await expired.innerText(),/Time expired — saved responses submitted automatically/);await webnav.getByRole('link',{name:'My learning',exact:true}).click();const learning=page.getByRole('region',{name:'Student performance workspace',exact:true});assert.match(await learning.innerText(),/1\s*Completed sessions/);await webnav.getByRole('link',{name:'Question bank',exact:true}).click();await bank.getByRole('button',{name:'Prepare selected practice',exact:true}).click();assert.match(await guarded.innerText(),/10 available questions/);await webnav.getByRole('link',{name:'Test centre',exact:true}).click();await other.getByRole('button',{name:'Start timed test',exact:true}).click();await webnav.getByRole('link',{name:'Practice & tests',exact:true}).click();assert.equal(await guarded.getByRole('button',{name:'Start sample practice',exact:true}).isEnabled(),false);await webnav.getByRole('link',{name:'Test centre',exact:true}).click();await other.getByRole('button',{name:'Review and submit'}).click();await other.getByRole('button',{name:'Confirm submission'}).click();
 }
 if(process.env.EDX_REVIEW_BUILT){for(const [path,title,count] of [["/jee-main/mathematics/three-dimensional-geometry/","Three-dimensional geometry",7],["/jee-main/physics/electrostatics/","Electrostatics",6],["/jee-main/chemistry/d-f-block-elements/","D- and F-block elements",6]]){const response=await page.goto(origin+path);assert.equal(response.status(),200);await page.getByRole('heading',{name:title,level:1,exact:true}).waitFor();await page.getByRole('button',{name:'Practise this chapter',exact:true}).click();assert.match(await page.getByRole('region',{name:'Practice assessment lab'}).innerText(),new RegExp(count+' available questions'));}}
 await page.goto(origin);await webnav.getByRole('link',{name:'JEE',exact:true}).click();assert.equal(new URL(page.url()).pathname,'/jee/');await page.goBack();await page.getByRole('heading',{name:/Prepare for your next academic milestone/}).waitFor();
 await page.getByText('Development review tools',{exact:true}).click();
 assert.equal(await page.getByRole('heading',{name:'Master data management'}).count(),0);
 assert.equal(await page.getByRole('textbox',{name:'Draft JSON'}).count(),0);
 await mkdir('release-evidence/browser',{recursive:true});
 await page.screenshot({path:'release-evidence/browser/academy-home-desktop.png',fullPage:true});
 await page.setViewportSize({width:390,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'Home mobile overflow');
 await page.screenshot({path:'release-evidence/browser/academy-home-mobile.png',fullPage:true});
 await page.setViewportSize({width:1440,height:900});
 await nav.getByRole('button',{name:'Website structure',exact:true}).click();
 const site=page.getByRole('region',{name:'Academy website structure'});
 await site.getByRole('button',{name:'NEET preparation',exact:true}).click();
 assert.match(await site.innerText(),/content not developed/i);
 await site.getByRole('button',{name:'JEE preparation',exact:true}).click();
 await site.getByRole('button',{name:'Explore draft study materials',exact:true}).click();
 const directory=page.getByRole('region',{name:'Study material directory'});
 assert.match(await directory.innerText(),/54 matching chapters/);
 await directory.getByLabel('Search chapters or concepts').fill('projectile');
 assert.match(await directory.innerText(),/1 matching chapters/);
 await directory.getByRole('button',{name:'Projectile motion and component reasoning',exact:true}).click();
 assert.match(await page.getByRole('region',{name:'Learning experience lab'}).innerText(),/Projectile motion and component reasoning/);
 await nav.getByRole('button',{name:'Study materials',exact:true}).click();
 await directory.getByLabel('Search chapters or concepts').fill('');
 await directory.getByRole('button',{name:'Set operations and counting',exact:true}).click();
 await nav.getByRole('button',{name:'Academic workspace',exact:true}).click();
 await page.getByRole('heading',{name:'Master data management'}).waitFor();
 const programme=page.locator('article').filter({has:page.getByRole('heading',{name:'Example STEM Programme (fictional)'})});
 await programme.getByRole('button',{name:'Submit for review'}).click();await programme.getByRole('button',{name:'Simulate approval'}).click();
 const w=page.locator('.workspace');await w.getByRole('button',{name:'Create curriculum draft'}).click();
 async function approve(id){const a=w.locator('article').filter({has:page.getByRole('heading',{name:id,exact:true})});await a.getByRole('button',{name:'Submit',exact:true}).click();await a.getByRole('button',{name:'Simulate approval'}).click();assert.match(await a.innerText(),/approved/i);}
 await approve('curriculum-1');
 await w.getByLabel('Approved curriculum').selectOption('curriculum-1');await w.getByRole('button',{name:'Create offering draft'}).click();await approve('offering-1');
 await w.getByLabel('Approved offering').selectOption('offering-1');await w.getByLabel('Illustrative fee (INR)').fill('5000');await w.getByRole('button',{name:'Create price draft'}).click();await approve('price-1');
 assert.equal(await w.locator('ol li').count(),9);
 await nav.getByRole('button',{name:'Content studio',exact:true}).click();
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
 await nav.getByRole('button',{name:'Learn',exact:true}).click();
 const learning=page.getByRole('region',{name:'Learning experience lab'});
 await learning.getByRole('button',{name:'Next step'}).click();
 assert.match(await learning.innerText(),/Study a worked example/);
 await learning.getByRole('button',{name:'physics',exact:true}).click();
 assert.match(await learning.innerText(),/Dimensional consistency/);
 assert.match(await learning.innerText(),/1 of 5/i);
 await learning.getByLabel('Choose a lesson').selectOption({label:'Dimensional scaling and its limits'});
 assert.match(await learning.innerText(),/Dimensional scaling and its limits/);
 assert.match(await learning.innerText(),/1 of 6/i);
 await nav.getByRole('button',{name:'Practice',exact:true}).click();
 const practice=page.getByRole('region',{name:'Practice assessment lab'});
 await practice.getByRole('button',{name:'Start sample practice'}).click();
 await practice.getByRole('radio',{name:'4',exact:true}).check();
 await practice.getByRole('radio',{name:'L T⁻²',exact:true}).check();
 await practice.getByLabel('Numerical response').fill('0.2500');
 await practice.getByRole('button',{name:'Save numerical response'}).click();
 await practice.getByRole('button',{name:'Submit sample practice'}).click();
 assert.match(await practice.getByRole('region',{name:'Practice result'}).innerText(),/Score: 12 \/ 12/);
 assert.match(await practice.innerText(),/Not a mastery rating/);
 await practice.getByLabel('Practice set').selectOption('opening');
 assert.match(await practice.innerText(),/18 available questions/);
 await practice.getByLabel('Question subject').selectOption('chemistry');
 assert.match(await practice.innerText(),/6 available questions/);
 await practice.getByRole('button',{name:'Start sample practice'}).click();
 const first=practice.locator('article').filter({has:page.getByRole('heading',{name:'Mass percentage in a compound',exact:true})});
 const second=practice.locator('article').filter({has:page.getByRole('heading',{name:'Limiting-reactant calculation',exact:true})});
 await first.getByLabel('Numerical response').fill('18');await first.getByRole('button',{name:'Save numerical response'}).click();
 await second.getByLabel('Numerical response').fill('5');await second.getByRole('button',{name:'Save numerical response'}).click();
 assert.equal(await first.getByLabel('Numerical response').inputValue(),'18');
 assert.equal(await second.getByLabel('Numerical response').inputValue(),'5');
 await practice.getByRole('button',{name:'Submit sample practice'}).click();
 assert.match(await practice.getByRole('region',{name:'Practice result'}).innerText(),/Score: 8 \/ 24/);
 await practice.getByLabel('Practice set').selectOption('second');
 assert.match(await practice.innerText(),/8 available questions/);
 await practice.getByLabel('Question subject').selectOption('all');
 assert.match(await practice.innerText(),/24 available questions/);
 await practice.getByLabel('Practice set').selectOption('chapter');
 await practice.getByLabel('Practice chapter').selectOption('jm26-physics-02');
 assert.match(await practice.innerText(),/8 available questions/);
 await mkdir('release-evidence/browser',{recursive:true});await page.screenshot({path:'release-evidence/browser/academy-lab-desktop.png',fullPage:true});
 await page.setViewportSize({width:390,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'Mobile overflow');await page.screenshot({path:'release-evidence/browser/academy-lab-mobile.png',fullPage:true});
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 await page.reload();await page.getByRole('heading',{name:'Put your understanding to work.',exact:true}).waitFor();await page.getByText('Development review tools',{exact:true}).click();await nav.getByRole('button',{name:'Academic workspace',exact:true}).click();await page.getByRole('heading',{name:'Academy course governance'}).waitFor();assert.equal(await page.locator('.workspace ol li').count(),0);await nav.getByRole('button',{name:'Content studio',exact:true}).click();
 assert.equal(await page.getByRole('region',{name:'Academic content lab'}).locator('ol li').count(),0);
 await nav.getByRole('button',{name:'Practice',exact:true}).click();assert.equal(await page.getByRole('region',{name:'Practice result'}).count(),0);
 console.log('Academy lab: curriculum, offering, price, content and practice workflow, audit, mobile layout and reset PASS');
}finally{if(browser)await browser.close();server.kill('SIGTERM');}
