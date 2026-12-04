// Production-only client. Only a tab-scoped, non-contact mutation recovery reference is stored. No tokens, analytics or contact caching.
const buckets=['new','contacted','follow-up','interested','closed'];
const labels={'new':'New','contacted':'Contacted','follow-up':'Follow-up','interested':'Interested','closed':'Closed','received':'Received','qualified':'Qualified','not-interested':'Not interested','not-proceeding':'Not proceeding','duplicate-enquiry':'Duplicate enquiry','other':'Other','qualification-closed':'Qualification closed','jee-main':'JEE Main','jee-advanced':'JEE Advanced','neet-ug':'NEET UG','tg-eapcet':'TG EAPCET','ap-eapcet':'AP EAPCET','school-stem':'School STEM','mpc':'MPC','bipc':'BiPC','mec':'MEC','cec':'CEC','jee':'JEE Main & Advanced','neet':'NEET UG','eapcet':'EAPCET (region not selected)','undecided':'Help Me Choose'};
const label=x=>labels[x]??x??'—';
const dateKey=t=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(t);
export function followUpBucket(iso,now=Date.now()){
 if(!iso||!Number.isFinite(Date.parse(iso)))return null;
 const due=Date.parse(iso);return due<now?'overdue':dateKey(due)===dateKey(now)?'today':'upcoming';
}
export function pageMetrics(rows,now=Date.now()){
 const m=Object.fromEntries([...buckets,'overdue','today','upcoming'].map(x=>[x,0]));
 for(const r of rows){if(!buckets.includes(r.workflow?.bucket))throw Error('Invalid lead');m[r.workflow.bucket]++;if(r.workflow.bucket==='follow-up'){const k=followUpBucket(r.workflow.nextFollowUpAt,now);if(k)m[k]++;}}
 return m;
}
export function istToUtc(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value))throw Error('Choose a valid IST time');
 const d=new Date(value+':00.000Z');if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,16)!==value)throw Error('Choose a valid IST time');
 return new Date(value+':00+05:30').toISOString();
}
const journalKey='admissions-crm-pending-v1';
const uuid=v=>typeof v==='string'&&/^[0-9a-f-]{36}$/.test(v);
function recoveryData(p){
 if(!p||!['online','physical'].includes(p.channel))throw Error('Invalid recovery reference');
 const d=p.data??{},base={expectedBindingRevision:d.expectedBindingRevision};
 if(!Number.isSafeInteger(base.expectedBindingRevision)||base.expectedBindingRevision<1)throw Error('Invalid recovery revision');
 if(p.op==='create-physical-lead'&&p.channel==='physical'&&uuid(d.requestId))return {channel:p.channel,op:p.op,data:{...base,requestId:d.requestId}};
 if(p.op==='deliver-online-source'&&uuid(d.sourceRequestId)){
  const hasSelection=Object.hasOwn(d,'selectedProgramme')||Object.hasOwn(d,'resolutionRequestId');
  if(hasSelection&&(p.channel!=='physical'||!['mpc','bipc','jee','neet','tg-eapcet','ap-eapcet','mec','cec'].includes(d.selectedProgramme)||!uuid(d.resolutionRequestId)))throw Error('Invalid programme recovery reference');
  return {channel:p.channel,op:p.op,data:{...base,sourceRequestId:d.sourceRequestId,...(hasSelection?{selectedProgramme:d.selectedProgramme,resolutionRequestId:d.resolutionRequestId}:{})}};
 }
 if(p.op==='update-online-lead-workflow'&&uuid(d.requestId)&&uuid(d.leadId)&&Number.isSafeInteger(d.expectedWorkflowRevision)&&buckets.includes(d.bucket)&&(d.nextFollowUpAt===null||typeof d.nextFollowUpAt==='string')&&(d.closureReason===null||['not-interested','not-proceeding','duplicate-enquiry','other'].includes(d.closureReason)))return {channel:p.channel,op:p.op,data:{...base,requestId:d.requestId,leadId:d.leadId,expectedWorkflowRevision:d.expectedWorkflowRevision,bucket:d.bucket,nextFollowUpAt:d.nextFollowUpAt,closureReason:d.closureReason}};
 if(p.op==='qualify-online-lead'&&uuid(d.requestId)&&uuid(d.leadId)&&Number.isSafeInteger(d.expectedRevision)&&['qualified','closed'].includes(d.decision)&&['ready-for-counselling','not-proceeding','unsuitable-for-counselling'].includes(d.reason))return {channel:p.channel,op:p.op,data:{...base,requestId:d.requestId,leadId:d.leadId,expectedRevision:d.expectedRevision,decision:d.decision,reason:d.reason}};
 throw Error('Invalid recovery reference');
}
export function recoveryReference(p){
 const safe=recoveryData(p);if(p.organisationId===undefined)return safe;
 if(!uuid(p.organisationId))throw Error('Invalid recovery organisation');return {...safe,organisationId:p.organisationId};
}
export function recoveryMatchesScope(p,c){return !!p&&!!c&&c.scope?.channel===p.channel&&c.bindingRevision===p.data?.expectedBindingRevision&&uuid(c.scope.organisationId)&&p.organisationId===c.scope.organisationId;}
const localIst=iso=>new Date(Date.parse(iso)+19800000).toISOString().slice(0,16);
const format=iso=>iso?new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'}).format(new Date(iso))+' IST':'—';

// A conceptual workflow simulation, deliberately independent of CRM data and AI.
// Canvas carries only schematic links and a moving illustrative packet.

// Segmented controls mirror native select values and existing authorization/validation.
// No new mutation path, storage or network activity.
function createSegments(ids){
 const groups=new Map();
 for(const id of ids){
  const select=document.getElementById(id),label=select.parentElement;
  if(label.tagName!=='LABEL')throw Error('Segment source must be labelled');
  const title=label.textContent.slice(0,label.textContent.length-select.textContent.length).trim();
  const container=document.createElement('div');container.className='segment-field';
  const heading=document.createElement('span');heading.className='segment-label';heading.id=id+'-label';heading.textContent=title;
  const group=document.createElement('div');group.className='segments';group.id=id+'-segments';group.setAttribute('role','group');group.setAttribute('aria-labelledby',heading.id);
  label.before(container);container.append(heading,select,group);label.remove();select.classList.add('segment-source');select.tabIndex=-1;select.setAttribute('aria-hidden','true');
  groups.set(id,{select,group});
  select.addEventListener('change',()=>sync(id));
  new MutationObserver(()=>sync(id)).observe(select,{childList:true,subtree:true,attributes:true,attributeFilter:['disabled','selected','value']});
 }
 function sync(id){
  const {select,group}=groups.get(id);
  const options=[...select.options],signature=JSON.stringify(options.map(o=>[o.value,o.textContent,o.disabled]));
  if(group.dataset.signature!==signature){
   group.dataset.signature=signature;
   group.replaceChildren(...options.map(o=>{
    const b=document.createElement('button');b.type='button';b.dataset.value=o.value;b.textContent=o.textContent;b.addEventListener('click',()=>{
     if(select.matches(':disabled')||o.disabled||select.value===o.value)return;
     select.value=o.value;sync(id);select.dispatchEvent(new Event('change',{bubbles:true}));
    });return b;
   }));
  }
  [...group.children].forEach((b,i)=>{b.setAttribute('aria-pressed',String(b.dataset.value===select.value));b.disabled=select.matches(':disabled')||options[i].disabled;});
 }
 return ()=>{for(const id of groups.keys())sync(id);};
}

function createCommandCentre(){
 const by=id=>document.getElementById(id),map=by('agent-map'),canvas=by('agent-canvas'),nodes=[...map.querySelectorAll('[data-agent]')];
 const ctx=canvas.getContext('2d'),motion=matchMedia('(prefers-reduced-motion: reduce)'),desk=by('operator-desk');
 const deskActions=['Receiving the enquiry at the desk','Checking the enquiry details','Reviewing programme and campus options','Illustrating headset callback and message preparation','Organising the next follow-up','Illustrating administrator review — no decision taken'];
 const scenarios={
  online:['Online enquiry received','Completeness check illustrated','Programme interest routed','Callback draft illustrated','Follow-up priority illustrated','Administrator review required'],
  physical:['Campus callback request illustrated','Adult callback request checked','Campus preference routed','Callback preparation illustrated','Follow-up queue illustrated','Administrator review required'],
  overdue:['Overdue follow-up identified','Current status check illustrated','Programme context reviewed','Reminder draft illustrated','Next action prioritised','Administrator review required']
 };
 const descriptions=['Intake: receives approved enquiry sources.','Triage: checks completeness and flags missing information.','Programme: proposes the relevant academic track or campus.','Communication: prepares a possible callback or message; no real call or message is sent.','Follow-up: proposes priority and next action.','Administrator: retains final approval and decision authority.'];
 let running=false,step=0,start=0,frame=0,events=[],progress=0,hidden=true,paused=false,cycles=0;
 function paint(){
  if(!ctx||hidden)return;
  const b=map.getBoundingClientRect(),w=b.width,h=b.height;if(!w||!h)return;
  const d=Math.min(devicePixelRatio||1,2),cw=Math.round(w*d),ch=Math.round(h*d);
  if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;}
  ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);
  // Draw visible routes from the edges of the nodes to the desk, not through its artwork.
  const dr=desk.getBoundingClientRect(),center={x:dr.left-b.left+dr.width/2,y:dr.top-b.top+dr.height/2};
  const desktop=dr.top-b.top<map.clientHeight/3&&dr.height>map.clientHeight/2&&innerWidth>650;
  const links=nodes.map(n=>{const r=n.getBoundingClientRect(),p={x:r.left-b.left+r.width/2,y:r.top-b.top+r.height/2};if(desktop){const left=p.x<center.x;return{a:{x:left?r.right-b.left:r.left-b.left,y:p.y},z:{x:left?dr.left-b.left:dr.right-b.left,y:p.y}};}const left=p.x<center.x;const x=left?r.left-b.left+3:r.right-b.left-3;return{a:{x,y:r.top-b.top+5},z:{x:left?dr.left-b.left+5:dr.right-b.left-5,y:dr.bottom-b.top-8}};});
  const draw=(link,i)=>{const {a,z}=link;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(z.x,z.y);ctx.strokeStyle=i===step&&events.length?'#5ce0ce':i<step?'#427f8b':'#4a657f';ctx.lineWidth=i===step&&events.length?2.5:1.5;ctx.setLineDash(i===step&&events.length?[]:[4,5]);ctx.stroke();};
  links.forEach(draw);ctx.setLineDash([]);
  if(running&&!motion.matches){const {a,z}=links[step],t=step===0?progress:1-progress;const p={x:a.x+(z.x-a.x)*t,y:a.y+(z.y-a.y)*t};ctx.beginPath();ctx.arc(p.x,p.y,8,0,Math.PI*2);ctx.fillStyle='#5ce0ce44';ctx.fill();ctx.beginPath();ctx.arc(p.x,p.y,4,0,Math.PI*2);ctx.fillStyle='#a4fff0';ctx.fill();}

 }
 function stage(i){step=i;desk.dataset.stage=nodes[i].dataset.agent;by('desk-action').textContent=deskActions[i];nodes.forEach((n,j)=>n.dataset.active=String(j===i));const label=scenarios[by('agent-scenario').value][i];events.unshift(label);events=events.slice(0,5);by('agent-events').replaceChildren(...events.map(text=>{const li=document.createElement('li');li.textContent=text;return li;}));by('agent-phase').textContent='Simulation · '+label;}
 function stop(){running=false;desk.dataset.running='false';cancelAnimationFrame(frame);frame=0;by('agent-play').textContent=motion.matches?'Next stage':paused?'Resume simulation':'Pause simulation';paint();}
 function tick(t){if(!running||hidden)return;if(!start)start=t;const elapsed=t-start;progress=Math.min(1,elapsed/1800);if(progress>=1){if(step===nodes.length-1){cycles++;map.dataset.cycles=String(cycles);stage(0);}else stage(step+1);start=t;progress=0;}paint();frame=requestAnimationFrame(tick);}
 function reset(){stop();step=0;start=0;progress=0;events=[];cycles=0;map.dataset.cycles='0';nodes.forEach(n=>{n.dataset.active='false';n.setAttribute('aria-pressed','false');});by('agent-description').textContent='Select a workflow panel to explore that stage.';stage(0);paint();}
 function resume(){if(hidden||document.hidden||paused||motion.matches||running)return;running=true;desk.dataset.running='true';by('agent-play').textContent='Pause simulation';start=0;progress=0;frame=requestAnimationFrame(tick);}
 function restart(){reset();resume();}
 by('agent-play').addEventListener('click',()=>{if(motion.matches){stage((step+1)%nodes.length);paint();return;}paused=!paused;if(paused){stop();by('agent-phase').textContent='Simulation paused';}else{stage(step);resume();}});
 by('agent-scenario').addEventListener('change',()=>{restart();});
 nodes.forEach((node,i)=>{node.setAttribute('aria-pressed','false');node.addEventListener('click',()=>{nodes.forEach(n=>n.setAttribute('aria-pressed',String(n===node)));by('agent-description').textContent=descriptions[i];stage(i);start=0;progress=0;paint();});});
 new ResizeObserver(paint).observe(map);
 motion.addEventListener('change',()=>{stop();if(!motion.matches)resume();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else resume();});
 return {show(channel){hidden=false;paused=false;by('agent-scenario').value=channel==='physical'?'physical':'online';restart();},hide(){hidden=true;paused=false;stop();}};

}

if(typeof document!=='undefined'){
const $=id=>document.getElementById(id),root='/surya/api/crm-production/';
let context=null,scopes=[],csrf=null,rows=[],selected=null,cursor=null,nextCursor=null,historyCursor=null,view='leads',busy=false,pending=null;
let journalUnavailable=false,detailGeneration=0,pendingContactGeneration=0;
const commandCentre=createCommandCentre();
const syncSegments=createSegments(['scope-select','agent-scenario','bucket-filter','due-filter','qualification-filter','new-bucket','physical-method']);
syncSegments();
try{const saved=sessionStorage.getItem(journalKey);if(saved)pending=recoveryReference(JSON.parse(saved));}catch{journalUnavailable=true;}
const msg=t=>{$('message').textContent=t;};
function savePending(p){
 const safe=recoveryReference({...p,organisationId:p.organisationId??context?.scope.organisationId});
 if(!recoveryMatchesScope(safe,context))throw Error('Original organisation or binding revision unavailable. No update sent.');
 // Do not send a write if the non-contact recovery reference cannot be stored.
 try{sessionStorage.setItem(journalKey,JSON.stringify(safe));}catch{throw Error('Recovery storage unavailable. No update sent.');}
 pending={...p,organisationId:safe.organisationId};
}
function clearPending(){sessionStorage.removeItem(journalKey);pending=null;}
function resetPhysicalForm(){
 const entry=$('physical-entry');if(entry.parentElement!==$('controls'))$('controls').insertBefore(entry,$('records'));
 $('physical-form').reset();entry.hidden=context?.scope.channel!=='physical'||!context?.operations.includes('create-physical-lead');
}
function reenterPhysical(){
 const entry=$('physical-entry');$('recovery').append(entry);entry.hidden=false;$('physical-form').reset();
 msg('Original request not found. Re-enter the same details; the original request ID will be reused.');
}
const el=(tag,text,parent,cls)=>{const e=document.createElement(tag);if(text!==null)e.textContent=text;if(cls)e.className=cls;if(parent)parent.append(e);return e;};
const button=(parent,text,fn)=>{const b=el('button',text,parent);b.type='button';b.addEventListener('click',()=>run(fn));return b;};
function clearSummary(){$('scope-report').replaceChildren();$('scope-report-status').textContent='Refresh report to calculate verified lead counts.';}
function clearPendingContacts(){pendingContactGeneration++;for(const panel of $('records').querySelectorAll('[data-pending-contact]'))panel.replaceChildren();for(const b of $('records').querySelectorAll('[data-pending-contact-toggle]'))b.textContent='Show callback contact';}
function clearDetail(){clearPendingContacts();detailGeneration++;selected=null;$('reveal-contact').textContent='Show callback contact';historyCursor=null;$('detail').hidden=true;$('contact').replaceChildren();$('history').replaceChildren();$('history-next').hidden=true;$('update-form').reset();$('lead-title').textContent='Lead details';$('lead-summary').textContent='';}
function clearSession(){commandCentre.hide();if(pending)pending=recoveryReference(pending);context=null;scopes=[];csrf=null;resetPhysicalForm();rows=[];cursor=null;nextCursor=null;clearSummary();clearDetail();$('records').replaceChildren();$('metrics').replaceChildren();$('workspace').hidden=true;$('login').hidden=false;$('recovery').hidden=true;$('password').value='';}
async function api(op,data){
 if(context?.scope.channel==='physical')op=op.replace('-online-','-physical-');
 const headers={'Content-Type':'application/json'};if(csrf)headers['X-CRM-CSRF']=csrf;
 const r=await fetch(root+op,{method:'POST',headers,body:JSON.stringify(data),credentials:'same-origin',cache:'no-store',redirect:'error'});
 if(!r.ok){if(r.status===401){clearSession();throw Error('Session expired. Sign in again to recover the original request.');}const e=Error(r.status===503?'Operation unavailable or outcome unconfirmed.':'Access or record unavailable.');if(r.status===409){const body=await r.json().catch(()=>null);if(body?.error==='COMMAND_REJECTED'){e.code='COMMAND_REJECTED';e.message='Update rejected. Refresh the lead and check its current revision.';}}throw e;}
 return r.json();
}
function acceptSession(data){if(!data?.context||!['online','physical'].includes(data.context.scope?.channel)||!Array.isArray(data.context.operations)||!/^[a-f0-9]{64}$/.test(data.csrf??''))throw Error('CRM session unavailable');scopes=data.context.availableScopes??[data.context];context=scopes.find(c=>c.scope.channel===pending?.channel)??scopes[0];csrf=data.csrf;$('scope-select').replaceChildren();for(const c of scopes){const o=el('option',c.scope.channel==='physical'?'Physical Sri Raama':'Online Academy',$('scope-select'));o.value=c.scope.channel;}$('scope-select').value=context.scope.channel;$('login').hidden=true;$('workspace').hidden=false;setScope();recovery();}
const base=()=>({expectedBindingRevision:context.bindingRevision});
function recovery(){ $('recovery').hidden=!pending&&!journalUnavailable;const matches=recoveryMatchesScope(pending,context);$('recovery-scope-status').textContent=pending&&!matches?'Original organisation or binding revision is unavailable or not recorded. Recovery is blocked; do not create a replacement enquiry.':'';$('controls').disabled=busy||!!pending||journalUnavailable;$('retry').disabled=busy||journalUnavailable||!matches;$('reconcile').disabled=busy||journalUnavailable||!matches;$('logout').disabled=busy;$('scope-select').disabled=busy||!!pending||journalUnavailable;syncSegments();}
async function run(fn){if(busy)return;busy=true;$('sign-in-button').disabled=true;recovery();try{await fn();}catch(e){clearPendingContacts();$('contact').replaceChildren();msg(e instanceof Error?e.message:'Operation unavailable.');}finally{busy=false;$('sign-in-button').disabled=false;recovery();}}
function render(){
 clearPendingContacts();syncSegments();$('metrics').replaceChildren();$('records').replaceChildren();
 if(view==='leads'){
  const m=pageMetrics(rows);for(const [key,count] of Object.entries(m)){const box=el('button',null,$('metrics'),'metric');box.type='button';box.dataset.metric=key;const dueKey=['overdue','today','upcoming'].includes(key),id=dueKey?'due-filter':'bucket-filter';box.setAttribute('aria-pressed',String($(id).value===key));el('strong',String(count),box);el('span',label(key),box);box.addEventListener('click',()=>{const s=$(id);if(s.matches(':disabled'))return;s.value=s.value===key?'all':key;s.dispatchEvent(new Event('change',{bubbles:true}));});}
  const q=$('search').value.trim().toLowerCase(),bucket=$('bucket-filter').value,due=$('due-filter').value,now=Date.now();
  const filtered=rows.filter(r=>(bucket==='all'||r.workflow.bucket===bucket)&&(due==='all'||(r.workflow.bucket==='follow-up'&&followUpBucket(r.workflow.nextFollowUpAt,now)===due))&&(!q||[r.leadId,r.interestTrack,label(r.interestTrack),r.level].some(x=>String(x??'').toLowerCase().includes(q))));
  filtered.sort((a,b)=>{const ad=a.workflow.nextFollowUpAt?Date.parse(a.workflow.nextFollowUpAt):Infinity,bd=b.workflow.nextFollowUpAt?Date.parse(b.workflow.nextFollowUpAt):Infinity;return ad===bd?0:ad<bd?-1:1;});
  for(const r of filtered){const card=el('article',null,$('records'),'record'),info=el('div',null,card);el('strong',label(r.selectedProgramme??r.interestTrack)+' · '+r.level,info);if(r.selectedProgramme)el('p','Original interest: '+label(r.interestTrack),info);el('p','Lead '+r.leadId.slice(0,4)+'…'+r.leadId.slice(-6)+' · '+label(r.status),info);el('span',label(r.workflow.bucket),info,'tag');if(r.workflow.nextFollowUpAt)el('p',format(r.workflow.nextFollowUpAt)+' · '+label(followUpBucket(r.workflow.nextFollowUpAt)),info,followUpBucket(r.workflow.nextFollowUpAt)==='overdue'?'urgent':'');button(card,'Manage lead',()=>openLead(r.leadId));}
  if(!filtered.length)el('p','No matching leads on this page.',$('records'));
 }else{
  for(const r of rows){const card=el('article',null,$('records'),'record'),info=el('div',null,card);el('strong',label(r.programme)+' · '+r.level,info);el('p','Received '+format(r.receivedAt)+(r.campusPreference?' · '+r.campusPreference:''),info);if(r.selectionRequired===true){
   el('p','Programme selection required. Original enquiry will be preserved.',info);
   if(context.scope.channel==='physical'&&context.operations.includes('get-physical-pending-preference-contact')){
    const panel=el('div',null,info);panel.dataset.pendingContact='true';
    const toggle=button(info,'Show callback contact',async()=>{
     if(panel.children.length){clearPendingContacts();return;}
     clearPendingContacts();const generation=pendingContactGeneration,scope=context.scope.organisationId,id=r.sourceRequestId;
     const c=await api('get-physical-pending-preference-contact',{...base(),sourceRequestId:id});
     if(generation!==pendingContactGeneration||document.hidden||view!=='inbox'||!panel.isConnected||context?.scope.channel!=='physical'||context.scope.organisationId!==scope||$('crm-view')?.hidden)return;
     if(c?.sourceRequestId!==id||c.callbackRequested!==true||c.contactVerified!==false||c.marketingAuthorized!==false||typeof c.adultName!=='string'||typeof c.studentName!=='string'||typeof c.mobile!=='string'||!/^\+[1-9][0-9]{7,14}$/.test(c.mobile))throw Error('Callback contact unavailable.');
     el('p','Parent: '+c.adultName,panel);el('p','Student: '+c.studentName,panel);el('p','Callback number: '+c.mobile,panel);
     const call=el('a','Call parent',panel,'module-link');call.href='tel:'+c.mobile;
     el('p','Callback requested; contact not independently verified.',panel);toggle.textContent='Hide callback contact';
    });toggle.dataset.pendingContactToggle='true';
   }
   const field=el('label','Choose confirmed programme',info),select=el('select',null,field),placeholder=el('option','Select programme',select);placeholder.value='';select.required=true;
   for(const key of Array.isArray(r.programmeOptions)?r.programmeOptions:[]){const o=el('option',label(key),select);o.value=key;}
   const action=button(card,'Confirm programme and import',()=>{if(!select.value)throw Error('Choose a programme first.');return mutate('deliver-online-source',{...base(),sourceRequestId:r.sourceRequestId,selectedProgramme:select.value,resolutionRequestId:crypto.randomUUID()});});
   action.disabled=true;select.addEventListener('change',()=>{action.disabled=!select.value;});
  }else button(card,'Import lead',()=>mutate('deliver-online-source',{...base(),sourceRequestId:r.sourceRequestId}));}
  if(!rows.length)el('p','No eligible undelivered enquiries on this page.',$('records'));
 }
}
async function loadPage(reset=true){
 if(!context)return;clearDetail();if(reset)cursor=null;rows=[];nextCursor=null;$('next').hidden=true;$('records').replaceChildren();$('metrics').replaceChildren();$('page-info').textContent='Loading…';
 const queue=view==='leads'&&$('due-filter').value!=='all'&&context.operations.includes(context.scope.channel==='physical'?'list-physical-follow-ups':'list-online-follow-ups'),op=queue?'list-online-follow-ups':view==='leads'?'list-online-leads':'list-online-inbox';
 const programme=$('programme-filter').value;const data=await api(op,{...base(),limit:10,after:cursor,...(programme&&programme!=='all'?{programme}:{}),...(queue?{queue:$('due-filter').value}:view==='leads'?{status:$('qualification-filter').value}:{})});
 if(!Array.isArray(data.records)||data.pageOnly!==true)throw Error('Invalid directory response');
 rows=data.records;nextCursor=data.nextCursor;$('next').hidden=!nextCursor;$('page-info').textContent=rows.length+' visible source records · '+(data.excluded??0)+' excluded · page only';render();msg('Page refreshed.');
}
function toggleFields(){const b=$('new-bucket').value;$('due-label').hidden=b!=='follow-up';$('due').required=b==='follow-up';$('closure-label').hidden=b!=='closed';$('closure').required=b==='closed';syncSegments();}
async function openLead(id){
 clearDetail();const generation=detailGeneration;const r=await api('get-online-lead',{...base(),leadId:id});if(generation!==detailGeneration)return;if(r.leadId!==id||!buckets.includes(r.workflow?.bucket))throw Error('Lead unavailable');selected=r;
 $('detail').hidden=false;$('lead-title').textContent=label(r.selectedProgramme??r.interestTrack)+' · '+r.leadId.slice(0,4)+'…'+r.leadId.slice(-6);$('lead-summary').textContent=label(r.status)+' · '+label(r.workflow.bucket)+(r.workflow.nextFollowUpAt?' · '+format(r.workflow.nextFollowUpAt):'')+(r.workflow.closureReason?' · '+label(r.workflow.closureReason):'')+(r.campusPreference?' · Campus preference: '+r.campusPreference:'')+(r.captureMethod?' · '+r.captureMethod:'')+(r.receivedAt?' · Enquiry received '+format(r.receivedAt):'')+(r.selectedProgramme?' · Original interest: '+label(r.interestTrack):'');
 $('new-bucket').value=r.workflow.bucket;$('due').value=r.workflow.nextFollowUpAt?localIst(r.workflow.nextFollowUpAt):'';$('closure').value=r.workflow.closureReason??'';toggleFields();
 $('update-form').hidden=r.workflow.bucket==='closed';$('contact-panel').hidden=r.workflow.bucket==='closed'||!context.operations.includes(context.scope.channel==='physical'?'get-physical-lead-contact':'get-online-lead-contact');$('qualification-actions').hidden=r.status!=='received'||r.workflow.bucket==='closed'||!context.operations.includes(context.scope.channel==='physical'?'qualify-physical-lead':'qualify-online-lead');
 await loadHistory(null);if(generation===detailGeneration){$('detail').scrollIntoView({block:'nearest'});msg('Lead loaded.');}
}
async function loadHistory(after){
 if(!selected)return;const generation=detailGeneration,id=selected.leadId,h=await api('list-online-lead-history',{...base(),leadId:id,limit:10,after});if(generation!==detailGeneration||selected?.leadId!==id)return;if(!Array.isArray(h.records)||h.pageOnly!==true)throw Error('History unavailable.');
 if(!after)$('history').replaceChildren();for(const e of h.records)el('p',format(e.occurredAt)+' · '+(e.eventType==='qualification'?'Qualification: '+label(e.decision)+' · '+label(e.reason):label(e.bucket)+(e.nextFollowUpAt?' · Follow-up '+format(e.nextFollowUpAt):'')+(e.closureReason?' · '+label(e.closureReason):'')),$('history'));
 if(!$('history').children.length)el('p','No activity on this page.',$('history'));historyCursor=h.nextCursor;$('history-next').hidden=!historyCursor;
}
async function mutate(op,data){
 if(pending||journalUnavailable)throw Error('Resolve the pending request first');clearPendingContacts();savePending({channel:context.scope.channel,op,data});recovery();await retry();
}
async function retry(){
 if(!pending)return;const p=pending;if(!recoveryMatchesScope(p,context))throw Error('Original organisation or binding revision unavailable; no replacement update allowed.');
 let result;
 try{
  if(p.op==='create-physical-lead'&&!Object.hasOwn(p.data,'adultName')){
   const recovered=await api('inspect-physical-source',{expectedBindingRevision:p.data.expectedBindingRevision,sourceRequestId:p.data.requestId});
   if(recovered.deliveryState==='not-found'){reenterPhysical();return;}
   if(recovered.deliveryState==='pending'&&recovered.selectionRequired===true&&recovered.requestId===p.data.requestId)result={sourceRequestId:recovered.requestId,deliveryState:'pending'};
   else{if(recovered.deliveryState!=='delivered'||!recovered.lead?.leadId)throw Error('Original request cannot be confirmed.');result=recovered.lead;}
  }else result=await api(p.op,p.data);
 }catch(e){if(e.code==='COMMAND_REJECTED'&&p.op!=='create-physical-lead'){clearPending();recovery();await loadPage();msg('Update rejected before write. Review current status and try again.');return;}throw e;}
 if(p.op==='create-physical-lead'&&result?.deliveryState==='pending'&&result.sourceRequestId===p.data.requestId){
  clearPending();clearSummary();resetPhysicalForm();recovery();view='inbox';setTab();
  try{await loadPage();msg('Enquiry saved. Confirm its programme in Incoming enquiries when ready.');}catch{msg('Enquiry saved; refresh Incoming enquiries to view it.');}
  return;
 }
 if(!uuid(result?.leadId)||(p.data.leadId&&result.leadId!==p.data.leadId))throw Error('Update response unconfirmed. Retry the original request.');
 clearPending();clearSummary();resetPhysicalForm();recovery();msg('Update confirmed. Refreshing records…');
 const id=p.data.leadId??result.leadId;view='leads';setTab();try{await loadPage();if(id&& !$('crm-view')?.hidden)await openLead(id);msg('Update confirmed.');}catch{msg('Update confirmed; record refresh unavailable. Use Refresh to reload.');}
}
function setScope(){clearSummary();$('programme-filter').replaceChildren();const all=el('option','All programmes',$('programme-filter'));all.value='all';for(const key of context.programmes??[]){const o=el('option',label(key),$('programme-filter'));o.value=key;}$('report-controls').hidden=!context.operations.includes('summarize-'+context.scope.channel+'-leads');$('programme-filter-label').hidden=!context.operations.includes('summarize-'+context.scope.channel+'-leads');const physical=context?.scope.channel==='physical';commandCentre.show(physical?'physical':'online');$('scope-note').textContent=physical?'Administrator-recorded physical enquiries.':'Validated online Academy enquiries.';$('inbox-tab').hidden=physical&&!context.operations.includes('list-physical-inbox');$('inbox-panel').querySelector('h2').textContent=physical?'Incoming Sri Raama enquiries':'Incoming Academy enquiries';$('physical-entry').hidden=!physical||!context.operations.includes('create-physical-lead');$('physical-programme').replaceChildren();if(physical)for(const p of context.manualProgrammes??context.programmes??[]){const o=el('option',label(p),$('physical-programme'));o.value=p;}$('physical-form').reset();view='leads';setTab();syncSegments();}
function setTab(){const lead=view==='leads';$('lead-panel').hidden=!lead;$('inbox-panel').hidden=lead;$('leads-tab').setAttribute('aria-pressed',String(lead));$('inbox-tab').setAttribute('aria-pressed',String(!lead));$('leads-tab').classList.toggle('secondary',!lead);$('inbox-tab').classList.toggle('secondary',lead);}
$('sign-in').addEventListener('submit',e=>{e.preventDefault();run(async()=>{
 try{const cfg=await fetch('/__/firebase/init.json',{cache:'no-store',redirect:'error'}).then(r=>{if(!r.ok)throw Error('Configuration unavailable');return r.json();});
 if(cfg.projectId!=='tiny-steps-admissions'||cfg.appId!=='1:528333125571:web:ab049091470bbdf383ef76'||typeof cfg.apiKey!=='string')throw Error('Configuration unavailable');
 const r=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key='+encodeURIComponent(cfg.apiKey),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:$('email').value.trim(),password:$('password').value,returnSecureToken:true}),cache:'no-store',redirect:'error'});
 if(!r.ok)throw Error('Sign-in unavailable');const token=(await r.json()).idToken;acceptSession(await api('login',{idToken:token}));$('sign-in').reset();await loadPage();
 }finally{$('password').value='';}
});});
$('logout').addEventListener('click',()=>run(async()=>{try{await api('logout',{});msg('Signed out.');}catch{msg('Server sign-out could not be confirmed.');}finally{clearSession();}}));
$('scope-select').addEventListener('change',()=>run(async()=>{if(pending)throw Error('Resolve the pending request first');const next=scopes.find(c=>c.scope.channel===$('scope-select').value);if(!next)throw Error('Scope unavailable');context=next;clearDetail();$('due-filter').value='all';$('qualification-filter').value='all';$('bucket-filter').value='all';$('search').value='';setScope();await loadPage();}));
$('physical-form').addEventListener('submit',e=>{e.preventDefault();run(async()=>{if(context?.scope.channel!=='physical'||!context.operations.includes('create-physical-lead'))throw Error('Scope unavailable');const recovering=pending?.op==='create-physical-lead'&&recoveryMatchesScope(pending,context)&&!Object.hasOwn(pending.data,'adultName');if(pending&&!recovering)throw Error('Resolve the pending request first');const data={...(recovering?{expectedBindingRevision:pending.data.expectedBindingRevision}:base()),requestId:recovering?pending.data.requestId:crypto.randomUUID(),programme:$('physical-programme').value,adultName:$('physical-adult').value,studentName:$('physical-student').value,mobile:$('physical-mobile').value,level:$('physical-level').value,campusPreference:$('physical-campus').value||null,captureMethod:$('physical-method').value,callbackRequested:$('physical-consent').checked};$('physical-form').reset();if(recovering){savePending({channel:'physical',organisationId:pending.organisationId,op:'create-physical-lead',data});resetPhysicalForm();await retry();}else await mutate('create-physical-lead',data);});});
$('leads-tab').addEventListener('click',()=>run(async()=>{view='leads';setTab();await loadPage();}));
$('inbox-tab').addEventListener('click',()=>run(async()=>{view='inbox';setTab();await loadPage();}));
$('refresh').addEventListener('click',()=>run(async()=>{clearSummary();await loadPage();}));
$('programme-filter').addEventListener('change',()=>run(async()=>{clearSummary();await loadPage();}));
$('report-refresh').addEventListener('click',()=>run(async()=>{clearSummary();$('scope-report-status').textContent='Calculating verified counts…';try{const programme=$('programme-filter').value||'all',data=await api('summarize-online-leads',{...base(),...(programme==='all'?{}:{programme})});if(data?.countType!=='validated-leads'||data.programme!==programme||typeof data.complete!=='boolean'||!Number.isSafeInteger(data.total)||data.total<0||!data.metrics||!data.programmes)throw Error('Report unavailable');$('scope-report-status').textContent=(data.complete?'Verified total: ':'At least ')+data.total+' leads · '+data.scanned+' scanned · '+data.excluded+' excluded · '+format(data.asOf)+' IST'+(data.complete?'':' · capped at '+data.limit+' source rows');if(data.incoming!==null&&(!data.incoming||!Number.isSafeInteger(data.incoming.total)||data.incoming.total<0||typeof data.incoming.complete!=='boolean'))throw Error('Invalid inbox count');if(data.incoming){const incoming=el('div',null,$('scope-report'),'metric');el('strong',(data.incoming.complete?'':'≥ ')+data.incoming.total,incoming);el('span','Incoming enquiries',incoming);}for(const [key,n] of [...Object.entries(data.metrics),...Object.entries(data.programmes)]){if(!Number.isSafeInteger(n)||n<0)throw Error('Invalid report');const tile=el('div',null,$('scope-report'),'metric');el('strong',(data.complete?'':'≥ ')+String(n),tile);el('span',label(key),tile);}}catch(e){clearSummary();$('scope-report-status').textContent='Report unavailable. Refresh to retry.';throw e;}}));
$('next').addEventListener('click',()=>run(async()=>{cursor=nextCursor;await loadPage(false);}));
$('search').addEventListener('input',render);
$('bucket-filter').addEventListener('change',()=>{if($('due-filter').value!=='all'){run(async()=>{$('due-filter').value='all';await loadPage();});}else render();});
$('due-filter').addEventListener('change',()=>run(async()=>{if($('due-filter').value!=='all'){$('bucket-filter').value='all';$('qualification-filter').value='all';}await loadPage();}));
$('qualification-filter').addEventListener('change',()=>run(async()=>{$('due-filter').value='all';await loadPage();}));
$('dismiss').addEventListener('click',clearDetail);
$('new-bucket').addEventListener('change',toggleFields);
$('history-next').addEventListener('click',()=>run(()=>loadHistory(historyCursor)));
$('reveal-contact').addEventListener('click',()=>run(async()=>{if(!selected)return;const panel=$('contact');if(panel.children.length){panel.replaceChildren();$('reveal-contact').textContent='Show callback contact';return;}const generation=detailGeneration,id=selected.leadId,c=await api('get-online-lead-contact',{...base(),leadId:id});if(generation!==detailGeneration||selected?.leadId!==id||$('crm-view')?.hidden)return;if(c?.leadId!==id||c.callbackRequested!==true||c.contactVerified!==false||c.marketingAuthorized!==false||typeof c.adultName!=='string'||typeof c.studentName!=='string'||typeof c.mobile!=='string'||!/^\+[1-9][0-9]{7,14}$/.test(c.mobile))throw Error('Callback contact unavailable.');panel.replaceChildren();el('p','Parent: '+c.adultName,panel);el('p','Student: '+c.studentName,panel);el('p','Callback number: '+c.mobile,panel);const call=el('a','Call parent',panel,'module-link');call.href='tel:'+c.mobile;el('p','Callback requested; contact not independently verified.',panel);$('reveal-contact').textContent='Hide callback contact';}));
$('update-form').addEventListener('submit',e=>{e.preventDefault();run(async()=>{if(!selected)return;const bucket=$('new-bucket').value;await mutate('update-online-lead-workflow',{...base(),requestId:crypto.randomUUID(),leadId:selected.leadId,expectedWorkflowRevision:selected.workflow.revision,bucket,nextFollowUpAt:bucket==='follow-up'?istToUtc($('due').value):null,closureReason:bucket==='closed'?$('closure').value:null});});});
for(const [id,decision,reason] of [['qualify','qualified','ready-for-counselling'],['close-qualification','closed','not-proceeding']])$(id).addEventListener('click',()=>run(async()=>{if(selected)await mutate('qualify-online-lead',{...base(),requestId:crypto.randomUUID(),leadId:selected.leadId,expectedRevision:selected.revision,decision,reason});}));
$('retry').addEventListener('click',()=>run(retry));
$('reconcile').addEventListener('click',()=>run(async()=>{if(!pending)return;const p=pending;if(!recoveryMatchesScope(p,context))throw Error('Original scope unavailable.');if(p.op==='create-physical-lead'){pending=recoveryReference(p);await retry();return;}const id=p.data.leadId;if(id){await openLead(id);msg('Current state loaded. Exact retry remains available; no replacement mutation submitted.');}else{const v=await api('inspect-online-source',{...base(),sourceRequestId:p.data.sourceRequestId??p.data.requestId});msg(v.deliveryState==='delivered'?'Source already delivered. Retry to recover the result.':'Source still pending. Retry the same request.');}}));
window.addEventListener('pagehide',()=>{clearDetail();$('physical-form').reset();if(pending)pending=recoveryReference(pending);});
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearDetail();$('physical-form').reset();}});
run(async()=>{try{acceptSession(await api('session',{}));await loadPage();if(journalUnavailable)msg('Recovery storage unavailable. Updates are blocked.');else if(pending)msg('An earlier update needs recovery. Retry the original request.');}catch{if(!context)msg('Sign in to manage enquiries.');else msg('Directory unavailable. Refresh to retry.');}});
}
