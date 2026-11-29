// W07.9D.4: bounded read-only operations projections. No network or persistence.
// Each function is self-contained so the exact same implementation can be
// embedded in the pinned local CRM browser asset and tested in Node.
export function leadPageInsights(rows,now){
 if(!Array.isArray(rows)||rows.length>10||!Number.isFinite(now))throw Error('Invalid lead page');
 const states={'received':0,'review-ready':0,'review-closed':0};let repeat=0;const pending=[];
 for(const r of rows){
  if(!Object.hasOwn(states,r.state)||!Number.isSafeInteger(r.inquiryCount)||r.inquiryCount<1||!Number.isFinite(Date.parse(r.lastInquiryAt)))throw Error('Invalid lead record');
  states[r.state]++;if(r.inquiryCount>1)repeat++;
  if(r.state==='received')pending.push({record:r,ageHours:Math.max(0,Math.floor((now-Date.parse(r.lastInquiryAt))/3600000))});
 }
 pending.sort((a,b)=>Date.parse(a.record.lastInquiryAt)-Date.parse(b.record.lastInquiryAt)||a.record.leadId.localeCompare(b.record.leadId));
 return {states,repeat,pending,pageCount:rows.length};
}
export function boardPageInsights(rows){
 if(!Array.isArray(rows)||rows.length>10)throw Error('Invalid case page');
 const stages=['unassigned','assigned','counselling-review','follow-up-review','recommendation-review','closed-review'],counts=Object.fromEntries(stages.map(x=>[x,0])),owners=new Map(),next=[];let tasks=0,visits=0,needsTask=0;
 for(const r of rows){
  if(!Object.hasOwn(counts,r.stage)||!Number.isSafeInteger(r.openTaskCount)||r.openTaskCount<0||typeof r.openVisitPending!=='boolean')throw Error('Invalid case record');
  counts[r.stage]++;
  if(r.stage==='closed-review')continue;
  tasks+=r.openTaskCount;if(r.openVisitPending)visits++;
  const actionable=['assigned','counselling-review','follow-up-review'].includes(r.stage)&&r.openTaskCount===0;
  if(actionable)needsTask++;
  if(r.counsellorId!==null){const o=owners.get(r.counsellorId)||{counsellorId:r.counsellorId,activeCases:0,openTasks:0};o.activeCases++;o.openTasks+=r.openTaskCount;owners.set(r.counsellorId,o);}
  if(r.stage==='unassigned'||actionable||r.openVisitPending)next.push({record:r,reason:r.stage==='unassigned'?'Needs assignment':r.openVisitPending?'Pending visit review':'No open task — review next step'});
 }
 return {counts,tasks,visits,needsTask,active:rows.length-counts['closed-review'],owners:[...owners.values()].sort((a,b)=>b.openTasks-a.openTasks||b.activeCases-a.activeCases||a.counsellorId.localeCompare(b.counsellorId)),next,pageCount:rows.length};
}
export function taskPageInsights(rows,now){
 if(!Array.isArray(rows)||rows.length>10||!Number.isFinite(now))throw Error('Invalid task page');
 const counts={overdue:0,next24h:0,later:0,completed:0};const ordered=[];
 for(const r of rows){
  const due=Date.parse(r.dueAt);
  if(!['scheduled','completed'].includes(r.state)||!Number.isFinite(due))throw Error('Invalid task record');
  const bucket=r.state==='completed'?'completed':due<now?'overdue':due<=now+86400000?'next24h':'later';
  counts[bucket]++;ordered.push({record:r,bucket,due});
 }
 const rank={overdue:0,next24h:1,later:2,completed:3};
 ordered.sort((a,b)=>rank[a.bucket]-rank[b.bucket]||a.due-b.due||a.record.taskId.localeCompare(b.record.taskId));
 return {counts,ordered,pageCount:rows.length};
}
export function enhanceCrmOperations(source){
 const replace=(a,b)=>{if(source.split(a).length!==2)throw Error('CRM operations source drift');source=source.replace(a,()=>b);};
 replace("function clear(){rows=[];","function clear(){$('opsPageInsights')?.remove();rows=[];");
 replace('function renderRows(){','function renderRowsBase(){');
 replace('async function page(path,extra,at=null){',[
  leadPageInsights.toString(),boardPageInsights.toString(),taskPageInsights.toString(),
  "function renderRows(){renderRowsBase();$('opsPageInsights')?.remove();if(!['leads','board','tasks'].includes(tab)||!scope())return;",
  "const panel=el('section',null,null,'crm-preview');panel.id='opsPageInsights';panel.setAttribute('aria-label','Current page operations insights');$('rows').before(panel);el('h4','Current page operations',panel);el('p','Only the loaded page; not institution-wide totals. Calculated when this page renders.',panel,'note');",
  "if(tab==='leads'){const x=leadPageInsights(rows,Date.now());el('p','Awaiting qualification: '+x.states.received+' · Ready: '+x.states['review-ready']+' · Closed: '+x.states['review-closed']+' · Repeat enquiries: '+x.repeat,panel);if(x.pending.length){el('p','Review longest-waiting received enquiries first (since latest enquiry).',panel,'note');for(const item of x.pending.slice(0,3))button(panel,'Review '+item.record.interestTrack.toUpperCase()+' · '+item.ageHours+'h since enquiry',()=>pick(item.record));}}",
  "else{const x=boardPageInsights(rows);el('p','Active cases: '+x.active+' · Unassigned: '+x.counts.unassigned+' · Open tasks: '+x.tasks+' · Pending visits: '+x.visits,panel);el('p','Cases without an open task in active counselling stages: '+x.needsTask,panel,'note');if(x.owners.length){el('h4','Assigned workload on this page',panel);for(const o of x.owners)el('p','Counsellor '+o.counsellorId.slice(0,8)+' · '+o.activeCases+' cases · '+o.openTasks+' open tasks',panel);}for(const item of x.next.slice(0,3))button(panel,item.reason+' · '+item.record.admissionCaseId.slice(0,8),()=>pick(item.record));}}",
  "async function page(path,extra,at=null){"
 ].join('\n'));
 replace('for(const x of p.records)render(body,x);',"if(path==='crm-pipeline'&&extra.kind==='tasks'){const x=taskPageInsights(p.records,Date.now());const info=el('div',null,body,'crm-preview');info.setAttribute('data-task-insights','true');el('p','Task page · Overdue: '+x.counts.overdue+' · Next 24h: '+x.counts.next24h+' · Later: '+x.counts.later+' · Completed: '+x.counts.completed,info);el('p','Due status calculated at render time; not a live notification or full queue.',info,'note');for(const item of x.ordered)render(body,item.record);}else for(const x of p.records)render(body,x);");
 return source;
}
