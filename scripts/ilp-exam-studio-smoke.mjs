// Actual preview application, isolated from the public Hosting artifact.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve,extname} from 'node:path';
import {pathToFileURL} from 'node:url';
import {build} from 'vite';
const dir=resolve('release-evidence/academy-unified-public');
const manifest=JSON.parse(await readFile(join(dir,'manifest.json'),'utf8'));
const head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
assert.equal(manifest.sourceHead,head);assert.equal(manifest.deployAuthorized,false);
const origin='http://127.0.0.1:5097',prefix='/__ilp_exam_studio__/';
const response=await fetch(origin+'/');assert.equal(response.status,200);
const policy=response.headers.get('content-security-policy');assert.ok(policy&&policy.includes("connect-src 'none'"));
const {chromium,webkit}=await import(pathToFileURL(resolve(process.env.EDX_TOOL_DIR,'node_modules/playwright/index.mjs')).href);
const out=await mkdtemp(join(tmpdir(),'ilp-exam-')),rows=[];
const save=()=>writeFile(join(dir,'ilp-exam-studio.json'),JSON.stringify({sourceHead:head,mode:'ISOLATED_PREVIEW_NOT_PUBLIC_ARTIFACT',rows,deployAuthorized:false,liveVerified:false},null,2)+'\n');
try{
 await build({configFile:false,root:resolve('apps/ilp-preview'),base:prefix,build:{outDir:out,emptyOutDir:true},logLevel:'warn'});
 for(const [engine,type] of [['chromium',chromium],['webkit',webkit]]){
  const browser=await type.launch({headless:true});
  try{for(const [width,height] of [[1440,900],[390,844]]){
   const context=await browser.newContext({viewport:{width,height},hasTouch:width===390,reducedMotion:width===390?'reduce':'no-preference',serviceWorkers:'block',bypassCSP:false});
   const row={engine,width,height,viewportChecks:[],status:'started',errors:[],violations:[],unexpected:[]};rows.push(row);await save();
   try{
    await context.exposeBinding('reportExamCsp',(_source,event)=>row.violations.push(event));
    await context.addInitScript(()=>document.addEventListener('securitypolicyviolation',e=>{void window.reportExamCsp(e.effectiveDirective);}));
    await context.route('**/*',async route=>{
     const url=new URL(route.request().url()),path=url.pathname.slice(prefix.length)||'index.html';
     if(url.origin!==origin||!url.pathname.startsWith(prefix)||!/^(?:index\.html|assets\/[A-Za-z0-9_.-]+)$/.test(path)){row.unexpected.push(url.pathname);return route.abort();}
     return route.fulfill({status:200,contentType:{'.html':'text/html','.js':'text/javascript','.css':'text/css'}[extname(path)],headers:{'Content-Security-Policy':policy},body:await readFile(join(out,path))});
    });
    const page=await context.newPage();page.on('pageerror',e=>row.errors.push(e.message));    const press=async name=>{const b=page.getByRole('button',{name,exact:true});await b.focus();await b.press('Enter');};
    await page.goto(origin+prefix+'?lab=exam');
    await page.getByRole('heading',{name:'Exam Concept Laboratories'}).waitFor();
    assert.match(await page.locator('meta[name="robots"]').getAttribute('content'),/noindex/);
    const browse=async()=>{if(!await page.getByRole('navigation',{name:'Programme focus'}).isVisible())await press('Browse labs');};
    const programme=async name=>{await browse();await press(name);await press('Practice');};
    const selectLab=async name=>{await browse();const card=page.getByRole('navigation',{name:'Concept laboratory'}).getByRole('button',{name});await card.click();assert.equal(await card.getAttribute('aria-pressed'),'true');assert.equal(await page.getByRole('region',{name:'Browse laboratories'}).isVisible(),true);await press('Open experiment');await page.locator('.exam-stage').waitFor();};
    const precision=async()=>{if(!await page.locator('.exam-controls').isVisible())await press('Show precision controls');};
    const fit=async()=>{
     const bounds=await page.evaluate(()=>{
      const r=el=>{const b=el.getBoundingClientRect();return {x:b.x,y:b.y,right:b.right,bottom:b.bottom,width:b.width,height:b.height};};
      const stage=document.querySelector('.exam-stage'),svg=stage.querySelector('svg'),metrics=stage.querySelector('.exam-metrics');
      return {viewport:{width:innerWidth,height:innerHeight},doc:{width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight},stage:r(stage),svg:r(svg),metrics:r(metrics),stageScroll:stage.scrollHeight-stage.clientHeight};
     });
     assert.ok(bounds.doc.width<=bounds.viewport.width+1,JSON.stringify(bounds));assert.ok(bounds.doc.height<=bounds.viewport.height+1,JSON.stringify(bounds));
     for(const item of [bounds.stage,bounds.svg,bounds.metrics])assert.ok(item.x>=-1&&item.y>=-1&&item.right<=bounds.viewport.width+1&&item.bottom<=bounds.viewport.height+1,JSON.stringify(bounds));
     assert.ok(bounds.svg.height>=120&&bounds.svg.width>=180,JSON.stringify(bounds));
     assert.ok(bounds.stageScroll<=2,JSON.stringify(bounds));
     return bounds;
    };
    // Test all lab layouts at representative portrait, landscape, tablet and laptop sizes.
    if(width===1440){
     for(const [w,h] of [[360,640],[390,844],[844,390],[768,1024],[1024,768],[1280,720],[1440,900],[1920,1080]]){
      await page.setViewportSize({width:w,height:h});
      for(const name of [/Quadratic roots/,/Projectile motion/,/Solution dilution/,/Forces and friction/,/Work and energy/,/Momentum and collisions/,/Series and parallel circuits/,/Vector addition/,/Unit circle and trigonometry/,/Straight lines/,/Circle geometry/,/Conic sections/,/Function transformations/,/Limits and continuity/,/Tangents and differentiation/,/Definite integration/,/Complex number plane/,/Uniform circular motion/,/Gravitation and circular orbits/,/Torque and rotational motion/,/Simple pendulum/,/Spring simple harmonic motion/,/Travelling waves/,/Thin lens and image formation/,/Coulomb force and electric field/,/Magnetic force and charge motion/,/Parallel plate capacitors/,/Atom and isotope builder/,/Electron configuration/,/Periodic properties/,/Ionic and covalent bonding/,/Molecular geometry and VSEPR/,/Chemical equilibrium/,/Acid-base titration/,/First-order reaction kinetics/,/Galvanic cell and Nernst equation/,/Heat exchange and calorimetry/]){
       await selectLab(name);const bounds=await fit();row.viewportChecks.push({width:w,height:h,lab:String(name),sceneHeight:bounds.svg.height});
      }
     }
     await page.setViewportSize({width,height});await selectLab(/Quadratic roots/);
    }else await fit();
    const fitView=async()=>{const sizes=await page.evaluate(()=>({w:document.documentElement.scrollWidth,h:document.documentElement.scrollHeight,vw:innerWidth,vh:innerHeight}));assert.ok(sizes.w<=sizes.vw+1&&sizes.h<=sizes.vh+1,JSON.stringify(sizes));};
    await press('Practice');await fitView();
    await page.getByRole('button',{name:'4',exact:true}).click();await press('Check prediction');
    await page.getByText(/Correct\. Equal roots require/).waitFor();
    // Exam selection changes real question content and resets selected answer.
    await programme('JEE Advanced');await page.getByText(/both distinct real roots must be positive/).waitFor();assert.equal(await page.locator('input[aria-label="Coefficient c"]').inputValue(),'5');
    await press('0 < c < 4');await press('Check prediction');await page.getByText(/Correct\. The sum is 4/).waitFor();
    await programme('TG EAPCET');await page.getByText(/discriminant of 2x²/).waitFor();assert.equal(await page.locator('input[aria-label="Coefficient c"]').inputValue(),'2');
    await programme('AP EAPCET');await page.getByText(/sum of the roots of x²/).waitFor();assert.equal(await page.locator('input[aria-label="Coefficient b"]').inputValue(),'-6');
    await programme('JEE Main');await browse();
    await press('Mathematics');assert.equal(await page.getByRole('navigation',{name:'Concept laboratory'}).getByRole('button').count(),11);
    await press('All subjects');await press('Browse labs');assert.equal(await page.getByRole('region',{name:'Browse laboratories'}).isVisible(),true);await press('Next laboratory');assert.equal(await page.getByRole('region',{name:'Browse laboratories'}).isVisible(),true);assert.equal(await page.getByRole('navigation',{name:'Concept laboratory'}).getByRole('button',{name:/Vector addition/}).getAttribute('aria-pressed'),'true');await press('Previous laboratory');await press('Open experiment');
    assert.equal(await page.locator('.exam-controls').isVisible(),false);
    await precision();assert.equal(await page.locator('.exam-controls').isVisible(),true);await fitView();await browse();await fitView();await press('Experiment');
    const dragHandle=async(label,dx,dy)=>{
     const handle=page.locator('[data-handle="'+label+'"]');await handle.scrollIntoViewIfNeeded();
     const start=await handle.locator('circle').first().evaluate(el=>{const p=new DOMPoint(Number(el.getAttribute('cx')),Number(el.getAttribute('cy'))).matrixTransform(el.ownerSVGElement.getScreenCTM());return {x:p.x,y:p.y};});
     const scale=await handle.evaluate(el=>el.ownerSVGElement.getScreenCTM().a);
     await page.mouse.move(start.x,start.y);await page.mouse.down();await page.mouse.move(start.x+dx*scale,start.y+dy*scale,{steps:8});await page.mouse.up();
    };
    await dragHandle('Drag vertex',35,0);
    await page.waitForFunction(()=>document.querySelector('input[aria-label="Coefficient b"]').value==='-6');
    await press('Reset graph');
    await dragHandle('Drag y-intercept',0,-15);
    await page.waitForFunction(()=>document.querySelector('input[aria-label="Coefficient c"]').value==='5');
    await precision();await press('Reset');await press('Experiment');
    await selectLab(/Projectile motion/);await dragHandle('Drag launch vector',-20,-20);assert.notEqual(await page.locator('input[aria-label="Launch angle"]').inputValue(),'30');await press('Launch here');
    await page.waitForFunction(()=>document.querySelector('input[aria-label="Flight progress"]').value==='100',null,{timeout:15000});
    await selectLab(/Solution dilution/);
    await dragHandle('Drag initial liquid level',0,-8.75);
    await page.waitForFunction(()=>document.querySelector('input[aria-label="Initial volume"]').value==='125');
    await press('Reset solution');
    await dragHandle('Drag final liquid level',0,-35);await page.waitForFunction(()=>document.querySelector('input[aria-label="Water added"]').value==='100');await press('Pour water +50');
    await page.getByText('0.4 mol/L',{exact:true}).waitFor();
    await press('Practice');await page.getByRole('button',{name:'0.40 M',exact:true}).click();await press('Check prediction');await page.getByText(/Correct\. C₂/).waitFor();
    await selectLab(/Forces and friction/);
    await dragHandle('Drag applied force',16,0);await page.waitForFunction(()=>document.querySelector('input[aria-label="Applied force"]').value==='24');await press('Push here');
    await page.waitForFunction(()=>document.querySelector('input[aria-label="Experiment progress"]').value==='100');
    await page.locator('.exam-metrics').getByText('6 m',{exact:true}).waitFor();
    await selectLab(/Work and energy/);
    await dragHandle('Drag ramp height',0,-40);await page.waitForFunction(()=>document.querySelector('input[aria-label="Starting height"]').value==='4');
    await dragHandle('Drag ramp height',0,40);await page.waitForFunction(()=>document.querySelector('input[aria-label="Starting height"]').value==='3');await press('Release here');
    await page.waitForFunction(()=>document.querySelector('input[aria-label="Experiment progress"]').value==='100');
    await page.waitForFunction(()=>Array.from(document.querySelectorAll('.exam-metrics strong')).filter(el=>el.textContent==='60 J').length===2);
    await selectLab(/Momentum and collisions/);
    await dragHandle('Drag cart 1 velocity',9,0);await page.waitForFunction(()=>document.querySelector('input[aria-label="Initial velocity 1"]').value==='5');
    await dragHandle('Drag cart 2 velocity',-9,0);await page.waitForFunction(()=>document.querySelector('input[aria-label="Initial velocity 2"]').value==='-1');
    await dragHandle('Drag cart 1 velocity',-9,0);await dragHandle('Drag cart 2 velocity',9,0);
    await page.waitForFunction(()=>document.querySelector('input[aria-label="Initial velocity 1"]').value==='4'&&document.querySelector('input[aria-label="Initial velocity 2"]').value==='0');await press('Collide here');
    await page.waitForFunction(()=>document.querySelector('input[aria-label="Experiment progress"]').value==='100');
    await precision();await page.getByText('v₁ = 0 m/s · v₂ = 4 m/s',{exact:true}).waitFor();await press('Experiment');
    await selectLab(/Series and parallel circuits/);
    await dragHandle('Drag resistor R2 value',20,0);await page.waitForFunction(()=>document.querySelector('input[aria-label="Resistance R₂"]').value==='8');await press('Reset circuit');await press('Rewire here');
    await page.locator('.exam-metrics').getByText('4 A',{exact:true}).waitFor();
    await press('Toggle circuit switch on diagram');await page.locator('.exam-metrics').getByText('0 A',{exact:true}).first().waitFor();
    await press('Toggle circuit switch on diagram');await press('Rewire here');await page.locator('.exam-metrics').getByText('12 Ω',{exact:true}).waitFor();
    await selectLab(/Vector addition/);await dragHandle('Drag vector A',-32,0);await page.waitForFunction(()=>document.querySelector('input[aria-label="A x"]').value==='2');await dragHandle('Drag vector B',32,0);await page.waitForFunction(()=>document.querySelector('input[aria-label="B x"]').value==='1');await press('Reset geometry');
    await selectLab(/Unit circle and trigonometry/);await dragHandle('Drag unit circle point',-50,-35);assert.notEqual(await page.locator('input[aria-label="Angle"]').inputValue(),'30');await press('Reset geometry');
    await selectLab(/Straight lines/);await dragHandle('Drag left point',0,-32);await page.waitForFunction(()=>document.querySelector('input[aria-label="Left ordinate"]').value==='-1');await dragHandle('Drag right point',0,-32);await page.waitForFunction(()=>document.querySelector('input[aria-label="Right ordinate"]').value==='3');
    await selectLab(/Circle geometry/);await dragHandle('Drag circle centre',32,0);await page.waitForFunction(()=>document.querySelector('input[aria-label="Centre x"]').value==='2');await dragHandle('Drag circle radius',32,0);await page.waitForFunction(()=>document.querySelector('input[aria-label="Radius"]').value==='3');
    await selectLab(/Conic sections/);await dragHandle('Drag conic a',-32,0);await page.waitForFunction(()=>document.querySelector('input[aria-label="Conic a"]').value==='3');await dragHandle('Drag conic b',0,32);await page.waitForFunction(()=>document.querySelector('input[aria-label="Conic b"]').value==='2');await press('Show hyperbola');await page.locator('.exam-metrics').getByText('hyperbola',{exact:true}).waitFor();await press('Show parabola');await dragHandle('Drag parabola focus',-32,0);await page.waitForFunction(()=>document.querySelector('input[aria-label="Conic a"]').value==='2');await press('Reset geometry');
    await selectLab(/Function transformations/);await dragHandle('Drag function vertex',32,0);await page.waitForFunction(()=>document.querySelector('input[aria-label="Horizontal shift"]').value==='2');await dragHandle('Drag function arm',0,-32);await page.waitForFunction(()=>document.querySelector('input[aria-label="Function stretch"]').value==='2');await press('Reset geometry');
    await selectLab(/Limits and continuity/);await dragHandle('Drag left limit probe',16,0);await page.waitForFunction(()=>document.querySelector('input[aria-label="Left distance"]').value==='0.5');await dragHandle('Drag right limit probe',16,0);await page.waitForFunction(()=>document.querySelector('input[aria-label="Right distance"]').value==='1.5');await press('Jump');await page.locator('.exam-metrics').getByText('Does not exist',{exact:true}).waitFor();await press('Removable hole');
    await selectLab(/Tangents and differentiation/);await dragHandle('Drag tangent point',-16,0);await page.waitForFunction(()=>document.querySelector('input[aria-label="Tangent x"]').value==='0.5');await dragHandle('Drag secant point',-16,0);await page.waitForFunction(()=>document.querySelector('input[aria-label="Secant separation"]').value==='0.5');
    await selectLab(/Definite integration/);await dragHandle('Drag lower integral bound',-32,0);await page.waitForFunction(()=>document.querySelector('input[aria-label="Lower bound"]').value==='-1');await dragHandle('Drag upper integral bound',-16,0);await page.waitForFunction(()=>document.querySelector('input[aria-label="Upper bound"]').value==='1.5');await press('More rectangles');await page.waitForFunction(()=>document.querySelector('input[aria-label="Rectangles"]').value==='5');await press('y = x');await press('Reset geometry');
    await selectLab(/Complex number plane/);await dragHandle('Drag complex number',-32,32);await page.waitForFunction(()=>document.querySelector('input[aria-label="Real part"]').value==='2'&&document.querySelector('input[aria-label="Imaginary part"]').value==='1');await press('Conjugate');await page.locator('.exam-metrics').getByText('2 − 1i',{exact:true}).waitFor();await press('Multiply by i');await page.locator('.exam-metrics').getByText('-1 + 2i',{exact:true}).waitFor();await press('Reset geometry');
    await selectLab(/Uniform circular motion/);await dragHandle('Drag circular radius',26,0);await page.waitForFunction(()=>document.querySelector('input[aria-label="Circular radius"]').value==='3');await dragHandle('Drag circular speed',30,0);await page.waitForFunction(()=>document.querySelector('input[aria-label="Circular speed"]').value==='5');await press('Quarter');await page.waitForFunction(()=>document.querySelector('input[aria-label="Motion progress"]').value==='25');
    await selectLab(/Gravitation and circular orbits/);await dragHandle('Drag orbital radius',18,0);await page.waitForFunction(()=>document.querySelector('input[aria-label="Orbital radius"]').value==='5');await dragHandle('Drag gravitational parameter',50,0);await page.waitForFunction(()=>document.querySelector('input[aria-label="Gravitational parameter"]').value==='200');await press('Half');await page.waitForFunction(()=>document.querySelector('input[aria-label="Motion progress"]').value==='50');
    await selectLab(/Torque and rotational motion/);await dragHandle('Drag torque arm',45,0);await page.waitForFunction(()=>document.querySelector('input[aria-label="Lever arm"]').value==='1.5');await dragHandle('Drag torque force',0,-18);await page.waitForFunction(()=>document.querySelector('input[aria-label="Torque force"]').value==='8');await press('Run motion');await page.waitForFunction(()=>document.querySelector('input[aria-label="Motion progress"]').value==='100');
    await selectLab(/Simple pendulum/);await dragHandle('Drag pendulum length',0,45);await page.waitForFunction(()=>document.querySelector('input[aria-label="Pendulum length"]').value==='2');await dragHandle('Drag pendulum gravity',-30,0);await page.waitForFunction(()=>document.querySelector('input[aria-label="Pendulum gravity"]').value==='9');await press('Quarter');await page.waitForFunction(()=>document.querySelector('input[aria-label="Motion progress"]').value==='25');
    await selectLab(/Spring simple harmonic motion/);await dragHandle('Drag spring amplitude',55,0);await page.waitForFunction(()=>document.querySelector('input[aria-label="Spring amplitude"]').value==='3');await dragHandle('Drag spring stiffness',50,0);await page.waitForFunction(()=>document.querySelector('input[aria-label="Spring stiffness"]').value==='30');await press('Run motion');await page.waitForFunction(()=>document.querySelector('input[aria-label="Motion progress"]').value==='100');await press('Reset experiment');await page.waitForFunction(()=>document.querySelector('input[aria-label="Motion progress"]').value==='0');
    await selectLab(/Travelling waves/);await dragHandle('Drag wave amplitude',0,-24);await page.waitForFunction(()=>document.querySelector('input[aria-label="Wave amplitude"]').value==='3');await dragHandle('Drag wavelength',62.5,0);await page.waitForFunction(()=>document.querySelector('input[aria-label="Wavelength"]').value==='1.5');await dragHandle('Drag wave frequency',60,0);await page.waitForFunction(()=>document.querySelector('input[aria-label="Wave frequency"]').value==='3');await press('Quarter');await page.waitForFunction(()=>document.querySelector('input[aria-label="Motion progress"]').value==='25');await press('Run motion');await page.waitForFunction(()=>document.querySelector('input[aria-label="Motion progress"]').value==='100');
    await selectLab(/Thin lens and image formation/);await dragHandle('Drag lens object',69,0);await page.locator('.exam-metrics').getByText('At infinity',{exact:true}).first().waitFor();await dragHandle('Drag lens focus',23,0);await page.locator('.exam-metrics').getByText('Virtual',{exact:true}).waitFor();await press('Reset experiment');await page.locator('.exam-metrics').getByText('Real',{exact:true}).waitFor();
    await selectLab(/Coulomb force and electric field/);await dragHandle('Drag charge separation',65,0);await page.waitForFunction(()=>document.querySelector('input[aria-label="Charge separation"]').value==='0.5');await dragHandle('Drag charge one',-30,0);await page.waitForFunction(()=>document.querySelector('input[aria-label="Charge 1"]').value==='1');await dragHandle('Drag charge two',90,0);await page.locator('.exam-metrics').getByText('Repel',{exact:true}).waitFor();
    await selectLab(/Magnetic force and charge motion/);await dragHandle('Drag magnetic speed',-50,0);await page.waitForFunction(()=>document.querySelector('input[aria-label="Magnetic speed"]').value==='2');await dragHandle('Drag magnetic field',50,0);await page.waitForFunction(()=>document.querySelector('input[aria-label="Magnetic field"]').value==='3');await press('Reverse charge');await page.locator('.exam-metrics').getByText('Counterclockwise',{exact:true}).waitFor();await press('Half');await page.waitForFunction(()=>document.querySelector('input[aria-label="Motion progress"]').value==='50');
    await selectLab(/Parallel plate capacitors/);await dragHandle('Drag plate spacing',65,0);await page.waitForFunction(()=>document.querySelector('input[aria-label="Plate spacing"]').value==='3');await dragHandle('Drag capacitor setting',35,0);await page.waitForFunction(()=>document.querySelector('input[aria-label="Battery voltage"]').value==='14');await press('Fixed charge');await dragHandle('Drag capacitor setting',35,0);await page.waitForFunction(()=>document.querySelector('input[aria-label="Isolated charge"]').value==='125');await press('Reset experiment');await page.waitForFunction(()=>document.querySelector('input[aria-label="Battery voltage"]').value==='12');
    await selectLab(/Atom and isotope builder/);await dragHandle('Drag protons',160/17,0);await page.waitForFunction(()=>document.querySelector('input[aria-label="Protons"]').value==='12');await dragHandle('Drag neutrons',160/24,0);await page.waitForFunction(()=>document.querySelector('input[aria-label="Neutrons"]').value==='13');await dragHandle('Drag electrons',160/18,0);await page.waitForFunction(()=>document.querySelector('input[aria-label="Electrons"]').value==='11');await press('Make neutral');await page.waitForFunction(()=>document.querySelector('input[aria-label="Electrons"]').value==='12');
    await selectLab(/Electron configuration/);await press('Fill orbital 3');await page.locator('.exam-stage').getByText(/Try a lower-energy/).waitFor();await dragHandle('Drag orbital electron',-120,-84);await page.locator('.exam-metrics').getByText('0/7',{exact:true}).waitFor();await dragHandle('Drag orbital electron',-240,-84);await page.locator('.exam-metrics').getByText('1/7',{exact:true}).waitFor();for(let i=0;i<6;i++)await press('Place next electron');await page.locator('.exam-metrics').getByText('7/7',{exact:true}).waitFor();await press('Clear orbitals');await page.locator('.exam-metrics').getByText('0/7',{exact:true}).waitFor();
    await selectLab(/Periodic properties/);await dragHandle('Drag periodic element A',62,0);await page.waitForFunction(()=>document.querySelector('input[aria-label="Element A"]').value==='13');await dragHandle('Drag periodic element B',62,0);await page.waitForFunction(()=>document.querySelector('input[aria-label="Element B"]').value==='14');
    await selectLab(/Ionic and covalent bonding/);await dragHandle('Drag bonding token',310,0);await page.locator('.exam-metrics').getByText('1/1',{exact:true}).waitFor();await press('Choose bond O₂');await press('Share electron pair');await press('Share electron pair');await page.locator('.exam-metrics').getByText('2/2',{exact:true}).waitFor();
    await selectLab(/Molecular geometry and VSEPR/);await dragHandle('Drag molecular rotation',20,0);await page.waitForFunction(()=>document.querySelector('input[aria-label="Molecular yaw"]').value==='80');await press('Choose molecule H₂O');await page.locator('.exam-metrics').getByText('Bent',{exact:true}).waitFor();
    await selectLab(/Chemical equilibrium/);await dragHandle('Drag initial A',0,15);await page.waitForFunction(()=>document.querySelector('input[aria-label="Initial A"]').value==='3');await dragHandle('Drag equilibrium k',50,0);await page.waitForFunction(()=>document.querySelector('input[aria-label="Equilibrium K"]').value==='3');await press('Equilibrate');await page.locator('.exam-stage').getByText('Equilibrium reached',{exact:true}).waitFor();
    await selectLab(/Acid-base titration/);await dragHandle('Drag base volume',0,10);await page.waitForFunction(()=>document.querySelector('input[aria-label="Base volume"]').value==='40');await press('Add 10 mL base');await page.locator('.exam-metrics').getByText('7',{exact:true}).waitFor();await press('Add 10 mL base');await page.locator('.exam-stage').getByText('Basic',{exact:true}).waitFor();
    await selectLab(/First-order reaction kinetics/);await dragHandle('Drag reaction time',38,0);await page.waitForFunction(()=>document.querySelector('input[aria-label="Reaction time"]').value==='40');await dragHandle('Drag temperature k',37.5,0);await page.waitForFunction(()=>document.querySelector('input[aria-label="Temperature K"]').value==='310');
    await selectLab(/Galvanic cell and Nernst equation/);await dragHandle('Drag zn ions',150/9,0);await page.waitForFunction(()=>document.querySelector('input[aria-label="Zn ions"]').value==='0.6');await dragHandle('Drag cu ions',150/9,0);await page.waitForFunction(()=>document.querySelector('input[aria-label="Cu ions"]').value==='0.6');await page.locator('.exam-metrics').getByText('1.1 V',{exact:true}).waitFor();
    await selectLab(/Heat exchange and calorimetry/);await dragHandle('Drag cold mass',0,-33.75);await page.waitForFunction(()=>document.querySelector('input[aria-label="Cold mass"]').value==='150');await dragHandle('Drag hot mass',0,-33.75);await page.waitForFunction(()=>document.querySelector('input[aria-label="Hot mass"]').value==='150');await press('Mix water');await page.locator('.exam-metrics').getByText('40 °C',{exact:true}).waitFor();await page.locator('.exam-stage').getByText('Heat balance complete',{exact:true}).waitFor();
    // Every programme/lab pair has a visible question, independent answer state,
    // wrong-answer feedback, correct-answer feedback and a return path.
    if(width===1440){
     const cases=[['JEE Main',[1,1,1,1,1,1,2,1,0,1,1,1,1,2,1,1,1,1,0,2,0,1,1,0,2,1,0,1,2,0,0,1,1,1,2,0,1]],['JEE Advanced',[1,2,0,0,1,0,1,0,1,1,1,1,2,1,1,0,1,2,1,0,1,2,1,0,2,0,1,1,2,0,1,0,2,1,0,1,0]],['TG EAPCET',[0,1,1,1,2,2,2,1,2,1,1,1,1,0,1,2,1,0,1,2,0,1,0,1,2,0,1,2,1,1,0,1,2,0,1,0,1]],['AP EAPCET',[2,1,0,1,1,1,2,1,1,0,1,2,1,2,0,1,1,1,0,1,2,0,2,0,1,2,0,1,0,2,1,2,1,2,1,2,0]]];
     const names=[/Quadratic roots/,/Projectile motion/,/Solution dilution/,/Forces and friction/,/Work and energy/,/Momentum and collisions/,/Series and parallel circuits/,/Vector addition/,/Unit circle and trigonometry/,/Straight lines/,/Circle geometry/,/Conic sections/,/Function transformations/,/Limits and continuity/,/Tangents and differentiation/,/Definite integration/,/Complex number plane/,/Uniform circular motion/,/Gravitation and circular orbits/,/Torque and rotational motion/,/Simple pendulum/,/Spring simple harmonic motion/,/Travelling waves/,/Thin lens and image formation/,/Coulomb force and electric field/,/Magnetic force and charge motion/,/Parallel plate capacitors/,/Atom and isotope builder/,/Electron configuration/,/Periodic properties/,/Ionic and covalent bonding/,/Molecular geometry and VSEPR/,/Chemical equilibrium/,/Acid-base titration/,/First-order reaction kinetics/,/Galvanic cell and Nernst equation/,/Heat exchange and calorimetry/];
     row.practiceChecks=[];
     for(const [p,answers] of cases){
      await browse();await press(p);
      for(let i=0;i<names.length;i++){
       await selectLab(names[i]);await press('Practice');await fitView();
       const panel=page.getByRole('region',{name:'Concept practice'});await panel.waitFor();
       const options=panel.locator('.exam-options button');assert.equal(await options.count(),3);
       assert.equal(await panel.getByRole('button',{name:'Check prediction'}).isDisabled(),true);
       await panel.getByRole('button',{name:'Show hint'}).click();await panel.locator('.exam-practice-hint').waitFor();
       await options.nth((answers[i]+1)%3).click();await press('Check prediction');await panel.getByText(/^Not quite\./).waitFor();
       await options.nth(answers[i]).click();await press('Check prediction');await panel.getByText(/^Correct\./).waitFor();
       await press('Return to experiment');await page.locator('.exam-stage').waitFor();await press('Practice');await panel.getByText(/^Correct\./).waitFor();
       row.practiceChecks.push({programme:p,lab:String(names[i])});
      }
     }
    }
    // NEET pathway is isolated from the four existing exam catalogues.
    await browse();await press('NEET UG');const subjectNav=page.getByRole('navigation',{name:'Subject filter'});assert.equal(await subjectNav.getByRole('button',{name:'Mathematics',exact:true}).count(),0);assert.equal(await subjectNav.getByRole('button',{name:'Biology',exact:true}).count(),1);
    const library=page.getByRole('navigation',{name:'Concept laboratory'});assert.equal(await library.getByRole('button').count(),41);
    await selectLab(/Plant and animal cell structure/);await press('Animal cell');assert.equal(await page.getByRole('button',{name:'Inspect chloroplast',exact:true}).count(),0);await press('Plant cell');await press('Inspect chloroplast');await page.locator('.exam-metrics').getByText('Chloroplast',{exact:true}).waitFor();await fit();
    await selectLab(/Membrane transport and diffusion/);await press('Advance diffusion');await page.locator('.exam-metrics').getByText('Left to right',{exact:true}).waitFor();await press('Block membrane');await page.locator('.exam-metrics').getByText('Blocked',{exact:true}).waitFor();await fit();
    await selectLab(/Mitosis and cell cycle/);await dragHandle('Drag mitosis stage',225,0);await page.locator('.exam-metrics').getByText('Metaphase',{exact:true}).waitFor();await press('Next stage');await page.locator('.exam-metrics').getByText('Anaphase',{exact:true}).waitFor();await fit();
    await selectLab(/Meiosis and chromosome number/);await dragHandle('Drag meiosis stage',450,0);await page.locator('.exam-metrics').getByText('After meiosis II',{exact:true}).waitFor();await fit();
    await selectLab(/Mendelian monohybrid inheritance/);await dragHandle('Drag parent A genotype',-80,0);await page.locator('.exam-metrics').getByText('AA × Aa',{exact:true}).waitFor();await fit();
    await selectLab(/Heart and double circulation/);await press('Next step');await page.locator('.exam-metrics').getByText('Right ventricle',{exact:true}).waitFor();await dragHandle('Drag circulation stage',200,0);await page.locator('.exam-metrics').getByText('Left atrium',{exact:true}).waitFor();await fit();
    await selectLab(/Breathing mechanics and pressure/);await press('Expand chest');await page.locator('.exam-metrics').getByText('Expanded',{exact:true}).waitFor();await press('Relax chest');await dragHandle('Drag diaphragm',0,36);await page.locator('.exam-metrics').getByText('40%',{exact:true}).waitFor();await fit();
    await selectLab(/Digestive tract and nutrient processing/);await dragHandle('Drag digestion stage',375,0);await page.locator('.exam-metrics').getByText('Small intestine',{exact:true}).waitFor();await press('Change nutrient');await page.locator('.exam-metrics').getByText('Protein',{exact:true}).waitFor();await fit();
    await selectLab(/Nephron filtration and reabsorption/);await dragHandle('Drag filtered units',37.5,0);await page.locator('.exam-metrics').getByText('100 units',{exact:true}).first().waitFor();await dragHandle('Drag reabsorption %',-37.5,0);await page.locator('.exam-metrics').getByText('50 units',{exact:true}).first().waitFor();await fit();
    await selectLab(/Neural impulse and membrane potential/);await press('Next step');await page.locator('.exam-metrics').getByText('Depolarization',{exact:true}).waitFor();await dragHandle('Drag neural phase',250,0);await page.locator('.exam-metrics').getByText('Hyperpolarization',{exact:true}).waitFor();await fit();
    await selectLab(/Photosynthesis and limiting factors/);await dragHandle('Drag co2 index',75,0);await page.locator('.exam-metrics').getByText('Light',{exact:true}).waitFor();await press('Reset experiment');await page.locator('.exam-metrics').getByText('Carbon dioxide',{exact:true}).waitFor();await fit();
    await selectLab(/Stomata and transpiration/);await dragHandle('Drag stomatal opening',9,0);await page.locator('.exam-metrics').getByText('100%',{exact:true}).waitFor();await press('Close pore');await page.locator('.exam-metrics').getByText('0%',{exact:true}).waitFor();await fit();
    await selectLab(/Xylem and phloem transport/);await press('Next step');await page.locator('.exam-metrics').getByText('Stem xylem',{exact:true}).waitFor();await press('Phloem');await page.locator('.exam-metrics').getByText('Source leaf',{exact:true}).waitFor();await press('Inspect Sink root');await page.locator('.exam-metrics').getByText('Sink root',{exact:true}).waitFor();await fit();
    await selectLab(/Population growth and carrying capacity/);await dragHandle('Drag population time',85,0);await page.waitForFunction(()=>document.querySelector('input[aria-label="Population time"]').value==='10');await dragHandle('Drag carrying capacity',37.5,0);await page.locator('.exam-metrics').getByText('400',{exact:true}).waitFor();await fit();
    await selectLab(/Natural selection and trait frequency/);await press('Next generation');await page.locator('.exam-metrics').getByText('50%',{exact:true}).first().waitFor();await dragHandle('Drag generation',70,0);await page.waitForFunction(()=>document.querySelector('input[aria-label="Generation"]').value==='3');await press('Reset experiment');await page.locator('.exam-metrics').getByText('40%',{exact:true}).waitFor();await fit();
    if(width===1440){
     const bioNames=[/Plant and animal cell structure/,/Membrane transport and diffusion/,/Mitosis and cell cycle/,/Meiosis and chromosome number/,/Mendelian monohybrid inheritance/,/Heart and double circulation/,/Breathing mechanics and pressure/,/Digestive tract and nutrient processing/,/Nephron filtration and reabsorption/,/Neural impulse and membrane potential/,/Photosynthesis and limiting factors/,/Stomata and transpiration/,/Xylem and phloem transport/,/Population growth and carrying capacity/,/Natural selection and trait frequency/];
     for(const [w,h] of [[360,640],[390,844],[844,390],[768,1024],[1024,768],[1280,720],[1440,900],[1920,1080]]){await page.setViewportSize({width:w,height:h});for(const name of bioNames){await selectLab(name);const bounds=await fit();row.viewportChecks.push({width:w,height:h,lab:String(name),sceneHeight:bounds.svg.height});}}
     await page.setViewportSize({width,height});
     const neetNames=[/Projectile motion/,/Solution dilution/,/Forces and friction/,/Work and energy/,/Momentum and collisions/,/Series and parallel circuits/,/Uniform circular motion/,/Gravitation and circular orbits/,/Torque and rotational motion/,/Simple pendulum/,/Spring simple harmonic motion/,/Travelling waves/,/Thin lens and image formation/,/Coulomb force and electric field/,/Magnetic force and charge motion/,/Parallel plate capacitors/,/Atom and isotope builder/,/Electron configuration/,/Periodic properties/,/Ionic and covalent bonding/,/Molecular geometry and VSEPR/,/Chemical equilibrium/,/Acid-base titration/,/First-order reaction kinetics/,/Galvanic cell and Nernst equation/,/Heat exchange and calorimetry/,...bioNames];
     const neetAnswers=[1,0,1,1,1,2,1,0,2,0,1,1,0,0,2,1,1,1,2,0,1,2,0,1,1,0,0,1,1,1,0,0,1,2,0,1,1,0,2,1,0];
     for(let i=0;i<neetNames.length;i++){await selectLab(neetNames[i]);await press('Practice');await fitView();const panel=page.getByRole('region',{name:'Concept practice'});await panel.getByText(/NEET UG · PREDICT/).waitFor();const opts=panel.locator('.exam-options button');assert.equal(await opts.count(),3);await press('Show hint');await panel.locator('.exam-practice-hint').waitFor();await opts.nth((neetAnswers[i]+1)%3).click();await press('Check prediction');await panel.getByText(/^Not quite\./).waitFor();await opts.nth(neetAnswers[i]).click();await press('Check prediction');await panel.getByText(/^Correct\./).waitFor();row.practiceChecks.push({programme:'NEET UG',lab:String(neetNames[i])});}
    }
    await browse();await press('JEE Main');assert.equal(await subjectNav.getByRole('button',{name:'Biology',exact:true}).count(),0);assert.equal(await library.getByRole('button').count(),37);
    // Guided practice and distinct grading modes, on desktop and touch profiles.
    await selectLab(/Quadratic roots/);await press('Practice');const practicePanel=page.getByRole('region',{name:'Concept practice'});
    await practicePanel.getByText(/Question 1 of 3/).waitFor();await practicePanel.getByText('Guided investigation',{exact:true}).click();await practicePanel.getByText(/Record Δ/).waitFor();await practicePanel.getByText('Guided investigation',{exact:true}).click();
    await press('Next question');await practicePanel.getByText(/Question 2 of 3/).waitFor();await practicePanel.getByRole('button',{name:'−1 and −3',exact:true}).click();await press('Check prediction');await practicePanel.getByText(/^Not quite\./).waitFor();await practicePanel.getByRole('button',{name:'1 and 3',exact:true}).click();await press('Check prediction');await practicePanel.getByText(/^Correct\./).waitFor();await practicePanel.getByText(/Attempted 1\/3 · First-attempt correct 0 · Latest correct 1/).waitFor();
    await press('Next question');await practicePanel.getByRole('textbox',{name:'Numerical answer'}).fill('0x3');await press('Check prediction');await practicePanel.getByText(/^Not quite\./).waitFor();await practicePanel.getByRole('textbox',{name:'Numerical answer'}).fill('3');await press('Check prediction');await practicePanel.getByText(/^Correct\./).waitFor();await press('Return to experiment');await press('Practice');await practicePanel.getByText(/Question 3 of 3/).waitFor();
    await browse();await press('JEE Advanced');await press('Practice');await press('Next question');await press('Next question');await practicePanel.getByText(/Select all correct answers/).waitFor();const multi=practicePanel.locator('.exam-options button');await multi.nth(0).click();await press('Check prediction');await practicePanel.getByText(/^Not quite\./).waitFor();await multi.nth(1).click();await multi.nth(3).click();await press('Check prediction');await practicePanel.getByText(/^Correct\./).waitFor();await press('Restart practice');await practicePanel.getByText(/Question 1 of 3/).waitFor();await fitView();
    // 07B: visit every new guided module in the browser; test extension grading in three formats.
    await browse();await press('JEE Main');await press('Mathematics');
    const newMath=[[/Vector addition/,1,'13'],[/Unit circle and trigonometry/,0,'1'],[/Straight lines/,1,'-2'],[/Circle geometry/,2,'9'],[/Conic sections/,0,'12'],[/Function transformations/,0,'-5'],[/Limits and continuity/,1,'3'],[/Tangents and differentiation/,0,'1.25'],[/Definite integration/,2,'2'],[/Complex number plane/,1,'13']];
    for(const [name,applyAnswer,numericAnswer] of newMath){await selectLab(name);await press('Practice');await practicePanel.getByText(/Question 1 of 3/).waitFor();await practicePanel.getByText('Guided investigation',{exact:true}).click();await practicePanel.getByText('Investigate',{exact:true}).waitFor();await practicePanel.getByText('Guided investigation',{exact:true}).click();await press('Next question');await practicePanel.locator('.exam-options button').nth(applyAnswer).click();await press('Check prediction');await practicePanel.getByText(/^Correct\./).waitFor();await press('Next question');await practicePanel.getByRole('textbox',{name:'Numerical answer'}).fill(numericAnswer);await press('Check prediction');await practicePanel.getByText(/^Correct\./).waitFor();await fitView();}
    await browse();await press('JEE Advanced');await selectLab(/Vector addition/);await press('Practice');await press('Next question');await press('Next question');await practicePanel.getByText(/Select all correct answers/).waitFor();for(const i of [0,1,2])await practicePanel.locator('.exam-options button').nth(i).click();await press('Check prediction');await practicePanel.getByText(/^Correct\./).waitFor();
    await browse();await press('TG EAPCET');await selectLab(/Vector addition/);await press('Practice');await press('Next question');await press('Next question');await practicePanel.getByText(/Single correct answer/).waitFor();await practicePanel.locator('.exam-options button').nth(1).click();await press('Check prediction');await practicePanel.getByText(/^Correct\./).waitFor();
    await browse();await press('NEET UG');await press('Biology');const digestionCard=library.getByRole('button',{name:/Digestive tract and nutrient processing/});await digestionCard.click();await page.getByRole('region',{name:'Browse laboratories'}).getByText('Supplementary learning',{exact:true}).waitFor();await fitView();
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Preview overflow');
    await page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));
    assert.deepEqual(row.errors,[]);assert.deepEqual(row.violations,[]);assert.deepEqual(row.unexpected,[]);row.status='passed';
   }catch(error){row.status='failed';row.error=String(error);throw error;}finally{await save();await context.close();}
  }}finally{await browser.close();}
 }
 console.log('ILP Exam Studio: '+rows.length+' engine/viewport learning journeys passed; no public publication.');
}finally{await rm(out,{recursive:true,force:true});}
