'use strict';
const $=id=>document.getElementById(id);
const campuses=['kukatpally','nizampet','mehdipatnam','miyapur-ac','gokul-non-ac','gokul-ac','gokul-semi-ac','miyapur-girls','gudimalkapur'];
for(const c of campuses){const o=document.createElement('option');o.value='campus-'+c;o.textContent=c.replaceAll('-',' ');$('campus').append(o);}
let token=null,selected=null,cursor=null,pending=null,busy=false,grantState=null,auditCursor=null,inviteState=null,pageRows=[];
const status=text=>$('status').textContent=text;
function button(text,fn){const b=document.createElement('button');b.type='button';b.textContent=text;b.addEventListener('click',fn);return b;}
async function api(path,data){
 const r=await fetch('/surya/api/'+path,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(data),cache:'no-store'});
 const result=await r.json();if(!r.ok)throw Error(result.error??'Operation unavailable');return result;
}
async function task(fn){if(busy)return;busy=true;try{await fn();}catch(e){status(e.message??'Operation unavailable');}finally{busy=false;}}
function reset(){token=null;selected=null;cursor=null;pending=null;pageRows=[];clearGovernance();$('createPanel').hidden=true;$('staffSearch').value='';$('profileMeta').textContent='';$('recipientEmail').value='';$('mailboxKey').value='';$('recipientPassword').value='';$('workspace').hidden=true;$('login').hidden=false;$('password').value='';$('email').value='';$('name').value='';$('staffEmail').value='';$('rename').value='';$('directory').replaceChildren();$('mappings').replaceChildren();$('selected').textContent='Select a staff member';$('details').hidden=true;$('retry').hidden=true;$('next').hidden=true;}
async function list(after=null){
 const r=await api('list',{limit:25,after});cursor=r.nextCursor;pageRows=r.people;
 $('pageCount').textContent=String(pageRows.length);
 $('activeCount').textContent=String(pageRows.filter(p=>p.status==='active').length);
 $('suspendedCount').textContent=String(pageRows.filter(p=>p.status==='suspended').length);
 renderDirectory();$('next').hidden=!cursor;
}
function renderDirectory(){
 $('directory').replaceChildren();const term=$('staffSearch').value.trim().toLowerCase();
 const visible=pageRows.filter(p=>(p.displayName+' '+p.status).toLowerCase().includes(term));
 for(const p of visible){
  const b=button(p.displayName+' · '+p.status,()=>task(async()=>{await detail(p.personId);showView('profile');}));
  b.setAttribute('aria-pressed',String(selected?.personId===p.personId));$('directory').append(b);
 }
 if(!visible.length)$('directory').textContent='No matching staff records on this page.';
}
function showView(view){
 for(const b of document.querySelectorAll('[data-view]')){const active=b.dataset.view===view;b.classList.toggle('nav-active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');}
 $('createPanel').hidden=view!=='create';
 const panel=view==='create'?'createPanel':view==='profile'?'profilePanel':'directoryPanel';
 $(panel).scrollIntoView({block:'nearest'});
}
for(const b of document.querySelectorAll('[data-view]'))b.addEventListener('click',()=>showView(b.dataset.view));
$('newStaff').addEventListener('click',()=>showView('create'));
$('closeCreate').addEventListener('click',()=>showView('staff'));
$('staffSearch').addEventListener('input',renderDirectory);

async function detail(id){
 clearGovernance();selected=null;$('details').hidden=true;$('selected').textContent='Loading staff profile…';$('profileMeta').textContent='';
 const p=await api('detail',{personId:id});selected=p;$('selected').textContent=p.displayName;$('profileMeta').textContent='Profile: '+p.status+' · Login: '+p.loginStatus+' · Membership: '+p.membershipStatus+' · Revision '+p.revision;$('rename').value=p.displayName;$('details').hidden=false;renderDirectory();
 $('mappings').replaceChildren();
 for(const m of p.mappings){const line=document.createElement('div');line.className='mapping';line.textContent=m.role+' · '+(m.campus??'Institution')+' · '+m.funnel+' · '+(m.effectiveEndAt?'Ended':'Current');if(!m.effectiveEndAt&&p.status!=='archived')line.append(button('Remove mapping',()=>task(()=>command('unmap',{assignmentId:m.assignmentId}))));$('mappings').append(line);}
 for(const b of document.querySelectorAll('[data-action]'))b.disabled=p.status==='archived'||(b.dataset.action==='activate'&&(p.status!=='active'||p.loginStatus!=='disabled'))||(b.dataset.action==='suspend'&&p.status!=='active')||(b.dataset.action==='restore'&&p.status!=='suspended');
 $('save').disabled=p.status==='archived';$('map').disabled=p.status!=='active';
 grantState=await api('delegation-state',{personId:id});
 if(grantState.available){
  $('delegation').hidden=false;
  $('grantState').textContent=grantState.active?(grantState.current?'Current delegated grant':'Stale or inactive-context grant; revoke before granting again'):'No active delegated grant';
  $('grant').disabled=!grantState.canGrant;
  $('revoke').disabled=!grantState.canRevoke;
  await refreshInvitation();
 }
}
function clearGovernance(){
 grantState=null;auditCursor=null;inviteState=null;$('invitations').hidden=true;$('inviteState').textContent='';
 $('delegation').hidden=true;$('grantState').textContent='';
 $('auditEvents').replaceChildren();$('auditNext').hidden=true;
}
async function refreshInvitation(){
 if(!selected||!grantState?.available)return;
 inviteState=null;$('issueInvite').disabled=true;$('revokeInvite').disabled=true;
 const activate=document.querySelector('[data-action="activate"]');activate.disabled=true;
 const v=await api('invitation-status',{personId:selected.personId});inviteState=v;$('invitations').hidden=false;
 $('inviteState').textContent='State: '+v.state+(v.deliveryState?' · Delivery: '+v.deliveryState:'')+(v.expired?' · Expired':'');
 const eligible=selected.status==='active'&&selected.loginStatus==='disabled'&&selected.membershipStatus==='active';
 $('issueInvite').disabled=!(eligible&&['not-issued','issued','revoked'].includes(v.state));
 $('revokeInvite').disabled=!(eligible&&['issued','redeeming','revocation-pending'].includes(v.state));
 // Backend is authoritative; UI gating is only a convenience.
 activate.disabled=!(eligible&&['not-issued','completed'].includes(v.state));
}
async function invitationAction(action){
 if(pending){status('Resolve the last uncertain command before changing invitations.');return;}
 if(!selected||!inviteState||!grantState?.available)return;
 const issue=action==='issue';
 if($(issue?'issueInvite':'revokeInvite').disabled)return;
 if(!confirm(issue?'Issue a new fictional invitation? Any earlier issued token will become invalid.':'Revoke this invitation and reset the disabled account credentials?'))return;
 const payload={personId:selected.personId,expectedRevision:selected.revision,...(issue?{}:{inviteId:inviteState.inviteId})};
 try{await api('invitation-'+action,payload);status('Invitation operation confirmed in the local emulator.');}
 catch{status('Invitation outcome unavailable. Review current status before retrying; do not blindly resend.');}
 finally{await refreshInvitation();}
}
$('issueInvite').addEventListener('click',()=>task(()=>invitationAction('issue')));
$('revokeInvite').addEventListener('click',()=>task(()=>invitationAction('revoke')));
$('refreshInvite').addEventListener('click',()=>task(refreshInvitation));
$('acceptInvite').addEventListener('click',()=>task(async()=>{
 if(token)return;
 try{await api('accept',{email:$('recipientEmail').value.trim().toLowerCase(),mailboxKey:$('mailboxKey').value,password:$('recipientPassword').value});status('Synthetic invitation accepted. Account remains disabled until owner activation.');}
 finally{$('mailboxKey').value='';$('recipientPassword').value='';}
}));
async function auditPage(after=null){
 if(!selected||!grantState?.available)return;
 const result=await api('audit',{personId:selected.personId,limit:25,after});
 $('auditEvents').replaceChildren();
 for(const e of result.events){const line=document.createElement('p');line.className='mapping';line.textContent=e.action+' · '+e.occurredAt+(e.revision===null?'':' · revision '+e.revision);$('auditEvents').append(line);}
 if(!result.events.length)$('auditEvents').textContent='No events on this page.';
 auditCursor=result.nextCursor;$('auditNext').hidden=!auditCursor;
}
async function delegate(action){
 if(pending){status('Resolve the last uncertain command before sending a new one.');return;}
 if(!selected||!grantState?.available||!(action==='grant'?grantState.canGrant:grantState.canRevoke))return;
 if(!confirm((action==='grant'?'Grant':'Revoke')+' staff administration for this account?'))return;
 pending={endpoint:'delegate',payload:{version:1,key:'request-'+crypto.randomUUID(),action,personId:selected.personId,expectedRevision:grantState.revision}};
 $('retry').hidden=false;await sendPending();
}
$('grant').addEventListener('click',()=>task(()=>delegate('grant')));
$('revoke').addEventListener('click',()=>task(()=>delegate('revoke')));
$('auditRefresh').addEventListener('click',()=>task(()=>auditPage()));
$('auditNext').addEventListener('click',()=>task(()=>auditPage(auditCursor)));
async function sendPending(){
 if(!pending)return;
 const r=await api(pending.endpoint,pending.payload);
 pending=null;$('retry').hidden=true;
 status('Command confirmed in the emulator.');
 await list();await detail(r.personId);showView('profile');
}
async function command(action,fields={}){
 if(pending){status('Resolve the last uncertain command before sending a new one.');return;}
 if(action!=='create'&&!selected)return;
 pending={endpoint:'command',payload:{version:1,key:'request-'+crypto.randomUUID(),action,...(action==='create'?{}:{personId:selected.personId,expectedRevision:selected.revision}),...fields}};
 $('retry').hidden=false;await sendPending();
}
$('signin').addEventListener('click',()=>task(async()=>{try{const r=await api('login',{email:$('email').value.trim().toLowerCase(),password:$('password').value});token=r.token;await list();$('login').hidden=true;$('workspace').hidden=false;showView('staff');status('Signed in to the local emulator.');}catch(e){reset();throw e;}finally{$('password').value='';}}));
$('logout').addEventListener('click',()=>{if(busy)return;reset();status('Signed out locally.');});
$('refresh').addEventListener('click',()=>task(()=>list()));
$('next').addEventListener('click',()=>task(()=>list(cursor)));
$('create').addEventListener('click',()=>task(()=>command('create',{displayName:$('name').value.trim(),email:$('staffEmail').value.trim().toLowerCase()})));
$('save').addEventListener('click',()=>task(()=>command('rename',{displayName:$('rename').value.trim()})));
function roleChanged(){const r=$('role').value,branch=r.startsWith('branch-');$('campusLabel').hidden=!branch;for(const o of $('funnel').options)o.disabled=r==='academy-counsellor'?o.value!=='online':branch||r==='institution-manager'?o.value!=='physical':false;if($('funnel').selectedOptions[0].disabled)$('funnel').value=r==='academy-counsellor'?'online':'physical';}
$('role').addEventListener('change',roleChanged);roleChanged();
$('map').addEventListener('click',()=>task(()=>command('map',{role:$('role').value,funnel:$('funnel').value,campus:$('role').value.startsWith('branch-')?$('campus').value:null})));
for(const b of document.querySelectorAll('[data-action]'))b.addEventListener('click',()=>task(async()=>{if(b.dataset.action==='archive'&&!confirm('Archive this staff account and end its current mappings?'))return;await command(b.dataset.action);}));
$('retry').addEventListener('click',()=>task(sendPending));
