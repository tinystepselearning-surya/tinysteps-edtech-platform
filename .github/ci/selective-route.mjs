import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { parseDiff } from './change-impact.mjs';

const cloud = 'scripts/admissions-crm-cloud-preflight.mjs';
const cloudPaths = new Set([cloud, 'tests/admissions-crm-cloud-preflight.test.mjs', 'docs/architecture/EDX_CRM_CLOUD_RELEASE.md']);
// Exact reviewed app-local paths only. Keep public routing, analytics,
// enquiry/security, shared packages, dependencies and new/deleted files full.
const academyUi = new Set([
  'AcademyHome.tsx','DiscoveryLab.tsx','academy-home-refinement.css',
  'advanced-assessment.css','advanced-lab.css','advanced-programme.css',
  'advanced-revision.css','discovery-lab.css','immersive.css','interactive.css',
  'premium.css','science-visuals.css','student-experience.css'
].map(name=>'apps/academy-public/src/'+name));
const admissionsUi = new Set([
  'apps/admissions-homepage/src/App.tsx','apps/admissions-homepage/src/homepage.css',
  ...['academy','admissions','english','hero-master','hero-mobile'].map(name=>'apps/admissions-homepage/public/images/homepage/'+name+'.webp')
]);
export function focusedProfile(entries) {
  if (!Array.isArray(entries) || !entries.length || entries.some(e => !e || e.status !== 'M' || typeof e.path !== 'string')) return 'full';
  if (entries.length === 1 && entries[0].path === 'README.md') return 'documentation';
  if (entries.some(e => e.path === cloud) && entries.every(e => cloudPaths.has(e.path))) return 'cloud-preflight';
  if (entries.every(e => academyUi.has(e.path))) return 'academy-ui';
  if (entries.every(e => admissionsUi.has(e.path))) return 'admissions-ui';
  return 'full';
}
export function verifiedProtection(branch,base){
  const policy=branch?.protection?.required_status_checks;
  return branch?.protected===true && branch.commit?.sha===base &&
    policy?.enforcement_level==='everyone' &&
    Array.isArray(policy.checks) && policy.checks.some(c=>
      c.context==='EDX applicable CI merge gate' && c.app_id===15368);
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
    if (!verifiedProtection(current,base)) return full('main-protection-gate-unverified-or-drifted');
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
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY,
    '### CI verification profile\n\n**'+report.profile+'** — '+report.reason+'\n\nNo deployment authority.\n');
}
