// Production-target candidate. Offline assembly only; does not authorize or deploy.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,cpSync,mkdirSync,rmSync,readdirSync,lstatSync} from 'node:fs';
import {resolve,relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {validateArtifact} from './search-release.mjs';
import {patchUnifiedVideoPortal,patchUnifiedPersistentSession} from './admissions-unified-video-portal.mjs';
import {productionCrmRoutes} from '../infrastructure/admissions/owner-portal/functions/crm-production-http.mjs';
const root=fileURLToPath(new URL('../',import.meta.url)),base=resolve(root,'release-evidence/admissions-hosting-release'),out=resolve(root,'release-evidence/admissions-crm-production'),site=resolve(out,'site');
const json=p=>JSON.parse(readFileSync(p,'utf8')),write=(p,v)=>writeFileSync(p,JSON.stringify(v,null,2)+'\n');
const head=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
const sha=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const prior=json(resolve(base,'manifest.json')),runtime=json(resolve(out,'runtime-manifest.json'));
const original=json(resolve(root,'firebase.admissions-multibrand-public.json')),owner=json(resolve(root,'firebase.admissions-owner-portal.json'));
assert.equal(prior.sourceHead,head);assert.equal(runtime.sourceHead,head);assert.equal(runtime.cloudDeploymentAuthorized,false);
assert.equal(original.hosting.site,'tiny-steps-admissions');assert.deepEqual(original.hosting.rewrites,owner.hosting.rewrites);
assert.equal(runtime.functionId,'admissionsCrm');assert.equal(runtime.project,'tiny-steps-admissions');
for(const f of runtime.files)assert.equal(sha(resolve(out,'functions',f.path)),f.sha256);
const previous=validateArtifact('admissions',resolve(base,'site'),prior,original);
rmSync(site,{recursive:true,force:true});cpSync(resolve(base,'site'),site,{recursive:true});
const crm=resolve(site,'surya/crm');mkdirSync(crm,{recursive:true});
for(const name of ['index.html','crm.css','crm.js'])cpSync(resolve(root,'infrastructure/admissions/owner-portal/crm',name),resolve(crm,name),{errorOnExist:true,force:false});
execFileSync(process.execPath,['--check',resolve(crm,'crm.js')],{stdio:'inherit'});
const portalPath=resolve(site,'surya/index.html'),portal=readFileSync(portalPath,'utf8'),anchor='<h2>Admissions enquiries</h2><p>Not yet available in this release.</p>';
assert.equal(portal.split(anchor).length,2);writeFileSync(portalPath,portal.replace(anchor,'<h2>CRM</h2><p>Enquiries, lead pipeline and follow-up.</p><p><a class="module-link" href="/surya/crm/">Open CRM</a></p>'));
assert.match(readFileSync(resolve(crm,'index.html'),'utf8'),/noindex,nofollow,noarchive/);
function walk(dir){return readdirSync(dir).flatMap(n=>{const p=resolve(dir,n),s=lstatSync(p);assert.ok(!s.isSymbolicLink());return s.isDirectory()?walk(p):[relative(site,p)];});}
const files=walk(site).sort().map(path=>({path,sha256:sha(resolve(site,path))}));
const additions=['surya/crm/index.html','surya/crm/crm.css','surya/crm/crm.js'];
assert.deepEqual(files.map(x=>x.path),[...prior.files.map(x=>x.path),...additions].sort());
for(const f of prior.files)if(f.path!=='surya/index.html')assert.equal(sha(resolve(site,f.path)),f.sha256,'Existing Hosting bytes changed: '+f.path);
const publicEnquiryRewrite={source:'/api/public-enquiry',function:{functionId:'admissionsPublicEnquiry',region:'asia-south1'}};
const config={hosting:{...original.hosting,public:'site',rewrites:[...original.hosting.rewrites,publicEnquiryRewrite,...productionCrmRoutes.map(source=>({source,function:{functionId:'admissionsCrm',region:'asia-south1'}}))]},functions:owner.functions.map(f=>({...f,source:'functions'}))};
assert.equal(config.functions.length,1);assert.equal(config.functions[0].codebase,'admissions-owner');
assert.equal(config.hosting.rewrites.length,2+productionCrmRoutes.length);
assert.equal(new Set(config.hosting.rewrites.map(x=>x.source)).size,config.hosting.rewrites.length);
assert.deepEqual(config.hosting.rewrites.find(x=>x.source==='/api/public-enquiry'),publicEnquiryRewrite);
const manifest={...prior,mode:'PRODUCTION_CRM_CANDIDATE_ONLY',adminFiles:[...prior.adminFiles,...additions],existingRewrite:config.hosting.rewrites,files,productionAuthorized:false,enterprisePublicationAuthorized:false,deployAuthorized:false,cloudDeploymentAuthorized:false};
const search=validateArtifact('admissions',site,manifest,config);
assert.deepEqual(search.urls,previous.urls);assert.equal(search.sitemapHash,previous.sitemapHash);assert.equal(search.robotsHash,previous.robotsHash);
write(resolve(out,'hosting-manifest.json'),manifest);
write(resolve(out,'search-report.json'),search);
// Proposal is intentionally not firebase.json and contains no activation settings.
// No automatic index changes; these shapes require approval against live indexes.
const idx=(collectionGroup,fields)=>({collectionGroup,queryScope:'COLLECTION',fields:fields.map(([fieldPath,order])=>({fieldPath,order}))});
const asc='ASCENDING',desc='DESCENDING';
write(resolve(out,'index-proposal.json'),{status:'PROPOSED_NOT_DEPLOYABLE',indexes:[
 idx('leads',[['scopeKey',asc],['lastInquiryAt',desc]]),
 idx('leads',[['scopeKey',asc],['status',asc],['lastInquiryAt',desc]]),
 idx('leads',[['scopeKey',asc],['workflow.bucket',asc],['workflow.nextFollowUpAt',asc]]),
 idx('publicEnquiries',[['origin',asc],['version',asc],['state',asc],['receivedAt',desc]]),
 idx('auditLogs',[['tenantId',asc],['entityReference',asc],['occurredAt',desc]]),
 idx('leads',[['scopeKey',asc],['interestTrack',asc],['lastInquiryAt',desc]]),
 idx('leads',[['scopeKey',asc],['status',asc],['interestTrack',asc],['lastInquiryAt',desc]]),
 idx('leads',[['scopeKey',asc],['workflow.bucket',asc],['interestTrack',asc],['workflow.nextFollowUpAt',asc]]),
 idx('publicEnquiries',[['origin',asc],['version',asc],['state',asc],['programme',asc],['receivedAt',desc]])
],fieldOverrides:[]});
// TTL is eventual; source and every CRM descendant have independent expiry.
 // Use a CRM-specific field on shared auditLogs so existing audit events are unaffected.
 write(resolve(out,'retention-proposal.json'),{status:'PROPOSED_NOT_DEPLOYABLE',policies:[
 ...['publicEnquiries','publicEnquiryRateLimits','leads','inquiries','admissionCases'].map(collectionGroup=>({collectionGroup,field:'expiresAt'})),
 {collectionGroup:'auditLogs',field:'crmExpiresAt'}
 ],sourceExpiryInherited:true,sharedAuditEventsWithoutCrmExpiryUnaffected:true,requiresCollectionGroupImpactReview:true});
 write(resolve(out,'firebase-config-proposal.json'),config);
write(resolve(out,'release-review.json'),{mode:'BUILD_ONLY',sourceHead:head,targetProject:'tiny-steps-admissions',targetUrl:'https://admissions.tinystepslearning.com/surya/crm/',productionAuthorized:false,deployAuthorized:false,publicSearchPreserved:true,functionsPackaged:true,hostingPackaged:true,existingOwnerFunctionPreserved:true,existingPublicEnquiryRewritePreserved:true,adminOnly:true,physicalAdminIntakeCandidate:true,physicalPublicWebSubmission:false,required:['exact-head CI acceptance','approved canonical registry and current scope binding','approved contact access and retention','provisioned runtime identity and secret access','live index and TTL verification','explicit activation and live acceptance']});
console.log('Production-target CRM Hosting and Functions candidate assembled; public search bytes preserved. No deployment or live authority.');

 // Hosting-only dashboard review, derived from the exact production UI.
 // No deployed CRM function, credentials, fixture contact data or live data access.
 const reviewDir=resolve(out,'review'),reviewSite=resolve(reviewDir,'site');
 rmSync(reviewDir,{recursive:true,force:true});mkdirSync(reviewDir,{recursive:true});cpSync(site,reviewSite,{recursive:true});
 const reviewJs=resolve(reviewSite,'surya/crm/crm.js');
 let js=readFileSync(reviewJs,'utf8');
 const replace=(a,b)=>{assert.equal(js.split(a).length,2,'Review transform anchor changed: '+a.slice(0,80));js=js.replace(a,b);};
 const apiStart=js.indexOf('async function api(op,data){'),apiEnd=js.indexOf('function acceptSession(data)',apiStart);
 assert.ok(apiStart>=0&&apiEnd>apiStart);
 js=js.slice(0,apiStart)+`const reviewApi=createReviewApi();
 async function api(op,data){return reviewApi(op,data,context?.scope.channel??'online');}
 `+js.slice(apiEnd);
 replace("try{const saved=sessionStorage.getItem(journalKey);if(saved)pending=recoveryReference(JSON.parse(saved));}catch{journalUnavailable=true;}","// Review never loads a production mutation journal.");
 replace("if(pending||journalUnavailable)throw Error('Resolve the pending request first');savePending({channel:context.scope.channel,op,data});recovery();await retry();","msg(op==='deliver-online-source'?'Preview: enquiry would be imported into the lead directory. No record created.':'Preview: workflow selection only. No record updated.');");
 replace("b.type='button';b.addEventListener","b.type='button';if(text==='Import lead')b.textContent='Preview import';b.addEventListener");
 replace("$('update-form').hidden=r.workflow.bucket==='closed';","$('update-form').hidden=r.workflow.bucket==='closed';$('save').textContent='Preview update';");
 replace("$('physical-form').reset();view='leads';setTab();","$('physical-form').reset();for(const e of $('physical-form').elements)e.disabled=e.type!=='submit';$('physical-form').querySelector('button[type=submit]').textContent='Preview enquiry';view='leads';setTab();");
 const physicalStart=js.indexOf("$('physical-form').addEventListener('submit',"),physicalEnd=js.indexOf("$('leads-tab').addEventListener",physicalStart);
 assert.ok(physicalStart>=0&&physicalEnd>physicalStart);
 js=js.slice(0,physicalStart)+"$('physical-form').addEventListener('submit',e=>{e.preventDefault();msg('Preview: physical enquiry entry. No family data is collected or stored.');});\n"+js.slice(physicalEnd);
 replace("msg('Page refreshed.');","msg('');");
 replace("msg('Sign in to manage enquiries.');","msg('Sign in to review the dashboard.');");
 const adapter=readFileSync(resolve(root,'infrastructure/admissions/owner-portal/crm/review-adapter.js'),'utf8');
 replace('const commandCentre=createCommandCentre();',"const commandCentre=createCommandCentre();\nconst reviewShell=createAdminShell({mountSearch,onShowCrm:()=>commandCentre.show(context.scope.channel),onHideCrm:()=>commandCentre.hide(),onSignOut:()=>{reviewApi('logout',{});clearSession();}});");
 replace('function clearSession(){commandCentre.hide();','function clearSession(){reviewShell.leave();commandCentre.hide();');
 replace('setScope();recovery();}', 'setScope();recovery();reviewShell.enter(data.owner);}');
 replace("try{const cfg=await fetch('/__/firebase/init.json'", "try{$('auth-progress').hidden=false;$('auth-stage').textContent='Connecting securely…';$('sign-in').setAttribute('aria-busy','true');$('sign-in-button').textContent='Signing in…';msg('');const cfg=await fetch('/__/firebase/init.json'");
 replace("const r=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key='", "$('auth-stage').textContent='Signing in…';const r=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key='");
 replace("const token=(await r.json()).idToken;acceptSession(await api('login',{idToken:token}));", "const token=(await r.json()).idToken;$('password').value='';$('auth-stage').textContent='Verifying administrator access…';acceptSession(await api('login',{idToken:token}));");
 replace("}finally{$('password').value='';}","}finally{$('password').value='';$('auth-progress').hidden=true;$('sign-in').removeAttribute('aria-busy');$('sign-in-button').textContent='Sign in';}");
 const sharedShell=readFileSync(resolve(root,'infrastructure/admissions/owner-portal/crm/admin-shell.js'),'utf8');
 writeFileSync(reviewJs,"import {mountSearch} from '/surya/portal.js';\n"+sharedShell+'\n'+adapter+'\n'+js);
 execFileSync(process.execPath,['--check',reviewJs],{stdio:'inherit'});
 const reviewHtml=resolve(reviewSite,'surya/crm/index.html');
 let html=readFileSync(reviewHtml,'utf8');
 const banner='<span id="admin-mode" class="page-label">Admin workspace</span>';
 assert.equal(html.split(banner).length,2);
 html=html.replace(banner,'<span id="admin-mode" class="page-label">Preview · sample data only</span>');
 html=html.replace('<p>Use your existing Admissions account.</p>','<p>Use your existing Admissions account to review the interface. Live CRM operations are disabled.</p>');
 // Reuse the exact overview and aggregate-search markup from the owner portal.
 const portalReview=readFileSync(resolve(reviewSite,'surya/index.html'),'utf8');
 const from=portalReview.indexOf('<section id="overview-panel"'),until=portalReview.indexOf('<button id="sign-out"',from);
 assert.ok(from>=0&&until>from);
 let overview=portalReview.slice(from,until);
 overview=overview.replace('href="/surya/crm/">Open CRM','href="/surya/crm/" data-view="crm">Open CRM').replace('href="#search-intelligence">View search intelligence','href="/surya/#search-intelligence" data-view="search">View search intelligence');
 const htmlReplace=(a,b)=>{assert.equal(html.split(a).length,2,'Unified review markup anchor changed');html=html.replace(a,b);};
 htmlReplace('<nav aria-label="Administration"><a href="/surya/">Overview</a><a href="/surya/crm/" aria-current="page">CRM</a><a href="/surya/#search-intelligence">Search intelligence</a></nav>','<nav id="admin-navigation" aria-label="Administration" hidden><span class="nav-section">WORKSPACE</span><a href="/surya/" data-view="overview"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/></svg><span>Overview</span></a><a href="/surya/crm/" data-view="crm"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 5h18v14H3zM3 9h18M9 9v10M13 13h5M13 16h3"/></svg><span>CRM</span></a><a href="/surya/#search-intelligence" data-view="search"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4v16h16M8 15l4-5 4 3 4-7"/></svg><span>Search intelligence</span></a></nav>');
 htmlReplace('<button id="logout" type="button" class="secondary">Sign out</button>','');
 htmlReplace('</span></header>','</span><button id="logout" type="button" class="secondary" hidden>Sign out</button></header>');
 htmlReplace('<button id="sign-in-button">Sign in</button>','<button id="sign-in-button">Sign in</button><div id="auth-progress" class="auth-progress" hidden><span class="auth-spinner" aria-hidden="true"></span><span id="auth-stage" role="status">Signing in…</span></div>');
 htmlReplace('<body><main>','<body class="unified-admin"><main id="admin-shell">');
 htmlReplace('<section id="workspace" hidden>','<section id="workspace" hidden>'+overview+'<section id="crm-view" hidden>');
 htmlReplace('</section></section></main></body></html>','</section></section></section></main></body></html>');
 writeFileSync(reviewHtml,html);
 writeFileSync(resolve(reviewSite,'surya/index.html'),html);
 const sharedCss=readFileSync(resolve(root,'infrastructure/admissions/owner-portal/web/portal.css'),'utf8');
 const sharedStart=sharedCss.indexOf('/* Shared administration design:');
 assert.ok(sharedStart>=0);
 const reviewCss=resolve(reviewSite,'surya/crm/crm.css');
 writeFileSync(reviewCss,readFileSync(reviewCss,'utf8')+'\n'+sharedCss.slice(sharedStart));
 if(html.includes('id="video-library"')){
  const start=portalReview.indexOf('<section id="video-library"'),end=portalReview.indexOf('<section id="search-intelligence"',start),styleStart=sharedCss.indexOf('\n#video-library{');
  assert.ok(start>=0&&end>start&&styleStart>=0);
  const patched=patchUnifiedVideoPortal({html,js:readFileSync(reviewJs,'utf8'),css:readFileSync(reviewCss,'utf8'),video:portalReview.slice(start,end),videoCss:sharedCss.slice(styleStart)});
  writeFileSync(reviewHtml,patched.html);writeFileSync(resolve(reviewSite,'surya/index.html'),patched.html);writeFileSync(reviewJs,patchUnifiedPersistentSession(patched.js));writeFileSync(reviewCss,patched.css);
  execFileSync(process.execPath,['--check',reviewJs],{stdio:'inherit'});
 }
 // The unified review has an authenticated video module. Preserve its already-live draft-mode routes, without enabling publication or CRM mutations.
 const videoRewrites=[['/surya/api/videos','admissionsVideoAdmin'],['/videos/sri-raama','admissionsPublicVideos'],['/videos/sri-raama/**','admissionsPublicVideos']].map(([source,functionId])=>({source,function:{functionId,region:'asia-south1'}}));
 assert.ok(html.includes('id="video-library"'),'Video module missing from unified review');
 const reviewConfig={hosting:{...original.hosting,public:'site',rewrites:[...original.hosting.rewrites,publicEnquiryRewrite,...videoRewrites]}};
 assert.equal(new Set(reviewConfig.hosting.rewrites.map(r=>r.source)).size,reviewConfig.hosting.rewrites.length);
 const reviewFiles=files.map(f=>({...f,sha256:sha(resolve(reviewSite,f.path))}));
 for(const f of files)if(!['surya/index.html','surya/crm/index.html','surya/crm/crm.js','surya/crm/crm.css'].includes(f.path))assert.equal(sha(resolve(reviewSite,f.path)),f.sha256);
 const reviewManifest={...manifest,mode:'ADMIN_CRM_READ_ONLY_REVIEW',existingRewrite:reviewConfig.hosting.rewrites,files:reviewFiles,customerDataEnabled:false,unifiedAdminReview:true,sessionPersistence:'firebase-refresh-credential-indexeddb-owner-reverified',productionAuthorized:false,deployAuthorized:false};
 const reviewSearch=validateArtifact('admissions',reviewSite,reviewManifest,reviewConfig);
 assert.deepEqual(reviewSearch.urls,previous.urls);assert.equal(reviewSearch.sitemapHash,previous.sitemapHash);assert.equal(reviewSearch.robotsHash,previous.robotsHash);
 write(resolve(reviewDir,'firebase.json'),reviewConfig);
 write(resolve(reviewDir,'manifest.json'),reviewManifest);
 write(resolve(reviewDir,'search-report.json'),reviewSearch);
 console.log('CRM visual review Hosting candidate prepared; existing public enquiry rewrite retained; no CRM network operations.');

 // CRM-L03: promote the verified responsive shell to the production candidate
 // without promoting the fictional transport, or enabling any production flags.
 const videoStart=html.indexOf('<section id="video-library"'),videoEnd=html.indexOf('<section id="search-intelligence"',videoStart);
 assert.ok(videoStart>=0&&videoEnd>videoStart,'Missing review video markup');
 const productionShellHtml=html.slice(0,videoStart)+html.slice(videoEnd);
 const productionHtml=productionShellHtml.replace('<span id="admin-mode" class="page-label">Preview · sample data only</span>','<span id="admin-mode" class="page-label">Admin · secure CRM</span>')
  .replace('<p>Use your existing Admissions account to review the interface. Live CRM operations are disabled.</p>','<p>Use your existing Admissions account to access the secure workspace.</p>')
  .replace('<span>Enquiry intake</span><strong>Not enabled</strong><small>Production intake remains disabled</small>','<span>CRM access</span><strong>Authorized</strong><small>Website intake status is not measured here</small>');
 assert.ok(!productionHtml.includes('Preview · sample data only')&&!productionHtml.includes('Production intake remains disabled'));
 assert.ok(!productionHtml.includes('id="video-library"')&&!productionHtml.includes('data-view="videos"'),'Held CRM cookie shell must not expose unauthorised video navigation');
 writeFileSync(resolve(site,'surya/index.html'),productionHtml);
 writeFileSync(resolve(crm,'index.html'),productionHtml);
 cpSync(reviewCss,resolve(crm,'crm.css'));
 let productionJs=readFileSync(resolve(root,'infrastructure/admissions/owner-portal/crm/crm.js'),'utf8');
 const productionReplace=(a,b)=>{assert.equal(productionJs.split(a).length,2,'Production shell anchor changed: '+a.slice(0,90));productionJs=productionJs.replace(a,b);};
 productionReplace('const commandCentre=createCommandCentre();',"const commandCentre=createCommandCentre();\nconst adminShell=createAdminShell({mountSearch,onShowCrm:()=>{commandCentre.show(context.scope.channel);if(!busy)run(()=>loadPage());},onHideCrm:()=>{commandCentre.hide();clearDetail();$('physical-form').reset();},onSignOut:()=>{clearSession();run(restoreSession);}});");
 productionReplace('function clearSession(){commandCentre.hide();','function clearSession(){adminShell.leave();commandCentre.hide();');
 productionReplace('function acceptSession(data){if(!data?.context',"function acceptSession(data){const owner=data?.context?.owner;if(typeof owner?.displayName!=='string'||!owner.displayName.trim()||owner.displayName.length>100)throw Error('Administrator authorization unavailable.');if(!data?.context");
 productionReplace('setScope();recovery();}', 'setScope();recovery();adminShell.enter(owner);}');
 productionReplace("const e=Error(r.status===503?", "if([403,503].includes(r.status)&&!['login','session','logout'].includes(op)){try{const checked=await api('session',{}),active=(checked.context?.availableScopes??[checked.context]).find(c=>c?.scope?.channel===context?.scope.channel);if(!active||active.scope.organisationId!==context?.scope.organisationId||active.bindingRevision!==context?.bindingRevision)throw Error('Scope changed');}catch{clearSession();throw Error('Administrator access could not be revalidated. Sign in again.');}}const e=Error(r.status===503?");
 productionReplace("finally{busy=false;$('sign-in-button').disabled=false;recovery();}", "finally{busy=false;$('sign-in-button').disabled=false;if($('crm-view').hidden){clearDetail();$('physical-form').reset();}recovery();}");
 productionReplace("try{const cfg=await fetch('/__/firebase/init.json'", "try{$('auth-progress').hidden=false;$('auth-stage').textContent='Connecting securely…';$('sign-in').setAttribute('aria-busy','true');$('sign-in-button').textContent='Signing in…';msg('');const cfg=await fetch('/__/firebase/init.json'");
 productionReplace("const r=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key='", "$('auth-stage').textContent='Signing in…';const r=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key='");
 productionReplace("const token=(await r.json()).idToken;acceptSession(await api('login',{idToken:token}));$('sign-in').reset();await loadPage();", "const token=(await r.json()).idToken;$('password').value='';$('auth-stage').textContent='Verifying administrator access…';acceptSession(await api('login',{idToken:token}));$('sign-in').reset();if(!$('crm-view').hidden)await loadPage();");
 productionReplace("}finally{$('password').value='';}","}finally{$('password').value='';$('auth-progress').hidden=true;$('sign-in').removeAttribute('aria-busy');$('sign-in-button').textContent='Sign in';}");
 productionReplace("run(async()=>{try{acceptSession(await api('session',{}));await loadPage();if(journalUnavailable)msg('Recovery storage unavailable. Updates are blocked.');else if(pending)msg('An earlier update needs recovery. Retry the original request.');}catch{if(!context)msg('Sign in to manage enquiries.');else msg('Directory unavailable. Refresh to retry.');}});", "async function restoreSession(){ $('auth-progress').hidden=false;$('auth-stage').textContent='Checking secure session…';try{acceptSession(await api('session',{}));if(!$('crm-view').hidden)await loadPage();if(journalUnavailable)msg('Recovery storage unavailable. Updates are blocked.');else if(pending)msg('An earlier update needs recovery. Retry the original request.');}catch(e){if(!context){clearSession();msg(e?.message?.includes('unavailable')?'CRM service unavailable. Check connection or try signing in again.':'Sign in to manage enquiries.');}else msg('Directory unavailable. Refresh to retry.');}finally{$('auth-progress').hidden=true;}}\nrun(restoreSession);");
 const productionClient="import {mountSearch} from '/surya/portal.js';\n"+sharedShell+'\n'+productionJs;
 assert.doesNotMatch(productionClient,/createReviewApi|fictional-token|Preview import/);
 writeFileSync(resolve(crm,'crm.js'),productionClient);
 execFileSync(process.execPath,['--check',resolve(crm,'crm.js')],{stdio:'inherit'});
 const unifiedFiles=files.map(f=>({...f,sha256:sha(resolve(site,f.path))}));
 for(const f of files)if(!['surya/index.html','surya/crm/index.html','surya/crm/crm.js','surya/crm/crm.css'].includes(f.path))assert.equal(sha(resolve(site,f.path)),f.sha256);
 const unifiedManifest={...manifest,files:unifiedFiles,unifiedAdminProductionCandidate:true,sessionPersistence:'secure-http-only-firebase-cookie',productionAuthorized:false,deployAuthorized:false};
 const unifiedSearch=validateArtifact('admissions',site,unifiedManifest,config);
 assert.deepEqual(unifiedSearch.urls,previous.urls);assert.equal(unifiedSearch.sitemapHash,previous.sitemapHash);assert.equal(unifiedSearch.robotsHash,previous.robotsHash);
 write(resolve(out,'hosting-manifest.json'),unifiedManifest);write(resolve(out,'search-report.json'),unifiedSearch);
 const releaseReview=json(resolve(out,'release-review.json'));write(resolve(out,'release-review.json'),{...releaseReview,unifiedAdminProductionCandidate:true,secureSessionCookie:true,fixtureFallback:false,unifiedVideoAuthenticationReconciled:false,productionAuthorized:false,deployAuthorized:false});
 console.log('Unified production CRM candidate assembled with real API transport; activation remains disabled.');
