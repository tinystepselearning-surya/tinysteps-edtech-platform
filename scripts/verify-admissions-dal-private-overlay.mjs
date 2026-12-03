// Verify held overlay in a real browser without attaching it to the production Hosting artifact.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync,readdirSync,lstatSync,writeFileSync} from 'node:fs';
import {resolve,join,relative,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {chromium} from 'playwright';
import {assertEditorialHold} from './admissions-dal06-release.mjs';
import {privateEditorialOverlay} from './build-admissions-dal-private-overlay.mjs';
import {acceptanceChecks} from './admissions-dal-l1-acceptance.mjs';
const base=resolve('release-evidence/admissions-hosting-release'),dir=resolve('release-evidence/admissions-dal-private-overlay'),site=join(base,'site'),overlay=join(dir,'overlay');
const hash=x=>createHash('sha256').update(x).digest('hex'),manifestBytes=readFileSync(join(base,'manifest.json')),manifest=JSON.parse(manifestBytes),overlayBytes=readFileSync(join(dir,'report.json')),report=JSON.parse(overlayBytes);
const sourceHead=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),sourceTree=execFileSync('git',['rev-parse','HEAD^{tree}'],{encoding:'utf8'}).trim();
assert.equal(manifest.sourceHead,sourceHead);assert.equal(report.sourceHead,sourceHead);assert.equal(report.publicManifestDigest,hash(manifestBytes));assert.equal(report.mode,'HELD_PRIVATE_OVERLAY_ONLY');assert.equal(report.activationEnabled,false);assert.equal(report.liveRewriteAdded,false);assert.equal(report.productionAuthorized,false);assert.equal(report.deployAuthorized,false);
function walk(root,dir=root){return readdirSync(dir,{withFileTypes:true}).flatMap(e=>{const p=join(dir,e.name);assert.ok(e.isDirectory()||e.isFile(),'Non-regular artifact');return e.isDirectory()?walk(root,p):[relative(root,p).split(sep).join('/')];});}
function verifyFiles(root,rows){assert.ok(Array.isArray(rows));assert.deepEqual(walk(root).sort(),rows.map(x=>x.path).sort());for(const f of rows){assert.ok(lstatSync(join(root,f.path)).isFile());assert.equal(hash(readFileSync(join(root,f.path))),f.sha256,'Artifact byte mismatch: '+f.path);}}
verifyFiles(site,manifest.files);verifyFiles(overlay,report.files);
const source=privateEditorialOverlay();assert.deepEqual(Object.keys(source).sort(),report.files.map(f=>f.path).sort());for(const f of report.files)assert.equal(hash(source[f.path]),f.sha256);
const sitemap=readFileSync(join(site,'sitemap.xml'),'utf8');assertEditorialHold(site,{routes:manifest.routes,sitemap});
const config=JSON.parse(readFileSync('firebase.admissions-multibrand-public.json','utf8'));
assert.deepEqual(config.hosting.rewrites,[{source:'/surya/api/session',function:{functionId:'admissionsOwnerSession',region:'asia-south1'}}]);
const h=Object.fromEntries(report.headers.map(x=>[x.key,x.value]));
assert.equal(h['Cache-Control'],'no-store');assert.match(h['X-Robots-Tag'],/noindex/);assert.equal(h['Referrer-Policy'],'no-referrer');assert.match(h['Content-Security-Policy'],/frame-ancestors 'none'/);assert.deepEqual(report.headers,config.hosting.headers.find(x=>x.source==='/surya/**').headers);
const assets=new Map(report.files.map(f=>['/'+f.path.replace(/index\.html$/,''),f.path]));let externalRequests=0,unexpectedRequests=0;
const server=createServer((req,res)=>{
 if(req.method==='GET'&&req.url==='/favicon.ico'){res.writeHead(204,h);res.end();return;}
 if(req.method!=='GET'||!assets.has(req.url)){unexpectedRequests++;res.writeHead(404,h);res.end();return;}
 const path=assets.get(req.url);res.writeHead(200,{...h,'Content-Type':path.endsWith('.html')?'text/html; charset=utf-8':path.endsWith('.css')?'text/css; charset=utf-8':'text/javascript; charset=utf-8'});res.end(readFileSync(join(overlay,path)));
});
let browser;
try{
 await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok);});
 const origin='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({headless:true});
 for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  const context=await browser.newContext({viewport});await context.route('**/*',route=>{if(new URL(route.request().url()).origin!==origin){externalRequests++;return route.abort();}return route.continue();});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  const response=await page.goto(origin+'/surya/blogs/');assert.equal(response.status(),200);assert.equal(response.headers()['cache-control'],'no-store');
  assert.equal(await page.locator('#signin').isDisabled(),true);assert.equal(await page.locator('#workspace').isVisible(),false);
  assert.match(await page.locator('.notice').textContent(),/activation pending/);
  await page.locator('#email').fill('sample@example.invalid');await page.locator('#password').fill('synthetic-password');
  // Dispatch an event to exercise the JavaScript guard, not just the disabled button.
  await page.locator('#signin').dispatchEvent('click');
  await page.waitForFunction(()=>document.querySelector('#main').getAttribute('aria-busy')==='false'&&document.querySelector('#status').textContent.includes('activation pending'));
  assert.equal(await page.locator('#signin').isDisabled(),true);assert.equal(await page.locator('#password').inputValue(),'');assert.equal(await page.locator('#workspace').isVisible(),false);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));assert.deepEqual(errors,[]);
  await context.close();
 }
 assert.equal(externalRequests,0);assert.equal(unexpectedRequests,0);
 verifyFiles(site,manifest.files);assert.equal(hash(readFileSync(join(base,'manifest.json'))),hash(manifestBytes));
 writeFileSync(join(dir,'acceptance.json'),JSON.stringify({mode:'HELD_PRIVATE_WORKSPACE_ACCEPTANCE',sourceHead,sourceTree,result:'PASS',checks:acceptanceChecks.hosting,publicManifestDigest:hash(manifestBytes),overlayReportDigest:hash(overlayBytes),externalRequests,productionBrowserVerified:false,productionAuthorized:false,deployAuthorized:false},null,2)+'\n');
}finally{if(browser)await browser.close();await new Promise(ok=>server.close(ok));}
