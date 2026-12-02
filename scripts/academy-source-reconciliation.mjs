import assert from 'node:assert/strict';

// An explicit, immutable reconciliation of the historical successor to a newer
// main and a reviewed development candidate. No publication/deploy authority.
export function verifySourceReconciliation({git, successor, reconciliation, main, head}) {
  const r = reconciliation;
  assert.equal(r.schemaVersion, 1);
  assert.equal(r.scope, 'ACADEMY_CI_SOURCE_RECONCILIATION_NO_DEPLOYMENT');
  assert.equal(r.publicationAuthorized, false);
  assert.equal(r.deployAuthorized, false);
  assert.ok(successor, 'Historical successor required');
  assert.equal(r.historicalBaseline, successor.baselineMain);
  assert.equal(r.baselineMain, main, 'Main advanced: refresh reviewed CI reconciliation');
  const sha = /^[a-f0-9]{40}$/;
  for (const value of [r.historicalBaseline, r.baselineMain, r.baselineTree, r.reviewedCandidate, r.reviewedCandidateTree, head]) assert.match(value, sha);
  for (const [a,b] of [[r.historicalBaseline,main],[main,r.reviewedCandidate],[r.reviewedCandidate,head]]) git(['merge-base','--is-ancestor',a,b]);
  for (const [commit,tree] of [[main,r.baselineTree],[r.reviewedCandidate,r.reviewedCandidateTree]]) assert.equal(git(['rev-parse',commit+'^{tree}']),tree,'Reconciliation tree mismatch');
  function exactDelta(a,b,paths,label) {
    assert.ok(Array.isArray(paths) && paths.length && paths.every(p=>typeof p==='string' && p.length && !p.includes('\0')) && new Set(paths).size===paths.length, 'Invalid '+label+' inventory');
    const actual = git(['diff','--name-only','--no-renames','-z',a,b]).split('\0').filter(Boolean).sort();
    assert.deepEqual(actual,[...paths].sort(),'Unexpected '+label+' delta');
    return actual;
  }
  return {
    historicalBaseline:r.historicalBaseline,baselineMain:main,baselineTree:r.baselineTree,
    reviewedCandidate:r.reviewedCandidate,reviewedCandidateTree:r.reviewedCandidateTree,
    upstreamChanges:exactDelta(r.historicalBaseline,main,r.upstreamChanges,'upstream'),
    candidateChanges:exactDelta(main,r.reviewedCandidate,r.candidateChanges,'reviewed candidate'),
    followupChanges:exactDelta(r.reviewedCandidate,head,r.allowedFollowupPaths,'reconciliation followup'),
    publicationAuthorized:false,deployAuthorized:false
  };
}
