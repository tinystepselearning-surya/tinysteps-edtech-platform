import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {verifySourceReconciliation} from '../scripts/academy-source-reconciliation.mjs';

function fixture(t) {
  const cwd=mkdtempSync(join(tmpdir(),'academy-reconcile-'));
  t.after(()=>rmSync(cwd,{recursive:true,force:true}));
  const git=args=>execFileSync('git',args,{cwd,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
  git(['init','-q']);git(['config','user.name','Fixture']);git(['config','user.email','fixture@example.invalid']);git(['config','commit.gpgsign','false']);
  const commit=(path,body)=>{writeFileSync(join(cwd,path),body);git(['add','--',path]);git(['commit','-qm',path]);return git(['rev-parse','HEAD']);};
  const historicalBaseline=commit('historical','old');
  const main=commit('upstream','new');
  const reviewedCandidate=commit('candidate','reviewed');
  const head=commit('followup','guard');
  const reconciliation={schemaVersion:1,scope:'ACADEMY_CI_SOURCE_RECONCILIATION_NO_DEPLOYMENT',publicationAuthorized:false,deployAuthorized:false,historicalBaseline,baselineMain:main,baselineTree:git(['rev-parse',main+'^{tree}']),reviewedCandidate,reviewedCandidateTree:git(['rev-parse',reviewedCandidate+'^{tree}']),upstreamChanges:['upstream'],candidateChanges:['candidate'],allowedFollowupPaths:['followup']};
  return {git,successor:{baselineMain:historicalBaseline},reconciliation,main,head,commit};
}
test('real Git lineage and exact three deltas pass without release authority',t=>{
  const f=fixture(t),result=verifySourceReconciliation(f);
  assert.deepEqual(result.upstreamChanges,['upstream']);assert.deepEqual(result.candidateChanges,['candidate']);assert.deepEqual(result.followupChanges,['followup']);assert.equal(result.publicationAuthorized,false);assert.equal(result.deployAuthorized,false);
});
test('main drift and historical baseline substitution fail closed',t=>{
  const f=fixture(t);assert.throws(()=>verifySourceReconciliation({...f,main:f.head}),/Main advanced/);
  assert.throws(()=>verifySourceReconciliation({...f,successor:{baselineMain:f.main}}));
});
test('tree substitution and malformed or duplicate inventory fail closed',t=>{
  const f=fixture(t);assert.throws(()=>verifySourceReconciliation({...f,reconciliation:{...f.reconciliation,baselineTree:f.reconciliation.reviewedCandidateTree}}),/tree mismatch/);
  assert.throws(()=>verifySourceReconciliation({...f,reconciliation:{...f.reconciliation,candidateChanges:['candidate','candidate']}}),/Invalid/);
});
test('unreviewed upstream, candidate and followup paths fail closed',t=>{
  const f=fixture(t);for(const key of ['upstreamChanges','candidateChanges','allowedFollowupPaths'])assert.throws(()=>verifySourceReconciliation({...f,reconciliation:{...f.reconciliation,[key]:['unreviewed']}}),/Unexpected/);
  const head=f.commit('unexpected','not approved');assert.throws(()=>verifySourceReconciliation({...f,head}),/followup delta/);
});
test('release authority and unrelated candidate lineage are rejected',t=>{
  const f=fixture(t);for(const key of ['publicationAuthorized','deployAuthorized'])assert.throws(()=>verifySourceReconciliation({...f,reconciliation:{...f.reconciliation,[key]:true}}));
  assert.throws(()=>verifySourceReconciliation({...f,head:f.main}));
});
