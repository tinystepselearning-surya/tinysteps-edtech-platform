import test from 'node:test';
import assert from 'node:assert/strict';
import { classify, inspect, parseDiff } from './change-impact.mjs';
const handler = 'infrastructure/admissions/public-enquiry/functions/handler.mjs';
const m = path => ({ status: 'M', path });
const base = 'a'.repeat(40), head = 'b'.repeat(40);
const fixture = [handler, 'tests/admissions-public-online-enquiry.test.mjs', 'scripts/admissions-enquiry-routing-stage.mjs', 'scripts/verify-admissions-online-enquiry-emulator.mjs', 'docs/architecture/EDX_CF_R13_ROUTING_STAGE.md'];
test('PR 230 path fixture is a shadow candidate, never release authorization', () => {
  assert.deepEqual(classify(fixture.map(m)), { profile: 'enquiry-boundary', reason: 'reviewed-handler-and-companion-paths', releaseChecksUnchanged: true });
});
test('shared, academic, frontend, config and unknown changes require full coverage', () => {
  for (const path of ['packages/academy/site/online-enquiry-form.mjs', 'packages/design-system/theme.css', 'apps/academy-public/src/PublicAcademy.tsx', 'content/admissions/a.json', 'package-lock.json', '.github/workflows/verify.yml', 'infrastructure/admissions/public-enquiry/functions/contract.mjs', 'firebase.admissions-owner-portal.json', 'unknown/path']) {
    assert.equal(classify([m(handler), m(path)]).profile, 'full', path);
  }
});
test('empty, deleted, added, test-only and malformed input default to full', () => {
  for (const entries of [[], null, [null], [{ status: 'D', path: handler }], [{ status: 'A', path: handler }], [m(fixture[1])]]) assert.equal(classify(entries).profile, 'full');
});
test('NUL-delimited git diff handles spaces and rejects malformed records', () => {
  assert.deepEqual(parseDiff('M\0a file\0D\0another\0'), [m('a file'), { status: 'D', path: 'another' }]);
  assert.deepEqual(parseDiff(''), []);
  assert.throws(() => parseDiff('M\0file'));
  assert.throws(() => parseDiff('M\0\0'));
});
test('exact head and complete three-dot diff required; failures default full', () => {
  const git = args => args[0] === 'rev-parse' ? head + '\n' : (assert.deepEqual(args, ['diff', '--name-status', '-z', '--no-renames', `${base}...${head}`, '--']), `M\0${handler}\0`);
  assert.equal(inspect(base, head, git).profile, 'enquiry-boundary');
  assert.equal(inspect(base, head, () => base).profile, 'full');
  assert.equal(inspect(base, head, () => { throw new Error('missing history'); }).profile, 'full');
  assert.equal(inspect('bad', head, git).profile, 'full');
});
