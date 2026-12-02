import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { inspect } from './change-impact.mjs';

const ownerSource = 'infrastructure/admissions/owner-portal/functions/owner-session.mjs';
const ownerPaths = new Set([
  ownerSource,
  'tests/admissions-owner-session.test.mjs',
  'tests/admissions-staff-release-preparation.test.mjs',
]);
const broad = ['verify.yml', 'academy-unified-public.yml', 'admissions-hosting-release.yml'];
const admissions = ['admissions-emulator-review.yml', 'admissions-integrated-emulator.yml'];

// A candidate plan is advisory: never an authorization to omit legacy checks.
export function plan(impact, { baseIsAncestor = false } = {}) {
  const full = reason => ({ profile: 'full', reason, fastTests: [], existingChecks: 'unchanged', releaseChecksUnchanged: true, skipAuthorized: false });
  if (!baseIsAncestor) return full('base-not-ancestor-or-unavailable');
  const entries = impact?.changedPaths;
  if (!Array.isArray(entries) || !entries.length || entries.some(e => !e || e.status !== 'M' || typeof e.path !== 'string')) return full('missing-or-structural-diff');
  if (impact.profile === 'enquiry-boundary') {
    return { profile: 'enquiry-boundary', reason: impact.reason, fastTests: ['tests/admissions-public-online-enquiry.test.mjs'], expectedExistingWorkflows: [...broad, ...admissions], existingChecks: 'unchanged', releaseChecksUnchanged: true, skipAuthorized: false };
  }
  if (entries.some(e => e.path === ownerSource) && entries.every(e => ownerPaths.has(e.path))) {
    return { profile: 'owner-session', reason: 'reviewed-read-only-owner-authorization-boundary', fastTests: ['tests/admissions-owner-session.test.mjs', 'tests/admissions-staff-release-preparation.test.mjs'], expectedExistingWorkflows: [...broad, ...admissions, 'admissions-review.yml'], existingChecks: 'unchanged', releaseChecksUnchanged: true, skipAuthorized: false };
  }
  return full(impact.reason || 'unreviewed-change');
}

export function inspectPlan(base, head, git = args => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 })) {
  const impact = inspect(base, head, git);
  let baseIsAncestor = false;
  if (impact.base === base && impact.head === head) {
    try { git(['merge-base', '--is-ancestor', base, head]); baseIsAncestor = true; } catch { /* keep full profile */ }
  }
  return { ...plan(impact, { baseIsAncestor }), base, head, baseIsAncestor, changedPaths: impact.changedPaths ?? [], mode: 'ADVISORY_NO_RELEASE_BYPASS' };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const report = inspectPlan(process.env.CI_BASE_SHA, process.env.CI_HEAD_SHA);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `profile=${report.profile}\n`);
  console.log(JSON.stringify(report, null, 2));
}
