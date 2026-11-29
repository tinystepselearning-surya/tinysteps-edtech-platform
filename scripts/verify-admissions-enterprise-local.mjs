// W07.9C: same-origin local public + canonical enterprise workspace.
// Never a Hosting artifact. Reuse the existing canonical server and exact authority.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash,randomUUID} from 'node:crypto';
import {resolve,extname} from 'node:path';
import {pathToFileURL} from 'node:url';
const root=new URL('../',import.meta.url),evidence=new URL('release-evidence/admissions-multibrand/',root);
const pin=JSON.parse(readFileSync(new URL('infrastructure/admissions/w079c-integration-pin.json',root),'utf8'));
const [mode,adminArg]=process.argv.slice(2);
assert.ok(['--verify','--serve'].includes(mode)&&adminArg,'Use --verify or --serve and the exact P07E worktree');
assert.equal(pin.productionAuthorized,false);assert.equal(pin.mode,'EMULATOR_ONLY');
assert.equal(process.env.GCLOUD_PROJECT,pin.project);
assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST,'127.0.0.1:9099');
assert.equal(process.env.FIRESTORE_EMULATOR_HOST,'127.0.0.1:8080');
for(const k of ['GOOGLE_APPLICATION_CREDENTIALS','FIREBASE_TOKEN','ADMIS'+'SIONS_DEMO_ACTIVATION','ADMISSIONS_DEMO_MAILBOX_KEY'])assert.ok(!process.env[k],k+' must be unset');
for(const k of ['GOOGLE_CLOUD_PROJECT','GCP_PROJECT'])assert.ok(!process.env[k]||process.env[k]===pin.project);
const admin=resolve(adminArg),git=(args)=>execFileSync('git',['-C',admin,...args],{encoding:'utf8'}).trim();
assert.equal(git(['rev-parse','HEAD']),pin.adminRef,'Wrong administration commit');
assert.equal(git(['status','--porcelain','--untracked-files=no']),'','Administration tracked files modified');
const load=path=>import(pathToFileURL(resolve(admin,'infrastructure/admissions/emulator',path)).href);
const {openStaffEmulator,assertEmulatorEnvironment}=await load('staff-service.mjs');
const {createCanonicalStaffService}=await load('canonical-staff-service.mjs');
const {createCanonicalPortalServer}=await load('canonical-portal-server.mjs');
const {seedAcademicPilot}=await load('seed-academic-pilot.mjs');
assertEmulatorEnvironment();
const manifest=JSON.parse(readFileSync(new URL('permanent-review-manifest.json',evidence),'utf8'));
assert.equal(manifest.mode,'PERMANENT_PUBLIC_REVIEW_ONLY');assert.equal(manifest.productionAuthorized,false);assert.equal(manifest.routes.length,pin.publicRoutes);
const publicRoot=new URL('review-site/',evidence),sha=b=>createHash('sha256').update(b).digest('hex');
const files=new Map();
for(const f of manifest.entries){
 assert.ok(!f.path.startsWith('/')&&!f.path.includes('..')&&!f.path.startsWith('surya/')&&!f.path.startsWith('__/')&&f.path!=='sitemap.xml');
 const bytes=readFileSync(new URL(f.path,publicRoot));assert.equal(sha(bytes),f.sha256);
 files.set('/'+f.path,{bytes,path:f.path});
}
for(const p of manifest.routes){assert.ok(files.has(p+'index.html'));files.set(p,files.get(p+'index.html'));}
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.ttf':'font/ttf','.txt':'text/plain; charset=utf-8'};
const config=JSON.parse(readFileSync(new URL('firebase.admissions-permanent-review.json',root),'utf8'));
assert.equal(config.hosting.site,'tiny-steps-admissions-preview');
const publicHeaders=Object.fromEntries(config.hosting.headers[0].headers.map(x=>[x.key,x.value]));
assert.match(publicHeaders['Content-Security-Policy'],/connect-src 'none'/);
assert.match(publicHeaders['X-Robots-Tag'],/noindex/);
const env=openStaffEmulator();let server,browser;
const origin=pin.origin;
try{
 const svc=createCanonicalStaffService({...env,deliverInvitation:null,enableActivationReview:false});
 server=createCanonicalPortalServer(svc,{mailbox:null});
 const handlers=server.listeners('request');assert.equal(handlers.length,1);
 const canonical=handlers[0];server.removeListener('request',canonical);
 // Public static file allowlist only; no reverse proxy or rewritten origin.
 // Original canonical handler keeps its exact host, auth, scope and body checks.
 server.on('request',(req,res)=>{
  if(req.headers.host!=='127.0.0.1:4178'||req.socket.remoteAddress!=='127.0.0.1'){res.writeHead(403,publicHeaders);return res.end();}
  if(req.url==='/surya'||req.url?.startsWith('/surya/'))return canonical.call(server,req,res);
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,publicHeaders);return res.end();}
  const f=files.get(req.url);
  if(!f){res.writeHead(404,{...publicHeaders,'Content-Type':mime['.html']});return res.end(req.method==='HEAD'?undefined:files.get('/404.html').bytes);}
  res.writeHead(200,{...publicHeaders,'Content-Type':mime[extname(f.path)]||'application/octet-stream'});
  return res.end(req.method==='HEAD'?undefined:f.bytes);
 });
 await new Promise((ok,fail)=>{server.once('error',fail);server.listen(4178,'127.0.0.1',ok);});
 if(mode==='--serve'){
  console.log('Integrated EMULATOR-ONLY review: '+origin+'/ | '+origin+'/surya/ | '+origin+'/surya/institutions/ | '+origin+'/surya/academic/');
  console.log('Use an independently seeded fictional P07E account. No production credentials, invitations or activation.');
  await new Promise(ok=>{for(const s of ['SIGINT','SIGTERM'])process.once(s,ok);});
 }else{
  const password=randomUUID(),fixture=await seedAcademicPilot(env,{password});
  const post=(name,body,token=null,from=origin)=>fetch(origin+'/surya/api/'+name,{method:'POST',headers:{origin:from,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body),redirect:'manual'});
  for(const path of manifest.routes){
   const r=await fetch(origin+path);assert.equal(r.status,200);assert.match(r.headers.get('content-security-policy'),/connect-src 'none'/);assert.match(r.headers.get('x-robots-tag'),/noindex/);
   assert.equal(sha(Buffer.from(await r.arrayBuffer())),sha(files.get(path).bytes));
  }
  for(const path of pin.adminPages){
   const r=await fetch(origin+path);assert.equal(r.status,200);assert.match(r.headers.get('content-security-policy'),/connect-src 'self'/);assert.equal(r.headers.get('cache-control'),'no-store');assert.match(r.headers.get('x-robots-tag'),/noindex/);
  }
  for(const op of ['list','institution-context','academic-context']){
   assert.equal((await post(op,{})).status,403);
   assert.equal((await post(op,{},fixture.idToken,'https://example.invalid')).status,403);
  }
  const login=await post('login',{email:'sample-canonical-owner@example.invalid',password});assert.equal(login.status,200);
  const session=await login.json();assert.equal(session.productionAuthorized,false);assert.equal(typeof session.token,'string');
  const staff=await post('list',{limit:8,after:null},session.token);assert.equal(staff.status,200);assert.ok(Array.isArray((await staff.json()).people));
  const institutions=await post('institution-context',{},session.token);assert.equal(institutions.status,200);assert.ok((await institutions.json()).campusScopes.length>0);
  const academic=await post('academic-context',{},session.token);assert.equal(academic.status,200);const scopes=(await academic.json()).scopes;assert.deepEqual(new Set(scopes.map(x=>x.channel)),new Set(['physical','online']));
  for(const path of ['/surya/api/session','/surya/api/crm-intake','/surya/crm/','/sitemap.xml','/__/firebase/init.json','/not-a-route/'])assert.equal((await fetch(origin+path)).status,404,path);
  assert.equal((await post('crm-intake',{},session.token)).status,404);
  assert.equal((await fetch(origin+'/sri-rama/apply/',{method:'POST'})).status,405);
  const {chromium}=await import('playwright');browser=await chromium.launch({headless:true});
  const observations=[];
  for(const width of [390,1440]){
   const ctx=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block',reducedMotion:'reduce'});
   const blocked=[];await ctx.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():(blocked.push(r.request().url()),r.abort()));
   const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(origin+'/');assert.match(await page.locator('h1').innerText(),/Big ambitions/);
   await page.goto(origin+'/sri-rama/');assert.equal(await page.locator('#admissions-enquiry').count(),1);
   for(const path of pin.adminPages){
    await page.goto(origin+path);assert.ok(await page.locator('#login').isVisible());
    await page.locator('#email').fill('sample-canonical-owner@example.invalid');await page.locator('#password').fill(password);
    await page.locator('#signin').click();await page.locator('#workspace').waitFor({state:'visible'});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),path+' overflow '+width);
   }
   assert.deepEqual(errors,[]);assert.deepEqual(blocked,[]);
   observations.push({width,public:true,staff:true,institutions:true,academicCommercial:true});
   await ctx.close();
  }
  const result={mode:pin.mode,publicCommit:manifest.commit,adminCommit:pin.adminRef,publicRoutes:29,adminPages:pin.adminPages,observations,actualDemoAuthentication:true,unauthenticatedAndCrossOriginDenied:true,publicPostDenied:true,crmAndProductionSessionAbsent:true,productionAuthorized:false,visualAcceptance:'PENDING_OWNER_REVIEW'};
  writeFileSync(new URL('enterprise-integration.json',evidence),JSON.stringify(result,null,2)+'\n');
  console.log('W07.9C verified '+JSON.stringify(result));
 }
}finally{if(browser)await browser.close();if(server?.listening)await new Promise(ok=>server.close(ok));await env.close();}
