import test from 'node:test';
import assert from 'node:assert/strict';
import {parseTrigger,matches,expectedWorkflows,evaluateRuns} from './merge-gate.mjs';
const own='.github/workflows/verify.yml',other='.github/workflows/site.yml';
const unconditional='on:\n  pull_request:\npermissions:\n  contents: read\n';
const filtered=p=>'on:\n  pull_request:\n    paths:\n      - \''+p+'\'\npermissions:\n  contents: read\n';
test('strict trigger matching and unsupported syntax',()=>{
  assert.deepEqual(parseTrigger(unconditional),{paths:null});
  assert.equal(parseTrigger('on:\n  workflow_dispatch:\npermissions:\n'),null);
  assert.throws(()=>parseTrigger('on:\n  pull_request:\n    paths-ignore:\n      - docs/**\n'));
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
const head='a'.repeat(40),run=(path,id,conclusion='success')=>({path,id,run_attempt:1,event:'pull_request',head_sha:head,repository:{id:1},head_repository:{id:1},pull_requests:[{number:231,base:{repo:{id:1}}}],created_at:'2026-12-02T00:00:00Z',status:'completed',conclusion});
const fixture=()=>({expected:[own,other],known:[own,other],runs:[run(own,1),run(other,2)],head,prNumber:231,repoId:1,headRepoId:1,verifyResult:'success',runId:1});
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
