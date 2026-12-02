import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, requiredJobs } from './release-gate.mjs';
const head = 'a'.repeat(40), base = 'b'.repeat(40);
const fixture = () => ({ expectedHead: head, runHead: head, startHead: head, endHead: head, startBase: base, endBase: base, results: Object.fromEntries(requiredJobs.map(job => [job, 'success'])) });
test('all six scoped suites, preflight and artifact verification must pass; no deployment approval', () => {
  const r = evaluate(fixture());
  assert.equal(r.engineeringChecksPassed, true);
  assert.equal(r.releaseAuthorized, false);
  assert.equal(r.deployAuthorized, false);
  assert.equal(r.additionalApplicableChecksRequired, true);
});
test('each required result rejects missing, failed, cancelled or skipped jobs', () => {
  for (const job of requiredJobs) for (const result of [undefined, 'failure', 'cancelled', 'skipped', 'neutral']) {
    const f = fixture(); f.results[job] = result;
    assert.equal(evaluate(f).engineeringChecksPassed, false, job + ':' + result);
  }
});
test('head drift or a different workflow commit is rejected', () => {
  for (const field of ['expectedHead','runHead','startHead','endHead']) {
    const f = fixture(); f[field] = 'c'.repeat(40);
    assert.equal(evaluate(f).engineeringChecksPassed, false, field);
  }
});
test('main advancing blocks acceptance', () => {
  const f = fixture(); f.endBase = 'c'.repeat(40);
  assert.ok(evaluate(f).blockers.includes('main-advanced-during-verification'));
});
test('missing, malformed, short and uppercase source identities are rejected', () => {
  for (const field of ['expectedHead','runHead','startHead','endHead','startBase','endBase']) for (const value of [undefined, '', 'abc', 'A'.repeat(40)]) {
    const f = fixture(); f[field] = value;
    assert.equal(evaluate(f).engineeringChecksPassed, false);
  }
});
test('no fast-only or unexpected result can masquerade as scoped engineering acceptance', () => {
  assert.equal(evaluate({ ...fixture(), results: {'impact-preview':'success'} }).engineeringChecksPassed, false);
  assert.equal(evaluate({ ...fixture(), results: {...fixture().results, unknown: 'success'} }).engineeringChecksPassed, false);
  assert.equal(evaluate({ ...fixture(), results: null }).engineeringChecksPassed, false);
});
