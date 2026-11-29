// Verify public production HTML, not the internal prototype. No external requests.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync,statSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {pages,heldLocations} from './admissions-public-content.mjs';
const root=fileURLToPath(new URL('../release-evidence/admissions-public/site/',import.meta.url));
const evidence=fileURLToPath(new URL('../release-evidence/admissions-public/design/',import.meta.url));
mkdirSync(evidence,{recursive:true});
const server=createServer((req,res)=>{try{const path=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);let f=resolve(root,'.'+path);assert.ok(f===resolve(root)||f.startsWith(resolve(root)+sep));if(statSync(f).isDirectory())f=resolve(f,'index.html');const data=readFileSync(f);res.writeHead(200,{'content-type':extname(f)==='.css'?'text/css; charset=utf-8':['.jpg','.jpeg'].includes(extname(f))?'image/jpeg':extname(f)==='.ttf'?'font/ttf':'text/html; charset=utf-8'});res.end(data);}catch{res.writeHead(404);res.end('Not found');}});
await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok);});
const origin='http://127.0.0.1:'+server.address().port,checks=[];
let browser;
try{
 browser=await chromium.launch({headless:true});
 for(const width of [360,768,1440]){
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',serviceWorkers:'block'});
  const external=[],errors=[];
  await context.route('**/*',route=>{if(new URL(route.request().url()).origin!==origin){external.push(route.request().url());return route.abort();}return route.continue();});
  const tab=await context.newPage();tab.on('pageerror',e=>errors.push(String(e)));tab.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  for(const page of pages){
   const response=await tab.goto(origin+page.path,{waitUntil:'load'});assert.equal(response.status(),200,page.path);
   assert.equal(await tab.locator('h1').count(),1);
   if(width>1150){assert.ok(await tab.getByRole('navigation',{name:'Main navigation'}).isVisible());}
   else{const menu=tab.locator('.mobile-nav summary');assert.ok(await menu.isVisible());await menu.focus();await tab.keyboard.press('Enter');assert.ok(await tab.getByRole('navigation',{name:'Mobile navigation'}).isVisible());await tab.keyboard.press('Enter');assert.equal(await tab.locator('.mobile-nav').evaluate(el=>el.open),false);}
   await tab.evaluate(()=>document.fonts.ready);
   assert.ok(await tab.evaluate(()=>document.fonts.check('700 24px "Space Grotesk"')&&document.fonts.check('400 16px Manrope')));
   const sectionNav=tab.getByRole('navigation',{name:'On this page'});assert.ok(await sectionNav.isVisible());
   const jump=sectionNav.locator('a').first(),href=await jump.getAttribute('href');await jump.click();assert.equal(new URL(tab.url()).hash,href);assert.equal(await tab.locator(href).count(),1);await tab.evaluate(()=>scrollTo(0,0));
   for(const disclosure of await tab.locator('.explore-disclosure').all()){const summary=disclosure.locator('summary');await summary.click();assert.equal(await disclosure.evaluate(el=>el.open),true);assert.ok(await disclosure.locator('a').first().isVisible());await summary.click();assert.equal(await disclosure.evaluate(el=>el.open),false);}
   await tab.evaluate(()=>scrollTo(0,0));
   assert.equal(await tab.locator('.hero-copy').evaluate(el=>getComputedStyle(el).animationName),'none');
   assert.ok(await tab.locator('.hero-visual').isVisible());
   assert.ok(await tab.locator('.institution-logo').evaluate(img=>img.complete&&img.naturalWidth>0));
   if(['home','institution','leadership'].includes(page.kind)){const portrait=tab.locator('.portrait-photo img');await portrait.scrollIntoViewIfNeeded();await portrait.evaluate(img=>img.decode());assert.ok(await portrait.evaluate(img=>img.naturalWidth>0));await tab.evaluate(()=>scrollTo(0,0));}
   if(page.programme)assert.equal(await tab.locator('.stem-art').count(),1);
   if(page.kind==='achievements')assert.equal(await tab.locator('.result-evidence article').count(),2);
   const family=page.campus?'campus':page.programme?'programme':page.kind==='leadership'?'leadership':page.kind==='achievements'?'achievements':['digital-learning','methodology'].includes(page.kind)?'learning':['directory','campus-life'].includes(page.kind)?'directory':page.kind==='guidance'?'guidance':'pathways';
   assert.equal(await tab.locator('.hero-visual.visual-'+family).count(),1,page.path);
   if(['home','institution'].includes(page.kind))assert.equal(await tab.getByRole('navigation',{name:'Explore admissions'}).locator('a').count(),4);
   else assert.equal(await tab.getByRole('navigation',{name:'Explore admissions'}).count(),0);
   for(const link of await tab.locator('.hero-visual a').all()){const href=await link.getAttribute('href');assert.ok(pages.some(x=>x.path===href),page.path+' '+href);}

   assert.equal(await tab.locator('link[rel=stylesheet]').getAttribute('href'),'/assets/site.css');
   assert.equal(await tab.locator('meta[name=robots]').getAttribute('content'),heldLocations.includes(page.campus?.slug)?'noindex,follow':'index,follow');
   const dimensions=await tab.evaluate(()=>({overflow:Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-innerWidth,hero:getComputedStyle(document.querySelector('.hero')).backgroundImage,ink:getComputedStyle(document.body).color}));
   assert.ok(dimensions.overflow<=1,page.path+' '+width+' overflow '+dimensions.overflow);
   assert.match(dimensions.hero,/linear-gradient/);
   assert.equal(await tab.locator('script:not([type="application/ld+json"])').count(),0);
   if(['home','institution','campus','programme','leadership','achievements'].includes(page.kind)&&(!page.campus||page.campus.slug==='kukatpally')&&(!page.programme||page.programme.slug==='jee'))await tab.screenshot({path:resolve(evidence,(page.path==='/'?'home':page.path.replace(/^\/|\/$/g,'').replaceAll('/','-'))+'-'+width+'.png')});
   checks.push({path:page.path,width,overflow:dimensions.overflow});
  }
  assert.deepEqual(external,[]);assert.deepEqual(errors,[]);await context.close();
 }
 const motion=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'no-preference',serviceWorkers:'block'});
 await motion.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
 const motionTab=await motion.newPage();await motionTab.goto(origin+'/',{waitUntil:'load'});
 assert.equal(await motionTab.locator('.hero-copy').evaluate(el=>getComputedStyle(el).animationName),'arrive');
 assert.equal(await motionTab.evaluate(()=>getComputedStyle(document.documentElement).scrollBehavior),'smooth');
 if(await motionTab.evaluate(()=>CSS.supports('animation-timeline:scroll(root block)'))){assert.equal(await motionTab.locator('.scroll-progress').evaluate(el=>getComputedStyle(el).animationName),'reading-progress');}
 await motion.close();
 writeFileSync(resolve(evidence,'checks.json'),JSON.stringify({checks,externalRequests:0,pageErrors:0},null,2)+'\n');
 console.log('Public design: '+checks.length+' route/viewport checks passed.');
}finally{if(browser)await browser.close();await new Promise(ok=>server.close(ok));}
