import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { parseDiff } from './change-impact.mjs';

const cloud = 'scripts/admissions-crm-cloud-preflight.mjs';
const cloudPaths = new Set([cloud, 'tests/admissions-crm-cloud-preflight.test.mjs', 'docs/architecture/EDX_CRM_CLOUD_RELEASE.md']);
export function focusedProfile(entries) {
  if (!Array.isArray(entries) || !entries.length || entries.some(e => !e || e.status !== 'M' || typeof e.path !== 'string')) return 'full';
  if (entries.length === 1 && entries[0].path === 'README.md') return 'documentation';
  if (entries.some(e => e.path === cloud) && entries.every(e => cloudPaths.has(e.path))) return 'cloud-preflight';
  return 'full';
}
const sha = s => /^[a-f0-9]{40}$/.test(s ?? '');
const run = (command, args) => execFileSync(command, args, {encoding:'utf8', timeout:15000, maxBuffer:32*1024*1024});
export function selectRoute(env, git = args => run('git', args), branch = () => JSON.parse(run('gh', ['api', 'repos/' + env.GITHUB_REPOSITORY + '/branches/main']))) {
  const full = reason => ({profile:'full', reason, releaseAuthorized:false, deployAuthorized:false});
  // Owner activation requires independently reviewed policy and native required checks.
  if (env.CI_SELECTIVE_ENABLED !== 'enabled') return full('pilot-disabled');
  if (env.GITHUB_EVENT_NAME !== 'pull_request' || env.CI_BASE_REF !== 'main' || !env.GITHUB_REPOSITORY || env.CI_HEAD_REPO !== env.GITHUB_REPOSITORY) return full('not-internal-main-pr');
  const {CI_BASE_SHA:base, CI_HEAD_SHA:head} = env;
  if (!sha(base) || !sha(head)) return full('invalid-identity');
  try {
    const current = branch();
    if (current?.protected !== true || current.commit?.sha !== base) return full('main-unprotected-or-drifted');
    git(['merge-base','--is-ancestor',base,head]);
    const checked = git(['rev-parse','HEAD^{tree}']).trim();
    if (!sha(checked) || checked !== git(['rev-parse',head+'^{tree}']).trim()) return full('checkout-tree-mismatch');
    const entries = parseDiff(git(['diff','--name-status','-z','--no-renames',base+'...'+head,'--']));
    const profile = focusedProfile(entries);
    return {profile, reason:profile==='full'?'unreviewed-change':'reviewed-exact-path-profile',base,head,changedPaths:entries,releaseAuthorized:false,deployAuthorized:false};
  } catch { return full('identity-or-diff-unavailable'); }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const report = selectRoute(process.env);
  console.log(JSON.stringify(report,null,2));
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT,'profile='+report.profile+'\n');
}
