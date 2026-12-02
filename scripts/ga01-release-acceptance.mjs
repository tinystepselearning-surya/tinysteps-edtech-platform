// Independent, read-only, fail-closed release evidence binding. No deployment or vendor requests.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync,readdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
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
export function releaseExternalGates(platform){
 assert.equal(platform,'family');
 return ['FAMILY_CONSENT_VERIFICATION_AND_NOTICE_APPROVAL','LIVE_APPCHECK_INGRESS_RETENTION_AND_TTL_GATES','EXPLICIT_OWNER_AUTHORIZED_FAMILY_INTAKE_RELEASE'];
}
function result(head,platform,files,checks,summary){
 return {mode:'GA01_INDEPENDENT_OFFLINE_RELEASE_ACCEPTANCE',sourceHead:head,platform,offlineChecksPassed:true,checks,summary,evidenceSha256:Object.fromEntries(Object.entries(files).map(([key,path])=>[key,hashFile(path)])),externalGates:releaseExternalGates(platform),externalGatesVerified:false,privacyApproved:false,realVendorVerified:false,gtmPublicationAuthorized:false,deployAuthorized:false};
}
export function familyAcceptance(head,dir,intakeDir){
 const family=true;
 const files={manifest:join(dir,'manifest.json'),isolation:join(dir,'ga01-academy-isolation.json')};
 if(family){
  assert.ok(intakeDir);
  files.sdkManifest=join(intakeDir,'online-enquiry-browser-candidate','manifest.json');
  files.enquiryEmulator=join(intakeDir,'online-enquiry-emulator.json');
  for(const name of ['firebase.unified-public.json','firebase.unified-emulator.json'])assert.ok(!existsSync(join(dir,name)),'Unexpected family config');
 }
 const d=Object.fromEntries(Object.entries(files).map(([k,v])=>[k,json(v)]));
 assertExactHead(head,d.manifest,d.isolation);held(d.isolation);
 assert.deepEqual(verifyAcademyIsolation(join(dir,'site'),d.manifest,null),d.isolation);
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
 }
 return result(head,'family',files,['exact source revision','artifact rehash and isolation scan','zero eligible Google Analytics routes','SDK graph and held real Firestore emulator evidence'],{indexableRoutes:d.isolation.indexableRoutes,verifiedFiles:d.isolation.filesVerified,eligibleGoogleAnalyticsRoutes:0});
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 assert.deepEqual(process.argv.slice(2),['family']);
 const head=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
 if(process.env.GA01_EXPECTED_HEAD)assert.equal(head,process.env.GA01_EXPECTED_HEAD,'CI checkout mismatch');
 const out=join(root,'release-evidence'),dir=join(out,'academy-family-intake-candidate');
 const report=familyAcceptance(head,dir,join(out,'admissions-multibrand'));
 writeFileSync(join(dir,'ga01-release-acceptance.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 console.log('Family intake exact-head offline acceptance passed; no deployment.');
}
