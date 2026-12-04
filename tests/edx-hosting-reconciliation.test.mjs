import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {buildHostingReconciliation,readReconciliationCandidate,servingEvidence,readProtectedStaticEvidence} from '../scripts/edx-hosting-reconciliation.mjs';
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

test('ordered config evidence flags order and non-function rewrites without raw header disclosure',()=>{
 const a={rewrites:[{glob:'/surya/api/session',run:{serviceId:'internal',region:'asia-south1'}},liveRule],headers:[{glob:'/**',headers:{'X-Test':'private-value'}}]};
 const b={...a,rewrites:[...a.rewrites].reverse()};
 const r=servingEvidence(a,b);
 assert.equal(r.representations.find(x=>x.field==='rewrites').exactRepresentationMatch,false);
 assert.equal(r.liveRewriteOrder[0].target,'cloud-run');
 assert.equal(r.semanticEquivalenceEstablished,false);
 assert.doesNotMatch(JSON.stringify(r),/private-value/);
});
test('protected static GETs compare raw bytes and verify configured IndexNow without disclosure',async()=>{
 const body='/* public fixture */',expected=createHash('sha256').update(body).digest('hex');
 const calls=[],responses={
  '/surya/portal.js':new Response(body,{headers:{'content-type':'application/javascript'}}),
  '/__/firebase/init.json':new Response(JSON.stringify({projectId:site,apiKey:'not-exported'}),{headers:{'content-type':'application/json'}}),
  ['/'+key]:new Response(key.slice(0,-4),{headers:{'content-type':'text/plain'}}),
 };
 const r=await readProtectedStaticEvidence({site:'admissions',liveFiles:['surya/portal.js','__/firebase/init.json',key],manifest:{files:[{path:'surya/portal.js',sha256:expected}]},indexNowKey:key.slice(0,-4),fetcher:async(url,opts)=>{
  assert.equal(opts.method,'GET');assert.equal(opts.redirect,'manual');assert.equal(opts.credentials,'omit');
  assert.equal(new URL(url).origin,'https://admissions.tinystepslearning.com');
  assert.ok(!opts.headers.Authorization);const p=new URL(url).pathname;calls.push(p);return responses[p];
 }});
 assert.equal(calls.length,3);
 assert.equal(r.files.find(f=>f.path==='surya/portal.js').candidateMatch,true);
 assert.equal(r.files.find(f=>f.path==='__/firebase/init.json').projectIdMatches,true);
 assert.equal(r.indexNow.configuredMatchesInventory,true);assert.equal(r.indexNow.keyContentMatches,true);
 assert.doesNotMatch(JSON.stringify(r),/not-exported|public fixture|cccccccccccccccc/);
 assert.equal(r.sourceReconciled,false);
});
test('failed, mismatched or redirected static probes never become positive evidence',async()=>{
 const r=await readProtectedStaticEvidence({site:'academy',liveFiles:['__/firebase/init.json',key],manifest:{files:[]},indexNowKey:'d'.repeat(64),fetcher:async()=>new Response(null,{status:302,headers:{location:'https://other.example'}})});
 assert.equal(r.files.find(f=>f.path==='__/firebase/init.json').status,'http-error');
 assert.equal(r.indexNow.configuredMatchesInventory,false);assert.equal(r.indexNow.keyContentMatches,null);
 assert.equal(r.deployAuthorized,false);
});
