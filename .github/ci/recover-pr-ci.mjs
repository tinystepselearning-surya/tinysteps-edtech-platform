import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { expectedWorkflows } from './merge-gate.mjs';
import { workflows } from './prepare-recovery.mjs';

const repo='tinystepselearning-surya/tinysteps-edtech-platform';
const allowed=new Set(workflows.map(name=>'.github/workflows/'+name+'.yml'));
const validSha=value=>typeof value==='string'&&/^[a-f0-9]{40}$/.test(value);
const active=new Set(['queued','in_progress','requested','waiting','pending']);
export function classify(path,runs,head,branch){
  const relevant=runs.filter(r=>r.path===path&&r.head_sha===head&&r.head_branch===branch);
  if(relevant.some(r=>active.has(r.status)))return {state:'active',run:relevant.find(r=>active.has(r.status)).id};
  const latest=relevant.sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at)||b.id-a.id||b.run_attempt-a.run_attempt)[0];
  if(!latest)return {state:'missing'};
  if(latest.status==='completed'&&latest.conclusion==='success')return {state:'successful',run:latest.id};
  return {state:'inspect-existing',run:latest.id,status:latest.status,conclusion:latest.conclusion};
}
export function hasGuard(source){
  return typeof source==='string'&&source.includes('  workflow_dispatch:\n    inputs:\n      expected_head:')&&source.includes('Require exact selected commit for manual verification')&&source.includes('"$CI_MANUAL_EXPECTED_HEAD" == "$GITHUB_SHA"');
}
const run=(cmd,args)=>execFileSync(cmd,args,{encoding:'utf8',maxBuffer:32*1024*1024});
const git=args=>run('git',args);
const gh=args=>run('gh',args);
const api=(path,paginate=false)=>JSON.parse(gh(['api',path,...(paginate?['--paginate','--slurp']:[])]));
const endpoint='repos/'+repo;
function prSnapshot(number){
  const p=api(endpoint+'/pulls/'+number),main=api(endpoint+'/git/ref/heads/main').object?.sha;
  assert.ok(p.state==='open'&&p.base.ref==='main'&&p.base.repo.full_name===repo&&p.head.repo.full_name===repo,'Require open internal PR targeting main');
  assert.ok(validSha(p.head.sha)&&validSha(main)&&p.base.sha===main,'Invalid or changing base');
  return {number,head:p.head.sha,base:main,branch:p.head.ref,merge:p.merge_commit_sha,mergeable:p.mergeable,draft:p.draft,updatedAt:p.updated_at};
}
function assertSame(before){const p=prSnapshot(before.number);assert.equal(p.head,before.head,'PR head changed');assert.equal(p.base,before.base,'Main changed');assert.equal(p.branch,before.branch,'PR branch changed');return p;}
function inventory(ref){
  const paths=git(['ls-tree','-r','--name-only','-z',ref,'--','.github/workflows/']).split('\0').filter(p=>/^\.github\/workflows\/[^/]+\.ya?ml$/.test(p));
  return Object.fromEntries(paths.map(p=>[p,git(['show',ref+':'+p])]));
}
function runsFor(p){
  // Do not rely on a single commit-filtered endpoint: it has returned empty while global lists showed runs.
  const routes=['/actions/runs?head_sha='+p.head+'&per_page=100','/actions/runs?branch='+encodeURIComponent(p.branch)+'&per_page=100'];
  const all=routes.flatMap(path=>{const pages=api(endpoint+path,true);assert.ok(Array.isArray(pages)&&pages.every(x=>Array.isArray(x.workflow_runs)),'Invalid run response');return pages.flatMap(x=>x.workflow_runs);});
  const recent=api(endpoint+'/actions/runs?per_page=100');assert.ok(Array.isArray(recent.workflow_runs));all.push(...recent.workflow_runs);
  return [...new Map(all.map(r=>[r.id+':'+r.run_attempt,r])).values()];
}
function checkSummary(sha){
  if(!validSha(sha))return null;
  try{const pages=api(endpoint+'/commits/'+sha+'/check-runs?per_page=100',true);return pages.flatMap(p=>p.check_runs??[]).map(c=>({name:c.name,status:c.status,conclusion:c.conclusion}));}
  catch(error){return {error:'Check-runs API unavailable; inspect GitHub checks UI'};}
}
function main(){
  const [number,flag,selected,...rest]=process.argv.slice(2);
  assert.ok(/^[1-9][0-9]*$/.test(number??'')&&!rest.length&&(!flag||flag==='--dispatch-missing'&&validSha(selected)),'Usage: node .github/ci/recover-pr-ci.mjs PR_NUMBER [--dispatch-missing EXACT_HEAD]');
  const p=prSnapshot(Number(number));
  if(flag)assert.equal(selected,p.head,'Selected commit is no longer PR head');
  // Fetch by ref, not a moving checkout; only read the verified commit objects.
  git(['fetch','--no-tags','origin','refs/heads/main','refs/heads/'+p.branch]);
  assertSame(p);
  const baseFiles=inventory(p.base),headFiles=inventory(p.head);
  const changed=git(['diff','--name-only','-z','--no-renames',p.base+'...'+p.head,'--']).split('\0').filter(Boolean);
  const plan=expectedWorkflows(baseFiles,headFiles,changed);
  const runs=runsFor(p);
  const expected=plan.expected.map(path=>({...classify(path,runs,p.head,p.branch),path,dispatchReady:allowed.has(path)&&hasGuard(baseFiles[path])&&hasGuard(headFiles[path])}));
  const headChecks=checkSummary(p.head),mergeChecks=checkSummary(p.merge);
  console.log(JSON.stringify({pr:p,changedPaths:changed.length,expected,headChecks,mergeChecks,releaseAuthorized:false,deployAuthorized:false},null,2));
  if(!flag)return;
  git(['merge-base','--is-ancestor',p.base,p.head]);
  assert.ok(p.mergeable===true,'PR mergeability must be confirmed');
  assert.ok(Array.isArray(headChecks)&&Array.isArray(mergeChecks),'Cannot establish check visibility; do not dispatch');
  assert.ok(![...headChecks,...mergeChecks].some(c=>c.status!=='completed'),'Pending check evidence exists; let existing checks finish');
  assert.ok(Number.isFinite(Date.parse(p.updatedAt))&&Date.now()-Date.parse(p.updatedAt)>=15*60*1000,'PR updated within 15 minutes; allow automatic registration before recovery');
  for(const item of expected){
    if(item.state!=='missing'||!item.dispatchReady)continue;
    assertSame(p);
    if(classify(item.path,runsFor(p),p.head,p.branch).state!=='missing'){console.log('Skip newly registered run: '+item.path);continue;}
    const file=item.path.split('/').at(-1),args=['workflow','run',file,'--repo',repo,'--ref',p.branch,'-f','expected_head='+p.head];
    if(file==='ci-development-impact.yml')args.push('-f','expected_base='+p.base);
    console.log('Dispatch missing verification: '+file);
    console.log(gh(args));
  }
  assertSame(p);
  console.log('Recovery requests submitted only for registered guarded workflows. Manual runs are supplemental; the PR merge gate is unchanged. Do not merge on this report.');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)main();
