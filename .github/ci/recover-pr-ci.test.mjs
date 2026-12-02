import test from 'node:test';
import assert from 'node:assert/strict';
import { classify, hasGuard } from './recover-pr-ci.mjs';
const path='.github/workflows/verify.yml',head='a'.repeat(40),branch='dev/x';
const row=(id,status='completed',conclusion='success')=>({path,head_sha:head,head_branch:branch,id,status,conclusion,created_at:'2026-12-02T00:00:00Z',run_attempt:1});
test('only missing exact source and branch can be dispatched',()=>{
  assert.equal(classify(path,[],head,branch).state,'missing');
  assert.equal(classify(path,[row(1)],head,branch).state,'successful');
  assert.equal(classify(path,[row(1)],'b'.repeat(40),branch).state,'missing');
  assert.equal(classify(path,[row(1)],head,'dev/y').state,'missing');
});
test('active runs block duplicate dispatch, including requested or waiting',()=>{
  for(const status of ['queued','in_progress','requested','waiting','pending'])assert.equal(classify(path,[row(1),row(2,status,null)],head,branch).state,'active');
});
test('latest failure is not silently replaced; rerun inspection required',()=>{
  assert.equal(classify(path,[row(1),row(2,'completed','failure')],head,branch).state,'inspect-existing');
  assert.equal(classify(path,[row(1,'completed','cancelled')],head,branch).state,'inspect-existing');
});
test('manual dispatch requires guard and explicit input; registration alone is insufficient',()=>{
  assert.equal(hasGuard(undefined),false);
  assert.equal(hasGuard('  workflow_dispatch:\n'),false);
  assert.equal(hasGuard('  workflow_dispatch:\n    inputs:\n      expected_head:\nRequire exact selected commit for manual verification\n"$CI_MANUAL_EXPECTED_HEAD" == "$GITHUB_SHA"'),true);
});
