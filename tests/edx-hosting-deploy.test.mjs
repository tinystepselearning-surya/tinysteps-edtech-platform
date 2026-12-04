import test from 'node:test';
import assert from 'node:assert/strict';
import {impact,requirePreserved,releaseMarker,parseMarker,verifyMarkerRun,decideRecovery,rollbackPermitted,recoverPromotion,validateManualPin} from '../scripts/edx-hosting-deploy.mjs';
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
