import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';

const root=new URL('../workflows/',import.meta.url);
const preview=['admissions-smart-demo','ci-development-impact','tg-eapcet-academy','tg-eapcet-search','tg-eapcet-test-centre','tg-eapcet-visuals'];
const files=readdirSync(root).filter(name=>/\.ya?ml$/.test(name));
const read=name=>readFileSync(new URL(name+'.yml',root),'utf8');

// Development workflows retain the stable no-cancellation policy.
// Only the main Firebase deployment workflow may serialize releases.
// GitHub can replace a pending run; cancel-in-progress:false protects active
// runs, not every queued run. The release controller must reject stale source
// and reconcile accumulated changes against the last deployed baseline.
const deploymentLock='concurrency:\n  group: edx-firebase-main\n  cancel-in-progress: false\n';
function verifyConcurrency(file,source){
  if(file==='deploy.yml'){
    assert.ok(source.includes(deploymentLock), 'Missing exact deployment serialization lock');
    assert.equal(source.split(deploymentLock).length,2,'Duplicate deployment lock');
    const rest=source.replace(deploymentLock,'');
    assert.doesNotMatch(rest,/^\s*concurrency\s*:/m,file);
    assert.doesNotMatch(rest,/^\s*cancel-in-progress\s*:/m,file);
    assert.match(source,/^on:\n  push:\n    branches: \[main\]\n  workflow_dispatch:/m,'Deployment must remain main-push/manual only');
    assert.doesNotMatch(source,/^  pull_request(?:_target)?\s*:/m,'PR-triggered deployment forbidden');
    assert.match(source,/^  plan:\n    if: github\.ref == 'refs\/heads\/main' && github\.repository_id == '1475540162'$/m,'Main and repository identity required');
    return;
  }
  assert.doesNotMatch(source,/^\s*concurrency\s*:/m,file);
  assert.doesNotMatch(source,/^\s*cancel-in-progress\s*:/m,file);
}
test('only Firebase deployment may serialize; no workflow may cancel active releases',()=>{
  for(const file of files)verifyConcurrency(file,readFileSync(new URL(file,root),'utf8'));
});
test('deployment lock rejects cancellation, alternate groups, nested locks and PR triggers',()=>{
  assert.ok(files.includes('deploy.yml'),'Missing deployment workflow');
  const source=read('deploy');
  assert.doesNotThrow(()=>verifyConcurrency('deploy.yml',source));
  for(const modified of [
    source.replace('cancel-in-progress: false','cancel-in-progress: true'),
    source.replace('group: edx-firebase-main','group: per-commit'),
    source.replace(deploymentLock,''),
    source+'\n    concurrency: another-lock\n',
    source+'\n    cancel-in-progress: true\n',
    source.replace('  workflow_dispatch:','  pull_request:\n  workflow_dispatch:'),
    source.replace("github.ref == 'refs/heads/main'","github.ref != 'refs/heads/main'"),
  ]) assert.throws(()=>verifyConcurrency('deploy.yml',modified));
  assert.throws(()=>verifyConcurrency('verify.yml',deploymentLock));
});
test('all six original preview workflows remain present',()=>{
  for(const name of preview)assert.ok(files.includes(name+'.yml'),name);
});
test('preview workflows retain original PR and ready-for-review events',()=>{
  for(const name of preview)assert.ok(read(name).includes('  pull_request:\n    types: [opened, synchronize, reopened, ready_for_review]\n'),name);
});
