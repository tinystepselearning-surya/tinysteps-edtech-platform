import test from 'node:test';
import assert from 'node:assert/strict';
import {parseTrigger,matches,expectedWorkflows,evaluateRuns,validateVerifyTree} from './merge-gate.mjs';
const own='.github/workflows/verify.yml',other='.github/workflows/site.yml';
const unconditional='on:\n  pull_request:\npermissions:\n  contents: read\n';
const filtered=p=>'on:\n  pull_request:\n    paths:\n      - \''+p+'\'\npermissions:\n  contents: read\n';
test('strict trigger matching and unsupported syntax',()=>{
  assert.deepEqual(parseTrigger(unconditional),{paths:null});
  assert.equal(parseTrigger('on:\n  workflow_dispatch:\npermissions:\n'),null);
  assert.throws(()=>parseTrigger('on:\n  pull_request:\n    paths-ignore:\n      - docs/**\n'));
  assert.throws(()=>parseTrigger('on:\n  pull_request:\n  pull_request:\n'));
  assert.throws(()=>parseTrigger('on:\n  pull_request:\non:\n  pull_request:\n'));
  assert.ok(matches('apps/**','apps/a/b.ts'));
  assert.ok(matches('scripts/*academic*.mjs','scripts/check-academic.mjs'));
  assert.ok(!matches('scripts/*academic*.mjs','scripts/nested/check-academic.mjs'));
});
test('base and head triggers are unioned, removed workflows and empty diffs block',()=>{
  const base={[own]:unconditional,[other]:filtered('apps/**')};
  const head={[own]:unconditional,[other]:filtered('docs/**')};
  assert.deepEqual(expectedWorkflows(base,head,['apps/a']).expected,[other,own]);
  assert.throws(()=>expectedWorkflows(base,{[own]:unconditional},['apps/a']));
  assert.throws(()=>expectedWorkflows(base,head,[]));
});
const head='a'.repeat(40),run=(path,id,conclusion='success')=>({path,id,run_attempt:1,event:'pull_request',head_sha:head,repository:{id:1},head_repository:{id:1},pull_requests:[{number:231,base:{repo:{id:1},ref:'main'},head:{repo:{id:1}}}],created_at:'2026-12-02T00:00:00Z',status:'completed',conclusion});
const fixture=()=>({expected:[own,other],known:[own,other],runs:[run(own,1),run(other,2)],head,prNumber:231,repoId:1,headRepoId:1,verifyResult:'success',runId:1,runAttempt:1});
test('requires all applicable workflows and original EDX success',()=>{
  assert.equal(evaluateRuns(fixture()).mergeChecksPassed,true);
  const f=fixture();f.verifyResult='failure';assert.equal(evaluateRuns(f).mergeChecksPassed,false);
  for(const conclusion of ['failure','cancelled','skipped','neutral',null]){const g=fixture();g.runs[1].conclusion=conclusion;assert.equal(evaluateRuns(g).mergeChecksPassed,false);}
});
test('stale SHA, other PR or repository and absent runs cannot satisfy coverage',()=>{
  for(const mutation of [r=>r.head_sha='b'.repeat(40),r=>r.pull_requests=[],r=>r.pull_requests[0].number=232,r=>r.repository.id=2,r=>r.head_repository.id=2,r=>r.event='workflow_dispatch']){const f=fixture();mutation(f.runs[1]);assert.equal(evaluateRuns(f).mergeChecksPassed,false);}
});
test('latest non-successful run supersedes an old success; new actual workflow is checked',()=>{
  const f=fixture();f.runs.push(run(other,3,'failure'));assert.equal(evaluateRuns(f).mergeChecksPassed,false);
  const g=fixture();g.runs.push(run('.github/workflows/unreviewed.yml',3));assert.equal(evaluateRuns(g).mergeChecksPassed,false);
  const h=fixture();h.runs.push(run(own,4));assert.equal(evaluateRuns(h).mergeChecksPassed,false);
});
test('ambiguous, malformed and wrong-base newer evidence cannot be ignored',()=>{
  for(const mutate of [r=>r.pull_requests=[],r=>r.run_attempt=null,r=>r.created_at='unknown',r=>r.pull_requests[0].base.ref='release',r=>r.pull_requests[0].head.repo.id=2]){
    const f=fixture(),r=run(other,3);mutate(r);f.runs.push(r);assert.equal(evaluateRuns(f).mergeChecksPassed,false);
  }
  const f=fixture(),r=run(other,3,'failure');r.pull_requests[0].number=232;f.runs.push(r);assert.equal(evaluateRuns(f).mergeChecksPassed,true);
});
test('current EDX run attempt is mandatory, and specialist reruns must pass',()=>{
  const f=fixture();f.runAttempt=2;assert.equal(evaluateRuns(f).mergeChecksPassed,false);
  f.runs[0].run_attempt=2;assert.equal(evaluateRuns(f).mergeChecksPassed,true);
  const r=run(other,2,'failure');r.run_attempt=2;f.runs.push(r);assert.equal(evaluateRuns(f).mergeChecksPassed,false);
});
test('tested EDX tree must match the exact head tree, including synthetic PR merge checkout',()=>{
  const tree='b'.repeat(40),eventSha='c'.repeat(40),f={testedCommit:eventSha,testedTree:tree,head,headTree:tree,eventSha};
  assert.equal(validateVerifyTree(f),true);
  assert.equal(validateVerifyTree({...f,testedCommit:head}),true);
  for(const change of [{testedTree:'d'.repeat(40)},{testedTree:undefined},{testedCommit:'d'.repeat(40)},{eventSha:'bad'}])assert.throws(()=>validateVerifyTree({...f,...change}));
});

test('pending blockers distinguish incomplete registration and running from real failures',()=>{
  const f=fixture();f.runs[1].status='in_progress';f.runs[1].conclusion=null;
  let r=evaluateRuns(f);assert.equal(r.mergeChecksPassed,false);assert.deepEqual(r.pendingBlockers,r.blockers);
  f.runs[1].status='completed';f.runs[1].conclusion='failure';r=evaluateRuns(f);assert.equal(r.mergeChecksPassed,false);assert.deepEqual(r.pendingBlockers,[]);
  f.runs.pop();r=evaluateRuns(f);assert.deepEqual(r.pendingBlockers,['Missing exact-head run: '+other]);
  f.verifyResult='failure';r=evaluateRuns(f);assert.ok(r.blockers.includes('EDX verify job is not successful'));assert.ok(!r.pendingBlockers.includes('EDX verify job is not successful'));
});
