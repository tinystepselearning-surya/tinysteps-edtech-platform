import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {buildHostingReconciliation,readReconciliationCandidate} from '../scripts/edx-hosting-reconciliation.mjs';
const head='a'.repeat(40),hash='b'.repeat(64),key='c'.repeat(64)+'.txt',site='tiny-steps-admissions';
const liveRule={glob:'/surya/api/videos',function:'admissionsVideoAdmin',functionRegion:'asia-south1'};
const oldRule={glob:'/surya/api/session',function:'admissionsOwnerSession',functionRegion:'asia-south1'};
const newRule={source:'/surya/api/session',function:{functionId:'admissionsOwnerSession',region:'asia-south1'}};
const fixture=()=>({site:'admissions',head,version:'sites/'+site+'/versions/old',liveFiles:['index.html','surya/videos.js',key],liveConfig:{rewrites:[oldRule,liveRule],headers:[{glob:'/**',headers:{Authorization:'never-export-this'}}]},manifest:{sourceHead:head,deployAuthorized:false,mode:'INFORMATIONAL_HOSTING_CANDIDATE_ONLY',files:['index.html','new.html'].map(path=>({path,sha256:hash}))},config:{hosting:{site,rewrites:[newRule]}}});
test('reconciliation identifies missing live features without exposing raw key or headers',()=>{
 const result=buildHostingReconciliation(fixture());
 assert.equal(result.inventory.missing,2);
 assert.equal(result.inventory.added,1);
 assert.deepEqual(result.inventory.missingPaths,['[IndexNow key file]','surya/videos.js']);
 assert.equal(result.inventory.liveIndexNowKeys,1);
 assert.equal(result.serving.liveOnlyFunctionRewrites.length,1);
 assert.equal(result.serving.liveOnlyFunctionRewrites[0].functionId,'admissionsVideoAdmin');
 assert.deepEqual(result.serving.candidateOnlyFunctionRewrites,[]);
 assert.equal(result.deployAuthorized,false);
 assert.equal(result.stagingAuthorized,false);
 assert.doesNotMatch(JSON.stringify(result),new RegExp(key+'|never-export-this'));
});
test('wrong site, wrong source, unauthorized candidates, malformed inventories fail closed',()=>{
 for(const change of [
  f=>f.manifest.sourceHead='d'.repeat(40),f=>f.manifest.deployAuthorized=true,
  f=>f.config.hosting.site='wrong',f=>f.liveFiles.push('index.html'),
  f=>f.manifest.files.push({path:'../unsafe',sha256:hash}),
  f=>f.config.functions=[],
 ]){const f=fixture();change(f);assert.throws(()=>buildHostingReconciliation(f));}
});
test('Academy requires exact provider-stage fallback and disabled contact collection',()=>{
 const f=fixture();f.site='academy';f.version='sites/tiny-steps-academy-7a886/versions/old';f.config.hosting.site='tiny-steps-academy-7a886';
 f.manifest.providerStage={whatsappFallbackPreserved:true,contactCollectionEnabled:false};
 assert.doesNotThrow(()=>buildHostingReconciliation(f));
 f.manifest.providerStage.contactCollectionEnabled=true;
 assert.throws(()=>buildHostingReconciliation(f));
});
test('exact archive digest and two unique metadata files are required',()=>{
 const f=fixture();
 const create=entries=>execFileSync('python3',['-c','import io,json,sys,zipfile\nb=io.BytesIO()\nwith zipfile.ZipFile(b,"w") as z:\n for k,v in json.load(sys.stdin): z.writestr(k,json.dumps(v))\nsys.stdout.buffer.write(b.getvalue())'],{input:JSON.stringify(entries),maxBuffer:1024*1024});
 const entries=[['manifest.json',f.manifest],['hosting-config.json',f.config]];
 const archive=create(entries);
 const artifactDigest='sha256:'+createHash('sha256').update(archive).digest('hex');
 assert.deepEqual(readReconciliationCandidate({site:'admissions',archive,artifactDigest}),{manifest:f.manifest,config:f.config});
 assert.throws(()=>readReconciliationCandidate({site:'admissions',archive,artifactDigest:'sha256:'+hash}),/digest mismatch/);
 const bad=create([entries[0],entries[0],entries[1]]);
 assert.throws(()=>readReconciliationCandidate({site:'admissions',archive:bad,artifactDigest:'sha256:'+createHash('sha256').update(bad).digest('hex')}));
});
