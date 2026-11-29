import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {sizeMetrics} from './academy-seo-metrics.mjs';
import {publicRoutes,publicMetadata,publicSitemap,publicRobots} from '../packages/academy/site/public-routes.ts';
import {reviewRouteFile} from '../packages/academy/site/review-routes.ts';
const origin='http://127.0.0.1:5094';
const {chromium}=await import(pathToFileURL(resolve(process.env.EDX_TOOL_DIR,'node_modules/playwright/index.mjs')).href);
const rows=[];let homepageAssets=[];
for(const r of publicRoutes){const response=await fetch(origin+r.path,{redirect:'manual'}),m=publicMetadata(r.id);assert.equal(response.status,200,r.path);assert.ok(!/noindex/i.test(response.headers.get('x-robots-tag')||''),r.path);assert.match(response.headers.get('content-security-policy')||'',/connect-src 'none'/);const html=await response.text();assert.equal(html,readFileSync(resolve('apps/academy-public/dist',reviewRouteFile(r.path)),'utf8'));assert.ok(html.includes('name="robots" content="'+m.robots+'"'));assert.ok(html.includes('rel="canonical" href="'+m.canonical+'"'));rows.push({path:r.path,status:response.status,indexable:m.indexable});}
for(const path of ['/review/academic/','/review/content/','/review/site-plan/','/review/academic-coverage/','/results/','/neet/','/unknown-edx-page/']){const response=await fetch(origin+path,{redirect:'manual'});assert.equal(response.status,404,path);}
assert.equal(await (await fetch(origin+'/sitemap.xml')).text(),publicSitemap());assert.equal(await (await fetch(origin+'/robots.txt')).text(),publicRobots);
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
 await page.getByRole('heading',{name:'Build understanding. Practise with purpose.',exact:true}).waitFor();await page.getByRole('navigation',{name:'Academy website navigation'}).getByRole('link',{name:'Question bank'}).click();
 const bank=page.getByRole('region',{name:'Question bank'});await bank.getByRole('heading',{name:'JEE Main question bank',level:1}).waitFor();assert.match(await bank.innerText(),/435 matching questions/);
 await bank.getByLabel('Maximum questions').selectOption('5');await bank.getByRole('button',{name:'Prepare selected practice'}).click();
 const practice=page.getByRole('region',{name:'Practice assessment lab'});await practice.getByRole('button',{name:'Start sample practice'}).click();
 await practice.getByText(/Saved 0 responses/).waitFor();
 // Navigate away during a live attempt; the practice component must not be remounted.
 await page.getByRole('navigation',{name:'Academy website navigation'}).getByRole('link',{name:'JEE Main',exact:true}).click();
 await page.getByRole('heading',{name:'JEE Main learning and practice',exact:true}).waitFor();
 await page.getByRole('heading',{name:'How to prepare with Tiny Steps Academy',exact:true}).waitFor();
 assert.match(await page.locator('main').innerText(),/Practise without hints/);
 await page.goBack();await practice.getByRole('button',{name:'Submit sample practice'}).waitFor();
 await practice.getByRole('button',{name:'Submit sample practice'}).click();assert.match(await practice.getByRole('region',{name:'Practice result'}).innerText(),/Score: 0 \/ 20/);
 await page.getByRole('navigation',{name:'Academy website navigation'}).getByRole('link',{name:'My learning'}).click();await page.getByRole('heading',{name:'My learning and revision',level:1}).waitFor();
 assert.match(await page.getByRole('region',{name:'Student performance workspace'}).innerText(),/1\s*Completed sessions/);
 await page.goto(origin+'/jee-main/physics/electrostatics/');await page.getByRole('heading',{name:'Electrostatics',level:1,exact:true}).waitFor();assert.ok(await page.getByRole('region',{name:'Quick academic answer'}).isVisible());
 const pathway=page.getByRole('region',{name:'Chapter learning pathway'});await pathway.getByRole('heading',{name:'Learn and apply each concept'}).waitFor();await pathway.getByRole('heading',{name:'Consolidate the chapter'}).waitFor();
 const foundation=pathway.getByRole('button',{name:/^Practise foundation \(\d+\)$/});const label=await foundation.innerText(),count=Number(label.match(/\d+/)[0]);await foundation.click();
 await practice.getByRole('button',{name:'Start sample practice'}).waitFor();assert.match(await practice.innerText(),new RegExp(count+' available questions'));
 await page.goBack();await pathway.getByRole('heading',{name:'Consolidate the chapter'}).waitFor();
 await page.getByRole('link',{name:'Capacitors',exact:true}).click();await page.getByRole('heading',{name:'Capacitors',exact:true,level:1}).waitFor();assert.equal(await page.locator('meta[name="robots"]').getAttribute('content'),'index,follow');
 assert.equal(await page.getByText('Development review tools',{exact:true}).count(),0);assert.equal(await page.getByRole('heading',{name:'Master data management',exact:true}).count(),0);
 await page.setViewportSize({width:390,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'Mobile overflow');
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 await context.close();
}finally{await browser.close();}
mkdirSync('release-evidence',{recursive:true});writeFileSync('release-evidence/academy-public-hosting.json',JSON.stringify({mode:'EMULATOR_ONLY',routes:rows,internalRouteChecks:'passed',browserJourney:'passed',homepageAssets,homepageInitialJsGzipBytes:homepageAssets.reduce((n,a)=>n+a.gzipBytes,0)},null,2)+'\n');
console.log('Public route HTTP, indexing, student journey and isolation checks passed. Initial homepage JS gzip bytes: '+homepageAssets.reduce((n,a)=>n+a.gzipBytes,0));
