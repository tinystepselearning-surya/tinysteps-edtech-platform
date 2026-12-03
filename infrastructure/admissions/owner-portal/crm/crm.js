// Production-only API client. No local/session storage, analytics, raw contact caching or synthetic data.
const buckets=['new','contacted','follow-up','interested','closed'];
const labels={'new':'New','contacted':'Contacted','follow-up':'Follow-up','interested':'Interested','closed':'Closed','received':'Received','qualified':'Qualified','not-interested':'Not interested','not-proceeding':'Not proceeding','duplicate-enquiry':'Duplicate enquiry','other':'Other','qualification-closed':'Qualification closed','jee-main':'JEE Main','jee-advanced':'JEE Advanced','neet-ug':'NEET UG','tg-eapcet':'TG EAPCET','ap-eapcet':'AP EAPCET','school-stem':'School STEM'};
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
const localIst=iso=>new Date(Date.parse(iso)+19800000).toISOString().slice(0,16);
const format=iso=>iso?new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'}).format(new Date(iso))+' IST':'—';
if(typeof document!=='undefined'){
const $=id=>document.getElementById(id),root='/surya/api/crm-production/';
let context=null,scopes=[],csrf=null,rows=[],selected=null,cursor=null,nextCursor=null,historyCursor=null,view='leads',busy=false,pending=null;
const msg=t=>{$('message').textContent=t;};
const el=(tag,text,parent,cls)=>{const e=document.createElement(tag);if(text!==null)e.textContent=text;if(cls)e.className=cls;if(parent)parent.append(e);return e;};
const button=(parent,text,fn)=>{const b=el('button',text,parent);b.type='button';b.addEventListener('click',()=>run(fn));return b;};
function clearDetail(){selected=null;historyCursor=null;$('detail').hidden=true;$('contact').replaceChildren();$('history').replaceChildren();$('history-next').hidden=true;$('update-form').reset();$('lead-title').textContent='Lead details';$('lead-summary').textContent='';}
function clearSession(){context=null;scopes=[];csrf=null;pending=null;$('physical-form').reset();rows=[];cursor=null;nextCursor=null;clearDetail();$('records').replaceChildren();$('metrics').replaceChildren();$('workspace').hidden=true;$('login').hidden=false;$('recovery').hidden=true;$('password').value='';}
async function api(op,data){
 if(context?.scope.channel==='physical')op=op.replace('-online-','-physical-');
 const headers={'Content-Type':'application/json'};if(csrf)headers['X-CRM-CSRF']=csrf;
 const r=await fetch(root+op,{method:'POST',headers,body:JSON.stringify(data),credentials:'same-origin',cache:'no-store',redirect:'error'});
 if(!r.ok){if(r.status===401){clearSession();throw Error('Session expired. Sign in again.');}throw Error(r.status===503?'Operation unavailable or outcome unconfirmed.':'Access or record unavailable.');}
 return r.json();
}
function acceptSession(data){if(!data?.context||!['online','physical'].includes(data.context.scope?.channel)||!Array.isArray(data.context.operations)||!/^[a-f0-9]{64}$/.test(data.csrf??''))throw Error('CRM session unavailable');scopes=data.context.availableScopes??[data.context];context=scopes[0];csrf=data.csrf;$('scope-select').replaceChildren();for(const c of scopes){const o=el('option',c.scope.channel==='physical'?'Physical Sri Raama':'Online Academy',$('scope-select'));o.value=c.scope.channel;}$('scope-select').value=context.scope.channel;$('login').hidden=true;$('workspace').hidden=false;setScope();}
const base=()=>({expectedBindingRevision:context.bindingRevision});
function recovery(){ $('recovery').hidden=!pending;$('controls').disabled=busy||!!pending;$('retry').disabled=busy;$('reconcile').disabled=busy;$('logout').disabled=busy;$('scope-select').disabled=busy||!!pending;}
async function run(fn){if(busy)return;busy=true;$('sign-in-button').disabled=true;recovery();try{await fn();}catch(e){$('contact').replaceChildren();msg(e instanceof Error?e.message:'Operation unavailable.');}finally{busy=false;$('sign-in-button').disabled=false;recovery();}}
function render(){
 $('metrics').replaceChildren();$('records').replaceChildren();
 if(view==='leads'){
  const m=pageMetrics(rows);for(const [key,count] of Object.entries(m)){const box=el('div',null,$('metrics'),'metric');el('strong',String(count),box);el('span',label(key),box);}
  const q=$('search').value.trim().toLowerCase(),bucket=$('bucket-filter').value,due=$('due-filter').value,now=Date.now();
  const filtered=rows.filter(r=>(bucket==='all'||r.workflow.bucket===bucket)&&(due==='all'||(r.workflow.bucket==='follow-up'&&followUpBucket(r.workflow.nextFollowUpAt,now)===due))&&(!q||[r.leadId,r.interestTrack,label(r.interestTrack),r.level].some(x=>String(x??'').toLowerCase().includes(q))));
  filtered.sort((a,b)=>{const ad=a.workflow.nextFollowUpAt?Date.parse(a.workflow.nextFollowUpAt):Infinity,bd=b.workflow.nextFollowUpAt?Date.parse(b.workflow.nextFollowUpAt):Infinity;return ad===bd?0:ad<bd?-1:1;});
  for(const r of filtered){const card=el('article',null,$('records'),'record'),info=el('div',null,card);el('strong',label(r.interestTrack)+' · '+r.level,info);el('p','Lead '+r.leadId.slice(0,8)+' · '+label(r.status),info);el('span',label(r.workflow.bucket),info,'tag');if(r.workflow.nextFollowUpAt)el('p',format(r.workflow.nextFollowUpAt)+' · '+label(followUpBucket(r.workflow.nextFollowUpAt)),info,followUpBucket(r.workflow.nextFollowUpAt)==='overdue'?'urgent':'');button(card,'Manage lead',()=>openLead(r.leadId));}
  if(!filtered.length)el('p','No matching leads on this page.',$('records'));
 }else{
  for(const r of rows){const card=el('article',null,$('records'),'record'),info=el('div',null,card);el('strong',label(r.programme)+' · '+r.level,info);el('p','Received '+format(r.receivedAt),info);button(card,'Import lead',()=>mutate('deliver-online-source',{...base(),sourceRequestId:r.sourceRequestId}));}
  if(!rows.length)el('p','No eligible undelivered enquiries on this page.',$('records'));
 }
}
async function loadPage(reset=true){
 if(!context)return;clearDetail();if(reset)cursor=null;rows=[];nextCursor=null;$('next').hidden=true;$('records').replaceChildren();$('metrics').replaceChildren();$('page-info').textContent='Loading…';
 const queue=view==='leads'&&$('due-filter').value!=='all'&&context.operations.includes(context.scope.channel==='physical'?'list-physical-follow-ups':'list-online-follow-ups'),op=queue?'list-online-follow-ups':view==='leads'?'list-online-leads':'list-online-inbox';
 const data=await api(op,{...base(),limit:10,after:cursor,...(queue?{queue:$('due-filter').value}:view==='leads'?{status:$('qualification-filter').value}:{})});
 if(!Array.isArray(data.records)||data.pageOnly!==true)throw Error('Invalid directory response');
 rows=data.records;nextCursor=data.nextCursor;$('next').hidden=!nextCursor;$('page-info').textContent=rows.length+' visible source records · '+(data.excluded??0)+' excluded · page only';render();msg('Page refreshed.');
}
function toggleFields(){const b=$('new-bucket').value;$('due-label').hidden=b!=='follow-up';$('due').required=b==='follow-up';$('closure-label').hidden=b!=='closed';$('closure').required=b==='closed';}
async function openLead(id){
 clearDetail();const r=await api('get-online-lead',{...base(),leadId:id});if(r.leadId!==id||!buckets.includes(r.workflow?.bucket))throw Error('Lead unavailable');selected=r;
 $('detail').hidden=false;$('lead-title').textContent=label(r.interestTrack)+' · '+r.leadId.slice(0,8);$('lead-summary').textContent=label(r.status)+' · '+label(r.workflow.bucket)+(r.workflow.nextFollowUpAt?' · '+format(r.workflow.nextFollowUpAt):'')+(r.workflow.closureReason?' · '+label(r.workflow.closureReason):'')+(r.campusPreference?' · Campus preference: '+r.campusPreference:'')+(r.captureMethod?' · '+r.captureMethod:'');
 $('new-bucket').value=r.workflow.bucket;$('due').value=r.workflow.nextFollowUpAt?localIst(r.workflow.nextFollowUpAt):'';$('closure').value=r.workflow.closureReason??'';toggleFields();
 $('update-form').hidden=r.workflow.bucket==='closed';$('contact-panel').hidden=r.workflow.bucket==='closed'||!context.operations.includes(context.scope.channel==='physical'?'get-physical-lead-contact':'get-online-lead-contact');$('qualification-actions').hidden=r.status!=='received'||r.workflow.bucket==='closed'||!context.operations.includes(context.scope.channel==='physical'?'qualify-physical-lead':'qualify-online-lead');
 await loadHistory(null);$('detail').scrollIntoView({block:'nearest'});msg('Lead loaded.');
}
async function loadHistory(after){
 if(!selected)return;const h=await api('list-online-lead-history',{...base(),leadId:selected.leadId,limit:10,after});
 if(!after)$('history').replaceChildren();for(const e of h.records)el('p',format(e.occurredAt)+' · '+label(e.bucket)+(e.nextFollowUpAt?' · Follow-up '+format(e.nextFollowUpAt):'')+(e.closureReason?' · '+label(e.closureReason):''),$('history'));
 if(!$('history').children.length)el('p','No workflow activity on this page.',$('history'));historyCursor=h.nextCursor;$('history-next').hidden=!historyCursor;
}
async function mutate(op,data){
 if(pending)throw Error('Resolve the pending request first');pending={op,data};recovery();await retry();
}
async function retry(){
 if(!pending)return;const p=pending;
 const result=await api(p.op,p.data);pending=null;recovery();msg('Update confirmed. Refreshing records…');
 const id=p.data.leadId??result.leadId;view='leads';setTab();await loadPage();if(id)await openLead(id);msg('Update confirmed.');
}
function setScope(){const physical=context?.scope.channel==='physical';$('scope-note').textContent=physical?'Administrator-recorded physical enquiries.':'Validated online Academy enquiries.';$('inbox-tab').hidden=physical;$('physical-entry').hidden=!physical||!context.operations.includes('create-physical-lead');$('physical-programme').replaceChildren();if(physical)for(const p of context.programmes??[]){const o=el('option',label(p),$('physical-programme'));o.value=p;}$('physical-form').reset();view='leads';setTab();}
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
$('physical-form').addEventListener('submit',e=>{e.preventDefault();run(async()=>{if(context?.scope.channel!=='physical'||!context.operations.includes('create-physical-lead'))throw Error('Scope unavailable');const data={...base(),requestId:crypto.randomUUID(),programme:$('physical-programme').value,adultName:$('physical-adult').value,studentName:$('physical-student').value,mobile:$('physical-mobile').value,level:$('physical-level').value,campusPreference:$('physical-campus').value||null,captureMethod:$('physical-method').value,callbackRequested:$('physical-consent').checked};$('physical-form').reset();await mutate('create-physical-lead',data);});});
$('leads-tab').addEventListener('click',()=>run(async()=>{view='leads';setTab();await loadPage();}));
$('inbox-tab').addEventListener('click',()=>run(async()=>{view='inbox';setTab();await loadPage();}));
$('refresh').addEventListener('click',()=>run(()=>loadPage()));
$('next').addEventListener('click',()=>run(async()=>{cursor=nextCursor;await loadPage(false);}));
for(const id of ['search','bucket-filter'])$(id).addEventListener(id==='search'?'input':'change',render);
$('due-filter').addEventListener('change',()=>run(async()=>{if($('due-filter').value!=='all')$('bucket-filter').value='all';await loadPage();}));
$('qualification-filter').addEventListener('change',()=>run(async()=>{$('due-filter').value='all';await loadPage();}));
$('dismiss').addEventListener('click',clearDetail);
$('new-bucket').addEventListener('change',toggleFields);
$('history-next').addEventListener('click',()=>run(()=>loadHistory(historyCursor)));
$('reveal-contact').addEventListener('click',()=>run(async()=>{if(!selected)return;const c=await api('get-online-lead-contact',{...base(),leadId:selected.leadId});$('contact').replaceChildren();el('p','Parent: '+c.adultName,$('contact'));el('p','Student: '+c.studentName,$('contact'));el('p','Callback number: '+c.mobile,$('contact'));el('p','Callback requested; contact not independently verified.',$('contact'));}));
$('update-form').addEventListener('submit',e=>{e.preventDefault();run(async()=>{if(!selected)return;const bucket=$('new-bucket').value;await mutate('update-online-lead-workflow',{...base(),requestId:crypto.randomUUID(),leadId:selected.leadId,expectedWorkflowRevision:selected.workflow.revision,bucket,nextFollowUpAt:bucket==='follow-up'?istToUtc($('due').value):null,closureReason:bucket==='closed'?$('closure').value:null});});});
for(const [id,decision,reason] of [['qualify','qualified','ready-for-counselling'],['close-qualification','closed','not-proceeding']])$(id).addEventListener('click',()=>run(async()=>{if(selected)await mutate('qualify-online-lead',{...base(),requestId:crypto.randomUUID(),leadId:selected.leadId,expectedRevision:selected.revision,decision,reason});}));
$('retry').addEventListener('click',()=>run(retry));
$('reconcile').addEventListener('click',()=>run(async()=>{if(!pending)return;const p=pending;const id=p.data.leadId;if(id){await openLead(id);msg('Current state loaded. Exact retry remains available; no replacement mutation submitted.');}else{const v=await api('inspect-online-source',{...base(),sourceRequestId:p.data.sourceRequestId??p.data.requestId});msg(v.deliveryState==='delivered'?'Source already delivered. Retry to recover the result.':'Source still pending. Retry the same request.');}}));
window.addEventListener('pagehide',()=>{$('contact').replaceChildren();$('physical-form').reset();});
run(async()=>{try{acceptSession(await api('session',{}));await loadPage();}catch{if(!context)msg('Sign in to manage enquiries.');else msg('Directory unavailable. Refresh to retry.');}});
}
