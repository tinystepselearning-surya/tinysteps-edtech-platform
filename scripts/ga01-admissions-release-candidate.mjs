// GA01G7: additive release-builder stage, not a production release authorization.
// The original artifact remains byte-identical; only the held review candidate is transformed.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,cpSync,mkdirSync,existsSync,lstatSync,realpathSync} from 'node:fs';
import {resolve,join,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {reviewRelease} from './ga01-release-review.mjs';
import {insertCandidate} from './ga01-analytics-candidate.mjs';
import {validateArtifact,verifyManifestFiles} from './search-release.mjs';
const digest=b=>createHash('sha256').update(b).digest('hex');
export const moduleNames=Object.freeze(['ga01-browser.mjs','ga01-policy.mjs','ga01-contact-boundary.mjs','ga01.css']);
export function candidateHosting(config,rows){
 assert.equal(config.hosting.site,'tiny-steps-admissions');
 assert.ok(rows.length);
 const copy=structuredClone(config);
 assert.deepEqual(Object.keys(copy),['hosting']);
 const existing=copy.hosting.headers;
 const seen=new Set();
 for(const row of rows){
  assert.equal(row.disposition,'REVIEW_ONLY');
  assert.match(row.path,/^\/(?:[a-z0-9-]+\/)*$/);
  assert.equal(row.csp.platform,'admissions');assert.equal(row.csp.path,row.path);
  const variants=row.path==='/'?['/','/index.html']:[row.path,row.path.slice(0,-1),row.path+'index.html'];
  for(const source of variants){
   assert.ok(!seen.has(source),'Duplicate route header');seen.add(source);
   existing.push({source,headers:[{key:'Content-Security-Policy',value:row.csp.proposed},{key:'Referrer-Policy',value:'no-referrer'}]});
  }
 }
 // Module assets need explicit MIME and strict policy without any vendor permissions.
 existing.push({source:'/ga01-candidate/*.mjs',headers:[{key:'Content-Type',value:'text/javascript; charset=utf-8'},{key:'Cache-Control',value:'no-cache'},{key:'Content-Security-Policy',value:"default-src 'none'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'"}]});
 existing.push({source:'/ga01-candidate/*.css',headers:[{key:'Content-Type',value:'text/css; charset=utf-8'},{key:'Cache-Control',value:'no-cache'},{key:'Content-Security-Policy',value:"default-src 'none'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'"}]});
 return copy;
}
export function buildAdmissionsAnalyticsReview({source,manifest,config,destination}){
 const root=realpathSync(source),out=resolve(destination);
 assert.ok(!existsSync(out),'Review output must be fresh');
 assert.ok(out!==root&&!out.startsWith(root+sep)&&!root.startsWith(out+sep),'Separate review directory required');
 assert.ok(lstatSync(root).isDirectory());
 assert.equal(manifest.mode,'INFORMATIONAL_HOSTING_CANDIDATE_ONLY');
 assert.equal(manifest.productionAuthorized,false);assert.equal(manifest.deployAuthorized,false);
 const before=validateArtifact('admissions',root,manifest,config);
 const review=reviewRelease('admissions',root,manifest,config);
 const rows=review.rows.filter(r=>r.disposition==='REVIEW_ONLY');
 assert.ok(rows.length);
 const replacements=new Map(rows.map(row=>[row.path.slice(1)+'index.html',row]));
 const files=new Map(manifest.files.map(f=>[f.path,f.sha256]));
 for(const name of moduleNames)assert.ok(!files.has('ga01-candidate/'+name),'Unexpected existing analytics asset');
 const candidateConfig=candidateHosting(config,rows);
 // Never write a normal deploy config. Keep explicit production target identity
 // in review metadata and generate a separate site-less emulator configuration.
 const site=join(out,'site');mkdirSync(out,{recursive:true});cpSync(root,site,{recursive:true});
 for(const [path,row] of replacements){
  const file=join(site,path),old=readFileSync(file),next=insertCandidate(old.toString());
  assert.equal(digest(old),row.originalSha256);assert.equal(digest(next),row.proposedHtmlSha256);
  writeFileSync(file,next);files.set(path,digest(next));
 }
 mkdirSync(join(site,'ga01-candidate'));
 for(const name of moduleNames){
  const path='ga01-candidate/'+name,bytes=readFileSync(new URL('../packages/analytics/'+name,import.meta.url));
  writeFileSync(join(site,path),bytes,{flag:'wx'});files.set(path,digest(bytes));
 }
 const candidateManifest={...manifest,mode:'GA01_ADMISSIONS_HELD_RELEASE_REVIEW',files:[...files].sort(([a],[b])=>a.localeCompare(b)).map(([path,sha256])=>({path,sha256})),analytics:{mode:'HELD_ADULT_OPT_IN_REVIEW',routes:rows.map(r=>r.path),heldContactPages:review.heldContactPages,container:review.container,measurement:review.measurement,realVendorVerified:false,privacyApproved:false},productionAuthorized:false,deployAuthorized:false};
 const after=validateArtifact('admissions',site,candidateManifest,candidateConfig);
 assert.equal(after.sitemapHash,before.sitemapHash);assert.equal(after.robotsHash,before.robotsHash);
 assert.deepEqual(after.contentQuality,before.contentQuality);assert.deepEqual(after.linkQuality,before.linkQuality);
 assert.deepEqual(Object.keys(after.urls),Object.keys(before.urls));
 const changed=Object.keys(after.urls).filter(u=>after.urls[u]!==before.urls[u]);
 assert.deepEqual(changed.sort(),rows.map(r=>'https://admissions.tinystepslearning.com'+r.path).sort());
 for(const file of manifest.files)if(!replacements.has(file.path))assert.equal(files.get(file.path),file.sha256,'Unexpected artifact change '+file.path);
 verifyManifestFiles(root,manifest.files);
 const {site:target,rewrites,...hosting}=candidateConfig.hosting;
 const local={hosting:{...hosting,public:'site'},emulators:{hosting:{host:'127.0.0.1',port:5199},ui:{enabled:false},singleProjectMode:true}};
 const evidence={mode:'HELD_INTEGRATED_RELEASE_NO_DEPLOYMENT',sourceHead:manifest.sourceHead,target,baselineManifestSha256:digest(JSON.stringify(manifest)),baselineConfigSha256:digest(JSON.stringify(config)),candidateManifestSha256:digest(JSON.stringify(candidateManifest)),reviewedTargetConfigSha256:digest(JSON.stringify(candidateConfig)),emulatorConfigSha256:digest(JSON.stringify(local)),changedPages:changed,unchangedBaselineFiles:manifest.files.length-replacements.size,addedAssets:moduleNames.length,baselineSearchPreserved:true,originalArtifactVerified:true,productionHeadersVerified:false,actualVendorVerified:false,privacyApproved:false,deployAuthorized:false};
 for(const [name,body] of Object.entries({'manifest.review.json':candidateManifest,'target-config.review.json':{mode:'HELD_NOT_FIREBASE_DEPLOY_CONFIG',target,configuration:candidateConfig,deployAuthorized:false},'firebase.local-emulator.json':local,'search-review.json':after,'integration-review.json':evidence}))writeFileSync(join(out,name),JSON.stringify(body,null,2)+'\n',{flag:'wx'});
 console.log('GA01G7 held integrated candidate: '+changed.length+' pages, '+moduleNames.length+' assets; unchanged baseline and search acceptance verified; no deployment.');
 return evidence;
}
