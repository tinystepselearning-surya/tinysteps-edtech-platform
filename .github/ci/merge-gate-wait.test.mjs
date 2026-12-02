import test from 'node:test';
import assert from 'node:assert/strict';
import {isPendingRun,observeMergeGate} from './merge-gate-wait.mjs';
const pending='Not successful: specialist (in_progress/null)';
const missing='Missing exact-head run: specialist';
const waiting=(blocker=pending)=>({mergeChecksPassed:false,blockers:[blocker],pendingBlockers:[blocker],releaseAuthorized:false,deployAuthorized:false});
const success={mergeChecksPassed:true,blockers:[],pendingBlockers:[],releaseAuthorized:false,deployAuthorized:false};
function fixture(reports,override={}){
  let time=0,reads=0,identities=0;const sleeps=[];
  const options={observe:()=>reports[Math.min(reads++,reports.length-1)],checkIdentity:()=>{identities++;},now:()=>time,sleep:ms=>{sleeps.push(ms);time+=ms;},waitMs:100,intervalMs:30,...override};
  return {options,sleeps,reads:()=>reads,identities:()=>identities};
}
test('only unfinished states with null conclusion are pending',()=>{
  for(const status of ['queued','in_progress','requested','waiting','pending'])assert.equal(isPendingRun({status,conclusion:null}),true);
  for(const r of [{status:'completed',conclusion:'failure'},{status:'completed',conclusion:null},{status:'in_progress',conclusion:'failure'},{status:'unknown',conclusion:null},{status:'queued'}])assert.equal(isPendingRun(r),false);
});
test('waits for missing registration and running checks, then rechecks identity before success',async()=>{
  const f=fixture([waiting(missing),waiting(),success]);assert.deepEqual(await observeMergeGate(f.options),success);assert.deepEqual(f.sleeps,[30,30]);assert.equal(f.identities(),4);
});
test('terminal failure or mixed pending and invalid evidence stops immediately',async()=>{
  for(const blockers of [['Not successful: specialist (completed/failure)'],[pending,'Malformed PR run evidence: 3'],[pending,'Different or stale EDX run attempt'],[pending,'EDX verify job is not successful']]){
    const report={...waiting(),blockers},f=fixture([report,success]);assert.deepEqual(await observeMergeGate(f.options),report);assert.equal(f.reads(),1);assert.deepEqual(f.sleeps,[]);
  }
});
test('deadline is bounded and timeout remains a failure',async()=>{
  const f=fixture([waiting()]);const r=await observeMergeGate(f.options);assert.equal(r.mergeChecksPassed,false);assert.match(r.blockers.at(-1),/Timed out/);assert.deepEqual(f.sleeps,[30,30,30,10]);assert.equal(f.reads(),5);
});
test('main or PR drift interrupts pending observations and rejects last-moment success',async()=>{
  for(const reports of [[waiting(),success],[success]]){let checks=0;const f=fixture(reports,{checkIdentity:()=>{if(++checks===2)throw Error('PR source or main changed');}});await assert.rejects(observeMergeGate(f.options),/main changed/);}
});
test('unavailable evidence propagates and invalid wait limits are rejected',async()=>{
  const f=fixture([success],{observe:()=>{throw Error('API unavailable');}});await assert.rejects(observeMergeGate(f.options),/API unavailable/);await assert.rejects(observeMergeGate({...f.options,intervalMs:0}),/Invalid/);
});
