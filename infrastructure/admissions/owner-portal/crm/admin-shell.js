 // Shared administration navigation. Authentication and data transport are supplied
 // by the selected artifact; no bearer credentials persist in browser storage.
 function createAdminShell({onShowCrm,onHideCrm,onSignOut,mountSearch}){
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
