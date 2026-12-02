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
// CRM-R01: page-local dashboard metrics and filters. No cross-scope joins or extra queries.
export function leadDashboardPage(rows,{state='all',interest='all',repeatOnly=false}={}){
 if(!Array.isArray(rows)||rows.length>10||!['all','received','review-ready','review-closed'].includes(state)||typeof repeatOnly!=='boolean'||typeof interest!=='string')throw Error('Invalid dashboard page or filter');
 const states={'received':0,'review-ready':0,'review-closed':0},interests=new Map(),ids=new Set();let enquiries=0,repeat=0;
 for(const row of rows){
  if(typeof row.leadId!=='string'||!row.leadId||ids.has(row.leadId)||!Object.hasOwn(states,row.state)||!['mpc','bipc','jee','neet','tg-eapcet','undecided'].includes(row.interestTrack)||!Number.isSafeInteger(row.inquiryCount)||row.inquiryCount<1)throw Error('Invalid lead dashboard record');
  ids.add(row.leadId);states[row.state]++;interests.set(row.interestTrack,(interests.get(row.interestTrack)??0)+1);enquiries+=row.inquiryCount;if(!Number.isSafeInteger(enquiries))throw Error('Invalid enquiry count');if(row.inquiryCount>1)repeat++;
 }
 if(interest!=='all'&&!interests.has(interest))throw Error('Interest unavailable on loaded page');
 const filtered=rows.filter(row=>(state==='all'||row.state===state)&&(interest==='all'||row.interestTrack===interest)&&(!repeatOnly||row.inquiryCount>1));
 return {leads:rows.length,enquiries,repeat,states,interests:[...interests].sort(([a],[b])=>a.localeCompare(b)),visibleLeadIds:filtered.map(row=>row.leadId),visible:filtered.length};
}

export function enhanceCrmOperations(source){
 const replace=(a,b)=>{if(source.split(a).length!==2)throw Error('CRM operations source drift');source=source.replace(a,()=>b);};
 replace("function clear(){rows=[];","function clear(){$('opsPageInsights')?.remove();rows=[];");
 replace('function renderRows(){','function renderRowsBase(){');
 replace('async function page(path,extra,at=null){',[
  leadPageInsights.toString(),boardPageInsights.toString(),taskPageInsights.toString(),leadDashboardPage.toString(),
  "function renderRows(){renderRowsBase();$('opsPageInsights')?.remove();if(!['leads','board','tasks'].includes(tab)||!scope())return;",
  "const panel=el('section',null,null,'crm-preview');panel.id='opsPageInsights';panel.setAttribute('aria-label','Current page operations insights');$('rows').before(panel);el('h4','Current page operations',panel);el('p','Only the loaded page; not institution-wide totals. Calculated when this page renders.',panel,'note');",
  "if(tab==='leads'){const x=leadPageInsights(rows,Date.now());renderLeadDashboard(panel);el('p','Awaiting qualification: '+x.states.received+' · Ready: '+x.states['review-ready']+' · Closed: '+x.states['review-closed']+' · Repeat enquiries: '+x.repeat,panel);if(x.pending.length){el('p','Review longest-waiting received enquiries first (since latest enquiry).',panel,'note');for(const item of x.pending.slice(0,3))button(panel,'Review '+item.record.interestTrack.toUpperCase()+' · '+item.ageHours+'h since enquiry',()=>pick(item.record));}}",
  "else{const x=boardPageInsights(rows);el('p','Active cases: '+x.active+' · Unassigned: '+x.counts.unassigned+' · Open tasks: '+x.tasks+' · Pending visits: '+x.visits,panel);el('p','Cases without an open task in active counselling stages: '+x.needsTask,panel,'note');if(x.owners.length){el('h4','Assigned workload on this page',panel);for(const o of x.owners)el('p','Counsellor '+o.counsellorId.slice(0,8)+' · '+o.activeCases+' cases · '+o.openTasks+' open tasks',panel);}for(const item of x.next.slice(0,3))button(panel,item.reason+' · '+item.record.admissionCaseId.slice(0,8),()=>pick(item.record));}}",
  "function renderLeadDashboard(panel){const box=el('section',null,panel,'crm-preview');box.id='leadDashboardPage';box.setAttribute('aria-label','Lead dashboard for current authorised scope');el('h4','Lead dashboard · '+(scope().channel==='physical'?'Campus admissions':'Online Academy'),box);el('p','Current authorised scope and loaded page only. Enquiries are not distinct leads or admissions.',box,'note');const summary=leadDashboardPage(rows);el('p','Leads: '+summary.leads+' · Recorded enquiries: '+summary.enquiries+' · Repeat leads: '+summary.repeat,box);el('p','Received: '+summary.states.received+' · Ready: '+summary.states['review-ready']+' · Closed: '+summary.states['review-closed'],box);const state=select(box,'leadDashboardState','Filter loaded leads by state',['all','received','review-ready','review-closed']);state.value='all';const interest=select(box,'leadDashboardInterest','Filter loaded leads by interest',['all',...summary.interests.map(x=>x[0])]);interest.value='all';const repeatLabel=el('label','Repeat enquiries only',box),repeat=el('input',null,repeatLabel);repeat.type='checkbox';repeat.id='leadDashboardRepeat';const count=el('p','',box,'note');count.id='leadDashboardCount';count.setAttribute('role','status');const buttons=[...$('rows').children];if(buttons.length!==rows.length)throw Error('Lead row rendering drift');function apply(){const filter=leadDashboardPage(rows,{state:state.value||'all',interest:interest.value||'all',repeatOnly:repeat.checked});const visible=new Set(filter.visibleLeadIds);for(let i=0;i<buttons.length;i++)buttons[i].hidden=!visible.has(rows[i].leadId);count.textContent='Showing '+filter.visible+' of '+summary.leads+' loaded leads. Filters reset on page or scope change.';}for(const control of [state,interest,repeat])control.addEventListener('change',apply);apply();}",
  "async function page(path,extra,at=null){"
 ].join('\n'));
 replace('for(const x of p.records)render(body,x);',"if(path==='crm-pipeline'&&extra.kind==='tasks'){const x=taskPageInsights(p.records,Date.now());const info=el('div',null,body,'crm-preview');info.setAttribute('data-task-insights','true');el('p','Task page · Overdue: '+x.counts.overdue+' · Next 24h: '+x.counts.next24h+' · Later: '+x.counts.later+' · Completed: '+x.counts.completed,info);el('p','Due status calculated at render time; not a live notification or full queue.',info,'note');for(const item of x.ordered)render(body,item.record);}else for(const x of p.records)render(body,x);");
 return source;
}
