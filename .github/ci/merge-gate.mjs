function requireCondition(ok,message){if(!ok)throw Error(message);}

export function parseTrigger(text){
  const lines=text.split(/\r?\n/), start=lines.indexOf('on:');
  requireCondition(start>=0&&lines.filter(l=>l==='on:').length===1,'Unsupported workflow event declaration');
  let end=start+1;while(end<lines.length&&(/^\s/.test(lines[end])||lines[end]===''))end++;
  const header=lines.slice(start+1,end), pos=header.indexOf('  pull_request:');
  if(pos<0){requireCondition(!header.some(l=>/pull_request/.test(l)),'Unsupported PR trigger');return null;}
  requireCondition(header.filter(l=>l==='  pull_request:').length===1,'Duplicate PR trigger');
  let stop=pos+1;while(stop<header.length&&!/^  \S/.test(header[stop]))stop++;
  const block=header.slice(pos+1,stop).filter(l=>l.trim());
  let paths=null;
  for(const l of block){
    if(l==='    types: [opened, synchronize, reopened, ready_for_review]'||l==='    types: [opened, synchronize, reopened]')continue;
    if(l==='    paths:'){requireCondition(paths===null,'Duplicate paths filter');paths=[];continue;}
    const m=l.match(/^      - '([A-Za-z0-9_./*-]+)'$/);
    requireCondition(paths!==null&&m,'Unsupported PR filter: '+l);paths.push(m[1]);
  }
  requireCondition(paths===null||paths.length>0,'Empty path filter');
  return {paths};
}

export function matches(pattern,path){
  let regex='^';
  for(let i=0;i<pattern.length;i++){
    const c=pattern[i];
    if(c==='*'&&pattern[i+1]==='*'){
      i++;if(pattern[i+1]==='/'){i++;regex+='(?:.*/)?';}else regex+='.*';
    }else if(c==='*')regex+='[^/]*';
    else regex+=c.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  }
  return new RegExp(regex+'$').test(path);
}

export function expectedWorkflows(baseFiles,headFiles,changed){
  requireCondition(Array.isArray(changed)&&changed.length>0,'Empty or unavailable Git diff');
  for(const name of Object.keys(baseFiles))requireCondition(Object.hasOwn(headFiles,name),'Workflow removed; explicit policy review required: '+name);
  const expected=[],known=[];
  for(const [name,source] of Object.entries(headFiles)){
    const current=parseTrigger(source),previous=Object.hasOwn(baseFiles,name)?parseTrigger(baseFiles[name]):null;
    requireCondition(!previous||current,'Existing PR trigger removed: '+name);
    if(!current)continue;
    known.push(name);
    if([current,previous].filter(Boolean).some(p=>p.paths===null||changed.some(path=>p.paths.some(pattern=>matches(pattern,path)))))expected.push(name);
  }
  requireCondition(expected.includes('.github/workflows/verify.yml'),'EDX workflow must be unconditional');
  return {expected:expected.sort(),known:known.sort()};
}

export function validateVerifyTree({testedCommit,testedTree,head,headTree,eventSha}){
  requireCondition([testedCommit,testedTree,head,headTree,eventSha].every(s=>/^[a-f0-9]{40}$/.test(s??'')),'Missing EDX source-tree evidence');
  requireCondition(testedCommit===head||testedCommit===eventSha,'Unexpected EDX checkout');
  requireCondition(testedTree===headTree,'EDX tested a different source tree');
  return true;
}

export function evaluateRuns({expected,known,runs,head,prNumber,repoId,headRepoId,verifyResult,runId,runAttempt}){
  const blockers=[], pendingBlockers=[], evidence=[];
  if(verifyResult!=='success')blockers.push('EDX verify job is not successful');
  const matched=[];
  for(const r of runs.filter(r=>r?.event==='pull_request'&&r.head_sha===head)){
    const associated=Array.isArray(r.pull_requests)?r.pull_requests:[];
    if(!associated.length){blockers.push('Ambiguous exact-head PR run: '+r.id);continue;}
    const pr=associated.find(p=>p.number===prNumber);
    if(!pr)continue;
    if(r.repository?.id!==repoId||r.head_repository?.id!==headRepoId||pr.base?.repo?.id!==repoId||pr.base?.ref!=='main'||pr.head?.repo?.id!==headRepoId){blockers.push('Incorrect PR run identity: '+r.id);continue;}
    if(!Number.isSafeInteger(r.id)||r.id<=0||!Number.isSafeInteger(r.run_attempt)||r.run_attempt<1||!Number.isFinite(Date.parse(r.created_at))||typeof r.path!=='string'){
      blockers.push('Malformed PR run evidence: '+r.id);continue;
    }
    matched.push(r);
  }
  const required=new Set([...expected,...matched.map(r=>r.path)]);
  const own='.github/workflows/verify.yml';
  for(const path of [...required].sort()){
    if(!known.includes(path)){blockers.push('Unreviewed PR workflow: '+path);continue;}
    const candidates=matched.filter(r=>r.path===path).sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at)||b.id-a.id||b.run_attempt-a.run_attempt);
    const latest=candidates[0];
    if(!latest){const reason='Missing exact-head run: '+path;blockers.push(reason);pendingBlockers.push(reason);continue;}
    evidence.push({path,id:latest.id,attempt:latest.run_attempt,status:latest.status,conclusion:latest.conclusion});
    if(path===own){if(String(latest.id)!==String(runId)||String(latest.run_attempt)!==String(runAttempt))blockers.push('Different or stale EDX run attempt');continue;}
    if(latest.status!=='completed'||latest.conclusion!=='success'){
      const reason='Not successful: '+path+' ('+latest.status+'/'+latest.conclusion+')';
      blockers.push(reason);
      if(isPendingRun(latest))pendingBlockers.push(reason);
    }
  }
  return {blockers,pendingBlockers,evidence,required:[...required].sort(),mergeChecksPassed:blockers.length===0,releaseAuthorized:false,deployAuthorized:false};
}

import {execFileSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {isPendingRun,observeMergeGate} from './merge-gate-wait.mjs';

function git(args){return execFileSync('git',args,{encoding:'utf8',maxBuffer:32*1024*1024});}
function api(path,paginate=false){
  const args=['api',path,...(paginate?['--paginate','--slurp']:[])];
  return JSON.parse(execFileSync('gh',args,{encoding:'utf8',maxBuffer:32*1024*1024}));
}
function inventory(ref){
  const files=git(['ls-tree','-r','--name-only','-z',ref,'--','.github/workflows/']).split('\0').filter(p=>/^\.github\/workflows\/[^/]+\.ya?ml$/.test(p));
  return Object.fromEntries(files.map(p=>[p,git(['show',ref+':'+p])]));
}
function currentPr(e){
  const p=api('repos/'+e.GITHUB_REPOSITORY+'/pulls/'+e.CI_PR_NUMBER);
  requireCondition(p.state==='open'&&p.base.ref==='main'&&p.head.sha===e.CI_HEAD&&p.base.sha===e.CI_BASE,'PR source or main changed during verification');
  requireCondition(Number(p.number)===Number(e.CI_PR_NUMBER)&&p.base.repo.full_name===e.GITHUB_REPOSITORY,'PR identity mismatch');
  const mainRef=api('repos/'+e.GITHUB_REPOSITORY+'/git/ref/heads/main');
  requireCondition(mainRef.object?.sha===e.CI_BASE,'Remote main changed during verification');
  return p;
}
async function main(){
  const e=process.env;
  let report={mergeChecksPassed:false,releaseAuthorized:false,deployAuthorized:false};
  try{
    requireCondition(/^[a-f0-9]{40}$/.test(e.CI_HEAD??'')&&/^[a-f0-9]{40}$/.test(e.CI_BASE??'')&&/^[1-9][0-9]*$/.test(e.CI_PR_NUMBER??''),'Missing PR source identity');
    requireCondition(git(['rev-parse','HEAD']).trim()===e.CI_HEAD,'Wrong checkout');
    git(['merge-base','--is-ancestor',e.CI_BASE,e.CI_HEAD]);
    const pr=currentPr(e);
    const headTree=git(['rev-parse','HEAD^{tree}']).trim();
    validateVerifyTree({testedCommit:e.CI_VERIFY_CHECKOUT,testedTree:e.CI_VERIFY_TREE,head:e.CI_HEAD,headTree,eventSha:e.GITHUB_SHA});
    const changed=git(['diff','--name-only','-z','--no-renames',e.CI_BASE+'...'+e.CI_HEAD,'--']).split('\0').filter(Boolean);
    const plan=expectedWorkflows(inventory(e.CI_BASE),inventory(e.CI_HEAD),changed);
    const route='repos/'+e.GITHUB_REPOSITORY+'/actions/runs?event=pull_request&head_sha='+e.CI_HEAD+'&per_page=100';
    // Independent specialist workflows can finish later than the core EDX job.
    report=await observeMergeGate({checkIdentity:()=>currentPr(e),observe:()=>{
      const pages=api(route,true);
      requireCondition(Array.isArray(pages)&&pages.every(p=>Array.isArray(p.workflow_runs)),'Invalid workflow evidence');
      report={head:e.CI_HEAD,base:e.CI_BASE,pr:Number(e.CI_PR_NUMBER),changedPaths:changed.length,verifiedCheckout:e.CI_VERIFY_CHECKOUT,verifiedTree:e.CI_VERIFY_TREE,headTree,...evaluateRuns({...plan,runs:pages.flatMap(p=>p.workflow_runs),head:e.CI_HEAD,prNumber:Number(e.CI_PR_NUMBER),repoId:pr.base.repo.id,headRepoId:pr.head.repo.id,verifyResult:e.CI_VERIFY_RESULT,runId:e.GITHUB_RUN_ID,runAttempt:e.GITHUB_RUN_ATTEMPT})};
      if(report.pendingBlockers.length)console.log('Awaiting exact-head CI evidence: '+JSON.stringify(report.pendingBlockers));
      return report;
    }});
    currentPr(e);
  }catch(error){report={...report,mergeChecksPassed:false,blockers:[...(report.blockers??[]),String(error.message)],releaseAuthorized:false,deployAuthorized:false};}
  writeFileSync('ci-merge-gate.json',JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report,null,2));
  if(!report.mergeChecksPassed)process.exitCode=1;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)await main();
