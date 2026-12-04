import test from 'node:test';
import assert from 'node:assert/strict';
import {impact,requirePreserved,releaseMarker,parseMarker,verifyMarkerRun,decideRecovery,rollbackPermitted,recoverPromotion,validateManualPin,selectMergedRun,validateMergedGate,reconciliationChanged} from '../scripts/edx-hosting-deploy.mjs';
test('only known isolated paths receive focused routing',()=>{
 assert.equal(impact(['README.md']),'none');
 assert.equal(impact(['apps/academy-public/src/App.tsx']),'academy');
 assert.equal(impact(['packages/academy/content/foo.ts']),'academy');
 for(const path of ['packages/analytics/a.js','scripts/build-academy-full-learning-public.mjs','infrastructure/admissions/firestore.rules','apps/admissions-homepage/a.js','package-lock.json','unknown'])assert.equal(impact([path]),'both');
 assert.throws(()=>impact([]));
});
test('live inventory and ordered serving rules cannot regress',()=>{
 const config={rewrites:[{glob:'/api/**',function:'f'}],headers:[{glob:'/**',headers:{'X-Test':'a'}}]};
 assert.doesNotThrow(()=>requirePreserved(['a','b'],['b','a','c'],config,config));
 assert.throws(()=>requirePreserved(['a','b'],['a'],config,config),/removed/);
 assert.throws(()=>requirePreserved(['a'],['a'],config,{...config,rewrites:[]}),/rewrites/);
 assert.throws(()=>requirePreserved(['a'],['a'],config,{...config,headers:[]}),/headers/);
 assert.throws(()=>requirePreserved(['a'],['a','a'],config,config),/Duplicate/);
});

const a='a'.repeat(40),b='b'.repeat(40),site='tiny-steps-academy-7a886',prefix='sites/'+site;
test('accumulated diff recovers superseded Academy change and ignores only exact neutral paths',()=>{
 assert.equal(decideRecovery(a,b,['README.md','apps/academy-public/src/App.tsx']),'academy');
 assert.equal(decideRecovery(a,b,['README.md']),'none');
 assert.equal(decideRecovery(a,b,[]),'none');
 assert.equal(decideRecovery(a,b,['README.md','infrastructure/admissions/firestore.rules']),'both');
 assert.equal(decideRecovery(a,b,['.github/workflows/deploy.yml']),'both');
 assert.throws(()=>decideRecovery('bad',b,[]));
});
test('release marker requires exact successful main workflow attempt',()=>{
 const marker=parseMarker(releaseMarker(a,'12','2'));
 assert.deepEqual(marker,{head:a,run:'12',attempt:'2'});
 assert.equal(parseMarker('edx-source:'+a),null);
 assert.equal(parseMarker(releaseMarker(a,'12','2')+' extra'),null);
 const run={id:12,run_attempt:2,path:'.github/workflows/deploy.yml',head_sha:a,head_branch:'main',head_repository:{full_name:'tinystepselearning-surya/tinysteps-edtech-platform'},event:'push',status:'completed',conclusion:'success'};
 assert.doesNotThrow(()=>verifyMarkerRun(marker,run,'academy'));
 for(const patch of [{conclusion:'failure'},{status:'in_progress'},{head_sha:b},{run_attempt:1},{event:'pull_request'},{path:'.github/workflows/verify.yml'}])assert.throws(()=>verifyMarkerRun(marker,{...run,...patch},'academy'));
});
const promoted={name:prefix+'/releases/next',message:releaseMarker(b,'13','1'),version:{name:prefix+'/versions/next'}};
const old=prefix+'/versions/old',oldMessage=releaseMarker(a,'12','1');
test('rollback only restores exact previous version if live release still belongs to this deployment',async()=>{
 assert.equal(rollbackPermitted({release:promoted},promoted,promoted.message,site),true);
 assert.equal(rollbackPermitted({release:{...promoted,name:prefix+'/releases/newer'}},promoted,promoted.message,site),false);
 const restored={name:prefix+'/releases/rollback',message:oldMessage,version:{name:old}};
 const calls=[];let live=promoted,verified=false;
 const api=async(path,opts={})=>{
  calls.push([path,opts]);
  if(path===prefix+'/channels/live')return {release:live};
  if(path===old)return {status:'FINALIZED'};
  assert.equal(path,prefix+'/releases?versionName='+encodeURIComponent(old));
  assert.deepEqual(opts,{method:'POST',body:{type:'ROLLBACK',message:oldMessage}});
  live=restored;return restored;
 };
 await recoverPromotion({api,prefix,site,old,oldMessage,promoted,marker:promoted.message,verifyOld:async()=>{verified=true;}});
 assert.equal(verified,true);assert.equal(calls.filter(([,o])=>o.method==='POST').length,1);
 calls.length=0;
 await assert.rejects(recoverPromotion({api,prefix,site,old,oldMessage,promoted,marker:promoted.message,verifyOld:async()=>{throw Error('must not verify');}}),/ownership uncertain/);
 assert.equal(calls.length,1);
});

test('manual recovery uses workflow commit by default; optional pin never overrides it',()=>{
 assert.doesNotThrow(()=>validateManualPin(undefined,a));
 assert.doesNotThrow(()=>validateManualPin('',a));
 assert.doesNotThrow(()=>validateManualPin(a,a));
 assert.throws(()=>validateManualPin(b,a),/source mismatch/);
 assert.throws(()=>validateManualPin('bad',a),/optional commit pin/);
 assert.throws(()=>validateManualPin('', 'bad'),/workflow source/);
});

const repoId=1475540162,gatePath='.github/workflows/verify.yml',producerPath='.github/workflows/academy-unified-public.yml';
const mergedFixture=()=>{
 const pr={number:273,head:{sha:a,ref:'feat/reconcile',repo:{id:repoId}},base:{ref:'main',repo:{id:repoId}},merged_at:'2026-12-04T16:19:35Z'};
 const run=(id,path)=>({id,path,run_attempt:1,event:'pull_request',head_sha:a,head_branch:pr.head.ref,repository:{id:repoId},head_repository:{id:repoId},pull_requests:[],status:'completed',conclusion:'success',created_at:'2026-12-04T15:58:15Z',updated_at:'2026-12-04T16:17:25Z'});
 const gate=run(11,gatePath),producer=run(12,producerPath),runs=[gate,producer];
 const report={pr:273,head:a,base:b,verifiedCheckout:a,verifiedTree:a,headTree:a,mergeChecksPassed:true,releaseAuthorized:false,deployAuthorized:false,blockers:[],pendingBlockers:[],required:[gatePath,producerPath],evidence:[{path:gatePath,id:11,attempt:1,status:'in_progress',conclusion:null},{path:producerPath,id:12,attempt:1,status:'completed',conclusion:'success'}]};
 return {pr,gate,runs,report,tree:a,base:b};
};
test('merged PR with empty live run associations resolves through preserved successful merge gate',()=>{
 const f=mergedFixture();
 assert.equal(selectMergedRun({...f,path:producerPath}).id,12);
 assert.deepEqual([...validateMergedGate(f)],[gatePath,producerPath]);
});
test('merge gate evidence rejects altered PR, source, tree, base, run or attempt',()=>{
 for(const alter of [f=>f.report.pr++,f=>f.report.head=b,f=>f.report.headTree=b,f=>f.report.verifiedTree=b,f=>f.report.base=a,f=>f.report.evidence[1].id++,f=>f.report.evidence[1].attempt++,f=>f.report.mergeChecksPassed=false,f=>f.report.deployAuthorized=true,f=>f.report.evidence.pop(),f=>f.report.blockers.push('failed')]){
  const f=mergedFixture();alter(f);assert.throws(()=>validateMergedGate(f));
 }
});
test('reject unrelated or superseded runs and conflicting associations',()=>{
 for(const alter of [
  f=>f.runs[1].head_branch='other',f=>f.runs[1].repository.id=42,
  f=>f.runs[1].pull_requests=[{number:99,base:{ref:'main',repo:{id:repoId}},head:{repo:{id:repoId}}}],
  f=>f.runs[1].updated_at='2026-12-04T16:20:00Z',
  f=>f.runs[1].conclusion='failure',
  f=>f.runs.push({...f.runs[1],id:13,created_at:'2026-12-04T16:00:00Z',conclusion:'failure'}),
  f=>f.runs[1].run_attempt=2
 ]){const f=mergedFixture();alter(f);assert.throws(()=>validateMergedGate(f));}
});

test('read-only reconciliation retriggers for exact deployment infrastructure changes',()=>{
 for(const path of ['scripts/edx-hosting-reconciliation.mjs','scripts/edx-hosting-deploy.mjs','.github/workflows/deploy.yml'])assert.equal(reconciliationChanged([path]),true);
 for(const path of ['README.md','docs/architecture/EDX_CD_R01_HOSTING.md','apps/admissions-homepage/src/App.tsx','scripts/edx-hosting-deploy.mjs.bak'])assert.equal(reconciliationChanged([path]),false);
 assert.equal(reconciliationChanged([]),false);
});
