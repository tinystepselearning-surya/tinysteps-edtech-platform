import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { transform, workflows } from './prepare-recovery.mjs';

const plan=JSON.parse(readFileSync(new URL('./recovery-main-reconciliation.json',import.meta.url),'utf8'));
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:32*1024*1024}).trim();
assert.deepEqual(process.argv.slice(2),['--prepare'],'Run only in a disposable checkout with --prepare');
assert.equal(git('status','--porcelain'),'','Require a clean worktree');
assert.equal(git('branch','--show-current'),'dev/ci-cd-performance-optimisation');
execFileSync('actionlint',['-version'],{stdio:'inherit'});
execFileSync('git',['fetch','--no-tags','origin','refs/heads/main:refs/remotes/origin/main'],{stdio:'inherit'});
assert.equal(git('rev-parse','origin/main'),plan.main,'Main changed since review; stop for reconciliation');
assert.equal(git('merge-base','HEAD',plan.main),plan.base,'Unexpected common ancestor');
for(const f of plan.files){
  assert.equal(git('rev-parse','HEAD:'+f.path),f.headBlob,'Changed development workflow: '+f.path);
  assert.equal(git('rev-parse',plan.main+':'+f.path),f.mainBlob,'Changed main workflow: '+f.path);
  assert.equal(git('rev-parse',plan.base+':'+f.path),f.baseBlob,'Changed common ancestor: '+f.path);
}
try{execFileSync('git',['merge','--no-commit','--no-ff',plan.main],{stdio:'inherit'});}catch(error){
  assert.equal(git('rev-parse','MERGE_HEAD'),plan.main,'Merge did not start');
}
assert.equal(git('rev-parse','MERGE_HEAD'),plan.main,'Expected an uncommitted merge');
const conflicts=git('diff','--name-only','--diff-filter=U').split('\n').filter(Boolean);
assert.ok(conflicts.every(path=>plan.files.some(f=>f.path===path)),'Unreviewed merge conflict; stop');
for(const f of plan.files){writeFileSync(f.path,f.content);git('add','--',f.path);}
assert.equal(git('diff','--name-only','--diff-filter=U'),'','Unresolved merge conflicts');
const updated=new Map();
for(const name of workflows){
  const path='.github/workflows/'+name+'.yml';
  updated.set(path,transform(name,readFileSync(path,'utf8')));
}
for(const [path,source] of updated)writeFileSync(path,source);
execFileSync('actionlint',['-shellcheck=','-pyflakes='],{stdio:'inherit'});
execFileSync('git',['diff','--check'],{stdio:'inherit'});
execFileSync('git',['diff','--cached','--check'],{stdio:'inherit'});
execFileSync('node',['--test','.github/ci/prepare-recovery.test.mjs','.github/ci/recover-pr-ci.test.mjs','.github/ci/merge-gate.test.mjs','.github/ci/concurrency-policy.test.mjs'],{stdio:'inherit'});
console.log('PASS: merged reviewed main, prepared '+updated.size+' workflow dispatch entry points, actionlint and local policy tests passed. No commit or push performed.');
