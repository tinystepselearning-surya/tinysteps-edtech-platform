// Build-only overlay on exact-head CRM candidate; never calls cloud or deploys.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {patchCookieVideoPortal} from './admissions-unified-video-portal.mjs';
import {validateArtifact} from './search-release.mjs';
import {addPlacementSection,allowPlacementDelivery,placementAsset,placementStyle,placementClient,placementCss} from './admissions-video-placement.mjs';
import {readFileSync,writeFileSync,cpSync,rmSync,mkdirSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),head=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
const source=resolve(root,'release-evidence/admissions-crm-production'),out=resolve(root,'release-evidence/admissions-video-release');
const read=p=>JSON.parse(readFileSync(p,'utf8')),write=(p,x)=>writeFileSync(p,JSON.stringify(x,null,2)+'\n');
const args=process.argv.slice(2);assert.ok(args.length===0||(args.length===1&&args[0]==='--publication-ready'),'Unknown build option');const publicationReady=args.length===1;
const prior=read(resolve(source,'release-review.json'));assert.equal(prior.sourceHead,head);assert.equal(prior.deployAuthorized,false);
const config=read(resolve(source,'firebase-config-proposal.json'));assert.ok(config.hosting.rewrites.some(r=>r.function.functionId==='admissionsCrm'));assert.ok(config.hosting.rewrites.some(r=>r.function.functionId==='admissionsOwnerSession'));
rmSync(out,{recursive:true,force:true});mkdirSync(out,{recursive:true});cpSync(resolve(source,'site'),resolve(out,'site'),{recursive:true});cpSync(resolve(source,'functions'),resolve(out,'functions'),{recursive:true});
const video=resolve(out,'video-functions');mkdirSync(video);const owner=resolve(root,'infrastructure/admissions/owner-portal/functions');
for(const n of ['package.json','package-lock.json','owner-session.mjs','video-library.mjs'])cpSync(resolve(owner,n),resolve(video,n));
cpSync(resolve(owner,'video-index.mjs'),resolve(video,'index.mjs'));
const rewrite=(source,functionId)=>({source,function:{functionId,region:'asia-south1'}});
config.hosting.rewrites.push(rewrite('/surya/api/videos','admissionsVideoAdmin'),rewrite('/videos/sri-raama','admissionsPublicVideos'),rewrite('/videos/sri-raama/**','admissionsPublicVideos'));
config.functions.push({source:'video-functions',codebase:'admissions-video',runtime:'nodejs22',ignore:['node_modules','.git','.env*','firebase-debug*.log']});
// The existing bearer endpoints remain unchanged. Package the held cookie
// transport independently, so a legacy video-only release cannot activate it.
const cookie=resolve(out,'video-session-functions');mkdirSync(cookie);
for(const n of ['package.json','package-lock.json','owner-session.mjs','video-library.mjs','video-cookie-session.mjs'])cpSync(resolve(owner,n),resolve(cookie,n));
cpSync(resolve(owner,'video-cookie-index.mjs'),resolve(cookie,'index.mjs'));
config.hosting.rewrites.push(rewrite('/surya/api/videos/session','admissionsVideoSessionAdmin'),rewrite('/surya/api/videos/session/operate','admissionsVideoSessionAdmin'));
config.functions.push({source:'video-session-functions',codebase:'admissions-video-session',runtime:'nodejs22',ignore:['node_modules','.git','.env*','firebase-debug*.log']});
assert.equal(new Set(config.hosting.rewrites.map(r=>r.source)).size,config.hosting.rewrites.length);
const site=resolve(out,'site'),admin=resolve(site,'surya'),crm=resolve(admin,'crm');
const sourceHtml=readFileSync(resolve(root,'infrastructure/admissions/owner-portal/web/index.html'),'utf8');
const sourceCss=readFileSync(resolve(root,'infrastructure/admissions/owner-portal/web/portal.css'),'utf8');
const start=sourceHtml.indexOf('<section id="video-library"'),end=sourceHtml.indexOf('<section id="search-intelligence"',start),style=sourceCss.indexOf('\n#video-library{');
assert.ok(start>=0&&end>start&&style>=0);
const joint=patchCookieVideoPortal({html:readFileSync(resolve(admin,'index.html'),'utf8'),js:readFileSync(resolve(crm,'crm.js'),'utf8'),css:readFileSync(resolve(crm,'crm.css'),'utf8'),video:sourceHtml.slice(start,end),videoCss:sourceCss.slice(style)});
writeFileSync(resolve(admin,'index.html'),joint.html);writeFileSync(resolve(crm,'index.html'),joint.html);writeFileSync(resolve(crm,'crm.js'),joint.js);writeFileSync(resolve(crm,'crm.css'),joint.css);
execFileSync(process.execPath,['--check',resolve(crm,'crm.js')],{stdio:'inherit'});
const crmManifest=read(resolve(source,'hosting-manifest.json'));
assert.equal(crmManifest.sourceHead,head);assert.equal(crmManifest.deployAuthorized,false);
const changes=new Set(['surya/index.html','surya/crm/index.html','surya/crm/crm.js','surya/crm/crm.css']);
const jointFiles=crmManifest.files.map(f=>{
 const hash=createHash('sha256').update(readFileSync(resolve(site,f.path))).digest('hex');
 if(!changes.has(f.path))assert.equal(hash,f.sha256,'Unexpected cookie overlay file change '+f.path);
 return {...f,sha256:hash};
});
const jointManifest={...crmManifest,mode:'HELD_CRM_VIDEO_COOKIE_CANDIDATE',files:jointFiles,existingRewrite:config.hosting.rewrites,productionAuthorized:false,deployAuthorized:false,cloudDeploymentAuthorized:false,sessionPersistence:'secure-http-only-firebase-cookie',unifiedProductionVideoNavigation:true,videoCookieActivationAuthorized:false};
const jointSearch=validateArtifact('admissions',site,jointManifest,config);
const crmSearch=read(resolve(source,'search-report.json'));
assert.deepEqual(jointSearch.urls,crmSearch.urls);assert.equal(jointSearch.robotsHash,crmSearch.robotsHash);assert.equal(jointSearch.sitemapHash,crmSearch.sitemapHash);
write(resolve(out,'joint-admin-manifest.json'),jointManifest);
write(resolve(out,'joint-admin-search-report.json'),jointSearch);
const map=[['','homepage'],...['jee','neet','eapcet','mpc','bipc','mec','cec'].map(x=>['programmes/'+x,x]),['campus-life','campus-life'],['digital-learning','digital-learning'],['about-us','leadership'],['achievements','achievements'],...['kukatpally','nizampet','mehdipatnam','gudimalkapur','miyapur-ac','miyapur-girls'].map(x=>['campuses/'+x,x])];
const linked=[];
if(publicationReady){
 allowPlacementDelivery(config);
 writeFileSync(resolve(out,'site'+placementAsset),placementClient);writeFileSync(resolve(out,'site'+placementStyle),placementCss);
 for(const [route,label] of map){
  const path=resolve(out,'site/sri-raama',route,'index.html');if(!existsSync(path))continue;
  const html=readFileSync(path,'utf8');
  if(!/<meta name="robots" content="index,follow">/.test(html))continue;
  writeFileSync(path,addPlacementSection(html,label));linked.push(route);
 }
 assert.ok(linked.includes(''),'Homepage not mapped');
}
const robots=resolve(out,'site/robots.txt');if(publicationReady)writeFileSync(robots,readFileSync(robots,'utf8').trimEnd()+'\nSitemap: https://admissions.tinystepslearning.com/videos/sri-raama/sitemap.xml\n');
write(resolve(out,'firebase-config-proposal.json'),config);
write(resolve(out,'release-review.json'),{mode:'VIDEO_LIBRARY_CANDIDATE_ONLY',sourceHead:head,project:'tiny-steps-admissions',deployAuthorized:false,publicationEnabled:false,productionAuthorized:false,unifiedProductionVideoNavigation:true,videoCookieActivationAuthorized:false,jointAdminManifestAppliesBeforePublicationOverlay:true,publicationLinksPrepared:publicationReady,linkedRoutes:linked,requires:['exact-head acceptance','reconcile against deployed CRM/Hosting config','verify cookie-based joint UI, isolated service identity, separate CSRF secret and owner revocation before enabling','verify CRM session expiry and renewal policy','provision separate service accounts','verify Firestore and owner authentication','enable admin draft saving independently','verify consent policy and public watch pages before enabling publication']});
console.log('Video library candidate assembled; no deployment.');
