// Final exact-head offline evidence gate. No cloud calls or deployment authority.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,readdirSync,lstatSync} from 'node:fs';
import {resolve,relative,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {validateArtifact} from './search-release.mjs';
import {eligibleRoutes,insertTag,extendHosting} from './prepare-native-analytics-release.mjs';
import {productionCrmRoutes} from '../infrastructure/admissions/owner-portal/functions/crm-production-http.mjs';
import {videoSessionRoutes} from '../infrastructure/admissions/owner-portal/functions/video-cookie-session.mjs';
import {approvedPublicScholarship} from './sri-raama-homepage-public.mjs';
import {platforms} from '../packages/analytics/ga01-policy.mjs';

const head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const root=resolve('release-evidence');
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const sha=b=>createHash('sha256').update(b).digest('hex');
const base=resolve(root,'admissions-hosting-release'),crm=resolve(root,'admissions-crm-production'),joint=resolve(root,'admissions-video-release'),analytics=resolve(root,'native-analytics-admissions-joint');
const sourceConfig=read('firebase.admissions-multibrand-public.json');
function walk(dir){const files=[];function visit(d){for(const name of readdirSync(d)){const p=resolve(d,name),s=lstatSync(p);assert.ok(!s.isSymbolicLink(),'Unexpected symlink');if(s.isDirectory())visit(p);else{assert.ok(s.isFile());files.push(relative(dir,p).split(sep).join('/'));}}}visit(dir);return files.sort();}
function inspect(label,dir,manifestName,config){
 const manifest=read(resolve(dir,manifestName)),site=resolve(dir,'site');
 assert.equal(manifest.sourceHead,head,label+' stale manifest');
 assert.equal(manifest.productionAuthorized,false);assert.equal(manifest.deployAuthorized,false);
 for(const k of ['enterprisePublicationAuthorized','cloudDeploymentAuthorized','stagingAuthorized','videoCookieActivationAuthorized'])assert.notEqual(manifest[k],true,label+' '+k);
 const paths=manifest.files.map(f=>f.path).sort();assert.deepEqual(walk(site),paths,label+' inventory mismatch');
 const search=validateArtifact('admissions',site,manifest,config);
 assert.equal(search.manifestFilesVerified,paths.length);
 assert.equal(manifest.indexable,33);assert.equal(manifest.held,1);
 const raw=p=>readFileSync(resolve(site,p));
 return {label,manifest,config,search,paths,raw,hashes:new Map(manifest.files.map(f=>[f.path,f.sha256]))};
}
const variants=[
 inspect('informational',base,'manifest.json',sourceConfig),
 inspect('owner-review',resolve(crm,'review'),'manifest.json',read(resolve(crm,'review/firebase.json'))),
 inspect('crm-only',crm,'hosting-manifest.json',read(resolve(crm,'firebase-config-proposal.json'))),
 inspect('joint-crm-video',joint,'joint-admin-manifest.json',read(resolve(joint,'firebase-config-proposal.json'))),
 inspect('joint-native-analytics',analytics,'manifest.json',read(resolve(analytics,'hosting-proposal.json')))
];
const [pub,review,real,combined,tagged]=variants;
const adminAdd=['surya/crm/crm.css','surya/crm/crm.js','surya/crm/index.html'];
const allowedAdmin=new Set([...adminAdd,'surya/index.html','surya/portal.js','surya/portal.css']);
const combinedPaths=[...pub.paths,...adminAdd].sort();
for(const v of variants.slice(1)){
 assert.deepEqual(v.paths,combinedPaths,v.label+' unexpected file paths');
 assert.equal(v.search.sitemapHash,pub.search.sitemapHash);assert.equal(v.search.robotsHash,pub.search.robotsHash);
 assert.deepEqual(Object.keys(v.search.urls).sort(),Object.keys(pub.search.urls).sort());
}
for(const v of [review,real,combined])for(const p of pub.paths)if(!allowedAdmin.has(p))assert.equal(v.hashes.get(p),pub.hashes.get(p),v.label+' changed public file '+p);
const jointChanges=combined.paths.filter(p=>combined.hashes.get(p)!==real.hashes.get(p));
// Shared video styles already exist in the CRM-only shell; preserve their bytes.
assert.deepEqual(jointChanges,['surya/crm/crm.js','surya/crm/index.html','surya/index.html']);
assert.equal(combined.hashes.get('surya/crm/crm.css'),real.hashes.get('surya/crm/crm.css'));
const rewrite=(source,functionId)=>({source,function:{functionId,region:'asia-south1'}});
const baseRoutes=[rewrite('/surya/api/session','admissionsOwnerSession')],intake=rewrite('/api/public-enquiry','admissionsPublicEnquiry');
const legacyVideo=[rewrite('/surya/api/videos','admissionsVideoAdmin'),rewrite('/videos/sri-raama','admissionsPublicVideos'),rewrite('/videos/sri-raama/**','admissionsPublicVideos')];
const productionRoutes=[...baseRoutes,intake,...productionCrmRoutes.map(p=>rewrite(p,'admissionsCrm'))];
assert.deepEqual(pub.config.hosting.rewrites,baseRoutes);
assert.deepEqual(review.config.hosting.rewrites,[...baseRoutes,intake,...legacyVideo]);
assert.deepEqual(real.config.hosting.rewrites,productionRoutes);
assert.deepEqual(combined.config.hosting.rewrites,[...productionRoutes,...legacyVideo,...videoSessionRoutes.map(p=>rewrite(p,'admissionsVideoSessionAdmin'))]);
assert.equal(new Set(combined.config.hosting.rewrites.map(x=>x.source)).size,combined.config.hosting.rewrites.length);
for(const v of variants)assert.deepEqual(v.manifest.existingRewrite,v.config.hosting.rewrites,v.label+' manifest/config mismatch');
for(const v of [review,real,combined,tagged]){
 assert.deepEqual(v.config.hosting.redirects,pub.config.hosting.redirects);
 assert.equal(v.config.hosting.trailingSlash,pub.config.hosting.trailingSlash);
}
assert.deepEqual(combined.config.hosting, {...real.config.hosting,rewrites:combined.config.hosting.rewrites});
const eligible=eligibleRoutes('admissions',Object.keys(combined.search.urls));
assert.deepEqual(tagged.manifest.nativeAnalyticsCandidate.routes,eligible);
assert.equal(tagged.manifest.nativeAnalyticsCandidate.liveTransmissionVerified,false);
assert.equal(tagged.manifest.nativeAnalyticsCandidate.liveSourceReconciled,false);
assert.equal(tagged.manifest.nativeAnalyticsCandidate.container,platforms.admissions.container);
assert.equal(tagged.manifest.nativeAnalyticsCandidate.measurement,platforms.admissions.measurement);
const taggedPaths=new Set(eligible.map(p=>p.slice(1)+'index.html'));
for(const p of combined.paths){
 const original=combined.raw(p);
 const expected=taggedPaths.has(p)?Buffer.from(insertTag(original.toString('utf8'),'admissions')):original;
 assert.equal(tagged.hashes.get(p),sha(expected),'Unexpected analytics byte change '+p);
}
const expectedAnalytics=extendHosting(combined.config,'admissions',eligible);
assert.deepEqual(tagged.config,{hosting:{...expectedAnalytics.hosting,public:'site'}});
for(const v of variants){
 for(const p of v.paths.filter(p=>p.endsWith('.html')&&!p.startsWith('surya/'))){
  const html=v.raw(p).toString('utf8');
  assert.doesNotMatch(html,/__owner-review\.css|Synthetic local review|Owner review · Applications closed/);
  if(p==='sri-raama/index.html')assert.ok(html.includes(approvedPublicScholarship),v.label+' approved scholarship mismatch');
  else assert.doesNotMatch(html,/id="merit-scholarships"/,v.label+' unexpected scholarship');
 }
}
const jointRelease=read(resolve(joint,'release-review.json'));
assert.equal(jointRelease.sourceHead,head);assert.equal(jointRelease.publicationLinksPrepared,false);assert.equal(jointRelease.publicationEnabled,false);assert.equal(jointRelease.videoCookieActivationAuthorized,false);
assert.equal(jointRelease.productionAuthorized,false);assert.equal(jointRelease.deployAuthorized,false);
const browser=read(resolve(joint,'joint-admin-browser-acceptance.json'));
assert.equal(browser.mode,'INTERCEPTED_FICTIONAL_BROWSER_ONLY');assert.equal(browser.productionAuthorized,false);
assert.deepEqual(browser.results.map(x=>x.width).sort((a,b)=>a-b),[390,768,1440]);
for(const x of browser.results)for(const key of ['jointCookieVideoSession','renewalAfterCookieExpiry','videoSessionExpiryChecked','oneLogin','cookieSessionRestore','signOut'])assert.equal(x[key],true,key);
const commercial=read(resolve(base,'r06-commercial-acceptance.json'));
assert.equal(commercial.sourceHead,head);assert.equal(commercial.deployAuthorized,false);assert.equal(commercial.rows.length,102);
const analyticsBrowser=read(resolve(analytics,'offline-browser-acceptance.json'));
assert.equal(analyticsBrowser.sourceHead,head);assert.equal(analyticsBrowser.offlineChecksPassed,true);assert.equal(analyticsBrowser.realGoogleRequestsSent,false);assert.equal(analyticsBrowser.liveTransmissionVerified,false);assert.equal(analyticsBrowser.deployAuthorized,false);
const report={mode:'CONSOLIDATED_OFFLINE_RELEASE_REVIEW',sourceHead:head,variants:variants.map(v=>({name:v.label,files:v.paths.length,indexable:v.manifest.indexable,held:v.manifest.held,rewrites:v.config.hosting.rewrites.length,headers:v.config.hosting.headers.length,redirects:v.config.hosting.redirects.length})),jointAdminChangedFiles:jointChanges,analyticsTaggedPages:eligible.length,commercialViewportChecks:commercial.rows.length,jointAdminViewportChecks:browser.results.length,analyticsHttpChecks:analyticsBrowser.rows.length,approvedScholarshipPreserved:true,privateReviewExcluded:true,sourceReconciled:false,liveBaselineVerified:false,stagingAuthorized:false,productionAuthorized:false,deployAuthorized:false,blockers:['Fresh authenticated live inventory and byte/source comparison (including runtime init and IndexNow)','Reconcile actual live CRM/enquiry/video service contracts and activation gates; approved registry, binding, runtime identity, privacy and retention','Verify real GTM container configuration, native event and consent behavior; Academy student-data boundary','Independent exact-head CI and manual browser/visual/security acceptance','Approved main-only staging controller and rollback procedure; no Admissions stage or promote authority']};
writeFileSync(resolve(root,'admissions-release-consolidation.json'),JSON.stringify(report,null,2)+'\n');
console.log('Consolidated offline review: '+JSON.stringify({sourceHead:head,variants:report.variants,analyticsTaggedPages:eligible.length,commercialViewportChecks:commercial.rows.length,jointAdminViewportChecks:browser.results.length,deployAuthorized:false}));
