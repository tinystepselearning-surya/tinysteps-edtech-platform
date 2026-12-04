// Local source-derived review only. No cloud access or release authorization.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {validateArtifact} from './search-release.mjs';
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const root=resolve('release-evidence/admissions-crm-production/review');
const base=resolve('release-evidence/admissions-hosting-release');
const manifest=read(resolve(root,'manifest.json'));
const publicManifest=read(resolve(base,'manifest.json'));
const config=read(resolve(root,'firebase.json'));
const head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
assert.equal(manifest.sourceHead,head);
assert.equal(publicManifest.sourceHead,head);
assert.equal(manifest.mode,'ADMIN_CRM_READ_ONLY_REVIEW');
assert.equal(manifest.customerDataEnabled,false);
assert.equal(manifest.unifiedAdminReview,true);
assert.equal(manifest.sessionPersistence,'firebase-refresh-credential-indexeddb-owner-reverified');
assert.equal(manifest.productionAuthorized,false);
assert.equal(manifest.deployAuthorized,false);
assert.deepEqual(Object.keys(config),['hosting']);
assert.equal(config.hosting.site,'tiny-steps-admissions');
const routes=[
 ['/surya/api/session','admissionsOwnerSession'],
 ['/api/public-enquiry','admissionsPublicEnquiry'],
 ['/surya/api/videos','admissionsVideoAdmin'],
 ['/videos/sri-raama','admissionsPublicVideos'],
 ['/videos/sri-raama/**','admissionsPublicVideos']
];
assert.deepEqual(config.hosting.rewrites,routes.map(([source,functionId])=>({source,function:{functionId,region:'asia-south1'}})));
assert.deepEqual(manifest.existingRewrite,config.hosting.rewrites);
const publicFiles=new Map(publicManifest.files.map(f=>[f.path,f.sha256]));
const reviewFiles=new Map(manifest.files.map(f=>[f.path,f.sha256]));
assert.deepEqual([...reviewFiles.keys()].sort(),[...publicFiles.keys(),'surya/crm/crm.css','surya/crm/crm.js','surya/crm/index.html'].sort());
for(const [path,hash] of publicFiles)if(!path.startsWith('surya/'))assert.equal(reviewFiles.get(path),hash,'Public byte change '+path);
const source=path=>readFileSync(resolve(root,'site',path),'utf8');
assert.equal(source('surya/index.html'),source('surya/crm/index.html'));
assert.match(source('surya/index.html'),/id="video-library"/);
assert.match(source('surya/crm/crm.js'),/createPersistentOwnerSession/);
assert.match(source('surya/crm/crm.js'),/reviewApi/);
const next=validateArtifact('admissions',resolve(root,'site'),manifest,config);
const prior=validateArtifact('admissions',resolve(base,'site'),publicManifest,read('firebase.admissions-multibrand-public.json'));
assert.equal(next.manifestFilesVerified,reviewFiles.size);
assert.deepEqual(next.urls,prior.urls);
assert.equal(next.robotsHash,prior.robotsHash);
assert.equal(next.sitemapHash,prior.sitemapHash);
const production=resolve('release-evidence/admissions-crm-production');
const heldManifest=read(resolve(production,'hosting-manifest.json'));
const heldConfig=read(resolve(production,'firebase-config-proposal.json'));
const heldRelease=read(resolve(production,'release-review.json'));
assert.equal(heldManifest.sourceHead,head);
assert.equal(heldManifest.mode,'PRODUCTION_CRM_CANDIDATE_ONLY');
assert.equal(heldManifest.unifiedAdminProductionCandidate,true);
assert.equal(heldManifest.sessionPersistence,'secure-http-only-firebase-cookie');
assert.equal(heldManifest.productionAuthorized,false);
assert.equal(heldManifest.deployAuthorized,false);
assert.equal(heldManifest.cloudDeploymentAuthorized,false);
assert.equal(heldRelease.secureSessionCookie,true);
assert.equal(heldRelease.fixtureFallback,false);
assert.equal(heldRelease.unifiedVideoAuthenticationReconciled,false);
assert.equal(heldRelease.productionAuthorized,false);
assert.equal(heldRelease.deployAuthorized,false);
const productionRoutes=heldConfig.hosting.rewrites;
assert.ok(productionRoutes.some(r=>r.source==='/api/public-enquiry'&&r.function?.functionId==='admissionsPublicEnquiry'));
assert.ok(productionRoutes.some(r=>r.function?.functionId==='admissionsCrm'));
assert.ok(!config.hosting.rewrites.some(r=>r.function?.functionId==='admissionsCrm'),'Production CRM rewrite leaked into deployed-style review');
assert.ok(!productionRoutes.some(r=>r.function?.functionId==='admissionsVideoAdmin'),'Video auth not reconciled with production CRM');
const heldHtml=readFileSync(resolve(production,'site/surya/index.html'),'utf8');
const heldJs=readFileSync(resolve(production,'site/surya/crm/crm.js'),'utf8');
assert.equal(heldHtml,readFileSync(resolve(production,'site/surya/crm/index.html'),'utf8'));
assert.doesNotMatch(heldHtml,/id="video-library"|data-view="videos"|Preview · sample data only/);
assert.doesNotMatch(heldJs,/createReviewApi|fictional-token|createPersistentOwnerSession|mountVideos/);
assert.match(heldJs,/credentials:'same-origin'/);
assert.match(heldJs,/X-CRM-CSRF/);
const heldSearch=validateArtifact('admissions',resolve(production,'site'),heldManifest,heldConfig);
assert.deepEqual(heldSearch.urls,prior.urls);
assert.equal(heldSearch.robotsHash,prior.robotsHash);
assert.equal(heldSearch.sitemapHash,prior.sitemapHash);
const report={mode:'SOURCE_DERIVED_HOSTING_REVIEW_ONLY',sourceHead:head,
 heldProductionCrm:{mode:'PRODUCTION_CRM_CANDIDATE_ONLY',files:heldSearch.manifestFilesVerified,session:'secure-http-only-firebase-cookie',fixtureFallback:false,videoAuthReconciled:false,productionAuthorized:false,deployAuthorized:false},
 publicFiles:publicFiles.size,reviewFiles:reviewFiles.size,publicSearchUnchanged:true,
 rewrites:routes.map(([source,functionId])=>({source,functionId,region:'asia-south1'})),
 adminFiles:manifest.files.filter(f=>f.path.startsWith('surya/')),
 crmReviewOnly:true,videoPublicationAuthorized:false,
 liveBaseline:'sites/tiny-steps-admissions/versions/f2e21da379dd2f57',
 unresolved:['Compare six administration file hashes against current live bytes','Reconcile Firebase initialisation and existing IndexNow entry','Compare REST Cloud Run targets with CLI function routes and exact ordered configuration','Reconcile live-only changes, actual runtime mode and analytics before staging','Reconcile video owner token lifecycle with cookie-based production CRM; no production video navigation or mutation authority yet'],
 sourceReconciled:false,stagingAuthorized:false,productionAuthorized:false,deployAuthorized:false};
writeFileSync(resolve(root,'canonical-source-review.json'),JSON.stringify(report,null,2)+'\n');
console.log('Source-derived review only: '+report.reviewFiles+' files, '+report.rewrites.length+' routes; no staging or deployment.');
