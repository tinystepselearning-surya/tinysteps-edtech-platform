import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {spawn} from 'node:child_process';
const origin='http://127.0.0.1:4175';
const {chromium}=await import(pathToFileURL(resolve(process.env.EDX_TOOL_DIR,'node_modules/playwright/index.mjs')).href);
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js',...(process.env.EDX_REVIEW_BUILT?['preview','apps/master-data-lab']:['apps/master-data-lab']),'--host','127.0.0.1','--port','4175','--strictPort'],{stdio:'inherit'});
let browser;
try{
 for(let i=0;i<80;i++){if(server.exitCode!==null)throw Error('Lab server exited');try{if((await fetch(origin)).ok)break;}catch{}if(i===79)throw Error('Lab server unavailable');await new Promise(r=>setTimeout(r,250));}
 browser=await chromium.launch({headless:true});const context=await browser.newContext({viewport:{width:1440,height:900},serviceWorkers:'block'});const page=await context.newPage();const errors=[],external=[];
 page.on('pageerror',e=>errors.push(e.message));
 await context.route('**/*',r=>{if(new URL(r.request().url()).origin!==origin){external.push(r.request().url());return r.abort();}return r.continue();});
 await page.goto(origin);
 const nav=page.getByRole('navigation',{name:'Main navigation'});
 await page.getByRole('heading',{name:/Prepare for your next academic milestone/}).waitFor();
 const webnav=page.getByRole('navigation',{name:'Academy website navigation'});
 for(const [path,title] of [['/jee/','JEE preparation'],['/neet/','NEET preparation'],['/classes-6-10/','School STEM foundations'],['/online-courses/live-programmes/','Structured online preparation'],['/blog/','Study smarter, one concept at a time'],['/about-us/','An Academy built around understanding'],['/results/','Results with transparent attribution'],['/counselling/','Find your preparation pathway']]){if(process.env.EDX_REVIEW_BUILT){const response=await page.goto(origin+path);assert.equal(response.status(),200);await page.getByRole('heading',{name:title,exact:true,level:1}).waitFor();}}
 if(process.env.EDX_REVIEW_BUILT){await page.goto(origin+'/jee-main/mathematics/matrices-determinants/');await page.getByRole('heading',{name:'Matrices and determinants',level:1,exact:true}).waitFor();await page.getByRole('button',{name:'Practise this chapter'}).click();assert.match(await page.getByRole('region',{name:'Practice assessment lab'}).innerText(),/6 available questions/);await page.goto(origin+'/jee-main/physics/');await page.getByRole('heading',{name:'JEE Main Physics',level:1,exact:true}).waitFor();await page.goto(origin+'/jee-main/exam/');await page.getByRole('heading',{name:'JEE Main examination guide',level:1,exact:true}).waitFor();}
 if(process.env.EDX_REVIEW_BUILT){
 await page.goto(origin+'/jee-main/question-bank/');const bank=page.getByRole('region',{name:'Question bank'});await bank.getByRole('heading',{name:'JEE Main question bank',level:1}).waitFor();assert.match(await bank.innerText(),/195 matching questions/);
 await bank.getByLabel('Bank subject').selectOption('chemistry');await bank.getByLabel('Bank chapter').selectOption('jm26-chemistry-04');assert.match(await bank.innerText(),/8 matching questions/);await bank.getByLabel('Maximum questions').selectOption('5');await bank.getByRole('button',{name:'Prepare selected practice'}).click();const custom=page.getByRole('region',{name:'Practice assessment lab'});assert.match(await custom.innerText(),/5 available questions/);await custom.getByRole('button',{name:'Start sample practice'}).click();await custom.getByRole('button',{name:'Submit sample practice'}).click();await custom.getByRole('button',{name:'Prepare missed-question revision'}).click();assert.match(await custom.innerText(),/5 available questions/);
 await page.goto(origin+'/jee-main/daily-practice/');const daily=page.getByRole('region',{name:'Daily practice centre'});await daily.getByRole('heading',{name:'Daily practice problems',level:1}).waitFor();assert.match(await daily.innerText(),/9 matching questions · 9 selected/);}
 if(process.env.EDX_REVIEW_BUILT){await page.goto(origin+'/jee-main/test-centre/');const exam=page.getByRole('region',{name:'Timed test centre'});await exam.getByRole('heading',{name:'Timed test centre',level:1}).waitFor();await exam.getByLabel('Test chapter').selectOption('jm26-mathematics-05');await exam.getByLabel('Maximum questions').selectOption('5');await exam.getByRole('button',{name:'Start timed test'}).click();await exam.getByRole('button',{name:'Mark for review',exact:true}).click();assert.match(await exam.innerText(),/Marked 1/);await exam.getByRole('button',{name:'Next question'}).click();await exam.getByRole('button',{name:'Previous question'}).click();await exam.getByRole('button',{name:'Review and submit'}).click();await exam.getByRole('button',{name:'Continue test'}).click();await exam.getByRole('button',{name:'Review and submit'}).click();await exam.getByRole('button',{name:'Confirm submission'}).click();assert.match(await exam.getByRole('region',{name:'Timed test result'}).innerText(),/Score: 0 \/ 20/);await page.getByRole('navigation',{name:'Academy website navigation'}).getByRole('link',{name:'My learning',exact:true}).click();const performance=page.getByRole('region',{name:'Student performance workspace'});assert.match(await performance.innerText(),/5 unresolved questions/);assert.match(await performance.innerText(),/No lesson steps viewed yet/);await performance.getByRole('button',{name:'Practise unresolved questions (up to 30)'}).click();assert.match(await page.getByRole('region',{name:'Practice assessment lab'}).innerText(),/5 available questions/);}
 if(process.env.EDX_REVIEW_BUILT){await page.goto(origin+'/jee-main/mathematics/limits-differentiation/');await page.getByRole('heading',{name:'Limits, continuity and differentiation',exact:true,level:1}).waitFor();assert.equal(await page.locator('math mfrac').count(),1);await page.getByLabel('Tangent point x').fill('-1');assert.ok((await page.getByText(/Tangent slope:/).innerText()).includes('Tangent slope: -2.0'));await page.goto(origin+'/jee-main/physics/materials-fluids-thermal/');await page.getByLabel('Water depth in metres').fill('3.5');assert.ok((await page.getByText(/Gauge pressure: /).innerText()).includes('35.0 kPa'));await page.goto(origin+'/jee-main/chemistry/redox-electrochemistry/');await page.getByRole('img',{name:/Zinc anode/}).waitFor();assert.equal(await page.locator('math mfrac').count(),3);}
 if(process.env.EDX_REVIEW_BUILT){await page.goto(origin+'/jee-main/mathematics/integral-calculus/');await page.getByRole('heading',{name:'Integral calculus',level:1,exact:true}).waitFor();await page.getByLabel('Integral upper limit').fill('3');assert.ok((await page.getByText(/Area: /).innerText()).includes('9.000'));await page.getByRole('button',{name:'Print / save revision sheet'}).waitFor();await page.emulateMedia({media:'print'});await page.getByRole('region',{name:'Printable chapter revision sheet'}).waitFor();assert.equal(await webnav.isVisible(),false);await page.emulateMedia({media:'screen'});await page.goto(origin+'/jee-main/physics/thermodynamics/');await page.getByLabel('Final gas volume').fill('4');assert.ok((await page.getByText(/Pressure: /).innerText()).includes('25.00 kPa'));await page.goto(origin+'/jee-main/chemistry/chemical-kinetics/');await page.getByLabel('Reaction time').fill('20');assert.ok((await page.getByText(/Zero order: /).innerText()).includes('First order: 0.250 M'));}
 if(process.env.EDX_REVIEW_BUILT){await page.goto(origin+'/jee-main/mathematics/coordinate-geometry/');await page.getByRole('heading',{name:'Explore standard conic sections'}).waitFor();const conic=page.getByRole('figure').filter({has:page.getByRole('heading',{name:'Explore standard conic sections'})});await conic.getByLabel('Conic type').selectOption('parabola');await conic.getByLabel('Conic parameter a').fill('3');assert.match(await conic.getByRole('status').innerText(),/Eccentricity: 1\.000.*Focus: \(3\.0, 0\)/);await conic.getByLabel('Conic type').selectOption('hyperbola');assert.match(await conic.getByRole('status').innerText(),/Eccentricity: 1\.166/);const lines=page.getByRole('figure').filter({has:page.getByRole('heading',{name:'Explore straight lines and intersections'})});await lines.getByRole('heading').waitFor();assert.match(await lines.getByRole('status').innerText(),/Relationship: perpendicular.*Intersection: \(1\.000, 1\.000\)/);await lines.getByLabel('Line 2 slope').selectOption('1');assert.match(await lines.getByRole('status').innerText(),/Relationship: parallel/);await lines.getByLabel('Line 2 intercept').fill('0');assert.match(await lines.getByRole('status').innerText(),/Relationship: coincident/);await lines.getByLabel('Line 1 slope').selectOption('vertical');await lines.getByLabel('Line 2 slope').selectOption('0');assert.match(await lines.getByRole('status').innerText(),/Relationship: perpendicular.*Intersection: \(0\.000, 0\.000\).*Distance to line 1: 2\.000/);await lines.getByLabel('Distance point x').fill('3');assert.match(await lines.getByRole('status').innerText(),/Distance to line 1: 3\.000/);}
 if(process.env.EDX_REVIEW_BUILT){await page.goto(origin+'/jee-main/physics/oscillations-waves/');const shm=page.getByRole('figure').filter({has:page.getByRole('heading',{name:'Explore simple harmonic motion'})});await shm.getByRole('heading',{name:'Explore simple harmonic motion',exact:true,level:3}).waitFor();assert.match(await shm.getByRole('status').innerText(),/Period: 1\.000 s.*Displacement: 0\.200 m.*Velocity: 0\.000 m\/s/);await shm.getByLabel('SHM time',{exact:true}).fill('0.25');assert.match(await shm.getByRole('status').innerText(),/Displacement: 0\.000 m.*Velocity: -1\.257 m\/s.*Acceleration: 0\.000/);await shm.getByLabel('SHM graph quantity').selectOption('acceleration');await shm.getByRole('img',{name:'Acceleration versus time in m/s²'}).waitFor();await shm.getByLabel('SHM frequency',{exact:true}).fill('2');assert.match(await shm.getByRole('status').innerText(),/Period: 0\.500 s.*Displacement: -0\.200 m/);await shm.getByRole('button',{name:'Reset oscillator'}).click();assert.match(await shm.getByRole('status').innerText(),/Period: 1\.000 s.*Displacement: 0\.200 m/);}
 if(process.env.EDX_REVIEW_BUILT){await page.goto(origin+'/jee-main/physics/oscillations-waves/');const waves=page.getByRole('figure').filter({has:page.getByRole('heading',{name:'Explore waves and superposition'})});await waves.getByRole('heading').waitFor();assert.match(await waves.getByRole('status').innerText(),/Wave speed: 1\.000 m\/s/);await waves.getByLabel('Wave wavelength',{exact:true}).fill('2');assert.match(await waves.getByRole('status').innerText(),/Wave speed: 2\.000 m\/s/);await waves.getByLabel('Wave model').selectOption('interference');assert.match(await waves.getByRole('status').innerText(),/Resultant amplitude: 0\.200 m/);await waves.getByLabel('Wave phase difference').fill('180');assert.match(await waves.getByRole('status').innerText(),/Resultant amplitude: 0\.000 m/);await waves.getByLabel('Wave model').selectOption('standing');await waves.getByLabel('Standing harmonic').fill('3');assert.match(await waves.getByRole('status').innerText(),/Harmonic: 3.*Frequency: 1\.500 Hz.*Nodes: 4.*Antinodes: 3/);await waves.getByRole('button',{name:'Reset waves'}).click();assert.match(await waves.getByRole('status').innerText(),/Wave speed: 1\.000 m\/s/);}
 if(process.env.EDX_REVIEW_BUILT){await page.goto(origin+'/jee-main/chemistry/chemical-bonding/');const mol=page.getByRole('figure').filter({has:page.getByRole('heading',{name:'Explore molecular geometry and polarity',exact:true})});await mol.getByRole('heading',{name:'Explore molecular geometry and polarity',exact:true}).waitFor();await mol.getByLabel('VSEPR molecule').selectOption('h2o');assert.match(await mol.getByRole('status').innerText(),/Molecular shape: Bent.*Electron domains: 4.*Lone pairs: 2.*Polar/);await mol.getByLabel('VSEPR molecule').selectOption('ch4');assert.match(await mol.getByRole('status').innerText(),/Molecular shape: Tetrahedral.*Nonpolar/);await page.goto(origin+'/jee-main/chemistry/periodic-classification/');const periodic=page.getByRole('figure').filter({has:page.getByRole('heading',{name:'Explore periodic trends',exact:true})});await periodic.getByLabel('Periodic trend element').selectOption('B');assert.match(await periodic.getByRole('status').innerText(),/First ionisation energy: 8\.30 eV/);await periodic.getByLabel('Periodic trend period').selectOption('3');await periodic.getByLabel('Periodic trend element').selectOption('Al');assert.match(await periodic.getByRole('status').innerText(),/First ionisation energy: 5\.99 eV/);await page.goto(origin+'/jee-main/chemistry/p-block-elements/');const pblock=page.getByRole('figure').filter({has:page.getByRole('heading',{name:'Explore p-block configurations',exact:true})});await pblock.getByRole('combobox',{name:'P-block group',exact:true}).selectOption('17');assert.match(await pblock.getByRole('status').innerText(),/Group 17.*ns²np⁵.*Valence electrons: 7/);}
 if(process.env.EDX_REVIEW_BUILT){await page.goto(origin+'/jee-main/mathematics/coordinate-geometry/');const exp=page.getByRole('article',{name:'Guided experiment straight-lines',exact:true});await exp.getByRole('button',{name:'Record prediction'}).waitFor();assert.equal(await exp.getByRole('button',{name:'Record prediction'}).isEnabled(),false);await exp.getByRole('group',{name:'Your prediction'}).getByRole('radio',{name:'Parallel',exact:true}).check();await exp.getByRole('button',{name:'Record prediction'}).click();assert.equal(await exp.getByRole('group',{name:'Your prediction'}).getByRole('radio',{name:'Parallel',exact:true}).isEnabled(),false);await exp.getByRole('group',{name:'Your observation'}).getByRole('radio',{name:'Perpendicular',exact:true}).check();await exp.getByRole('button',{name:'Check observation'}).click();assert.match(await exp.getByRole('status').innerText(),/Observation correct.*differs/);await exp.getByRole('button',{name:'Try concept-linked questions (2)',exact:true}).click();assert.match(await page.getByRole('region',{name:'Practice assessment lab'}).innerText(),/2 available questions/);}
 if(process.env.EDX_REVIEW_BUILT){await page.goto(origin+'/jee-main/revision/');const rev=page.getByRole('region',{name:'Formula and revision centre'});await rev.getByRole('heading',{name:'Formula and revision centre',exact:true,level:1}).waitFor();await rev.getByLabel('Revision subject').selectOption('physics');await rev.getByLabel('Revision chapter').selectOption('jm26-physics-09');await rev.getByLabel('Search formulas').fill('RMS speed');assert.match(await rev.innerText(),/1 matching revision entries/);await page.emulateMedia({media:'print'});await page.getByRole('region',{name:'Printable formula selection'}).waitFor();assert.equal(await webnav.isVisible(),false);await page.emulateMedia({media:'screen'});await page.goto(origin+'/jee-main/concepts/');const concepts=page.getByRole('region',{name:'Concept and prerequisite explorer'});await concepts.getByLabel('Search concepts').fill('separable');await concepts.getByRole('button',{name:'Separable equations · mathematics',exact:true}).click();await concepts.getByRole('button',{name:'Antiderivatives',exact:true}).click();assert.match(await concepts.getByRole('article',{name:'Selected concept'}).innerText(),/Antiderivatives/);await page.goto(origin+'/review/academic-coverage/');await page.getByRole('heading',{name:'Academic coverage review',level:1}).waitFor();}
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
 assert.match(await directory.innerText(),/30 matching chapters/);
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
