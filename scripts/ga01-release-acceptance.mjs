// Independent, read-only, fail-closed release evidence binding. No deployment or vendor requests.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync,readdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {platforms,eligiblePage} from '../packages/analytics/ga01-policy.mjs';
import {reviewRelease} from './ga01-release-review.mjs';
import {candidateHosting,moduleNames} from './ga01-admissions-release-candidate.mjs';
import {insertCandidate} from './ga01-analytics-candidate.mjs';
import {verifyManifestFiles,validateArtifact} from './search-release.mjs';
import {verifyAcademyIsolation,canonicalEntries} from './ga01-academy-isolation.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const json=p=>JSON.parse(readFileSync(p,'utf8'));
const digest=b=>createHash('sha256').update(b).digest('hex');
const hashJson=o=>digest(JSON.stringify(o));
const hashFile=p=>digest(readFileSync(p));
const held=o=>assert.equal(o.deployAuthorized,false,'Unexpected deployment authorization');
const sorted=x=>[...x].sort();
const unique=(actual,expected,message)=>{
 assert.equal(actual.length,new Set(actual).size,message+' duplicate');
 assert.deepEqual(sorted(actual),sorted(expected),message);
};
export function assertExactHead(head,...reports){
 assert.match(head,/^[a-f0-9]{40}$/,'Exact source revision required');
 for(const r of reports)assert.equal(r.sourceHead,head,'Evidence revision mismatch');
}
export function verifyBrowserMatrix(head,report,routes){
 assertExactHead(head,report);held(report);
 assert.equal(report.mode,'INTEGRATED_ARTIFACT_EMULATOR_BROWSER_NO_DEPLOYMENT');
 assert.equal(report.actualEmulatorHeadersVerified,true);
 assert.equal(report.actualVendorVerified,false);
 assert.equal(report.eligiblePages,routes.length);
 const choices=['decline','accept-withdraw','query-excluded'];
 unique(report.cases.map(x=>x.path+':'+x.choice),routes.flatMap(p=>choices.map(c=>p+':'+c)),'Integrated browser coverage');
 for(const c of report.cases){
  assert.equal(c.passed,true);
  assert.equal(c.mockedTagRequests,c.choice==='accept-withdraw'?1:0);
  assert.equal(c.actualVendorRequests,0);
 }
}
export function releaseExternalGates(platform){
 assert.ok(['admissions','academy','family'].includes(platform));
 return platform==='admissions'?[
  'CURRENT_OWNER_GTM_EXPORT_STATIC_SEMANTICS_AND_HASH',
  'APPROVED_ADULT_CONSENT_AND_PRIVACY_NOTICE',
  'APPROVED_COOKIE_LIFETIME_AND_RETENTION_POLICY',
  'GA4_PROPERTY_SETTINGS_AND_EXACT_DESTINATION',
  'AUTHENTICATED_CONTROLLED_PREVIEW_REAL_GOOGLE_REQUESTS_AND_COOKIES',
  'PRODUCTION_BASELINE_AND_ROLLBACK_IDENTIFIERS',
  'EXPLICIT_OWNER_RELEASE_APPROVAL_FOR_EXACT_ARTIFACT_AND_GTM_VERSION',
  'POST_RELEASE_LIVE_HEADERS_PRIVACY_AND_GA4_ACCEPTANCE'
 ]:platform==='family'?[
  'FAMILY_CONSENT_VERIFICATION_AND_NOTICE_APPROVAL',
  'LIVE_APPCHECK_INGRESS_RETENTION_AND_TTL_GATES',
  'EXPLICIT_OWNER_AUTHORIZED_FAMILY_INTAKE_RELEASE'
 ]:['ACADEMY_GOOGLE_ANALYTICS_DISABLED_BY_DESIGN'];
}
function result(head,platform,files,checks,summary){
 return {mode:'GA01_INDEPENDENT_OFFLINE_RELEASE_ACCEPTANCE',sourceHead:head,platform,offlineChecksPassed:true,checks,summary,evidenceSha256:Object.fromEntries(Object.entries(files).map(([key,path])=>[key,hashFile(path)])),externalGates:releaseExternalGates(platform),externalGatesVerified:false,privacyApproved:false,realVendorVerified:false,gtmPublicationAuthorized:false,deployAuthorized:false};
}
export function admissionsAcceptance(head,baseDir,reviewDir,baselineConfig){
 const files={
  baselineManifest:join(baseDir,'manifest.json'),
  baselineSearch:join(baseDir,'search-report.json'),
  releaseReview:join(baseDir,'ga01-release-review.json'),
  browserReview:join(baseDir,'ga01-browser-review.json'),
  headerReview:join(baseDir,'ga01-emulator-review.json'),
  candidateManifest:join(reviewDir,'manifest.review.json'),
  targetConfig:join(reviewDir,'target-config.review.json'),
  emulatorConfig:join(reviewDir,'firebase.local-emulator.json'),
  integrationReview:join(reviewDir,'integration-review.json'),
  integratedBrowser:join(reviewDir,'browser-emulator-review.json'),
  candidateSearch:join(reviewDir,'search-review.json')
 };
 const d=Object.fromEntries(Object.entries(files).map(([k,v])=>[k,json(v)]));
 const b=d.baselineManifest,c=d.candidateManifest,review=d.releaseReview,integrated=d.integrationReview,bc=baselineConfig;
 assertExactHead(head,b,c,review,integrated,d.baselineSearch,d.candidateSearch,d.browserReview,d.headerReview,d.integratedBrowser);
 for(const o of [b,c,review,integrated,d.targetConfig,d.browserReview,d.headerReview,d.integratedBrowser])held(o);
 assert.equal(b.mode,'INFORMATIONAL_HOSTING_CANDIDATE_ONLY');
 assert.equal(c.mode,'GA01_ADMISSIONS_HELD_RELEASE_REVIEW');
 assert.equal(b.site,platforms.admissions.site);assert.equal(c.site,b.site);
 assert.equal(b.productionAuthorized,false);assert.equal(c.productionAuthorized,false);
 assert.equal(b.publicEnquiry.mode,'NATIVE_CONTACT_HANDOFF_ONLY');
 for(const k of ['localDemoPublished','networkSubmission','firestoreWrites','whatsappDelivery'])assert.equal(b.publicEnquiry[k],false);
 assert.deepEqual(c.publicEnquiry,b.publicEnquiry);
 assert.deepEqual(reviewRelease('admissions',join(baseDir,'site'),b,bc),review,'Release report differs from actual artifact');
 const routes=review.rows.filter(r=>r.disposition==='REVIEW_ONLY').map(r=>r.path);
 assert.ok(routes.length>0);
 unique(routes,b.routes.filter(x=>x.indexable&&eligiblePage('admissions',platforms.admissions.origin+x.path)).map(x=>x.path),'Exact eligible routes');
 unique(c.analytics.routes,routes,'Candidate scope');
 assert.deepEqual(c.analytics.heldContactPages,[]);assert.deepEqual(review.heldContactPages,[]);
 assert.equal(c.analytics.measurement,platforms.admissions.measurement);assert.equal(c.analytics.container,platforms.admissions.container);
 assert.equal(c.analytics.realVendorVerified,false);assert.equal(c.analytics.privacyApproved,false);
 assert.equal(d.targetConfig.mode,'HELD_NOT_FIREBASE_DEPLOY_CONFIG');
 assert.equal(d.targetConfig.target,platforms.admissions.site);
 const expectedConfig=candidateHosting(bc,review.rows);
 assert.deepEqual(d.targetConfig.configuration,expectedConfig);
 const {site:ignoredSite,rewrites:ignoredRewrites,...localHosting}=expectedConfig.hosting;
 assert.deepEqual(d.emulatorConfig,{hosting:{...localHosting,public:'site'},emulators:{hosting:{host:'127.0.0.1',port:5199},ui:{enabled:false},singleProjectMode:true}});
 assert.equal(integrated.target,platforms.admissions.site);
 for(const [field,value] of Object.entries({baselineManifestSha256:hashJson(b),baselineConfigSha256:hashJson(bc),candidateManifestSha256:hashJson(c),reviewedTargetConfigSha256:hashJson(expectedConfig),emulatorConfigSha256:hashJson(d.emulatorConfig)}))assert.equal(integrated[field],value,field);
 const before=verifyManifestFiles(join(baseDir,'site'),b.files),after=verifyManifestFiles(join(reviewDir,'site'),c.files);
 const replacements=new Set(routes.map(p=>p.slice(1)+'index.html'));
 unique([...after.keys()],[...before.keys(),...moduleNames.map(n=>'ga01-candidate/'+n)],'Candidate file inventory');
 for(const [path,sha] of before){
  if(replacements.has(path)){
   const expected=insertCandidate(readFileSync(join(baseDir,'site',path),'utf8'));
   assert.equal(after.get(path),digest(expected),'Candidate HTML drift '+path);
  }else assert.equal(after.get(path),sha,'Baseline file changed '+path);
 }
 for(const name of moduleNames)assert.equal(after.get('ga01-candidate/'+name),hashFile(join(root,'packages/analytics',name)),'Analytics source drift '+name);
 unique(integrated.changedPages,routes.map(p=>platforms.admissions.origin+p),'Changed page evidence');
 assert.equal(integrated.unchangedBaselineFiles,b.files.length-routes.length);
 assert.equal(integrated.addedAssets,moduleNames.length);
 assert.equal(integrated.baselineSearchPreserved,true);assert.equal(integrated.originalArtifactVerified,true);
 const beforeSearch=validateArtifact('admissions',join(baseDir,'site'),b,bc),afterSearch=validateArtifact('admissions',join(reviewDir,'site'),c,expectedConfig);
 assert.deepEqual(beforeSearch,d.baselineSearch);assert.deepEqual(afterSearch,d.candidateSearch);
 assert.equal(beforeSearch.sitemapHash,afterSearch.sitemapHash);assert.equal(beforeSearch.robotsHash,afterSearch.robotsHash);
 assert.deepEqual(beforeSearch.contentQuality,afterSearch.contentQuality);assert.deepEqual(beforeSearch.linkQuality,afterSearch.linkQuality);
 assert.equal(d.headerReview.emulatorHeaderPrecedenceVerified,true);assert.equal(d.headerReview.productionHeaderPrecedenceVerified,false);
 verifyBrowserMatrix(head,d.integratedBrowser,routes);
 assert.equal(d.browserReview.cases,routes.length*2);
 unique(d.browserReview.rows.map(x=>x.path+':'+x.mode),routes.flatMap(p=>['decline','accept'].map(mode=>p+':'+mode)),'Final artifact browser coverage');
 for(const row of d.browserReview.rows){assert.equal(row.passed,true);assert.equal(row.actualVendorRequests,0);assert.equal(row.mockedTagRequests,row.mode==='accept'?1:0);}
 return result(head,'admissions',files,['exact source revision','original and candidate hashes','scoped config recomputed','admin and held routes unchanged','search quality preserved','complete mocked browser matrix','local emulator headers'],{eligibleMarketingRoutes:routes.length,indexableRoutes:b.indexable,excludedIndexableRoutes:b.indexable-routes.length,verifiedFiles:after.size,integratedBrowserCases:d.integratedBrowser.cases.length,actualVendorRequests:0});
}
export function academyAcceptance(head,dir,family=false,intakeDir=null){
 const files={manifest:join(dir,'manifest.json'),isolation:join(dir,'ga01-academy-isolation.json')};
 if(family){
  assert.ok(intakeDir);
  files.sdkManifest=join(intakeDir,'online-enquiry-browser-candidate','manifest.json');
  files.enquiryEmulator=join(intakeDir,'online-enquiry-emulator.json');
  for(const name of ['firebase.unified-public.json','firebase.unified-emulator.json'])assert.ok(!existsSync(join(dir,name)),'Unexpected family config');
 }else{
  files.config=join(dir,'firebase.unified-public.json');files.browser=join(dir,'ga01-browser-review.json');
 }
 const d=Object.fromEntries(Object.entries(files).map(([k,v])=>[k,json(v)]));
 assertExactHead(head,d.manifest,d.isolation);held(d.isolation);
 assert.deepEqual(verifyAcademyIsolation(join(dir,'site'),d.manifest,family?null:d.config),d.isolation);
 assert.equal(d.isolation.eligibleGoogleAnalyticsRoutes,0);
 assert.equal(d.isolation.allRoutesExcluded,true);assert.equal(d.isolation.familyIntakeCandidate,family);
 if(family){
  assertExactHead(head,d.sdkManifest,d.enquiryEmulator);
  assert.equal(d.sdkManifest.analyticsModuleGraphVerified,true);
  assert.equal(d.sdkManifest.firebaseVersion,'13.4.0');
  assert.equal(d.sdkManifest.productionAuthorized,false);assert.equal(d.sdkManifest.publicHosting,false);
  assert.equal(d.sdkManifest.liveAppCheckVerified,false);
  const sd=join(intakeDir,'online-enquiry-browser-candidate');
  unique(readdirSync(sd).filter(x=>x!=='manifest.json'),d.sdkManifest.files.map(x=>x.path),'SDK inventory');
  for(const x of d.sdkManifest.files){
   assert.match(x.path,/^(?:online-enquiry-firebase|sdk-[A-Za-z0-9_-]+)\.mjs$/);
   assert.equal(hashFile(join(sd,x.path)),x.sha256);assert.equal(hashFile(join(dir,'site','academy-enquiry',x.path)),x.sha256);
  }
  const e=d.enquiryEmulator;
  assert.equal(e.mode,'EMULATOR_ONLY');assert.equal(e.project,'demo-tiny-steps-admissions');assert.equal(e.appCheckMode,'SYNTHETIC_ADAPTER_ONLY');
  for(const key of ['actualFirestoreTransactions','familyFieldsVerified','canonicalModalFirestoreBindingVerified','consentRequired','realReceiptAfterCommit','lostResponseRetry','concurrentExactReplay','conflictingReplayDenied','atomicRateLimit','unverifiedClientDenied','unauthenticatedReadDenied','unauthenticatedWriteDenied','disabledApiDenied','unapprovedOriginDenied'])assert.equal(e[key],true,key);
  assert.equal(e.publicIntakeEnabled,false);assert.equal(e.productionAuthorized,false);
 }else{
  assertExactHead(head,d.browser);held(d.browser);
  assert.equal(d.browser.actualVendorVerified,false);assert.equal(d.browser.cases,canonicalEntries.length);
  unique(d.browser.rows.map(x=>x.path),canonicalEntries,'Mixed route coverage');
  for(const row of d.browser.rows){assert.equal(row.mode,'mixed-learning-held');assert.equal(row.passed,true);assert.equal(row.mockedTagRequests,0);assert.equal(row.actualVendorRequests,0);}
 }
 return result(head,family?'family':'academy',files,['exact source revision','artifact rehash and isolation scan','zero eligible Google Analytics routes',family?'SDK graph and held real Firestore emulator evidence':'seven mixed route browser cases'],{indexableRoutes:d.isolation.indexableRoutes,verifiedFiles:d.isolation.filesVerified,eligibleGoogleAnalyticsRoutes:0});
}
export function fullLearningAcceptance(head,dir,baselineDir){
 const files={manifest:join(dir,'manifest.json'),isolation:join(dir,'ga01-academy-isolation.json'),config:join(dir,'firebase.unified-public.json'),browser:join(dir,'full-learning-hosting-verification.json'),search:join(dir,'search-report.json'),baselineAcceptance:join(baselineDir,'ga01-release-acceptance.json'),baselineManifest:join(baselineDir,'manifest.json'),baselineConfig:join(baselineDir,'firebase.unified-public.json')};
 const d=Object.fromEntries(Object.entries(files).map(([k,v])=>[k,json(v)]));
 assertExactHead(head,d.manifest,d.isolation,d.browser,d.search,d.baselineAcceptance,d.baselineManifest);
 for(const item of [d.manifest,d.isolation,d.browser,d.baselineAcceptance,d.baselineManifest])held(item);
 assert.equal(d.baselineAcceptance.platform,'academy');assert.equal(d.baselineAcceptance.offlineChecksPassed,true);
 assert.equal(d.baselineAcceptance.evidenceSha256.manifest,hashFile(files.baselineManifest));
 assert.equal(d.baselineAcceptance.evidenceSha256.config,hashFile(files.baselineConfig));
 assert.deepEqual(d.config,d.baselineConfig,'Full learning Hosting configuration changed');
 assert.equal(d.manifest.mode,'UNIFIED_FULL_LEARNING_PUBLIC_CANDIDATE_NO_DEPLOYMENT');
 assert.equal(d.manifest.routes,d.baselineManifest.routes+1);
 assert.equal(d.manifest.indexable,d.baselineManifest.indexable+1);
 assert.deepEqual(verifyAcademyIsolation(join(dir,'site'),d.manifest,d.config),d.isolation);
 assert.equal(d.isolation.fullLearningCandidate,true);assert.equal(d.isolation.eligibleGoogleAnalyticsRoutes,0);
 assert.equal(d.isolation.allRoutesExcluded,true);assert.equal(d.isolation.reviewedSdkAllowlistExceptions,0);
 assert.deepEqual(validateArtifact('academy',join(dir,'site'),d.manifest,d.config),d.search);
 assert.equal(d.browser.liveVerified,false);
 unique(d.browser.rows.map(x=>x.engine+':'+x.width),['chromium:390','chromium:1440','webkit:390','webkit:1440'],'Full-learning browser coverage');
 for(const row of d.browser.rows){
  assert.equal(row.status,'passed');assert.deepEqual(row.errors,[]);assert.deepEqual(row.violations,[]);assert.deepEqual(row.unexpected,[]);
  assert.equal(row.analyticsStateAbsent,true);
 }
 return result(head,'academy',files,['exact source revision','baseline acceptance bound','full-learning artifact rehash and isolation','unchanged CSP and search validation','Chromium and WebKit learning interactions without analytics'],{indexableRoutes:d.isolation.indexableRoutes,verifiedFiles:d.isolation.filesVerified,eligibleGoogleAnalyticsRoutes:0,learningLabExcluded:true,browserCases:d.browser.rows.length});
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 assert.equal(process.argv.length,3,'Usage: node scripts/ga01-release-acceptance.mjs admissions|academy|family|full');
 const head=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
 if(process.env.GA01_EXPECTED_HEAD)assert.equal(head,process.env.GA01_EXPECTED_HEAD,'CI checkout mismatch');
 const out=join(root,'release-evidence'),kind=process.argv[2];let dir,report;
 if(kind==='admissions'){
  dir=join(out,'admissions-hosting-release');report=admissionsAcceptance(head,dir,join(out,'ga01-admissions-integrated-review'),json(join(root,'firebase.admissions-multibrand-public.json')));
 }else if(kind==='full'){
  dir=join(out,'academy-full-learning-public');report=fullLearningAcceptance(head,dir,join(out,'academy-unified-public'));
 }else if(kind==='academy'||kind==='family'){
  dir=join(out,kind==='family'?'academy-family-intake-candidate':'academy-unified-public');
  report=academyAcceptance(head,dir,kind==='family',join(out,'admissions-multibrand'));
 }else throw Error('Unknown acceptance kind');
 writeFileSync(join(dir,'ga01-release-acceptance.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 console.log('GA01 '+kind+' exact-head offline acceptance passed. External gates remain held; no publication or deployment.');
}
