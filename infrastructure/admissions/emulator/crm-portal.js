'use strict';
const $=id=>document.getElementById(id),status=s=>$('status').textContent=s;
const titles={overview:'Operations centre',intake:'Enquiry intake',leads:'Lead directory',cases:'Admission cases',board:'Admissions pipeline',tasks:'Counsellor & tasks',guidance:'Recommendations',visits:'Campus visits',readiness:'Application readiness'};
const stages=['unassigned','assigned','counselling-review','follow-up-review','recommendation-review','closed-review'];
const interests=['mpc','bipc','jee','neet','tg-eapcet','undecided'];
let followupCursor=null,rosterCursor=null,rosterScope=null;
function resetAllocation(){rosterCursor=null;rosterScope=null;$('boardCounsellor').replaceChildren();const o=el('option','All cases',$('boardCounsellor'));o.value='';$('rosterNext').hidden=true;$('allocationNote').textContent='';}
const resetLeadFilters=()=>{$('leadState').value='';$('leadInterest').value='';$('taskQueueState').value='scheduled';resetAllocation();};
let token=null,context=null,tab='leads',busy=false,rows=[],selected=null,after=null,cursor=null,pending=null;
const scopeKey=s=>s.organisationId+':'+s.channel,scope=()=>context?.scopes.find(s=>scopeKey(s)===$('scope').value),rev=k=>scope()?.[k+'Revision']??null;
const domain=()=>['intake','leads'].includes(tab)?'acquisition':tab==='cases'?'case':['board','tasks'].includes(tab)?'pipeline':'guidance';
const base=()=>({organisationId:scope().organisationId,channel:scope().channel});
const label=s=>String(s??'—').replaceAll('-',' ');
const money=n=>Number.isSafeInteger(n)?(n/100).toLocaleString('en-IN',{style:'currency',currency:'INR'}):'—';
async function api(path,input){const r=await fetch('/surya/api/'+path,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(input),cache:'no-store'});const v=await r.json();if(!r.ok){
 if(r.status===403&&['crm-context','crm-board','crm-list','crm-detail','crm-profile','crm-pipeline','crm-guidance','crm-application-detail','crm-application-create','crm-application-revise','crm-application-history','crm-campus-preferences','planning-list','commercial-list'].includes(path)){
  clear();resetAllocation();context=null;$('scope').replaceChildren();$('scopeNote').textContent='Review permissions unavailable until refreshed.';for(const k of ['acquisition','case','pipeline','guidance','application','eligibility'])$(k+'Cap').textContent='Held';paintRecovery();
 }
 throw Error(v.error??'Operation unavailable');}return v;}
async function task(fn){if(busy)return;busy=true;document.querySelector('main').setAttribute('aria-busy','true');$('workspace').inert=true;$('login').inert=true;try{await fn();}catch(e){status(e.message??'Operation unavailable');}finally{busy=false;$('workspace').inert=false;$('login').inert=false;document.querySelector('main').setAttribute('aria-busy','false');}}
const on=(id,fn)=>$(id).addEventListener('click',()=>task(fn));
function el(tag,text,parent,cls){const e=document.createElement(tag);if(text!==null)e.textContent=text;if(cls)e.className=cls;if(parent)parent.append(e);return e;}
function button(parent,text,fn,cls){const b=el('button',text,parent,cls);b.type='button';b.addEventListener('click',()=>task(fn));return b;}
function options(e,items,key,name,placeholder='Choose record'){e.replaceChildren();const b=el('option',placeholder,e);b.value='';for(const x of items){const o=el('option',name(x),e);o.value=key(x);}}
function field(parent,id,caption,type='text',value=''){const l=el('label',caption,parent),e=el('input',null,l);e.id=id;e.type=type;e.value=value;e.autocomplete='off';return e;}
function select(parent,id,caption,values,key=x=>x,name=label){const l=el('label',caption,parent),e=el('select',null,l);e.id=id;options(e,values,key,name);return e;}
const val=id=>$(id).value.trim(),uuid=()=>crypto.randomUUID();
const required=id=>{const v=val(id);if(!v)throw Error('Complete the required review fields.');return v;};
// datetime-local is a wall clock, not an instant. Admissions always operates in IST.
const instant=id=>{
 const value=required(id);
 if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value))throw Error('Choose a valid date and time (IST).');
 const wall=new Date(value+':00.000Z');
 if(!Number.isFinite(wall.getTime())||wall.toISOString().slice(0,16)!==value)throw Error('Choose a valid date and time (IST).');
 return new Date(value+':00+05:30').toISOString();
};
const idOf=x=>x?.admissionCaseId??x?.leadId;
const titleOf=x=>x.admissionCaseId?'Case '+x.admissionCaseId.slice(0,8):'Lead '+x.leadId.slice(0,8)+' · '+String(x.interestTrack).toUpperCase();
function clear(){rows=[];clearOperationsCentre();$('recordWorkspace').hidden=false;selected=null;cursor=after=null;$('leadQueueControls').hidden=true;$('allocationControls').hidden=true;$('allocationSummary').textContent='';$('followupQueue').hidden=true;followupCursor=null;$('followupRows').replaceChildren();$('followupNote').textContent='';$('followupNext').hidden=true;for(const id of ['rows','details','ids','history','actions','board'])$(id).replaceChildren();$('board').hidden=true;$('technical').hidden=true;$('technical').open=false;$('selected').textContent='No record selected';$('next').hidden=true;$('actionNote').textContent='';$('pageNote').textContent='';}
async function refreshContext(){const old=$('scope').value;clear();resetAllocation();context=null;$('scope').replaceChildren();$('scopeNote').textContent='Review permissions unavailable until refreshed.';paintRecovery();for(const k of ['acquisition','case','pipeline','guidance','application','eligibility'])$(k+'Cap').textContent='Held';context=await api('crm-context',{});options($('scope'),context.scopes,scopeKey,s=>s.name+' · '+(s.channel==='physical'?'Physical admissions':'Online Academy'),'Choose authorised scope');if(context.scopes.some(s=>scopeKey(s)===old))$('scope').value=old;else if(!old&&context.scopes.length)$('scope').value=scopeKey(context.scopes[0]);paintScope();}
function paintScope(){const s=scope();$('scopeNote').textContent=(s?s.name+' · '+label(s.channel):'Choose authorised scope')+(context?.truncated?' · Scope discovery capped.':'');for(const k of ['acquisition','case','pipeline','guidance','application','eligibility'])$(k+'Cap').textContent=rev(k)===null?'Held':'Review';paintRecovery();}
function details(record){$('details').replaceChildren();$('ids').replaceChildren();$('technical').hidden=true;$('technical').open=false;for(const [k,v] of Object.entries(record)){if(v!==null&&typeof v==='object')continue;const target=k.endsWith('Id')?$('ids'):$('details');if(target===$('ids'))$('technical').hidden=false;el('dt',k.replace(/([A-Z])/g,' $1').replace(/^./,s=>s.toUpperCase()),target);el('dd',v===null?'Not confirmed / not applicable':typeof v==='boolean'?v?'Yes':'No':String(v),target);}}
function renderRows(){const e=$('rows');e.replaceChildren();for(const x of rows){const b=button(e,titleOf(x),()=>pick(x));el('small',label(x.stage??x.state)+' · revision '+x.revision,b);if(['leads','intake'].includes(tab)&&Number.isSafeInteger(x.inquiryCount)&&x.inquiryCount>0)el('small',x.inquiryCount===1?'1 enquiry':x.inquiryCount+' enquiries · Repeat enquiry',b);b.setAttribute('aria-pressed',String(idOf(selected)===idOf(x)));}if(!rows.length)e.textContent='No records on this page.';if(tab==='board'){const b=$('board');b.hidden=false;b.className='crm-board';b.replaceChildren();for(const stage of stages){const lane=el('section',null,b,'crm-lane'),items=rows.filter(x=>x.stage===stage);el('h3',label(stage)+' · '+items.length,lane);if(!items.length)el('p','No cases on this page',lane);for(const x of items){const card=button(lane,titleOf(x),()=>pick(x));el('small',x.openTaskCount+' pending review tasks',card);}}}}
async function page(path,extra,at=null){return api(path,{...base(),...extra,limit:10,after:at});}
// A bounded snapshot only. The decorative canvas never reads or mutates data.
let opsFrame=null,opsPaused=false,opsSnapshot=null,opsLastFrame=0;
const opsMedia=matchMedia('(prefers-reduced-motion: reduce)');
function stopOpsMotion(){if(opsFrame!==null)cancelAnimationFrame(opsFrame);opsFrame=null;}
function clearOperationsCentre(){stopOpsMotion();opsSnapshot=null;$('operationsCentre').hidden=true;for(const id of ['opsMetrics','opsNodes','opsAttention','opsStages','opsActivity','opsSignals','opsComparison','opsCompareScope','opsReport'])$(id).replaceChildren();$('opsScope').textContent='';$('opsFreshness').textContent='';$('opsCompareNote').textContent='Select another authorised scope. Comparison reads are on demand.';$('opsCompare').disabled=true;$('opsReportRun').disabled=true;$('opsReportNote').textContent='Generate a report for the current authorised scope.';$('opsTasks').disabled=true;$('opsActivityKind').value='all';const c=$('opsCanvas').getContext('2d');c?.clearRect(0,0,960,400);}
function paintOpsMotion(){
 stopOpsMotion();const b=$('opsMotion');b.disabled=opsMedia.matches;b.textContent=opsMedia.matches?'Reduced motion enabled':opsPaused?'Play animation':'Pause animation';b.setAttribute('aria-pressed',String(opsPaused||opsMedia.matches));
 if(!opsSnapshot||$('operationsCentre').hidden)return;
 const canvas=$('opsCanvas'),ctx=canvas.getContext('2d');if(!ctx)return;
 const draw=t=>{
  const animate=!opsPaused&&!opsMedia.matches&&!document.hidden;
  if(!animate||t===0||t-opsLastFrame>=33){
   opsLastFrame=t;ctx.clearRect(0,0,960,400);ctx.fillStyle='#112940';ctx.fillRect(0,0,960,400);
   ctx.fillStyle='#28445b';for(let x=24;x<960;x+=32)for(let y=20;y<400;y+=32){ctx.beginPath();ctx.arc(x,y,1,0,Math.PI*2);ctx.fill();}
   const centres=[120,360,600,840],colours=['#72cfe6','#a6d9bb','#f2c789','#b7b3ef'],names=['ENQUIRY DESK','COUNSELLING','FOLLOW-UP DESK','APPLICATIONS'];
   const s=opsSnapshot,counts=[s.lead?s.lead.records.filter(x=>x.state==='received').length:null,s.board?s.board.records.filter(x=>x.stage!=='closed-review').length:null,s.tasks?s.tasks.records.length:null,null];
   ctx.font='600 16px system-ui';ctx.textAlign='center';
   for(let i=0;i<4;i++){
    const x=centres[i],colour=colours[i],count=counts[i],y=155;
    ctx.fillStyle='#18374f';ctx.fillRect(x-99,38,198,272);ctx.strokeStyle='#36546d';ctx.lineWidth=1;ctx.strokeRect(x-99,38,198,272);
    ctx.fillStyle=colour;ctx.fillText(names[i],x,65);
    ctx.fillStyle='#e2edf5';ctx.font='600 28px system-ui';ctx.fillText(count===null?'—':String(count),x,103);ctx.font='13px system-ui';ctx.fillStyle='#b6c8d9';ctx.fillText(i===3?'Open readiness review':count===null?'Permission held':'Loaded page',x,123);
    // Stylised human role, not a real staff presence indicator.
    const bob=animate?Math.sin(t/550+i)*2:0;
    ctx.fillStyle='#264963';ctx.fillRect(x-66,y+50,132,40);ctx.fillStyle='#53758b';ctx.fillRect(x-56,y+45,112,7);
    ctx.fillStyle='#102b40';ctx.fillRect(x+18,y+9,45,33);ctx.strokeStyle=colour;ctx.strokeRect(x+18,y+9,45,33);
    ctx.fillStyle=colour;ctx.fillRect(x+24,y+18,22,3);ctx.fillRect(x+24,y+26,30,3);
    ctx.fillStyle=colour;ctx.beginPath();ctx.arc(x-18,y+bob,13,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#426785';ctx.beginPath();ctx.arc(x-18,y+42+bob,24,Math.PI,2*Math.PI);ctx.fill();ctx.fillRect(x-42,y+36+bob,48,12);
    ctx.strokeStyle=colour;ctx.lineWidth=2;ctx.beginPath();ctx.arc(x-18,y+bob,17,Math.PI,2*Math.PI);ctx.stroke();
    ctx.strokeStyle='#9ab4ca';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x-12,y+29+bob);ctx.lineTo(x+12,y+39);ctx.stroke();
    ctx.fillStyle='#b6c8d9';ctx.font='13px system-ui';ctx.fillText(['Qualification queue','Case ownership','Scheduled reviews','Draft and eligibility'][i],x,278);
    ctx.font='600 16px system-ui';
   }
   ctx.strokeStyle='#6a8ca5';ctx.lineWidth=2;ctx.setLineDash([5,8]);ctx.beginPath();ctx.moveTo(120,348);ctx.lineTo(840,348);ctx.stroke();ctx.setLineDash([]);
   for(let i=0;i<3;i++){const f=animate?((t/3000+i*.31)%1):.5,x=centres[i]+240*f;ctx.fillStyle=colours[i];ctx.fillRect(x-10,339,20,18);ctx.strokeStyle='#112940';ctx.beginPath();ctx.moveTo(x-10,339);ctx.lineTo(x,348);ctx.lineTo(x+10,339);ctx.stroke();}
   ctx.fillStyle='#b6c8d9';ctx.font='13px system-ui';ctx.fillText('ILLUSTRATIVE WORKFLOW MOVEMENT · NOT A LIVE EVENT FEED',480,384);
  }
  if(animate&&tab==='overview'&&opsSnapshot&&!$('operationsCentre').hidden)opsFrame=requestAnimationFrame(draw);else opsFrame=null;
 };
 draw(0);
}
function opsSummary(s,now){
 const l=s.lead?.records??[],b=s.board?.records??[],t=s.tasks?.records??[];
 return {waiting:s.lead?l.filter(x=>x.state==='received').length:null,repeat:s.lead?l.filter(x=>x.inquiryCount>1).length:null,active:s.board?b.filter(x=>x.stage!=='closed-review').length:null,unassigned:s.board?b.filter(x=>x.stage==='unassigned').length:null,needsAction:s.board?b.filter(x=>['assigned','counselling-review','follow-up-review'].includes(x.stage)&&x.openTaskCount===0).length:null,overdue:s.tasks?t.filter(x=>Date.parse(x.dueAt)<now).length:null,scheduled:s.tasks?t.length:null};
}
async function readOpsSnapshot(s){
 const input={organisationId:s.organisationId,channel:s.channel,limit:10,after:null},startedAt=Date.now();
 const read=async(k,path,extra)=>{
  const revision=s[k+'Revision']??null;if(revision===null)return null;
  const r=await api(path,{...input,...extra});
  if(r.productionAuthorized!==false||r.grantRevision!==revision||!Array.isArray(r.records)||r.records.length>10){clear();throw Error('Review permissions changed. Refresh scope.');}
  return r;
 };
 const lead=await read('acquisition','crm-list',{kind:'lead',leadId:null}),board=await read('pipeline','crm-board',{}),tasks=await read('pipeline','crm-pipeline',{kind:'task-queue',admissionCaseId:null,taskState:'scheduled'});
 return {lead,board,tasks,startedAt,readAt:Date.now(),scopeKey:scopeKey(s),name:s.name,channel:s.channel};
}
function renderOpsActivity(){
 const e=$('opsActivity');e.replaceChildren();if(!opsSnapshot)return;
 const s=opsSnapshot,kind=$('opsActivityKind').value,leads=s.lead?.records??[],tasks=s.tasks?.records??[];
 const open=async next=>{await refreshContext();await show(next);};
 if(kind!=='tasks'){
  el('h4','Recorded enquiries',e);
  if(!s.lead)el('p','Acquisition permission held.',e,'note');
  else if(!leads.length)el('p','No enquiries on loaded lead page.',e,'note');
  else for(const r of [...leads].sort((a,b)=>Date.parse(b.lastInquiryAt)-Date.parse(a.lastInquiryAt)||a.leadId.localeCompare(b.leadId))){
   const n=button(e,String(r.interestTrack).toUpperCase()+' · '+label(r.state),()=>open('leads'));el('small','Last recorded enquiry '+indiaDate(Date.parse(r.lastInquiryAt))+' IST · '+r.inquiryCount+' enquiries · Lead '+r.leadId.slice(0,8),n);
  }
 }
 if(kind!=='enquiries'){
  el('h4','Scheduled follow-ups',e);
  if(!s.tasks)el('p','Pipeline permission held.',e,'note');
  else if(!tasks.length)el('p','No scheduled tasks on loaded task page.',e,'note');
  else for(const r of [...tasks].sort((a,b)=>Date.parse(a.dueAt)-Date.parse(b.dueAt)||a.taskId.localeCompare(b.taskId))){
   const n=button(e,label(r.taskType)+' · '+(Date.parse(r.dueAt)<s.readAt?'Overdue at snapshot':'Scheduled'),()=>open('tasks'));el('small','Due '+indiaDate(Date.parse(r.dueAt))+' IST · Case '+r.admissionCaseId.slice(0,8),n);
  }
 }
}
function renderOpsSignals(){
 const e=$('opsSignals');e.replaceChildren();if(!opsSnapshot)return;const x=opsSummary(opsSnapshot,opsSnapshot.readAt);
 for(const [name,n,description] of [['Qualification backlog',x.waiting,'Review received leads before opening cases.'],['Repeat enquiry review',x.repeat,'Inspect existing enquiry history before creating a new lead.'],['Assignment backlog',x.unassigned,'Review unassigned cases on the loaded page.'],['Next action missing',x.needsAction,'Review active counselling-stage cases without an open task.'],['Overdue follow-up',x.overdue,'Prioritise scheduled tasks past their due time.']]){
  const item=el('div',null,e,'ops-signal');el('strong',name+' · '+(n===null?'Held':String(n)),item);el('span',n===null?'Permission held.':n===0?'No matching records on this page.':description,item);
 }
}
async function compareOps(){
 const chosen=$('opsCompareScope').value,target=context?.scopes.find(s=>scopeKey(s)===chosen),current=opsSnapshot,e=$('opsComparison');e.replaceChildren();
 if(!current||!scope()||current.scopeKey!==scopeKey(scope())||!target||chosen===current.scopeKey)throw Error('Choose a different authorised comparison scope.');
 $('opsCompareNote').textContent='Reading selected comparison scope…';
 try{
  const other=await readOpsSnapshot(target);
  if(!opsSnapshot||opsSnapshot!==current||tab!=='overview'||scopeKey(scope())!==current.scopeKey)throw Error('Scope changed. Refresh snapshot.');
  for(const s of [current,other]){const card=el('div',null,e,'ops-compare-card'),x=opsSummary(s,s.readAt);el('h4',s.name+' · '+label(s.channel),card);el('p','Snapshot '+indiaDate(s.readAt)+' IST',card,'note');const dl=el('dl',null,card);
   for(const [name,n] of [['Awaiting qualification',x.waiting],['Repeat leads',x.repeat],['Active cases',x.active],['Unassigned cases',x.unassigned],['Cases without next task',x.needsAction],['Overdue follow-ups',x.overdue],['Scheduled tasks',x.scheduled]]){el('dt',name,dl);el('dd',n===null?'Held':String(n),dl);}
   el('p','Loaded leads / cases / tasks: '+[s.lead,s.board,s.tasks].map(r=>r?r.records.length+(r.nextCursor?'+':''):'Held').join(' / '),card,'note');
  }
  $('opsCompareNote').textContent='Separate bounded snapshots. A plus sign indicates further pages; no comparative ranking.';
 }catch(err){e.replaceChildren();$('opsCompareNote').textContent='Comparison unavailable. Refresh scope.';throw err;}
}
// CRM-03: bounded on-demand current inventory, not a historical analytics store.
async function collectReportPages(read,idKey,maxPages=3){
 const records=[],seen=new Set(),cursors=new Set();let after=null,pages=0;
 if(!Number.isInteger(maxPages)||maxPages<1||maxPages>3)throw Error('Invalid report page budget.');
 do{
  const r=await read(after);pages++;
  if(!r||!Array.isArray(r.records)||r.records.length>10)throw Error('Invalid report page.');
  for(const row of r.records){const id=row?.[idKey];if(typeof id!=='string'||!id||seen.has(id))throw Error('Report records changed during paging. Refresh and retry.');seen.add(id);records.push(row);}
  after=r.nextCursor;
  if(after!==null){const last=r.records.at(-1),task=idKey==='taskId',expected=task&&last?{taskId:last.taskId,dueAt:last.dueAt,revision:last.revision}:last?.[idKey];const valid=task?after&&typeof after==='object'&&Object.keys(after).length===3&&after.taskId===expected?.taskId&&after.dueAt===expected?.dueAt&&after.revision===expected?.revision:typeof after==='string'&&after===expected;const key=JSON.stringify(after);if(!last||!valid||cursors.has(key))throw Error('Report cursor unavailable. Refresh and retry.');cursors.add(key);}
 }while(after!==null&&pages<maxPages);
 return {records,pages,exhausted:after===null,coverageVerified:false};
}
function buildReviewReport(data,now){
 const l=data.leads?.records??[],b=data.cases?.records??[],t=data.tasks?.records??[];
 const interests=['mpc','bipc','jee','neet','tg-eapcet','undecided'],leadStates=['received','review-ready','review-closed'],stages=['unassigned','assigned','counselling-review','follow-up-review','recommendation-review','closed-review'];
 const byInterest=Object.fromEntries(interests.map(k=>[k,0])),byState=Object.fromEntries(leadStates.map(k=>[k,0])),byStage=Object.fromEntries(stages.map(k=>[k,0])),owners=new Map();
 let repeat=0,recordedEnquiries=0,waitingOver24h=0,overdue=0,dueToday=0,upcoming=0;
 const day=t=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(t);
 const today=day(now),firstLeadDays=Object.fromEntries(Array.from({length:7},(_,i)=>[day(now-(6-i)*86400000),0]));
 for(const r of l){const first=Date.parse(r.firstInquiryAt),last=Date.parse(r.lastInquiryAt);if(!Object.hasOwn(byInterest,r.interestTrack)||!Object.hasOwn(byState,r.state)||!Number.isSafeInteger(r.inquiryCount)||r.inquiryCount<1||!Number.isFinite(first)||!Number.isFinite(last)||first>last)throw Error('Invalid lead report record.');byInterest[r.interestTrack]++;byState[r.state]++;recordedEnquiries+=r.inquiryCount;if(r.inquiryCount>1)repeat++;if(r.state==='received'&&now-last>=86400000)waitingOver24h++;const d=day(first);if(Object.hasOwn(firstLeadDays,d))firstLeadDays[d]++;}
 for(const r of b){if(!Object.hasOwn(byStage,r.stage)||!Number.isSafeInteger(r.openTaskCount)||r.openTaskCount<0||!(r.counsellorId===null||typeof r.counsellorId==='string'))throw Error('Invalid case report record.');byStage[r.stage]++;if(r.stage==='closed-review'||!r.counsellorId)continue;const o=owners.get(r.counsellorId)??{id:r.counsellorId,cases:0,tasks:0};o.cases++;o.tasks+=r.openTaskCount;owners.set(r.counsellorId,o);}
 for(const r of t){const due=Date.parse(r.dueAt);if(r.state!=='scheduled'||!Number.isFinite(due))throw Error('Invalid task report record.');if(due<now)overdue++;else if(day(due)===today)dueToday++;else upcoming++;}
 return {byInterest,byState,byStage,repeat,recordedEnquiries,waitingOver24h,firstLeadDays,owners:[...owners.values()].sort((a,b)=>b.tasks-a.tasks||b.cases-a.cases||a.id.localeCompare(b.id)),overdue,dueToday,upcoming};
}
async function generateOpsReport(){
 const e=$('opsReport'),note=$('opsReportNote');e.replaceChildren();const current=scope(),snapshot=opsSnapshot;
 if(!current||!snapshot||snapshot.scopeKey!==scopeKey(current)||tab!=='overview')throw Error('Refresh the authorised dashboard first.');
 const started=Date.now(),input={organisationId:current.organisationId,channel:current.channel,limit:10},data={};
 note.textContent='Reading bounded review pages…';
 try{
  for(const [name,k,path,extra,idKey] of [['leads','acquisition','crm-list',{kind:'lead',leadId:null},'leadId'],['cases','pipeline','crm-board',{},'admissionCaseId'],['tasks','pipeline','crm-pipeline',{kind:'task-queue',admissionCaseId:null,taskState:'scheduled'},'taskId']]){
   const revision=current[k+'Revision']??null;
   data[name]=revision===null?null:await collectReportPages(async after=>{
    const r=await api(path,{...input,...extra,after});
    if(r.productionAuthorized!==false||r.grantRevision!==revision)throw Error('Report permissions changed. Refresh scope.');
    return r;
   },idKey);
  }
  if(tab!=='overview'||opsSnapshot!==snapshot||!scope()||scopeKey(scope())!==snapshot.scopeKey)throw Error('Report scope changed.');
  const finished=Date.now(),r=buildReviewReport(data,finished),grid=el('div',null,e,'ops-report-grid');
  const section=(name,family)=>{const card=el('div',null,grid,'ops-report-section');el('h4',name,card);const d=data[family];el('p',d?d.records.length+' records · '+d.pages+' page(s) · '+(d.exhausted?'Traversal ended — completeness unverified':'Page cap reached — partial coverage'):'Permission held',card,'ops-report-coverage');return d?card:null;};
  const row=(card,k,v)=>{const d=el('div',null,card,'ops-report-row');el('span',k,d);el('strong',String(v),d);};
  let card=section('Lead inventory by programme','leads');if(card){for(const [k,v] of Object.entries(r.byInterest))row(card,k.toUpperCase(),v);row(card,'Repeat leads',r.repeat);row(card,'All recorded enquiries on loaded leads',r.recordedEnquiries);}
  card=section('Qualification & first enquiry dates','leads');if(card){for(const [k,v] of Object.entries(r.byState))row(card,label(k),v);row(card,'Received leads waiting ≥24h since last enquiry',r.waitingOver24h);el('p','First enquiry date of loaded leads · last 7 India calendar days (not daily total enquiries)',card,'note');for(const [k,v] of Object.entries(r.firstLeadDays))row(card,k,v);}
  card=section('Case stage and owner workload','cases');if(card){for(const [k,v] of Object.entries(r.byStage))row(card,label(k),v);for(const owner of r.owners)row(card,'Counsellor '+owner.id.slice(0,8),owner.cases+' active / '+owner.tasks+' tasks');}
  card=section('Scheduled task deadlines','tasks');if(card){row(card,'Overdue at report cutoff',r.overdue);row(card,'Due later today',r.dueToday);row(card,'Upcoming',r.upcoming);}
  note.textContent='Report v1 · '+current.name+' · '+label(current.channel)+' · '+indiaDate(started)+'–'+indiaDate(finished)+' IST. Separate current-state reads, not an atomic snapshot. Completeness is unverified even if traversal ends; concurrent changes can omit records.';
 }catch(err){e.replaceChildren();note.textContent='Report unavailable or changed during paging. Refresh scope and restart report.';throw err;}
}
async function loadOperationsCentre(){
 $('recordWorkspace').hidden=true;
 if(!scope()){ $('operationsCentre').hidden=false;$('opsScope').textContent='Choose an authorised scope.';return;}
 const snapshot=await readOpsSnapshot(scope()),{lead,board,tasks}=snapshot;
 const l=lead?.records??[],b=board?.records??[],t=tasks?.records??[],now=Date.now(),today=indiaDay(now);
 const waiting=l.filter(x=>x.state==='received').length,ready=l.filter(x=>x.state==='review-ready').length,repeat=l.filter(x=>x.inquiryCount>1).length,unassigned=b.filter(x=>x.stage==='unassigned').length,active=b.filter(x=>x.stage!=='closed-review').length,overdue=t.filter(x=>Date.parse(x.dueAt)<now).length,dueToday=t.filter(x=>Date.parse(x.dueAt)>=now&&indiaDay(Date.parse(x.dueAt))===today).length;
 opsSnapshot=snapshot;$('opsScope').textContent=scope().name+' · '+label(scope().channel);$('opsFreshness').textContent='Read '+indiaDate(now)+' IST · first '+(lead?l.length:'held')+' leads / '+(board?b.length:'held')+' cases / '+(tasks?t.length:'held')+' tasks'+([lead,board,tasks].some(x=>x?.nextCursor)?' · More records exist.':'');
 const metric=(title,value,description,tone)=>{const m=el('div',null,$('opsMetrics'),'ops-metric');if(tone)m.dataset.tone=tone;el('span',title,m);el('strong',value===null?'Held':String(value),m);el('small',description,m);};
 metric('Awaiting qualification',lead?waiting:null,'First lead page');metric('Active cases',board?active:null,'First case page');metric('Unassigned',board?unassigned:null,'First case page','attention');metric('Overdue follow-ups',tasks?overdue:null,'First scheduled-task page','attention');
 const open=async next=>{await refreshContext();await show(next);};
 for(const [next,title,description,authority] of [['leads','Enquiries',lead?l.length+' loaded leads':'Permission held','acquisition'],['board','Counsellors',board?active+' active cases':'Permission held','pipeline'],['tasks','Follow-ups',tasks?t.length+' scheduled tasks':'Permission held','pipeline'],['readiness','Applications',rev('application')===null?'Draft permission held':'Open readiness review','guidance']]){const n=button($('opsNodes'),title,()=>open(next));el('small',description,n);n.disabled=rev(authority)===null;}
 for(const [next,title,description,allowed] of [['leads','Review incoming enquiries',waiting+' awaiting · '+ready+' ready · '+repeat+' repeats',!!lead],['board','Allocate cases',unassigned+' unassigned on this page',!!board],['tasks','Prioritise follow-ups',overdue+' overdue · '+dueToday+' due today on this page',!!tasks],['readiness','Inspect application readiness','Current recommendation and held draft review',rev('guidance')!==null]]){const n=button($('opsAttention'),title,()=>open(next));el('small',allowed?description:'Permission held',n);n.disabled=!allowed;}
 if(board)for(const stage of stages){const row=el('div',null,$('opsStages'),'ops-stage'),n=b.filter(x=>x.stage===stage).length;el('span',label(stage),row);el('strong',String(n),row);const bar=el('progress',null,row);bar.max=Math.max(1,b.length);bar.value=n;bar.setAttribute('aria-label',label(stage)+' '+n+' of '+b.length+' loaded cases');}
 else el('p','Pipeline permission held.',$('opsStages'),'note');
 $('opsTasks').disabled=rev('pipeline')===null;renderOpsActivity();renderOpsSignals();options($('opsCompareScope'),context.scopes.filter(s=>scopeKey(s)!==snapshot.scopeKey),scopeKey,s=>s.name+' · '+label(s.channel),'Choose comparison scope');$('opsCompare').disabled=true;$('opsReportRun').disabled=rev('acquisition')===null&&rev('pipeline')===null;$('operationsCentre').hidden=false;paintOpsMotion();
}
async function loadAllocationRoster(at=null){
 const p=await page('crm-pipeline',{kind:'roster',admissionCaseId:null},at);
 if(p.productionAuthorized!==false||p.grantRevision!==rev('pipeline')||!Array.isArray(p.records)){clear();resetAllocation();throw Error('Review permissions changed. Refresh scope.');}
 const e=$('boardCounsellor');e.replaceChildren();const all=el('option','All cases',e);all.value='';
 for(const x of p.records){const o=el('option',x.name+(x.status==='inactive'?' (inactive)':''),e);o.value=x.counsellorId;}
 rosterScope=scopeKey(scope())+':'+rev('pipeline');rosterCursor=p.nextCursor;
 $('rosterNext').hidden=!rosterCursor;$('rosterFirst').disabled=at===null;
 $('allocationNote').textContent=p.records.length+' counsellors on this roster page';
}
const indiaDate=t=>new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',year:'numeric',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}).format(t);
const indiaDay=t=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(t);
async function loadFollowupQueue(at=null){
 const panel=$('followupQueue'),list=$('followupRows');panel.hidden=true;list.replaceChildren();$('followupNote').textContent='';followupCursor=null;$('followupNext').hidden=true;
 if(tab!=='tasks'||rev('pipeline')===null)return;
 const state=$('taskQueueState').value,p=await page('crm-pipeline',{kind:'task-queue',admissionCaseId:null,taskState:state},at);
 if(p.productionAuthorized!==false||p.grantRevision!==rev('pipeline')||p.countsArePageOnly!==true||!Array.isArray(p.records)||p.records.some(x=>x.state!==state)){clear();throw Error('Review permissions changed. Refresh scope.');}
 const now=Date.now(),today=indiaDay(now);let overdue=0,dueToday=0,upcoming=0;
 for(const x of p.records){
  const due=Date.parse(x.dueAt),bucket=state==='completed'?'Completed':due<now?'Overdue':indiaDay(due)===today?'Due today':'Upcoming';
  if(bucket==='Overdue')overdue++;else if(bucket==='Due today')dueToday++;else if(bucket==='Upcoming')upcoming++;
  const b=button(list,label(x.taskType)+' · '+bucket,async()=>{
   // Read the current case workflow before enabling existing mutation actions.
   const current=await page('crm-pipeline',{kind:'tasks',admissionCaseId:x.admissionCaseId});
   if(current.productionAuthorized!==false||current.grantRevision!==rev('pipeline')||current.workflow?.admissionCaseId!==x.admissionCaseId){clear();throw Error('Case or permissions changed. Refresh scope.');}
   await pick(current.workflow);
  });el('small',indiaDate(due)+' IST · Case '+x.admissionCaseId.slice(0,8)+' · Counsellor '+x.counsellorId.slice(0,8),b);
 }
 if(!p.records.length)list.textContent='No tasks on this page.';
 $('followupNote').textContent=state==='completed'?p.records.length+' completed tasks on this page':p.records.length+' tasks on this page · Overdue: '+overdue+' · Due today: '+dueToday+' · Upcoming: '+upcoming;
 followupCursor=p.nextCursor;$('followupNext').hidden=!followupCursor;panel.hidden=false;
}
async function load(at=null,keep=null){clear();after=at;paintScope();$('heading').textContent=titles[tab];if(tab==='overview'){await loadOperationsCentre();return;}$('listHeading').textContent=tab==='intake'?'Existing leads':titles[tab];$('actionHeading').textContent=tab==='intake'?'Record fictional enquiry':'Review actions';if(rev(domain())===null){$('rows').textContent='Permission held for this scope.';return;}const leadState=tab==='leads'?$('leadState').value:'',leadInterest=tab==='leads'?$('leadInterest').value:'';$('leadQueueControls').hidden=tab!=='leads';if(tab==='board'&&rosterScope!==scopeKey(scope())+':'+rev('pipeline'))await loadAllocationRoster();const counsellor=tab==='board'?$('boardCounsellor').value:'';const p=await (['intake','leads','cases'].includes(tab)?page('crm-list',{kind:tab==='cases'?'case':'lead',leadId:null,...(leadState?{leadState}:{}),...(leadInterest?{leadInterest}:{})},at):page('crm-board',counsellor?{counsellorId:counsellor}:{},at));if(['intake','leads','cases','board'].includes(tab)&&(p.productionAuthorized!==false||p.grantRevision!==rev(domain()))){clear();throw Error('Review permissions changed. Refresh scope.');}rows=p.records;cursor=p.nextCursor;$('next').hidden=!cursor;$('pageNote').textContent=rows.length+' records on this page · not institution-wide totals'+(leadState?' · '+$('leadState').selectedOptions[0].textContent:'')+(leadInterest?' · '+$('leadInterest').selectedOptions[0].textContent:'');renderRows();if(tab==='board'){$('allocationControls').hidden=false;$('allocationSummary').textContent='Current case page · Unassigned: '+rows.filter(x=>x.stage==='unassigned').length+' · Active cases: '+rows.filter(x=>x.stage!=='closed-review').length+' · Open tasks: '+rows.reduce((n,x)=>n+x.openTaskCount,0)+' · Active counselling cases without tasks: '+rows.filter(x=>['assigned','counselling-review','follow-up-review'].includes(x.stage)&&x.openTaskCount===0).length;}if(tab==='tasks'){try{await loadFollowupQueue();}catch(e){clear();throw e;}}if(tab==='intake'){try{await intakeForm();}catch(e){clear();throw e;}}if(keep){const x=rows.find(x=>idOf(x)===keep);if(x)await pick(x);}}
async function show(next,keep=null){if(tab!==next)resetLeadFilters();tab=next;status('');for(const b of document.querySelectorAll('[data-tab]'))b.classList.toggle('nav-active',b.dataset.tab===tab);await load(null,keep);}
function paintRecovery(){const b=$('retryPending');b.hidden=!pending;b.disabled=!pending||!scope()||pending.scopeKey!==scopeKey(scope())||rev(pending.domain)!==pending.payload.expectedGrantRevision||(pending.eligibilityRevision!==undefined&&rev('eligibility')!==pending.eligibilityRevision);$('recoveryNote').textContent=pending?'A review request is unresolved. Retry its exact stored payload in the original authorised scope, or sign out and inspect records.':'';}
async function executePending(){
 const request=pending;if(!request||!scope()||request.scopeKey!==scopeKey(scope())||rev(request.domain)!==request.payload.expectedGrantRevision||(request.eligibilityRevision!==undefined&&rev('eligibility')!==request.eligibilityRevision))throw Error('Original review authority unavailable. Inspect records before further action.');
 let r;try{r=await api(request.path,request.payload);}catch(e){paintRecovery();throw e;}
 pending=null;paintRecovery();
 try{await load(request.tab===tab&&!(tab==='leads'&&($('leadState').value||$('leadInterest').value))&&!(tab==='board'&&$('boardCounsellor').value)?after:null,request.keep??r.admissionCaseId??r.leadId);
  if(request.path==='crm-intake'&&$('family')){$('family').value=request.payload.familyReference;$('prospect').value=request.payload.prospectReference;}
 }catch(e){clear();status('Review operation confirmed, but the display could not refresh. Refresh scope to inspect records.');return r;}
 status('Review operation confirmed. No live admission or communication.');return r;
}
async function command(path,input,keep){
 const signature=JSON.stringify([path,base(),input]),domain=['crm-application-create','crm-application-revise'].includes(path)?'application':path==='crm-case'?'case':['crm-intake','crm-qualify','crm-reopen'].includes(path)?'acquisition':['crm-recommend','crm-visit','crm-resolve-visit','crm-readiness'].includes(path)?'guidance':'pipeline';
 if(pending&&pending.signature!==signature)throw Error('Previous request unresolved. Use Retry exact request or sign out and inspect records.');
 if(path==='crm-application-revise'&&input.action==='review-eligibility'&&rev('eligibility')===null)throw Error('Independent eligibility permission held.');
 if(!pending)pending={signature,path,scopeKey:scopeKey(scope()),domain,tab,keep,...(path==='crm-application-revise'&&input.action==='review-eligibility'?{eligibilityRevision:rev('eligibility')}:{}) ,payload:{version:['crm-intake','crm-reopen'].includes(path)?2:1,requestId:uuid(),...base(),...input}};
 paintRecovery();return executePending();
}
function section(parent,title){el('h4',title,parent);return el('div',null,parent,'crm-fields');}
function action(parent,text,path,make,keep){button(parent,text,()=>command(path,make(),keep),'primary');}
async function selectorPage(parent,id,caption,path,extra,extract,key,name,filter=()=>true){let at=null,n=1,items=[],next=null;const e=select(parent,id,caption,[],key,name),controls=el('div',null,parent,'reference-controls'),info=el('span','',controls,'note');const first=button(controls,'First references',()=>move(null,1)),more=button(controls,'Next references',()=>move(next,n+1));async function move(a,b){const p=await page(path,extra,a);items=extract(p).filter(filter);next=p.nextCursor;n=b;at=a;options(e,items,key,name);info.textContent='Reference page '+n+' · '+items.length+' eligible';first.disabled=n===1;more.disabled=!next;controls.hidden=n===1&&!next;}await move(at,1);return {el:e,current:()=>items.find(x=>key(x)===e.value)};}
async function intakeForm(){const a=$('actions');a.replaceChildren();const f=section(a,'Synthetic enquiry details');el('p','Use generated fictional UUID references only. Do not enter a phone number or name.',f,'note');field(f,'family','Fictional family UUID','text',uuid());field(f,'prospect','Fictional prospect UUID','text',uuid());button(f,'Generate new family and prospect',()=>{$('family').value=uuid();$('prospect').value=uuid();$('family').dispatchEvent(new Event('input'));});button(f,'New prospect in this family',()=>{$('prospect').value=uuid();$('prospect').dispatchEvent(new Event('input'));});const source=select(f,'source','Enquiry source',['website','whatsapp','telephone',...(scope().channel==='physical'?['walk-in']:[]),'referral','digital-marketing']);source.value='website';const interest=select(f,'interest','Academic interest',interests);interest.value='mpc';const consent=select(f,'consent','Synthetic consent scenario',['not-captured','sample-affirmed','sample-declined']);consent.value='not-captured';field(f,'campaign','Optional fictional campaign UUID');if(scope().channel==='physical')await selectorPage(f,'campusPreference','Optional campus preference','crm-campus-preferences',{},p=>p.records,x=>x.campusId,x=>x.name);else{field(f,'campusPreference','Campus preference (not applicable)');$('campusPreference').disabled=true;}const found=el('div',null,f,'crm-preview');let linked=null,foundNext=null;for(const id of ['family','prospect'])$(id).addEventListener('input',()=>{linked=null;found.replaceChildren();foundNext=null;});async function search(at=null){const p=await page('crm-duplicates',{familyReference:required('family'),prospectReference:required('prospect')},at);found.replaceChildren();linked=null;foundNext=p.nextCursor;el('p',p.candidates.length+' candidate(s) on this page. Identity is not verified.',found);for(const x of p.candidates){const b=button(found,label(x.match)+' · '+x.leadId.slice(0,8),()=>{if(x.match!=='same-synthetic-prospect'||x.state!=='received')throw Error('Only a received same-prospect lead may be linked.');linked=x;status('Existing synthetic lead selected for explicit linking.');});b.disabled=x.match!=='same-synthetic-prospect'||x.state!=='received';}if(foundNext)button(found,'Next candidates',()=>search(foundNext));}button(f,'Check duplicate candidates',()=>search());button(f,'Clear selected candidate',()=>{linked=null;status('No candidate linked.');});select(f,'separate','Separate lead reason (when matched)',['distinct-prospect','uncertain-match','new-admission-cycle']);let submission=uuid();action(f,'Save fictional enquiry','crm-intake',()=>({expectedGrantRevision:rev('acquisition'),submissionReference:submission,source:required('source'),interestTrack:required('interest'),familyReference:required('family'),prospectReference:required('prospect'),campusPreference:val('campusPreference')||null,campaignReference:val('campaign')||null,consentScenario:required('consent'),leadId:linked?.leadId??null,expectedRevision:linked?.revision??null,separateReason:linked?null:val('separate')||null}));}
async function historyList(parent,title,path,extra,render,initial=null){const group=el('div',null,parent,'crm-history');el('h4',title,group);const body=el('div',null,group),controls=el('div',null,group,'crm-actions');let next=null;async function move(at,seed=null){const p=seed??await page(path,extra,at);if(path==='crm-application-history'&&(p.productionAuthorized!==false||p.grantRevision!==rev('application'))){clear();throw Error('Application permissions changed. Refresh scope.');}body.replaceChildren();if(!p.records.length)el('p','No records on this page.',body,'note');for(const x of p.records)render(body,x);next=p.nextCursor;more.hidden=!next;}button(controls,'First history page',()=>move(null));const more=button(controls,'Next history page',()=>move(next));await move(null,initial);}
async function leadPanel(x){const a=$('actions'),h=$('history');const history=await page('crm-list',{kind:'inquiry',leadId:x.leadId});if(history.records.some(v=>v.source!=='synthetic-review')){const p=await api('crm-profile',{...base(),leadId:x.leadId});details({...x,...p});}await historyList(h,'Enquiry history','crm-list',{kind:'inquiry',leadId:x.leadId},(b,v)=>el('p',label(v.source)+' · '+indiaDate(Date.parse(v.receivedAt))+' IST',b),history);if(tab==='intake')return;const f=section(a,'Lead qualification');let linked=null;
 if(x.state==='review-ready'&&rev('case')!==null){linked=await api('crm-detail',{...base(),kind:'lead-case',recordId:x.leadId});if(linked.productionAuthorized!==false||linked.grantRevision!==rev('case')||linked.record!==null&&(!linked.record?.admissionCaseId||linked.record.leadId!==x.leadId||linked.record.actualAdmission!==false))throw Error('Case relationship unavailable. Refresh scope.');}
 if(x.state==='received'){action(f,'Ready for case review','crm-qualify',()=>({expectedGrantRevision:rev('acquisition'),leadId:x.leadId,expectedRevision:x.revision,decision:'ready-for-case-review'}),x.leadId);action(f,'Close lead review','crm-qualify',()=>({expectedGrantRevision:rev('acquisition'),leadId:x.leadId,expectedRevision:x.revision,decision:'close-review'}),x.leadId);}else if(!linked?.record){select(f,'reopenInterest','Current interest',interests).value=x.interestTrack;select(f,'reopenReason','Reopening reason',['repeat-enquiry','interest-changed']);action(f,'Reopen enriched lead','crm-reopen',()=>({expectedGrantRevision:rev('acquisition'),leadId:x.leadId,expectedRevision:x.revision,interestTrack:required('reopenInterest'),reason:required('reopenReason')}),x.leadId);}if(x.state==='review-ready'&&rev('case')!==null){
 if(linked.record){el('p','Existing held case '+linked.record.admissionCaseId.slice(0,8),f,'note');button(f,'Open existing case',async()=>{const target=linked.record.admissionCaseId,originalScope=scopeKey(scope());await refreshContext();if(!scope()||scopeKey(scope())!==originalScope||rev('case')===null)throw Error('Case permission held.');await show('cases');await pick({admissionCaseId:target});});}
 else action(f,'Open held admission case','crm-case',()=>({expectedGrantRevision:rev('case'),leadId:x.leadId,expectedRevision:x.revision}),x.leadId);
}}
const wfInput=(w,k,extra)=>({expectedGrantRevision:rev(k),admissionCaseId:w.admissionCaseId,expectedRevision:w.revision,...extra});
async function pipelinePanel(w){const a=$('actions'),h=$('history'),f=section(a,'Case ownership & progression');if(w.stage==='unassigned'||['assigned','counselling-review','follow-up-review'].includes(w.stage)&&w.openTaskCount===0){const roster=await selectorPage(f,'counsellor','Fictional counsellor','crm-pipeline',{kind:'roster',admissionCaseId:null},p=>p.records,x=>x.counsellorId,x=>x.name,x=>x.status==='active'&&x.counsellorId!==w.counsellorId);action(f,w.stage==='unassigned'?'Assign counsellor':'Reassign counsellor','crm-assign',()=>wfInput(w,'pipeline',{counsellorId:required('counsellor')}),w.admissionCaseId);}
 const transitions=[];if(['assigned','follow-up-review'].includes(w.stage))transitions.push(['Begin counselling','counselling-review','begin-review']);if(w.stage==='counselling-review')transitions.push(['Follow-up required','follow-up-review','follow-up-needed']);if(['counselling-review','follow-up-review'].includes(w.stage)&&w.openTaskCount===0&&w.counsellingCompleted)transitions.push(['Move to recommendation review','recommendation-review','counselling-reviewed']);if(w.stage!=='unassigned'&&w.stage!=='closed-review'&&w.openTaskCount===0&&!w.openVisitPending){transitions.push(['Close — withdrawn','closed-review','sample-withdrawn'],['Close — not proceeding','closed-review','sample-not-proceeding']);}for(const [text,destination,reason] of transitions)action(f,text,'crm-transition',()=>wfInput(w,'pipeline',{destination,reason}),w.admissionCaseId);
 if(['assigned','counselling-review','follow-up-review'].includes(w.stage)){const t=section(a,'Schedule review task');select(t,'taskType','Task category',['contact-review','counselling-review','follow-up-review']);field(t,'dueAt','Due date and time (IST)','datetime-local');action(t,'Schedule task','crm-schedule',()=>wfInput(w,'pipeline',{taskType:required('taskType'),dueAt:instant('dueAt')}),w.admissionCaseId);}
 await historyList(h,'Task history','crm-pipeline',{kind:'tasks',admissionCaseId:w.admissionCaseId},(b,v)=>{const item=el('div',null,b,'crm-history');el('strong',label(v.taskType),item);el('p',label(v.state)+' · '+indiaDate(Date.parse(v.dueAt))+' IST'+(v.outcome?' · '+label(v.outcome):''),item);if(v.state==='scheduled'&&['assigned','counselling-review','follow-up-review'].includes(w.stage)){const id=v.taskId;select(item,'outcome-'+id,'Review outcome',['sample-completed','sample-no-response','sample-reschedule-needed']);action(item,'Complete review task','crm-complete',()=>wfInput(w,'pipeline',{taskId:id,expectedTaskRevision:v.revision,outcome:required('outcome-'+id)}),w.admissionCaseId);field(item,'due-'+id,'Revised due date and time (IST)','datetime-local');action(item,'Reschedule task','crm-reschedule',()=>wfInput(w,'pipeline',{taskId:id,expectedTaskRevision:v.revision,dueAt:instant('due-'+id)}),w.admissionCaseId);}});
 await historyList(h,'Assignment history','crm-pipeline',{kind:'assignments',admissionCaseId:w.admissionCaseId},(b,v)=>el('p','Counsellor '+v.counsellorId.slice(0,8)+' · '+v.startedAt+(v.endedAt?' · Ended':' · Current'),b));await historyList(h,'Stage history','crm-pipeline',{kind:'transitions',admissionCaseId:w.admissionCaseId},(b,v)=>el('p',label(v.fromStage)+' → '+label(v.toStage)+' · '+label(v.reason),b));}
async function applicationPanel(w){
 const a=$('actions'),h=$('history'),f=section(a,'Application draft review');
 el('p','Fictional review only. No submitted application, admission, seat reservation, identity or payment.',f,'note');
 if(rev('application')===null){el('p','Independent application permission held.',f,'note');return;}
 const r=await api('crm-application-detail',{...base(),admissionCaseId:w.admissionCaseId});
 if(r.productionAuthorized!==false||r.grantRevision!==rev('application'))throw Error('Application permissions changed. Refresh scope.');
 const d=r.draft;
 if(d===null){
  el('p','No held draft recorded.',f);
  if(w.stage==='recommendation-review'&&w.counsellingCompleted&&w.openTaskCount===0&&!w.openVisitId&&w.readinessId&&w.recommendationId)
   action(f,'Create held application draft','crm-application-create',()=>wfInput(w,'application',{readinessId:w.readinessId,recommendationId:w.recommendationId}),w.admissionCaseId);
  else el('p','Complete current recommendation and readiness review before creating a draft.',f,'note');
  return;
 }
 if(d.admissionCaseId!==w.admissionCaseId||d.productionAuthorized!==false||d.actualApplication!==false||d.actualAdmission!==false||d.seatReserved!==false||d.currentEligibilityVerified!==false||d.snapshot?.approved!==false)throw Error('Application draft unavailable.');
 const item=el('div',null,h,'crm-history');
 el('h4','Held application draft',item);el('p',label(d.state)+' · revision '+d.revision,item);
 el('p',d.snapshot.programmeName+' · '+d.snapshot.courseName,item);
 el('p',money(d.snapshot.fee.netMinor)+' proposed fee · not approved',item);
 el('p','Recorded visit disposition: '+label(d.visitDisposition),item);
 el('p',d.sourceWorkflowChanged?'Source workflow changed — historical snapshot only.':'Recorded snapshot — current eligibility not verified.',item,'note');
 el('p','Draft reference '+d.applicationDraftId,item,'note');
 const revise=(action,data)=>wfInput(w,'application',{applicationDraftId:d.applicationDraftId,expectedDraftRevision:d.revision,action,data,...(action==='review-eligibility'?{expectedEligibilityRevision:rev('eligibility')}:{})});
 const current=w.stage==='recommendation-review'&&w.counsellingCompleted&&w.openTaskCount===0&&!w.openVisitId&&w.readinessId&&w.recommendationId;
 if(d.information){el('p','Fictional entry level: '+label(d.information.entryLevel)+' · '+label(d.information.previousBoard)+' · '+d.information.completionYear,item);for(const x of d.information.documents)el('p',label(x.kind)+' · '+label(x.scenario),item);}
 if(d.eligibilityDecision)el('p','Recorded review decision: '+label(d.eligibilityDecision)+' (not verified eligibility)',item);
 if(d.state!=='withdrawn-review'){
  if(current&&d.sourceWorkflowChanged){el('p','Refresh replaces the held snapshot and resets information and eligibility review. Prior evidence is retained.',f,'note');action(f,'Refresh held handover','crm-application-revise',()=>revise('refresh-handover',{recommendationId:w.recommendationId,readinessId:w.readinessId}),w.admissionCaseId);}
  if(current&&!d.sourceWorkflowChanged&&['draft-held','information-reviewed','correction-required'].includes(d.state)){
   const info=section(f,'Fictional information checklist'),previous=d.information;
   select(info,'entryLevel','Entry level',['grade-6-to-10','inter-first-year','inter-second-year','completed-intermediate']).value=previous?.entryLevel??'';
   select(info,'previousBoard','Previous board',['sample-state-board','sample-cbse','sample-other','not-applicable']).value=previous?.previousBoard??'';
   field(info,'completionYear','Fictional completion year','number',String(previous?.completionYear??2027));
   const kinds=['academic-record','identity-evidence','guardian-evidence'],refs=Object.fromEntries(kinds.map(k=>[k,previous?.documents.find(x=>x.kind===k)?.reference??uuid()]));
   for(const k of kinds)select(info,'doc-'+k,label(k),['sample-present','sample-missing','sample-not-applicable']).value=previous?.documents.find(x=>x.kind===k)?.scenario??'sample-missing';
   el('p','Only fictional evidence scenarios and generated references. No uploads, names or real documents.',info,'note');
   action(info,'Record fictional information','crm-application-revise',()=>{const year=Number(required('completionYear'));if(!Number.isSafeInteger(year)||year<2000||year>2099)throw Error('Choose a fictional completion year from 2000 to 2099.');return revise('record-information',{entryLevel:required('entryLevel'),previousBoard:required('previousBoard'),completionYear:year,documents:kinds.map(kind=>{const scenario=required('doc-'+kind);return {kind,scenario,reference:scenario==='sample-present'?refs[kind]:null};})});},w.admissionCaseId);
  }
  if(current&&!d.sourceWorkflowChanged&&d.state==='information-reviewed'){
   const e=section(f,'Independent eligibility review');
   if(rev('eligibility')===null)el('p','Independent eligibility permission held.',e,'note');
   else{action(e,'Require corrections','crm-application-revise',()=>revise('review-eligibility',{decision:'sample-correction-required'}),w.admissionCaseId);if(d.information?.documents.every(x=>x.scenario==='sample-present'))action(e,'Record held eligibility review','crm-application-revise',()=>revise('review-eligibility',{decision:'sample-ready-for-decision'}),w.admissionCaseId);else el('p','All fictional evidence must be present before a held readiness decision.',e,'note');}
  }
  const withdraw=section(f,'Withdraw review draft');el('p','Withdrawal is terminal for this draft and does not confirm or cancel a real admission.',withdraw,'note');
  select(withdraw,'applicationWithdrawalReason','Reason',['sample-withdrawn','sample-not-proceeding']);
  action(withdraw,'Withdraw held draft','crm-application-revise',()=>revise('withdraw',{reason:required('applicationWithdrawalReason')}),w.admissionCaseId);
 }else el('p','Withdrawn draft is retained as history. No further revisions.',f,'note');
 await historyList(h,'Application revision history','crm-application-history',{admissionCaseId:w.admissionCaseId,applicationDraftId:d.applicationDraftId},(b,v)=>el('p','Revision '+v.previousRevision+' → '+v.resultRevision+' · '+label(v.action)+' · '+label(v.resultState)+(v.decision?' · '+label(v.decision):'')+(v.withdrawalReason?' · '+label(v.withdrawalReason):'')+' · '+v.recordedAt,b));
}
async function guidancePanel(x){const a=$('actions'),h=$('history'),kind={guidance:'recommendations',visits:'visits',readiness:'readiness'}[tab],p=await page('crm-guidance',{kind,admissionCaseId:x.admissionCaseId}),w=p.workflow;details(w);const eligible=w.stage==='recommendation-review'&&!w.openVisitId;
 if(tab==='guidance'&&eligible){const f=section(a,'Academic and commercial recommendation');const offer=await selectorPage(f,'offering','Delivery offering','planning-list',{kind:'offering'},p=>p.drafts,x=>x.draftId,x=>label(x.studyFormat)+' · '+x.draftId.slice(0,8),x=>x.state!=='archived'&&x.campusId===w.campusId);const intake=await selectorPage(f,'intakeRef','Proposed intake','planning-list',{kind:'intake'},p=>p.drafts,x=>x.draftId,x=>x.proposedCapacity+' proposed · '+x.offeringDraftId.slice(0,8),x=>x.state!=='archived');const fee=await selectorPage(f,'fee','Proposed fee version','commercial-list',{kind:'offer'},p=>p.drafts,x=>x.draftId,x=>money(x.netMinor)+' · '+x.offeringDraftId.slice(0,8),x=>x.state!=='archived');field(f,'referenceDay','Review reference day','date');select(f,'reason','Recommendation reason',['sample-interest-aligned','sample-alternative-reviewed']);action(f,'Record recommendation','crm-recommend',()=>{const o=offer.current(),i=intake.current(),v=fee.current();if(!o||!i||!v||i.offeringDraftId!==o.draftId||v.offeringDraftId!==o.draftId)throw Error('Choose intake and fee references for the same offering.');return wfInput(w,'guidance',{offeringDraftId:o.draftId,offeringRevision:o.revision,intakeDraftId:i.draftId,intakeRevision:i.revision,feeDraftId:v.draftId,feeRevision:v.revision,referenceDay:required('referenceDay'),reason:required('reason')});},w.admissionCaseId);}
 if(tab==='visits'&&eligible&&scope().channel==='physical'&&w.recommendationId&&!w.readinessId){const f=section(a,'Propose campus visit');field(f,'visitDue','Proposed date and time (IST)','datetime-local');action(f,'Request review visit','crm-visit',()=>wfInput(w,'guidance',{recommendationId:w.recommendationId,dueAt:instant('visitDue')}),w.admissionCaseId);}
 if(tab==='readiness'&&eligible&&w.recommendationId&&!w.readinessId){const f=section(a,'Application readiness evidence');const checks=['academicPathReviewed','feeTermsReviewed','informationRequirementsReviewed'];for(const k of checks){const l=el('label',null,f,'crm-check'),e=el('input',null,l);e.type='checkbox';e.id=k;el('span',k.replace(/([A-Z])/g,' $1'),l);}const dispositions=scope().channel==='online'?['online-not-applicable']:['sample-visit-completed','sample-visit-not-required'];select(f,'disposition','Visit disposition',dispositions);action(f,'Record held readiness','crm-readiness',()=>wfInput(w,'guidance',{recommendationId:w.recommendationId,visitDisposition:required('disposition'),checklist:Object.fromEntries(checks.map(k=>[k,$(k).checked]))}),w.admissionCaseId);}
 await historyList(h,titles[tab]+' history','crm-guidance',{kind,admissionCaseId:w.admissionCaseId},(b,v)=>{const item=el('div',null,b,'crm-history');if(kind==='recommendations'){el('strong',v.snapshot.programmeName+' · '+v.snapshot.courseName,item);el('p',label(v.snapshot.studyFormat)+' · '+v.snapshot.proposedCapacity+' proposed capacity',item);el('p',money(v.snapshot.fee.netMinor)+' · Proposed, not approved',item);el('p','Tuition '+money(v.snapshot.fee.tuitionMinor)+' · Concession '+money(v.snapshot.fee.concessionMinor),item);for(const i of v.snapshot.fee.installments)el('p',i.dueDay+' · '+money(i.amountMinor),item);el('p',v.recommendationId===w.recommendationId?'Current recorded recommendation':'Historical recommendation',item,'note');}else if(kind==='visits'){el('p',indiaDate(Date.parse(v.dueAt))+' IST'+' · '+label(v.state)+' · '+label(v.outcome),item);if(v.visitId===w.openVisitId){select(item,'visitOutcome-'+v.visitId,'Synthetic outcome',['sample-completed','sample-no-show','sample-cancelled']);action(item,'Resolve review visit','crm-resolve-visit',()=>wfInput(w,'guidance',{visitId:v.visitId,expectedVisitRevision:v.revision,outcome:required('visitOutcome-'+v.visitId)}),w.admissionCaseId);}}else el('p','Held readiness · '+label(v.visitDisposition)+(v.readinessId===w.readinessId?' · Current recorded evidence, not verified eligibility':' · Historical evidence'),item);},p);if(tab==='readiness')await applicationPanel(w);}
async function pick(x){try{
 // Load the current authorised business record before rendering actions from a queue row.
 // Pipeline/guidance retain their independent scoped workflow contracts and revisions.
 if(['intake','leads','cases'].includes(tab)){
  const kind=tab==='cases'?'case':'lead',recordId=idOf(x),r=await api('crm-detail',{...base(),kind,recordId});
  const grant=kind==='case'?'case':'acquisition';
  if(r.productionAuthorized!==false||r.grantRevision!==rev(grant)||!r.record||idOf(r.record)!==recordId)throw Error('Record or permissions changed. Refresh the current review scope.');
  x=r.record;if(tab==='leads'&&(($('leadState').value&&x.state!==$('leadState').value)||($('leadInterest').value&&x.interestTrack!==$('leadInterest').value))){await load(null);status('Lead moved to another queue. Clear the filters to inspect it.');return;}rows=rows.map(row=>idOf(row)===recordId?x:row);
 }
 if(tab==='board'&&$('boardCounsellor').value){const current=await page('crm-pipeline',{kind:'tasks',admissionCaseId:x.admissionCaseId});if(current.productionAuthorized!==false||current.grantRevision!==rev('pipeline')||current.workflow?.admissionCaseId!==x.admissionCaseId)throw Error('Case or permissions changed. Refresh scope.');if(current.workflow.counsellorId!==$('boardCounsellor').value){await load(null);status('Case assignment changed. Select All cases to inspect it.');return;}x=current.workflow;}
 selected=x;$('selected').textContent=titleOf(x);$('history').replaceChildren();if(tab!=='intake')$('actions').replaceChildren();details(x);renderRows();if(['intake','leads'].includes(tab))await leadPanel(x);else if(tab==='cases'){el('p','Held case. Use Admissions pipeline for scoped assignment and operations.',$('actions'),'note');}else if(['board','tasks'].includes(tab))await pipelinePanel(x);else await guidancePanel(x);
 }catch(e){clear();throw e;}}
on('signin',async()=>{try{const v=await api('login',{email:val('email').toLowerCase(),password:$('password').value});token=v.token;await refreshContext();await show('leads');$('login').hidden=true;$('workspace').hidden=false;status('Signed in to CRM review.');}catch(e){token=null;context=null;throw e;}finally{$('password').value='';}});
on('retryPending',executePending);
$('opsMotion').addEventListener('click',()=>{opsPaused=!opsPaused;paintOpsMotion();});opsMedia.addEventListener('change',paintOpsMotion);document.addEventListener('visibilitychange',()=>{if(document.hidden)stopOpsMotion();else paintOpsMotion();});
on('opsTasks',async()=>{await refreshContext();await show('tasks');});
$('opsActivityKind').addEventListener('change',()=>task(renderOpsActivity));
$('opsCompareScope').addEventListener('change',()=>task(()=>{$('opsComparison').replaceChildren();$('opsCompareNote').textContent='Load the selected comparison snapshot.';$('opsCompare').disabled=!$('opsCompareScope').value;}));
on('opsCompare',compareOps);
on('opsReportRun',generateOpsReport);
on('logout',()=>{token=null;context=null;pending=null;resetLeadFilters();clear();paintRecovery();$('scope').replaceChildren();$('email').value=$('password').value='';$('workspace').hidden=true;$('login').hidden=false;status('Signed out locally.');});
on('refresh',async()=>{await refreshContext();await show(tab);status('Current review permissions refreshed.');});
for(const id of ['leadState','leadInterest'])$(id).addEventListener('change',()=>task(()=>load(null)));
$('scope').addEventListener('change',()=>task(async()=>{resetLeadFilters();await refreshContext();await show(tab);}));
for(const b of document.querySelectorAll('[data-tab]'))b.addEventListener('click',()=>task(async()=>{const id=idOf(selected),old=$('scope').value;await refreshContext();await show(b.dataset.tab,old===$('scope').value?id:null);}));
on('first',()=>load());on('next',()=>load(cursor));
$('taskQueueState').addEventListener('change',()=>task(()=>loadFollowupQueue()));
on('followupFirst',()=>loadFollowupQueue());on('followupNext',async()=>{try{await loadFollowupQueue(followupCursor);}catch(e){throw Error('Task page unavailable or changed. Refresh scope and restart from first page.');}});
$('boardCounsellor').addEventListener('change',()=>task(()=>load(null)));
on('rosterFirst',async()=>{await loadAllocationRoster();await load(null);});on('rosterNext',async()=>{await loadAllocationRoster(rosterCursor);await load(null);});
