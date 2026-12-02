import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const requiredJobs = Object.freeze(['preflight', 'edx', 'academy', 'admissions', 'admissions-auth', 'admissions-integrated', 'admissions-review', 'hosting-artifacts']);
const validSha = value => typeof value === 'string' && /^[a-f0-9]{40}$/.test(value);

// This is a scoped engineering gate, not authorization to publish or deploy.
export function evaluate({ expectedHead, runHead, startHead, endHead, startBase, endBase, results }) {
  const blockers = [];
  if (![expectedHead, runHead, startHead, endHead, startBase, endBase].every(validSha)) blockers.push('invalid-or-missing-source-identity');
  if (expectedHead !== runHead || expectedHead !== startHead || expectedHead !== endHead) blockers.push('source-head-mismatch-or-drift');
  if (startBase !== endBase) blockers.push('main-advanced-during-verification');
  for (const job of requiredJobs) if (results?.[job] !== 'success') blockers.push('non-success-job:' + job);
  if (results && Object.keys(results).some(job => !requiredJobs.includes(job))) blockers.push('unexpected-job-result');
  return {
    mode: 'CORE_AND_ADMISSIONS_ENGINEERING_GATE_NO_DEPLOYMENT',
    expectedHead, runHead, startHead, endHead, startBase, endBase,
    results: Object.fromEntries(requiredJobs.map(job => [job, results?.[job] ?? 'missing'])),
    blockers, engineeringChecksPassed: blockers.length === 0,
    additionalApplicableChecksRequired: true,
    releaseAuthorized: false, deployAuthorized: false,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const env = process.env;
  let results;
  try { results = JSON.parse(env.CI_JOB_RESULTS); } catch { results = null; }
  const report = evaluate({ expectedHead: env.CI_EXPECTED_HEAD, runHead: env.GITHUB_SHA,
    startHead: env.CI_START_HEAD, endHead: env.CI_END_HEAD, startBase: env.CI_START_BASE,
    endBase: env.CI_END_BASE, results });
  const content = JSON.stringify(report, null, 2) + '\n';
  writeFileSync('ci-release-gate.json', content);
  console.log(content);
  if (!report.engineeringChecksPassed) process.exitCode = 1;
}
