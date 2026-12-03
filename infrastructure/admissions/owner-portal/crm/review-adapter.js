// Review-only browser adapter. Contains no customer records or CRM network access.
// The existing owner endpoint verifies identity before the interface opens.
function createReviewApi(){
 let signedIn=false,verifiedOwner=null;
 const online={bindingRevision:1,scope:{channel:'online'},operations:['list-online-leads','list-online-inbox','get-online-lead','list-online-lead-history','list-online-follow-ups']};
 const physical={bindingRevision:1,scope:{channel:'physical'},programmes:['mpc','bipc','jee','neet','eapcet','mec','cec'],operations:['list-physical-leads','get-physical-lead','list-physical-lead-history','list-physical-follow-ups','create-physical-lead']};
 const session=()=>({context:{...online,availableScopes:[online,physical]},csrf:'0'.repeat(64),owner:verifiedOwner});
 const at=Date.now(),iso=t=>new Date(t).toISOString();
 const samples={
 online:[
  {leadId:'10000000-0000-4000-8000-000000000001',interestTrack:'jee-main',level:'class-12',status:'received',bucket:'new'},
  {leadId:'10000000-0000-4000-8000-000000000002',interestTrack:'neet-ug',level:'class-11',status:'qualified',bucket:'follow-up',due:at-3600000},
  {leadId:'10000000-0000-4000-8000-000000000003',interestTrack:'tg-eapcet',level:'class-12',status:'received',bucket:'interested'},
  {leadId:'10000000-0000-4000-8000-000000000004',interestTrack:'school-stem',level:'class-8',status:'received',bucket:'follow-up',due:at+86400000}
 ],
 physical:[
  {leadId:'20000000-0000-4000-8000-000000000001',interestTrack:'mpc',level:'class-10',status:'received',bucket:'new',campusPreference:'kukatpally',captureMethod:'telephone'},
  {leadId:'20000000-0000-4000-8000-000000000002',interestTrack:'bipc',level:'class-10',status:'received',bucket:'contacted',campusPreference:'nizampet',captureMethod:'walk-in'},
  {leadId:'20000000-0000-4000-8000-000000000003',interestTrack:'jee',level:'class-10',status:'qualified',bucket:'follow-up',due:at+172800000,campusPreference:'miyapur-ac',captureMethod:'email'}
 ]};
 const rows=channel=>samples[channel].map(({bucket,due,...r})=>({...r,revision:1,workflow:{bucket,revision:bucket==='new'?0:1,nextFollowUpAt:due?iso(due):null,closureReason:null,updatedAt:iso(at-7200000)}}));
 const page=records=>({records,nextCursor:null,pageOnly:true,excluded:0});
 return async function reviewApi(op,data,channel='online'){
  if(op==='login'){
   signedIn=false;verifiedOwner=null;
   const r=await fetch('/surya/api/session',{method:'POST',headers:{Authorization:'Bearer '+data.idToken},cache:'no-store',redirect:'error'});
   if(!r.ok)throw Error('Administrator authorization unavailable.');
   const owner=await r.json();
   if(owner.role!=='Platform owner'||!Array.isArray(owner.capabilities)||!owner.capabilities.includes('owner-session')||typeof owner.displayName!=='string'||!owner.displayName.trim())throw Error('Administrator authorization unavailable.');
   verifiedOwner={displayName:owner.displayName};signedIn=true;return session();
  }
  if(!signedIn)throw Error('Sign in to review the dashboard.');
  if(op==='session')return session();
  if(op==='logout'){signedIn=false;verifiedOwner=null;return {signedOut:true};}
  const list=rows(channel);
  if(op==='list-online-leads')return page(list.filter(r=>data.status==='all'||r.status===data.status));
  if(op==='list-online-follow-ups')return page(list.filter(r=>r.workflow.bucket==='follow-up'&&followUpBucket(r.workflow.nextFollowUpAt)===data.queue));
  if(op==='list-online-inbox'&&channel==='online')return page([{sourceRequestId:'30000000-0000-4000-8000-000000000001',programme:'jee-advanced',level:'class-12',receivedAt:iso(at-3600000)}]);
  if(op==='get-online-lead'){const row=list.find(x=>x.leadId===data.leadId);if(!row)throw Error('Illustrative lead unavailable.');return row;}
  if(op==='list-online-lead-history'){const row=list.find(x=>x.leadId===data.leadId);if(!row)throw Error('Illustrative lead unavailable.');return page(row.workflow.revision?[{bucket:row.workflow.bucket,occurredAt:row.workflow.updatedAt,nextFollowUpAt:row.workflow.nextFollowUpAt,closureReason:null}]:[]);}
  throw Error('Review mode: customer-data operations are disabled.');
 };
}

 // Same-document navigation for the illustrative review only. No credentials or
 // ID/refresh tokens are persisted, and no production CRM permission is inferred.
 function createReviewShell({onShowCrm,onHideCrm,onSignOut,mountSearch}){
  const by=id=>document.getElementById(id),nav=by('admin-navigation'),panels={overview:by('overview-panel'),crm:by('crm-view'),search:by('search-intelligence')};
  let authorized=false,current=null;
  history.scrollRestoration='manual';
  const paths={overview:'/surya/',crm:'/surya/crm/',search:'/surya/#search-intelligence'};
  const getView=()=>location.pathname==='/surya/crm/'||location.pathname==='/surya/crm'?'crm':location.hash==='#search-intelligence'?'search':'overview';
  const clearSearch=mountSearch(()=>authorized);
  function show(view,push=false){
   if(!authorized)return;
   if(push&&location.pathname+location.hash!==paths[view])history.pushState(null,'',paths[view]);
   if(view!=='crm')onHideCrm();
   for(const [key,panel] of Object.entries(panels))panel.hidden=key!==view;
   nav.querySelectorAll('[data-view]').forEach(a=>{if(a.dataset.view===view)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
   if(view==='crm'&&current!=='crm')onShowCrm();
   current=view;
   document.title='Tiny Steps | Admin · '+({overview:'Overview',crm:'CRM',search:'Search intelligence'}[view]);
   if(push){by('message').textContent='';window.scrollTo(0,0);const heading=panels[view].querySelector('h1,h2');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}}
  }
  document.addEventListener('click',e=>{const a=e.target.closest('a[data-view]');if(!a||!authorized||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();show(a.dataset.view,true);});
  window.addEventListener('popstate',()=>{if(authorized){show(getView());window.scrollTo(0,0);}});
  // Back-forward cache must not resurrect a signed-in workspace after a full navigation.
  window.addEventListener('pageshow',e=>{if(e.persisted&&authorized)onSignOut();});
  return {enter(owner){if(!owner||typeof owner.displayName!=='string')throw Error('Administrator authorization unavailable.');authorized=true;by('admin-shell').classList.add('is-authorized');by('display-name').textContent=owner.displayName;nav.hidden=false;by('logout').hidden=false;current=null;show(getView());},leave(){authorized=false;current=null;by('admin-shell').classList.remove('is-authorized');clearSearch();by('display-name').textContent='';nav.hidden=true;by('logout').hidden=true;Object.values(panels).forEach(p=>p.hidden=true);onHideCrm();}};
 }
