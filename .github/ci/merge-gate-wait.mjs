import {setTimeout as delay} from 'node:timers/promises';

const active = new Set(['queued','in_progress','requested','waiting','pending']);
export function isPendingRun(run){
  return active.has(run?.status) && run.conclusion === null;
}

// Wait only for explicitly classified unfinished or missing exact-head evidence.
// Identity and terminal failures are never converted into a successful check.
export async function observeMergeGate({observe,checkIdentity,now=()=>performance.now(),sleep=delay,waitMs=35*60*1000,intervalMs=30*1000}){
  if(!Number.isFinite(waitMs)||waitMs<0||!Number.isFinite(intervalMs)||intervalMs<=0)throw Error('Invalid merge gate observation limits');
  const deadline=now()+waitMs;
  for(;;){
    await checkIdentity();
    const report=await observe();
    if(report.mergeChecksPassed){await checkIdentity();return report;}
    const pending=report.pendingBlockers??[];
    if(!report.blockers.length||!report.blockers.every(b=>pending.includes(b)))return report;
    const remaining=deadline-now();
    if(remaining<=0)return {...report,blockers:[...report.blockers,'Timed out waiting for applicable exact-head PR workflows']};
    await sleep(Math.min(intervalMs,remaining));
  }
}
