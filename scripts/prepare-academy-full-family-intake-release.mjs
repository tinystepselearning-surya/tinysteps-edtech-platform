// CF-R28 — separate full-learning review. No deployment, runtime flags or cloud writes.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,cpSync,mkdirSync,existsSync,readdirSync,lstatSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {canonicalEnquiryEntries} from '../packages/academy/site/canonical-enquiry-experience.mjs';
import {overlayFamilyIntakeDialog,planFamilyIntakeBrowserPolicy} from '../packages/academy/site/online-enquiry-release-plan.mjs';
import {verifyManifestFiles,validateArtifact} from './search-release.mjs';
const full=resolve('release-evidence/academy-full-learning-public'),sdkDir=resolve('release-evidence/admissions-multibrand/online-enquiry-browser-candidate'),out=resolve('release-evidence/academy-full-family-intake-release-review');
const json=p=>JSON.parse(readFileSync(p,'utf8')),sha=b=>createHash('sha256').update(b).digest('hex');
const head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
assert.equal(process.argv.length,2);assert.ok(!existsSync(out),'Fresh review directory required');
const base=json(join(full,'manifest.json')),config=json(join(full,'firebase.unified-public.json')),browser=json(join(full,'full-learning-hosting-verification.json')),sdk=json(join(sdkDir,'manifest.json'));
assert.equal(base.mode,'UNIFIED_FULL_LEARNING_PUBLIC_CANDIDATE_NO_DEPLOYMENT');assert.equal(base.sourceHead,head);assert.equal(base.routes,787);assert.equal(base.indexable,787);assert.equal(base.held,0);assert.equal(base.deployAuthorized,false);assert.equal(base.onlineEnquiryCta.mode,'CANONICAL_WHATSAPP_SINGLE_SCREEN');assert.equal(base.ilpPublicRelease.path,'/learning-lab/');assert.equal(base.ilpPublicRelease.persistentStudentRecords,false);
assert.equal(browser.sourceHead,head);assert.equal(browser.deployAuthorized,false);assert.equal(browser.liveVerified,false);assert.equal(browser.rows.length,4);
assert.deepEqual(new Set(browser.rows.map(r=>r.engine+':'+r.width)),new Set(['chromium:390','chromium:1440','webkit:390','webkit:1440']));
for(const row of browser.rows){assert.equal(row.status,'passed');assert.equal(row.programmeNavigationVerified,true);assert.equal(row.programmePriorityQuestions,60);assert.equal(row.slots,825);for(const k of ['errors','violations','unexpected'])assert.deepEqual(row[k],[]);}
const baseReport=validateArtifact('academy',join(full,'site'),base,config);
assert.equal(sdk.sourceHead,head);assert.equal(sdk.mode,'ISOLATED_BROWSER_SDK_CANDIDATE');assert.equal(sdk.firebaseVersion,'13.4.0');assert.equal(sdk.analyticsModuleGraphVerified,true);assert.equal(sdk.productionAuthorized,false);assert.equal(sdk.liveAppCheckVerified,false);
assert.ok(sdk.files.length>1&&sdk.files.some(f=>f.path==='online-enquiry-firebase.mjs'));
assert.deepEqual(readdirSync(sdkDir).sort(),['manifest.json',...sdk.files.map(f=>f.path)].sort());
const policy=planFamilyIntakeBrowserPolicy(config,json('firebase.admissions-multibrand-public.json'));
const site=join(out,'site');mkdirSync(out,{recursive:true});cpSync(join(full,'site'),site,{recursive:true});
const files=new Map(base.files.map(f=>[f.path,{...f}])),changed=[];
for(const route of canonicalEnquiryEntries){
 for(const [p,payload] of [[route==='/'?'index.html':route.slice(1)+'index.html',false],['academy-shell-routes/'+(route==='/'?'home':route.slice(1,-1))+'.js',true]]){
  assert.ok(files.has(p),'Missing canonical file: '+p);
  const file=join(site,p),before=readFileSync(file,'utf8'),after=overlayFamilyIntakeDialog(route,before,{payload});
  assert.notEqual(after,before);writeFileSync(file,after);files.set(p,{path:p,sha256:sha(after)});changed.push(p);
 }
}
assert.equal(new Set(changed).size,14);
assert.ok(!existsSync(join(site,'academy-enquiry')));mkdirSync(join(site,'academy-enquiry'));
for(const f of sdk.files){
 assert.match(f.path,/^(?:online-enquiry-firebase|sdk-[A-Za-z0-9_-]+)\.mjs$/);const from=join(sdkDir,f.path),st=lstatSync(from);assert.ok(st.isFile()&&!st.isSymbolicLink());
 const bytes=readFileSync(from);assert.equal(sha(bytes),f.sha256);const path='academy-enquiry/'+f.path;assert.ok(!files.has(path));writeFileSync(join(site,path),bytes);files.set(path,{path,sha256:f.sha256});
}
const manifest={...base,mode:'FULL_LEARNING_FAMILY_INTAKE_RELEASE_REVIEW_NO_DEPLOYMENT',onlineEnquiryCta:{mode:'CANONICAL_FAMILY_FORM_REHEARSAL',routes:canonicalEnquiryEntries,contactInputsEnabled:false,networkSubmission:false,secureAdapterIncluded:true,productionAuthorized:false},files:[...files.values()].sort((a,b)=>a.path.localeCompare(b.path)),providerCspVerified:false,productionAuthorized:false,deployAuthorized:false};
for(const f of base.files)if(!changed.includes(f.path))assert.equal(files.get(f.path).sha256,f.sha256,'Unrelated artifact drift: '+f.path);
const search=validateArtifact('academy',site,manifest,policy.config);
assert.deepEqual(Object.keys(search.urls),Object.keys(baseReport.urls));assert.equal(search.sitemapHash,baseReport.sitemapHash);assert.equal(search.robotsHash,baseReport.robotsHash);
verifyManifestFiles(join(full,'site'),base.files);
const report={mode:manifest.mode,sourceHead:head,comparison:{canonicalDocuments:7,canonicalPayloads:7,sdkFiles:sdk.files.length,unchangedPublicInventory:true,indexableRoutes:787,unchangedLearningLab:true,indexNowKeyPreserved:!!base.indexNowKeyFile},baselineManifestSha256:sha(readFileSync(join(full,'manifest.json'))),providerCsp:policy.providerCsp,baselineCsp:policy.baselineCsp,providerCspVerified:false,liveCombinedBrowserVerified:false,productionAuthorized:false,deployAuthorized:false,required:['canonical real provider probe','trusted ingress','approved family consent and notice','customer TTL and approved retention','operator access','live combined browser acceptance']};
for(const [name,value] of Object.entries({'manifest.json':manifest,'search-report.json':search,'firebase.family-intake.review.json':policy.config,'release-review.json':report}))writeFileSync(join(out,name),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
writeFileSync(join(out,'sdk-manifest.json'),JSON.stringify(sdk,null,2)+'\n',{flag:'wx'});
console.log('Full-learning family intake review: 787 routes; 14 exact dialog overlays; unchanged learning inventory; no deployment.');
