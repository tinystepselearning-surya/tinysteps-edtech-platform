import assert from 'node:assert/strict';
import {verifyDiscoveryLab} from './academy-discovery-smoke.mjs';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {sizeMetrics} from './academy-seo-metrics.mjs';
import {publicRoutes,publicMetadata,publicSitemap,publicRobots} from '../packages/academy/site/public-routes.ts';
import {reviewRouteFile,routeFor} from '../packages/academy/site/review-routes.ts';
const origin='http://127.0.0.1:5094';
const {chromium}=await import(pathToFileURL(resolve(process.env.EDX_TOOL_DIR,'node_modules/playwright/index.mjs')).href);
const rows=[];let homepageAssets=[],routePerformance=[];
for(const r of publicRoutes){const response=await fetch(origin+r.path,{redirect:'manual'}),m=publicMetadata(r.id);assert.equal(response.status,200,r.path);assert.ok(!/noindex/i.test(response.headers.get('x-robots-tag')||''),r.path);assert.match(response.headers.get('content-security-policy')||'',/connect-src 'none'/);const html=await response.text();assert.equal(html,readFileSync(resolve('apps/academy-public/dist',reviewRouteFile(r.path)),'utf8'));assert.ok(html.includes('name="robots" content="'+m.robots+'"'));assert.ok(html.includes('rel="canonical" href="'+m.canonical+'"'));rows.push({path:r.path,status:response.status,indexable:m.indexable});}
for(const path of ['/review/academic/','/review/content/','/review/site-plan/','/review/academic-coverage/','/results/','/neet/','/jee-advanced/','/tg-eapcet/','/ap-eapcet/','/classes-6-10/','/unknown-edx-page/']){const response=await fetch(origin+path,{redirect:'manual'});assert.equal(response.status,404,path);}
assert.equal(await (await fetch(origin+'/sitemap.xml')).text(),publicSitemap());assert.equal(await (await fetch(origin+'/robots.txt')).text(),publicRobots);
// Verify static HTML does not advertise working controls before hydration.
const homeHtml=await (await fetch(origin+'/')).text();
assert.match(homeHtml,/<input\b(?=[^>]*aria-label="Launch angle")(?=[^>]*\bdisabled(?:="")?)[^>]*>/,'Prerendered discovery slider must be disabled until hydration');
assert.match(homeHtml,/<button\b(?=[^>]*aria-pressed="true")(?=[^>]*\bdisabled(?:="")?)[^>]*>/,'Prerendered subject selector must be disabled until hydration');
assert.ok(homeHtml.includes('href="https://tinystepslearning.com/"'),'English programmes link must be present in prerendered HTML');
const capacitorHtml=await (await fetch(origin+'/jee-main/physics/electrostatics/')).text();
assert.match(capacitorHtml,/<select\b(?=[^>]*aria-label="Capacitor connection")(?=[^>]*\bdisabled(?:="")?)[^>]*>/,'Prerendered capacitor selector must be disabled until hydration');
const browser=await chromium.launch({headless:true});
try{
 const context=await browser.newContext({viewport:{width:1440,height:900},serviceWorkers:'block'}),page=await context.newPage(),errors=[],external=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/hydrat|server.rendered|Minified React error #(?:418|423|425)/i.test(m.text()))errors.push(m.text());});
 await context.route('**/*',r=>{if(new URL(r.request().url()).origin!==origin){external.push(r.request().url());return r.abort();}return r.continue();});
 const initialAssets=new Set();const collect=r=>{const u=new URL(r.url());if(u.origin===origin&&/^\/assets\/[^/]+\.js$/.test(u.pathname))initialAssets.add(u.pathname.slice(1));};page.on('response',collect);
 await page.goto(origin+'/');await page.waitForLoadState('networkidle');page.off('response',collect);
 homepageAssets=[...initialAssets].sort().map(path=>({path,...sizeMetrics(readFileSync(resolve('apps/academy-public/dist',path)))}));
 assert.ok(homepageAssets.length,'No initial JS assets captured');assert.ok(homepageAssets.reduce((n,a)=>n+a.gzipBytes,0)<=150000,'Homepage initial JS gzip budget exceeded');
 for(const label of ['Learning experience lab','Practice assessment lab','Timed test centre','Study material directory'])assert.equal(await page.getByRole('region',{name:label,exact:true,includeHidden:true}).count(),0,'Unvisited workspace mounted: '+label);
 await page.getByRole('heading',{name:'Build understanding. Practise with purpose.',exact:true}).waitFor();
 const programmeDirectory=page.locator('#academy-programmes');
 assert.equal(await programmeDirectory.locator('[data-programme]').count(),6);
 assert.equal(await programmeDirectory.locator('[data-availability="under-review"]').count(),5);
 assert.equal(await programmeDirectory.locator('[data-availability="under-review"] a').count(),0);
 for(const name of ['JEE Main','JEE Advanced','NEET UG','TG EAPCET','AP EAPCET','School STEM · Classes 6–10'])await programmeDirectory.getByRole('heading',{name,exact:true}).waitFor();
 assert.equal(await programmeDirectory.locator('[data-programme="jee-main"] a').getAttribute('href'),'/jee/');
 await programmeDirectory.locator('[data-programme="jee-main"] a').click();
 await page.getByRole('heading',{name:'JEE Main learning and practice',exact:true}).waitFor();
 await page.getByRole('heading',{name:'Learn, apply and revise',exact:true}).waitFor();
 // Preserve the original JEE Main wave interaction checks on its own page.
 const slider=page.locator('.stem-preview').getByRole('slider',{name:'Amplitude',exact:true});const wave=page.locator('.stem-preview').getByRole('img',{name:'Sine wave with amplitude 1',exact:true});
 await wave.waitFor();await page.locator('input[aria-label="Amplitude"]:enabled').waitFor();await slider.focus();await slider.press('End');await page.getByRole('img',{name:'Sine wave with amplitude 2',exact:true}).waitFor();assert.match(await page.locator('.stem-equation').innerText(),/Peak \|y\| = 2\.0/);
 await slider.press('Home');await page.getByRole('img',{name:'Sine wave with amplitude 0.5',exact:true}).waitFor();
 await slider.press('ArrowRight');await wave.waitFor();
 mkdirSync('release-evidence/academy-public-visuals',{recursive:true});
 const lab=page.getByRole('region',{name:'What happens if you change one thing?'});
 await lab.getByRole('heading',{name:'Shape a parabola'}).waitFor();
 const coefficient=lab.getByRole('slider',{name:/Coefficient a/});await coefficient.focus();await coefficient.press('Home');await lab.getByRole('img',{name:'Graph of y = -2 x squared'}).waitFor();assert.match(await lab.innerText(),/-8\.0/);
 await lab.getByRole('button',{name:/Physics/}).click();await lab.getByRole('heading',{name:'Launch a projectile'}).waitFor();const angle=lab.getByRole('slider',{name:/Launch angle/});await angle.focus();await angle.press('Home');await lab.getByRole('img',{name:'Projectile trajectory at 15 degrees and 20 metres per second'}).waitFor();
 await lab.getByRole('button',{name:/Chemistry/}).click();const water=lab.getByRole('slider',{name:/Added pure water/});await water.focus();await water.press('End');assert.match(await lab.innerText(),/0\.333 mol\/L/);await lab.getByRole('button',{name:'Reset models'}).click();assert.match(await lab.innerText(),/0\.500 mol\/L/);
 await page.screenshot({path:'release-evidence/academy-public-visuals/stem-lab-desktop.png',fullPage:true,animations:'disabled'});
 await lab.getByRole('button',{name:/Mathematics/}).click();
 await page.getByRole('navigation',{name:'Academy website navigation'}).getByRole('link',{name:'Academy home',exact:true}).click();
 await page.getByRole('heading',{name:'Build understanding. Practise with purpose.',exact:true}).waitFor();
 assert.equal(new URL(page.url()).pathname,'/');
 await verifyDiscoveryLab(page);
 mkdirSync('release-evidence/academy-public-visuals',{recursive:true});
 assert.equal(await page.getByRole('region',{name:'What happens if you change one thing?'}).count(),0,'Duplicate lab on Academy home');
 assert.equal(await page.locator('#available-jee-title').count(),0,'JEE-only library belongs on the JEE page');
 await page.getByRole('heading',{name:'Understand, explore, apply.',exact:true}).waitFor();
 assert.equal(await page.locator('.home-learning-steps li').count(),4);
 assert.equal(await page.locator('.academy-public-home .academy-programme-symbol,.academy-public-home .ecosystem-icon,.academy-public-home .tool-symbol').count(),0);
 await page.screenshot({path:'release-evidence/academy-public-visuals/home-desktop.png',fullPage:true,animations:'disabled'});
 await page.setViewportSize({width:390,height:844});await page.emulateMedia({reducedMotion:'reduce'});
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'Home mobile overflow');
 await page.screenshot({path:'release-evidence/academy-public-visuals/home-mobile.png',fullPage:true,animations:'disabled'});
 await page.setViewportSize({width:320,height:720});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'Home narrow mobile overflow');
 await page.setViewportSize({width:1440,height:900});await page.emulateMedia({reducedMotion:'no-preference'});await page.getByRole('navigation',{name:'Academy website navigation'}).getByRole('link',{name:'Question bank'}).click();
 const bank=page.getByRole('region',{name:'Question bank'});await bank.getByRole('heading',{name:'JEE Main question bank',level:1}).waitFor();assert.match(await bank.innerText(),/628 matching questions/);
 await bank.getByLabel('Bank subject').selectOption('physics');assert.match(await bank.getByRole('status').innerText(),/234 matching questions/);await bank.getByRole('button',{name:'Reset filters'}).click();assert.match(await bank.getByRole('status').innerText(),/628 matching questions/);await bank.getByLabel('Maximum questions').selectOption('5');await bank.getByRole('button',{name:'Prepare selected practice'}).click();
 const practice=page.getByRole('region',{name:'Practice assessment lab'});await practice.getByRole('button',{name:'Start sample practice'}).click();
 await practice.getByText(/Saved 0 responses/).waitFor();
 const single=practice.getByRole('button',{name:'One question at a time',exact:true});await single.click();assert.equal(await single.getAttribute('aria-pressed'),'true');
 assert.equal(await practice.locator('.practice-problem:visible').count(),1);
 await practice.getByLabel('Jump to question').selectOption('1');await practice.getByText('Question 2 of 5',{exact:true}).waitFor();
 const visibleProblem=practice.locator('.practice-problem:visible');const radio=visibleProblem.locator('input[type=radio]').first();
 if(await radio.count()){await radio.check();}else{await visibleProblem.getByLabel('Numerical response').fill('2');await visibleProblem.getByRole('button',{name:'Save numerical response'}).click();}
 await practice.getByText(/Saved 1 responses/).waitFor();
 await practice.getByRole('button',{name:'Previous question',exact:true}).click();await practice.getByRole('button',{name:'Next question',exact:true}).click();await practice.getByText(/Saved 1 responses/).waitFor();
 await visibleProblem.getByRole('button',{name:'Clear response',exact:true}).click();await practice.getByText(/Saved 0 responses/).waitFor();
 await page.setViewportSize({width:390,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'Focused practice mobile overflow');await visibleProblem.scrollIntoViewIfNeeded();await page.screenshot({path:'release-evidence/academy-public-visuals/focused-practice-mobile.png',fullPage:false,animations:'disabled'});
 await page.setViewportSize({width:1440,height:900});await single.click();assert.equal(await practice.locator('.practice-problem:visible').count(),5);

 const focus=page.getByRole('button',{name:'Focus mode',exact:true});await focus.click();assert.equal(await focus.getAttribute('aria-pressed'),'true');await practice.getByText(/Saved 0 responses/).waitFor();await focus.click();assert.equal(await focus.getAttribute('aria-pressed'),'false');
 // Navigate away during a live attempt; the practice component must not be remounted.
 await page.getByRole('navigation',{name:'Academy website navigation'}).getByRole('link',{name:'JEE Main',exact:true}).click();
 await page.getByRole('heading',{name:'JEE Main learning and practice',exact:true}).waitFor();
 await page.getByRole('heading',{name:'How to prepare with Tiny Steps Academy',exact:true}).waitFor();
 assert.match(await page.locator('main').innerText(),/Practise without hints/);
 const activeBanner=page.getByRole('complementary',{name:'Active assessment'});await activeBanner.getByRole('link',{name:'Resume practice',exact:true}).waitFor();assert.match(await activeBanner.innerText(),/Practice in progress/);
 assert.equal(await page.getByRole('navigation',{name:'Academy website navigation'}).getByRole('link',{name:'JEE Main',exact:true}).getAttribute('aria-current'),'page');
 await page.waitForFunction(()=>document.activeElement?.id==='academy-main');
 await page.getByRole('heading',{name:'Original 2027-pattern practice',exact:true}).waitFor();
 await page.screenshot({path:'release-evidence/academy-public-visuals/jee-programme-desktop.png',fullPage:true,animations:'disabled'});

 await page.goBack();await practice.getByRole('button',{name:'Submit sample practice'}).waitFor();
 await practice.getByRole('button',{name:'Submit sample practice'}).click();assert.match(await practice.getByRole('region',{name:'Practice result'}).innerText(),/Score: 0 \/ 20/);
 await page.getByRole('navigation',{name:'Academy website navigation'}).getByRole('link',{name:'My learning'}).click();await page.getByRole('heading',{name:'My learning and revision',level:1}).waitFor();
 assert.match(await page.getByRole('region',{name:'Student performance workspace'}).innerText(),/1\s*Completed sessions/);await page.getByRole('region',{name:'Suggested study action'}).getByRole('button',{name:'Start targeted revision'}).waitFor();assert.ok(await page.locator('.student-outcome-bar').count()>0);await page.screenshot({path:'release-evidence/academy-public-visuals/learning-dashboard-desktop.png',fullPage:false,animations:'disabled'});
 await page.goto(origin+'/jee-main/physics/electrostatics/');await page.getByRole('heading',{name:'Electrostatics',level:1,exact:true}).waitFor();assert.ok(await page.getByRole('region',{name:'Quick academic answer'}).isVisible());
 await page.screenshot({path:'release-evidence/academy-public-visuals/chapter-desktop.png',fullPage:true,animations:'disabled'});
 const jump=page.getByRole('navigation',{name:'Chapter sections'});await jump.getByRole('button',{name:'Formulas'}).click();assert.equal(await page.evaluate(()=>document.activeElement.id),'chapter-formulas');
 await page.getByRole('button',{name:'Focus mode',exact:true}).click();assert.ok(await page.locator('main').evaluate(e=>e.classList.contains('academy-focus-mode')));await page.getByRole('button',{name:'Focus mode',exact:true}).click();
 const pathway=page.getByRole('region',{name:'Chapter learning pathway'});await pathway.getByRole('heading',{name:'Learn and apply each concept'}).waitFor();await pathway.getByRole('heading',{name:'Consolidate the chapter'}).waitFor();
 const foundation=pathway.getByRole('button',{name:/^Practise foundation \(\d+\)$/});const label=await foundation.innerText(),count=Number(label.match(/\d+/)[0]);await foundation.click();
 await practice.getByRole('button',{name:'Start sample practice'}).waitFor();assert.match(await practice.innerText(),new RegExp(count+' available questions'));
 await page.goBack();await pathway.getByRole('heading',{name:'Consolidate the chapter'}).waitFor();
 await page.getByRole('link',{name:'Capacitors',exact:true}).click();await page.getByRole('heading',{name:'Capacitors',exact:true,level:1}).waitFor();assert.equal(await page.locator('meta[name="robots"]').getAttribute('content'),'index,follow');
 assert.equal(await page.getByText('Development review tools',{exact:true}).count(),0);assert.equal(await page.getByRole('heading',{name:'Master data management',exact:true}).count(),0);
 await page.setViewportSize({width:390,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'Mobile overflow');
 await page.goto(origin+'/jee-main/physics/electrostatics/solved-problems/capacitor-series-energy/');await page.getByRole('heading',{name:'Worked solution',exact:true}).waitFor();await page.getByRole('button',{name:'Try independently'}).click();assert.equal(await page.getByRole('heading',{name:'Worked solution',exact:true}).count(),0);await page.getByRole('button',{name:'Reveal answer and solution'}).click();await page.getByRole('heading',{name:'Worked solution',exact:true}).waitFor();
 await page.getByRole('button',{name:'Next solution step'}).click();await page.getByRole('heading',{name:'Calculate equivalent capacitance'}).waitFor();await page.getByRole('button',{name:'Restart walkthrough'}).click();await page.getByRole('heading',{name:'Identify the network'}).waitFor();
 await page.screenshot({path:'release-evidence/academy-public-visuals/solution-mobile.png',fullPage:true,animations:'disabled'});
 await page.goto(origin+'/jee-main/physics/electrostatics/');const cap=page.getByRole('figure',{name:'Capacitor network laboratory'});await cap.getByRole('heading',{name:'Compare capacitor combinations'}).waitFor();await cap.getByLabel('Capacitor connection').selectOption('parallel');await cap.getByRole('img',{name:/parallel capacitor circuit/}).waitFor();await cap.getByText('3200.00 μJ',{exact:true}).waitFor();assert.match(await cap.innerText(),/3200\.00 μJ/);await cap.getByRole('button',{name:'Reset capacitor network'}).click();await cap.getByRole('img',{name:/series capacitor circuit/}).waitFor();await cap.getByText('600.00 μJ',{exact:true}).waitFor();assert.match(await cap.innerText(),/600\.00 μJ/);
 await page.goto(origin+'/jee-main/mathematics/complex-numbers-quadratics/');const argand=page.getByRole('figure',{name:'Complex plane laboratory'});await argand.locator('input[aria-label="Real component"]:enabled').waitFor();await argand.getByRole('slider',{name:'Real component'}).press('Home');await argand.getByRole('img',{name:/Complex number -4/}).waitFor();
 await page.goto(origin+'/jee-main/mathematics/matrices-determinants/');const matrix=page.getByRole('figure',{name:'Matrix transformation laboratory'});await matrix.locator('input[aria-label="Matrix entry c"]:enabled').waitFor();await matrix.getByRole('slider',{name:'Matrix entry c'}).press('ArrowRight');await matrix.getByRole('img',{name:'Matrix transform, determinant 0, area 0, collapsed'}).waitFor();await matrix.getByRole('button',{name:'Reset matrix'}).click();await matrix.getByRole('img',{name:'Matrix transform, determinant 1, area 1, preserved'}).waitFor();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'Matrix lab mobile overflow');await page.screenshot({path:'release-evidence/academy-public-visuals/matrix-mobile.png',fullPage:true,animations:'disabled'});
 await page.goto(origin+'/jee-main/physics/gravitation/');const orbit=page.getByRole('figure',{name:'Circular orbit laboratory'});await orbit.locator('input[aria-label="Orbital radius ratio"]:enabled').waitFor();await orbit.getByRole('slider',{name:'Orbital radius ratio'}).press('End');await orbit.getByRole('img',{name:'Circular orbit at radius 4.0 R, period 8.00 times reference'}).waitFor();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'Orbit lab mobile overflow');await page.screenshot({path:'release-evidence/academy-public-visuals/orbit-mobile.png',fullPage:true,animations:'disabled'});
 await page.goto(origin+'/jee-main/chemistry/chemical-bonding/');const mo=page.getByRole('figure',{name:'Molecular orbital laboratory'});await mo.locator('select[aria-label="Molecular species"]:enabled').waitFor();await mo.getByLabel('Molecular species').selectOption('O₂⁻');await mo.getByRole('img',{name:'O₂⁻ valence orbital diagram, bond order 1.5, Paramagnetic'}).waitFor();await mo.getByRole('button',{name:'Reset orbitals'}).click();await mo.getByRole('img',{name:'O₂ valence orbital diagram, bond order 2, Paramagnetic'}).waitFor();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'MO lab mobile overflow');await page.screenshot({path:'release-evidence/academy-public-visuals/orbitals-mobile.png',fullPage:true,animations:'disabled'});
 await page.goto(origin+'/jee-main/chemistry/equilibrium/');const eq=page.getByRole('figure',{name:'Chemical equilibrium laboratory'});await eq.locator('input[aria-label="Current B fraction"]:enabled').waitFor();await eq.getByRole('slider',{name:'Current B fraction'}).press('End');await eq.getByRole('img',{name:'Mixture direction: Reverse (towards A), equilibrium B 75 percent'}).waitFor();await eq.getByRole('button',{name:'Reset equilibrium'}).click();await eq.getByRole('img',{name:'Mixture direction: Forward (towards B), equilibrium B 75 percent'}).waitFor();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'Equilibrium lab mobile overflow');await page.screenshot({path:'release-evidence/academy-public-visuals/equilibrium-mobile.png',fullPage:true,animations:'disabled'});
 await page.goto(origin+'/jee-main/chemistry/practical-chemistry/');const titration=page.getByRole('figure',{name:'Titration laboratory'});await titration.locator('input[aria-label="Base volume delivered"]:enabled').waitFor();await titration.getByRole('slider',{name:'Base volume delivered'}).press('End');await titration.getByRole('img',{name:/base excess/}).waitFor();assert.match(await titration.innerText(),/base excess/);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'Scientific lab mobile overflow');await page.screenshot({path:'release-evidence/academy-public-visuals/titration-mobile.png',fullPage:true,animations:'disabled'});
 await page.goto(origin+'/jee-main/revision/');const recall=page.getByRole('region',{name:'Active recall studio',exact:true});await recall.locator('button:enabled').first().waitFor();assert.match(await recall.innerText(),/261 cards/);await recall.getByLabel('Recall card type').selectOption('concept');await recall.getByLabel('Recall queue').selectOption('unreviewed');assert.equal(await recall.getByRole('button',{name:'Needs review',exact:true}).isEnabled(),false);await recall.getByRole('button',{name:'Reveal answer',exact:true}).click();assert.equal(await recall.getByRole('button',{name:'Needs review',exact:true}).isEnabled(),true);await recall.getByRole('button',{name:'Needs review',exact:true}).click();assert.match(await recall.getByRole('status').innerText(),/0 recalled · 1 need review · 17 not reviewed · 17 in queue/);await recall.getByLabel('Recall queue').selectOption('revisit');await recall.getByRole('button',{name:'Reveal answer',exact:true}).click();assert.ok(await recall.getByRole('button',{name:'Practise linked concept',exact:true}).isVisible());await page.screenshot({path:'release-evidence/academy-public-visuals/recall-mobile.png',fullPage:false,animations:'disabled'});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'Recall mobile overflow');
 await page.getByRole('navigation',{name:'Academy website navigation'}).getByRole('link',{name:'JEE Main',exact:true}).click();await page.getByRole('heading',{name:'JEE Main learning and practice',exact:true}).waitFor();await page.getByRole('navigation',{name:'Academy website navigation'}).getByRole('link',{name:'Revision',exact:true}).click();await recall.getByRole('heading',{name:'Active recall studio'}).waitFor();assert.match(await recall.getByRole('status').innerText(),/0 recalled · 1 need review · 260 not reviewed/);await recall.getByLabel('Recall queue').selectOption('revisit');await recall.getByRole('button',{name:'Reveal answer',exact:true}).click();await recall.getByRole('button',{name:'Recalled correctly',exact:true}).click();assert.match(await recall.getByRole('status').innerText(),/1 recalled · 0 need review · 260 not reviewed · 0 in queue/);await page.reload();await recall.getByRole('heading',{name:'Active recall studio'}).waitFor();assert.match(await recall.getByRole('status').innerText(),/0 recalled · 0 need review · 261 not reviewed/);
 await page.goto(origin+'/jee-main/test-centre/');const testCentre=page.getByRole('region',{name:'Timed test centre',exact:true});await testCentre.getByRole('heading',{name:'Timed test centre',level:1}).waitFor();await testCentre.getByLabel('Test chapter').selectOption('jm26-mathematics-01');await testCentre.getByLabel('Maximum questions').selectOption('5');await testCentre.getByLabel('Difficulty distribution').selectOption('balanced');const chapterBlueprint=testCentre.getByRole('region',{name:'Assessment blueprint'});await chapterBlueprint.getByText(/mapped concepts represented/).waitFor();assert.match(await chapterBlueprint.innerText(),/foundation: 2.*application: 2.*challenge: 1/s);assert.ok(await testCentre.getByRole('button',{name:'Start timed test'}).isEnabled());await testCentre.getByLabel('Test format').selectOption('paper-1');const paper=testCentre.getByRole('region',{name:'Paper pattern blueprint'});await paper.getByRole('heading',{name:'Mapped chapter coverage'}).waitFor();assert.match(await paper.innerText(),/mathematics: \d+\/14 mapped chapters/);assert.match(await paper.innerText(),/physics: \d+\/20 mapped chapters/);assert.match(await paper.innerText(),/chemistry: \d+\/20 mapped chapters/);assert.match(await testCentre.innerText(),/75 questions · 180 minutes · maximum 300 marks/);assert.ok(await testCentre.getByRole('button',{name:'Start timed test'}).isEnabled());assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'Paper blueprint mobile overflow');await page.screenshot({path:'release-evidence/academy-public-visuals/paper-blueprint-mobile.png',fullPage:true,animations:'disabled'});

 // Check keyboard and reflow on the programme, directory and timed workspace.
 await page.goto(origin+routeFor('jee').path);await page.locator('input[aria-label="Amplitude"]:enabled').waitFor();
 await page.keyboard.press('Tab');await page.getByRole('link',{name:'Skip to content'}).focus();await page.keyboard.press('Enter');
 await page.waitForFunction(()=>document.activeElement?.id==='academy-main');
 for(const width of [320,390,768,1440]){await page.setViewportSize({width,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'Programme overflow at '+width);}
 await page.setViewportSize({width:390,height:844});await page.screenshot({path:'release-evidence/academy-public-visuals/jee-programme-mobile.png',fullPage:true,animations:'disabled'});
 const nav=page.getByRole('navigation',{name:'Academy website navigation'});await nav.getByRole('link',{name:'Study materials',exact:true}).click();
 const directory=page.getByRole('region',{name:'Study material directory'});await directory.getByRole('status').waitFor();assert.match(await directory.getByRole('status').innerText(),/54 matching chapters/);
 await directory.getByLabel('Study subject').selectOption('physics');await directory.getByLabel('Search chapters or concepts').fill('electrostatics');
 const card=directory.locator('.directory-card').filter({has:page.getByRole('heading',{name:'Electrostatics',exact:true})});await card.waitFor();await card.getByText(/Explore \d+ lessons/).click();assert.ok(await card.locator('details[open] button').first().isVisible());
 await page.screenshot({path:'release-evidence/academy-public-visuals/directory-mobile.png',fullPage:false,animations:'disabled'});
 await directory.getByRole('button',{name:'Reset filters'}).click();assert.match(await directory.getByRole('status').innerText(),/54 matching chapters/);
 await page.goto(origin+routeFor('subject-physics').path);await page.locator('[aria-label="Subject resource inventory"]').waitFor();assert.match(await page.locator('[aria-label="Subject resource inventory"]').innerText(),/234\s*Unique questions/);for(const width of [320,390,768,1440]){await page.setViewportSize({width,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'Subject overflow '+width);}await page.screenshot({path:'release-evidence/academy-public-visuals/physics-subject-desktop.png',fullPage:false,animations:'disabled'});await page.setViewportSize({width:390,height:844});await page.goto(origin+'/jee-main/physics/electrostatics/');await page.locator('[aria-label="Chapter resource inventory"]').waitFor();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'Chapter mobile overflow');await page.screenshot({path:'release-evidence/academy-public-visuals/chapter-inventory-mobile.png',fullPage:false,animations:'disabled'});
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'Directory mobile overflow');
 await nav.getByRole('link',{name:'Timed tests',exact:true}).click();const exam=page.getByRole('region',{name:'Timed test centre',exact:true});await exam.getByLabel('Test format').selectOption('paper-1');await exam.getByRole('button',{name:'Start timed test'}).click();
 await exam.getByRole('button',{name:/^Question 21,/}).click();await exam.getByLabel('Numerical answer').fill('2');await exam.getByRole('button',{name:'Save numerical answer'}).click();
 await exam.getByText('Saved answer: 2',{exact:true}).waitFor();await exam.getByRole('button',{name:'Mark for review',exact:true}).click();
 const reviewFlag=exam.getByRole('button',{name:'Remove review flag',exact:true});await reviewFlag.hover();
 const contrast=async()=>reviewFlag.evaluate(el=>{const css=getComputedStyle(el),lum=color=>{const v=color.match(/[\d.]+/g).slice(0,3).map(n=>Number(n)/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2];};const a=lum(css.color),b=lum(css.backgroundColor);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);});
 await page.waitForFunction(()=>{const e=document.querySelector('.test-actions button[aria-pressed="true"]');return e&&getComputedStyle(e).backgroundColor==='rgb(20, 43, 80)';});assert.ok(await contrast()>=4.5,'Marked-for-review hover contrast');
 await reviewFlag.focus();await page.mouse.move(1,1);await page.waitForFunction(()=>{const e=document.querySelector('.test-actions button[aria-pressed="true"]');return e&&getComputedStyle(e).backgroundColor==='rgb(23, 57, 89)';});assert.ok(await contrast()>=4.5,'Marked-for-review focus contrast');

 assert.equal(await exam.getByRole('button',{name:'Question 21, answered, marked for review'}).getAttribute('data-answered'),'true');await exam.getByLabel('Question navigation filter').selectOption('marked');assert.equal(await exam.locator('.test-numbers button:visible').count(),1);await exam.getByLabel('Question navigation filter').selectOption('unanswered');assert.equal(await exam.locator('.test-numbers button:visible').count(),74);await exam.getByLabel('Question navigation filter').selectOption('all');assert.equal(await exam.locator('.test-numbers button:visible').count(),75);
 await page.screenshot({path:'release-evidence/academy-public-visuals/exam-active-mobile.png',fullPage:false,animations:'disabled'});
 await nav.getByRole('link',{name:'JEE Main',exact:true}).click();const resume=page.getByRole('complementary',{name:'Active assessment'}).getByRole('link',{name:'Resume timed test',exact:true});await resume.click();
 await exam.getByText('Saved answer: 2',{exact:true}).waitFor();assert.match(await exam.innerText(),/Answered 1 \/ 75/);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'Active exam mobile overflow');
 await exam.getByRole('button',{name:'Review and submit',exact:true}).click();await exam.getByRole('button',{name:'Confirm submission',exact:true}).click();await exam.getByRole('region',{name:'Timed test result'}).waitFor();assert.equal(await page.getByRole('complementary',{name:'Active assessment'}).count(),0);

 // Measure representative cold route payloads in fresh isolated browser contexts.
 // This is local lab evidence, not field LCP, INP or CLS.
 for(const id of ['home','jee','resources','subject-physics','chapter-physics-11','revision','test-centre']){
  const cold=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'}),tab=await cold.newPage(),loaded=new Set(),outside=[],faults=[];
  try{
   await cold.route('**/*',req=>{if(new URL(req.request().url()).origin!==origin){outside.push(req.request().url());return req.abort();}return req.continue();});
   tab.on('pageerror',e=>faults.push(e.message));
   tab.on('response',res=>{const u=new URL(res.url());if(u.origin===origin&&/^\/assets\/[^/]+\.(js|css)$/.test(u.pathname))loaded.add(u.pathname.slice(1));});
   const path=routeFor(id).path,response=await tab.goto(origin+path);assert.equal(response.status(),200,path);await tab.waitForLoadState('networkidle');await tab.locator('main h1').waitFor();
   const assets=[...loaded].sort().map(p=>({path:p,...sizeMetrics(readFileSync(resolve('apps/academy-public/dist',p)))}));
   const jsGzipBytes=assets.filter(a=>a.path.endsWith('.js')).reduce((n,a)=>n+a.gzipBytes,0),cssGzipBytes=assets.filter(a=>a.path.endsWith('.css')).reduce((n,a)=>n+a.gzipBytes,0);
   assert.ok(jsGzipBytes>0&&cssGzipBytes>0,path+' asset evidence missing');
   if(id==='home'||id==='jee')assert.ok(jsGzipBytes<=150000,path+' initial JavaScript gzip budget exceeded');
   assert.deepEqual(outside,[]);assert.deepEqual(faults,[]);
   const timing=await tab.evaluate(()=>{const n=performance.getEntriesByType('navigation')[0];return {domContentLoadedMs:Math.round(n.domContentLoadedEventEnd),loadMs:Math.round(n.loadEventEnd)};});
   routePerformance.push({id,path,jsGzipBytes,cssGzipBytes,assetCount:assets.length,assets,timing});
   if(id==='home'){const asset=await fetch(origin+'/'+assets[0].path);assert.match(asset.headers.get('cache-control')||'',/max-age=31536000/);assert.match(asset.headers.get('cache-control')||'',/immutable/);assert.doesNotMatch(response.headers()['cache-control']||'',/immutable/);}
  }finally{await cold.close();}
 }
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 await context.close();
}finally{await browser.close();}
mkdirSync('release-evidence',{recursive:true});writeFileSync('release-evidence/academy-public-hosting.json',JSON.stringify({mode:'EMULATOR_ONLY',routes:rows,internalRouteChecks:'passed',browserJourney:'passed',homepageAssets,homepageInitialJsGzipBytes:homepageAssets.reduce((n,a)=>n+a.gzipBytes,0),routePerformance,fieldCoreWebVitalsVerified:false},null,2)+'\n');
console.log('Public route HTTP, indexing, student journey and isolation checks passed. Initial homepage JS gzip bytes: '+homepageAssets.reduce((n,a)=>n+a.gzipBytes,0));
