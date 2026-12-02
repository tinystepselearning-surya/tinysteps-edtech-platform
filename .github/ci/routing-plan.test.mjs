import test from 'node:test';
import assert from 'node:assert/strict';
import { inspectPlan, plan } from './routing-plan.mjs';
import { classify } from './change-impact.mjs';
const owner = 'infrastructure/admissions/owner-portal/functions/owner-session.mjs';
const handler = 'infrastructure/admissions/public-enquiry/functions/handler.mjs';
const m = path => ({ status: 'M', path });
const base = 'a'.repeat(40), head = 'b'.repeat(40);
const input = entries => ({ ...classify(entries), changedPaths: entries });
const route = entries => plan(input(entries), { baseIsAncestor: true });
const full = entries => assert.equal(route(entries).profile, 'full');

test('owner-session profile retains authorization and release-hold tests and existing gates', () => {
  const p = route([m(owner), m('tests/admissions-owner-session.test.mjs')]);
  assert.equal(p.profile, 'owner-session');
  assert.deepEqual(p.fastTests, ['tests/admissions-owner-session.test.mjs', 'tests/admissions-staff-release-preparation.test.mjs']);
  assert.equal(p.expectedExistingWorkflows.length, 6);
  assert.equal(p.releaseChecksUnchanged, true);
  assert.equal(p.skipAuthorized, false);
});
test('enquiry boundary remains focused without release bypass', () => {
  const p = route([m(handler), m('tests/admissions-public-online-enquiry.test.mjs')]);
  assert.equal(p.profile, 'enquiry-boundary');
  assert.deepEqual(p.fastTests, ['tests/admissions-public-online-enquiry.test.mjs']);
  assert.equal(p.expectedExistingWorkflows.length, 5);
  assert.equal(p.skipAuthorized, false);
});
test('cross-boundary, dependency, configuration, UI, rules and workflow changes require full coverage', () => {
  for (const path of [handler, 'infrastructure/admissions/owner-portal/functions/index.mjs', 'infrastructure/admissions/owner-portal/functions/package-lock.json', 'infrastructure/admissions/firestore.rules', 'packages/academy/site/online-enquiry-form.mjs', 'scripts/build-admissions-hosting-release.mjs', 'infrastructure/admissions/owner-portal/web/portal.js', '.github/workflows/verify.yml', 'unknown.txt']) full([m(owner), m(path)]);
});
test('test-only, structural, empty and missing diffs cannot select a narrow profile', () => {
  full([m('tests/admissions-owner-session.test.mjs')]);
  for (const status of ['A', 'D', 'R100', 'T', 'U']) full([{ status, path: owner }]);
  full([]);
  assert.equal(plan(null, { baseIsAncestor: true }).profile, 'full');
});
test('base drift forces full verification even for recognized paths', () => {
  assert.equal(plan(input([m(handler)]), { baseIsAncestor: false }).profile, 'full');
  assert.equal(plan(input([m(owner)])).profile, 'full');
});
test('exact-head inspection and ancestry errors fail closed', () => {
  const git = args => {
    if (args[0] === 'rev-parse') return head + '\n';
    if (args[0] === 'diff') return `M\0${owner}\0`;
    assert.deepEqual(args, ['merge-base', '--is-ancestor', base, head]);
    return '';
  };
  const p = inspectPlan(base, head, git);
  assert.equal(p.profile, 'owner-session');
  assert.equal(p.baseIsAncestor, true);
  assert.equal(p.head, head);
  assert.equal(p.skipAuthorized, false);
  assert.equal(inspectPlan(base, head, args => { if (args[0] === 'merge-base') throw Error('base diverged'); return git(args); }).profile, 'full');
  assert.equal(inspectPlan(base, head, () => base).profile, 'full');
});
