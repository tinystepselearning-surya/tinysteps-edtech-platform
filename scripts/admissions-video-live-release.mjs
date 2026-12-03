// Owner workstation only. Targeted live Hosting release; preserve all existing live paths and routing.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync,cpSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {patchUnifiedVideoPortal,patchUnifiedPersistentSession} from './admissions-unified-video-portal.mjs';
import {addPlacementSection,placementAsset,placementStyle,placementClient,placementCss,placementIntegrity} from './admissions-video-placement.mjs';
const root=fileURLToPath(new URL('../',import.meta.url)),project='tiny-steps-admissions',site='sites/'+project,region='asia-south1',host='https://admissions.tinystepslearning.com',api='https://firebasehosting.googleapis.com/v1beta1/';
const owner='infrastructure/admissions/owner-portal/',out=resolve(root,'release-evidence/admissions-video-live');
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trimEnd();
const head=git('rev-parse','HEAD');
const read=p=>readFileSync(resolve(root,p),'utf8');
const sha=b=>createHash('sha256').update(b).digest('hex');
const save=(name,data)=>{mkdirSync(out,{recursive:true,mode:0o700});writeFileSync(resolve(out,name),JSON.stringify(data,null,2)+'\n',{mode:0o600});};
function gcloud(args){return execFileSync('gcloud',args,{encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:60000}).trim();}
const functionNames=['admissionsVideoAdmin','admissionsPublicVideos'];
function describe(name){return JSON.parse(gcloud(['functions','describe',name,'--gen2','--region='+region,'--project='+project,'--format=json']));}
function checkFunctions(publication){
 for(const [i,name] of functionNames.entries()){
  const f=describe(name),s=f.serviceConfig,e=s.environmentVariables??{};
  assert.equal(f.state,'ACTIVE');assert.equal(s.serviceAccountEmail,'admissions-video-'+(i?'public':'admin')+'@'+project+'.iam.gserviceaccount.com');
  assert.equal(e.ADMISSIONS_VIDEO_PUBLICATION_ENABLED,String(publication));
  if(!i)assert.equal(e.ADMISSIONS_VIDEO_ADMIN_ENABLED,'true');
 }
}
function packageFunctions(publication){
 const dir=resolve(out,'video-functions');mkdirSync(dir,{recursive:true,mode:0o700});
 for(const n of ['package.json','package-lock.json','owner-session.mjs','video-library.mjs'])cpSync(resolve(root,owner,'functions',n),resolve(dir,n));
 cpSync(resolve(root,owner,'functions/video-index.mjs'),resolve(dir,'index.mjs'));
 writeFileSync(resolve(dir,'.env.'+project),'ADMISSIONS_VIDEO_ADMIN_ENABLED=true\nADMISSIONS_VIDEO_PUBLICATION_ENABLED='+publication+'\n',{mode:0o600});
 save('firebase.json',{functions:[{source:'video-functions',codebase:'admissions-video',runtime:'nodejs22',ignore:['node_modules','.git','.env*','firebase-debug*.log']}]});
 console.log('Prepared isolated live functions package at '+out+'; no cloud changes made.');
}
let token;
async function request(path,method='GET',body){
 token??=gcloud(['auth','print-access-token']);assert.ok(token.length>20,'No gcloud access token');
 const url=path.startsWith('https://')?path:api+path;
 assert.ok(url.startsWith(api)||url.startsWith('https://upload-firebasehosting.googleapis.com/upload/sites/'+project+'/versions/'),'Unexpected API origin');
 const res=await fetch(url,{method,redirect:'error',headers:{Authorization:'Bearer '+token,'x-goog-user-project':project,...(body===undefined?{}:{'Content-Type':Buffer.isBuffer(body)?'application/octet-stream':'application/json'})},body:body===undefined?undefined:Buffer.isBuffer(body)?body:JSON.stringify(body),signal:AbortSignal.timeout(60000)});
 if(!res.ok){
  // Keep credentials and request bodies out of diagnostic output.
  let reason='';try{const payload=await res.json();const detail=payload.error?.details?.find(d=>d['@type']==='type.googleapis.com/google.rpc.ErrorInfo');const candidate=detail?.reason??payload.error?.status;if(typeof candidate==='string'&&/^[A-Z_]{1,80}$/.test(candidate))reason=' ('+candidate+')';}catch{}
  throw Error('Hosting API '+method+' '+new URL(url).pathname+' failed: '+res.status+reason+'; quota project: '+project);
 }
 const raw=await res.text();return raw?JSON.parse(raw):{};
}
const live=()=>request(site+'/channels/live').then(x=>{const name=x.release?.version?.name;assert.match(name??'',/^sites\/tiny-steps-admissions\/versions\/[A-Za-z0-9_-]+$/);return name;});
async function filesOf(version){const result={};let page;do{const r=await request(version+'/files?status=ACTIVE&pageSize=1000'+(page?'&pageToken='+encodeURIComponent(page):''));for(const f of r.files??[]){assert.ok(f.path.startsWith('/')&&!Object.hasOwn(result,f.path));assert.match(f.hash,/^[a-f0-9]{64}$/);result[f.path]=f.hash;}page=r.nextPageToken;}while(page);assert.ok(Object.keys(result).length>20,'Incomplete live file inventory');return result;}
async function liveText(path){
 const res=await fetch(host+path,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(20000)});assert.equal(res.status,200,'Live file unavailable '+path);return res.text();
}
const rewrite=(glob,fn)=>({glob,function:fn,functionRegion:region});
function patchConfig(config,publication){
 const next=structuredClone(config);assert.ok(Array.isArray(next.rewrites));
 for(const pattern of ['/surya','/surya/**']){
  const rule=next.headers.find(r=>r.glob===pattern);assert.ok(rule,'Missing admin CSP '+pattern);
  const key=Object.keys(rule.headers).find(k=>k.toLowerCase()==='content-security-policy');assert.ok(key);
  const policy=rule.headers[key];assert.match(policy,/connect-src 'self' https:\/\/identitytoolkit.googleapis.com/);
  if(!policy.includes('https://securetoken.googleapis.com'))rule.headers[key]=policy.replace('https://identitytoolkit.googleapis.com','https://identitytoolkit.googleapis.com https://securetoken.googleapis.com');
 }
 // Preserve existing rewrites and their order, including CRM and enquiry endpoints.
 assert.ok(next.rewrites.some(r=>r.glob==='/surya/api/session'),'Missing existing owner session route');
 for(const rule of [rewrite('/surya/api/videos','admissionsVideoAdmin'),rewrite('/videos/sri-raama','admissionsPublicVideos'),rewrite('/videos/sri-raama/**','admissionsPublicVideos')]){
  const old=next.rewrites.find(r=>r.glob===rule.glob);if(old)assert.deepEqual(old,rule);else next.rewrites.push(rule);
 }
 if(publication)for(const pattern of ['/sri-raama','/sri-raama/**']){
  const rule=next.headers.find(r=>r.glob===pattern);assert.ok(rule,'Missing existing public CSP rule');
  const key=Object.keys(rule.headers).find(k=>k.toLowerCase()==='content-security-policy');assert.ok(key);
  const old=rule.headers[key];assert.match(old,/script-src [^;]+/);
  rule.headers[key]=old.includes(placementIntegrity)?old:old.replace(/script-src ([^;]+)/,(_,s)=>"script-src "+(s.trim()==="'none'"?'':s.trim()+' ')+"'"+placementIntegrity+"'").replace("connect-src 'none'","connect-src 'self'").replace("img-src 'self'","img-src 'self' https://i.ytimg.com");
  assert.ok(rule.headers[key].includes(placementIntegrity)&&rule.headers[key].includes("connect-src 'self'")&&rule.headers[key].includes('https://i.ytimg.com'),'CSP requires manual review');
 }
 return next;
}
const mappings=[['','homepage'],...['jee','neet','eapcet','mpc','bipc','mec','cec'].map(x=>['programmes/'+x,x]),['campus-life','campus-life'],['digital-learning','digital-learning'],['about-us','leadership'],['achievements','achievements'],...['kukatpally','nizampet','mehdipatnam','gudimalkapur','miyapur-ac','miyapur-girls'].map(x=>['campuses/'+x,x])];
async function prepare(publication){
 const baseline=await live(),version=await request(baseline),inventory=await filesOf(baseline);
 assert.equal(Number(version.fileCount),Object.keys(inventory).length,'Live inventory count mismatch');
 const config=patchConfig(version.config,publication),changes={};
 const sourceHtml=read(owner+'web/index.html'),sourceJs=read(owner+'web/portal.js'),sourceCss=read(owner+'web/portal.css');
 const historical=ref=>execFileSync('git',['show',ref+':'+owner+'web/portal.js'],{cwd:root,encoding:'utf8'});
 const oldPortal=historical('e042e32c32dec235eaad710c6a4da014435fac56'),oldWithVideos=historical('6044a8817a80e034852ca0824a58779a18cacf60'),newPortal=historical('a5855ea63f7c7ffdf2fdaaa2a634d76141434f68');
 const html=await liveText('/surya/'),js=await liveText('/surya/portal.js'),css=await liveText('/surya/portal.css');
 const marker='<section id="search-intelligence"',video=sourceHtml.slice(sourceHtml.indexOf('<section id="video-library"'),sourceHtml.indexOf(marker));
 assert.ok(video.startsWith('<section id="video-library"')&&video.endsWith('</section>'));
 const unified=html.includes('id="admin-shell"');
 const videoCss=sourceCss.slice(sourceCss.indexOf('\n#video-library{'));assert.ok(videoCss.startsWith('\n#video-library{'));
 if(!html.includes('id="video-library"')){
  assert.ok(inventory['/surya/index.html']&&inventory['/surya/portal.js']&&inventory['/surya/portal.css']);
  if(unified){
   assert.equal(js,newPortal,'Unified portal shared JS has diverged');
   const crmHtml=await liveText('/surya/crm/'),crmJs=await liveText('/surya/crm/crm.js'),crmCss=await liveText('/surya/crm/crm.css');
   assert.equal(crmHtml,html,'Unified entry pages differ; reconcile before release');
   const adapter=execFileSync('git',['show','a5855ea63f7c7ffdf2fdaaa2a634d76141434f68:'+owner+'crm/review-adapter.js'],{cwd:root,encoding:'utf8'});
   assert.ok(crmJs.startsWith("import {mountSearch} from '/surya/portal.js';\n"+adapter+'\n'),'Unknown live CRM adapter; stop');
   for(const path of ['/surya/crm/index.html','/surya/crm/crm.js','/surya/crm/crm.css'])assert.ok(inventory[path],'Missing live CRM asset '+path);
   const patched=patchUnifiedVideoPortal({html,js:crmJs,css:crmCss,video,videoCss});
   changes['/surya/index.html']=patched.html;changes['/surya/crm/index.html']=patched.html;
   changes['/surya/crm/crm.js']=patchUnifiedPersistentSession(patched.js);changes['/surya/crm/crm.css']=patched.css;changes['/surya/portal.js']=sourceJs;
  }else{
   assert.ok(js===oldPortal||js===newPortal,'Live portal JS has diverged; stop and reconcile');
   if(js===oldPortal)assert.ok(!html.includes('id="portal-root"'),'Old portal HTML mismatch');else assert.ok(html.includes('id="portal-root"'),'New portal HTML mismatch');
   assert.equal(html.split(marker).length,2);
   changes['/surya/index.html']=html.replace(marker,video+marker).replace('<a href="#search-intelligence">Search intelligence</a>','<a href="#video-library">Videos</a><a href="#search-intelligence">Search intelligence</a>');
   changes['/surya/portal.js']=js===oldPortal?oldWithVideos:sourceJs;
   changes['/surya/portal.css']=css+videoCss;
  }
 }else{
  const deployedVideoPortal=historical('b8b03a95c327f93b547fa84cb9ed6738fa80d42a');
  assert.ok(js===sourceJs||js===oldWithVideos||js===deployedVideoPortal,'Already deployed video portal differs from current source; reconcile before release');
  if(unified){
   assert.equal(await liveText('/surya/crm/'),html);const crmJs=await liveText('/surya/crm/crm.js');assert.ok(crmJs.includes('mountVideos'));assert.ok(html.includes('data-view="videos"'));
   if(js===deployedVideoPortal){assert.ok(!crmJs.includes('createPersistentOwnerSession'));changes['/surya/crm/crm.js']=patchUnifiedPersistentSession(crmJs);changes['/surya/portal.js']=sourceJs;}
   else assert.ok(js===sourceJs&&crmJs.includes('createPersistentOwnerSession'),'Persistent session baseline mismatch');
  }
 }

 if(publication){
  assert.ok(html.includes('id="video-library"'),'Activate and test draft catalogue before publication');
  for(const [route,label] of mappings){
   const path='/sri-raama/'+(route?route+'/':''),file=path+'index.html';if(!inventory[file])continue;
   const body=await liveText(path);if(!/<meta name="robots" content="index,follow">/.test(body))continue;
   assert.ok(!body.includes('data-video-placement='),'Existing video placement requires reconciliation');
   changes[file]=addPlacementSection(body,label);
  }
  assert.ok(changes['/sri-raama/index.html'],'Live homepage not mapped');
  changes[placementAsset]=placementClient;changes[placementStyle]=placementCss;
  const robots=await liveText('/robots.txt');assert.ok(!robots.includes('/videos/sri-raama/sitemap.xml'));changes['/robots.txt']=robots.trimEnd()+'\nSitemap: '+host+'/videos/sri-raama/sitemap.xml\n';
 }
 assert.equal(await live(),baseline,'Live Hosting changed during preparation');
 return {baseline,config,inventory,changes};
}
async function checkCI(){
 const url='https://api.github.com/repos/tinystepselearning-surya/tinysteps-edtech-platform/commits/'+head+'/check-runs?per_page=100';
 const r=await fetch(url,{headers:{Accept:'application/vnd.github+json'},signal:AbortSignal.timeout(20000)});
 assert.equal(r.status,200,'Cannot verify exact-head CI');
 const data=await r.json();
 for(const name of ['EDX applicable CI merge gate','verify','candidate','preview','integrated','review','owner-session-security-candidate']){
  const matches=data.check_runs.filter(x=>x.name===name);assert.ok(matches.length===1&&matches[0].status==='completed'&&matches[0].conclusion==='success','Required exact-head CI not successful: '+name);
 }
}
async function activate(publication){
 await checkCI();
 checkFunctions(publication);
 const p=await prepare(publication),files={...p.inventory},compressed=new Map();
 for(const [path,body] of Object.entries(p.changes)){const bytes=gzipSync(Buffer.from(body));const hash=sha(bytes);files[path]=hash;compressed.set(hash,bytes);}
 const plan={head,baseline:p.baseline,publication,changedPaths:Object.keys(p.changes),preservedPaths:Object.keys(p.inventory).filter(x=>!Object.hasOwn(p.changes,x)).length,releaseAuthorized:true};
 save('live-plan.json',plan);console.log(JSON.stringify(plan,null,2));
 const version=await request(site+'/versions','POST',{config:p.config,labels:{release:'admissions-video'}});
 assert.match(version.name??'',/^sites\/tiny-steps-admissions\/versions\/[A-Za-z0-9_-]+$/);
 const entries=Object.entries(files);
 for(let i=0;i<entries.length;i+=1000){
  const r=await request(version.name+':populateFiles','POST',{files:Object.fromEntries(entries.slice(i,i+1000))});
  for(const hash of r.uploadRequiredHashes??[]){assert.ok(compressed.has(hash),'Existing live file unexpectedly requires upload; stop');await request(r.uploadUrl+'/'+hash,'POST',compressed.get(hash));}
 }
 const finalized=await request(version.name+'?updateMask=status','PATCH',{status:'FINALIZED'});assert.equal(finalized.status,'FINALIZED');const confirmed=await request(version.name);assert.equal(confirmed.status,'FINALIZED');const verifiedFiles=await filesOf(version.name);assert.deepEqual(verifiedFiles,files,'Finalized Hosting inventory mismatch');console.log('Verified all '+Object.keys(verifiedFiles).length+' Hosting files and SHA-256 hashes.');
 assert.equal(await live(),p.baseline,'Live Hosting changed; do not overwrite it');
 const release=await request(site+'/channels/live/releases?versionName='+encodeURIComponent(version.name),'POST',{message:'Video library '+head.slice(0,12)});
 save('live-release.json',{...plan,newVersion:version.name,release:release.name});assert.equal(await live(),version.name);
 console.log('LIVE Hosting released. Previous version for rollback: '+p.baseline);
}
async function verify(publication){
 checkFunctions(publication);
 const portal=await liveText('/surya/');assert.ok(portal.includes('id="video-library"'));
 const r=await fetch(host+'/surya/api/videos',{method:'POST',headers:{Origin:host,'Content-Type':'application/json'},body:JSON.stringify({op:'list'}),redirect:'manual'});assert.equal(r.status,403);assert.match(r.headers.get('cache-control')??'',/no-store/);
 const publicResponse=await fetch(host+'/videos/sri-raama/sitemap.xml',{redirect:'manual'});
 assert.equal(publicResponse.status,publication?200:404);if(publication)assert.match(await publicResponse.text(),/<urlset/);
 console.log('Live routing and unauthenticated denial verified; authenticated draft persistence requires owner sign-in.');
}
if(process.env.CI||process.env.GITHUB_ACTIONS)throw Error('Owner workstation only');
const [action,mode]=process.argv.slice(2);assert.ok(['draft','public'].includes(mode),'Specify draft or public');const publication=mode==='public';
assert.ok(['--package','--inspect','--activate-live','--verify-live'].includes(action),'Unknown action');
if(action==='--package')packageFunctions(publication);
else if(action==='--inspect'){const p=await prepare(publication);console.log(JSON.stringify({head,baseline:p.baseline,changedPaths:Object.keys(p.changes),existingRoutes:p.config.rewrites,preservedPaths:Object.keys(p.inventory).length},null,2));}
else if(action==='--activate-live'){assert.equal(process.env.ADMISSIONS_VIDEO_LIVE_CONFIRM,project,'Explicit live project confirmation required');await activate(publication);}
else await verify(publication);
