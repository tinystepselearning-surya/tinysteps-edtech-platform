/* Same-document navigation of the seven public Academy entry pages.
 * All payloads are generated from the verified static release, not network HTML.
 * Ordinary anchors/direct loads remain the fallback; CSP stays script-src self, connect-src none.
 */
(() => {
  'use strict';
  const entries = new Map([
    ['/','jee-main'],['/jee/','jee-main'],['/neet/','neet'],
    ['/jee-advanced/','jee-advanced'],['/tg-eapcet/','tg-eapcet'],
    ['/ap-eapcet/','ap-eapcet'],['/classes-6-10/','school-stem']
  ]);
  const groupFor = path => [...entries].find(([prefix,group])=>group!=='jee-main'&&path.startsWith(prefix))?.[1] ?? 'jee-main';
  const registrations = new Map();
  const disposers = [];
  const payloads = new Map();
  const sharedStyle = '/academy-navigation.css';
  let currentPath = location.pathname, currentGroup = groupFor(currentPath), ready = false, switching = false;
  const shell = () => document.querySelector('body > .academy-shell-fixed');
  const localPath = url => new URL(url,location.origin).pathname;
  const mounted = new Set();
  function register(group,mount) {
    const list=registrations.get(group)??[];
    list.push(mount);registrations.set(group,list);
  }
  window.__academyShell={register,get ready(){return ready&&!switching;}};
  async function mountCurrent() {
    for(const mount of registrations.get(currentGroup)??[]){
      if(mounted.has(mount))continue;
      mounted.add(mount);
      const dispose=await mount();
      if(typeof dispose==='function')disposers.push(dispose);
    }
  }
  function clearCurrent() {
    for(const dispose of disposers.splice(0).reverse())dispose();
    mounted.clear();
  }
  function styleOwner(link) {
    const path=localPath(link.href);
    return path===sharedStyle?null:groupFor(path);
  }
  function styleLinks() {return [...document.head.querySelectorAll('link[rel="stylesheet"][href]')];}
  async function prepareStyles(payload) {
    await Promise.all(payload.styles.map(path=>{
      if(styleLinks().some(l=>localPath(l.href)===path))return;
      return new Promise((resolve,reject)=>{
        const link=document.createElement('link');link.rel='stylesheet';link.href=path;link.media='not all';
        link.onload=resolve;link.onerror=()=>reject(new Error('Could not load programme stylesheet'));
        document.head.append(link);
      });
    }));
  }
  function activateStyles(group) {
    for(const link of styleLinks()){
      const owner=styleOwner(link);if(owner!==null)link.media=owner===group?'all':'not all';
    }
  }
  function updateHeader(path) {
    const header=shell();if(!header)return;
    const group=groupFor(path),global=['/','/about/','/blog/'].includes(path);
    const home=header.querySelector('.academy-release-home');
    if(path==='/')home.setAttribute('aria-current','page');else home.removeAttribute('aria-current');
    for(const span of header.querySelectorAll('[data-programme-nav]')){
      const a=span.querySelector('a'),active=!global&&span.dataset.programmeNav===group;
      if(active){span.dataset.active='true';a.setAttribute('aria-current',localPath(a.href)===path?'page':'location');}
      else {delete span.dataset.active;a.removeAttribute('aria-current');}
    }
  }
  function decode(text){const el=document.createElement('textarea');el.innerHTML=text;return el.value;}
  function updateMetadata(payload){
    document.title=decode(payload.title);
    document.head.querySelector('meta[name="description"]').content=decode(payload.description);
    document.head.querySelector('meta[name="robots"]').content='index,follow';
    document.head.querySelector('link[rel="canonical"]').href='https://academy.tinystepslearning.com'+payload.path;
    for(const script of document.head.querySelectorAll('script[type="application/ld+json"]'))script.remove();
    for(const text of payload.schema){const s=document.createElement('script');s.type='application/ld+json';s.setAttribute('data-academy-schema','');s.textContent=text;document.head.append(s);}
  }
  function activeAttempt(){
    return !!document.querySelector('.study-session-banner,.resume-banner,#neet-test-centre .test-time');
  }
  async function loadPayload(path) {
    if(!entries.has(path))throw new Error('Unsupported Academy entry');
    if(!payloads.has(path))payloads.set(path,import('/academy-shell-routes/'+(path==='/'?'home':path.slice(1,-1))+'.js').then(m=>m.default));
    const payload=await payloads.get(path);
    if(payload.path!==path||payload.group!==entries.get(path))throw new Error('Programme route mismatch');
    return payload;
  }
  async function switchPage(path,{historyChange=false}={}) {
    if(switching){location.assign(path);return;}
    switching=true;ready=false;
    const header=shell();
    header?.setAttribute('aria-busy','true');
    try{
      const payload=await loadPayload(path);
      await prepareStyles(payload);
      // Modules register lifecycle callbacks; their actual UI is mounted only after the route swap.
      await Promise.all(payload.scripts.map(src=>import(src)));
      if(payload.group!=='ap-eapcet'&&!(registrations.get(payload.group)?.length))throw new Error('Missing programme mount adapter');
      if(!header)throw new Error('Missing persistent header');
      if(enquiryState)closeEnquiry(enquiryState,false);
      clearCurrent();
      const template=document.createElement('template');template.innerHTML=payload.body;
      while(header.nextSibling)header.nextSibling.remove();
      document.body.className=payload.bodyClass;
      document.body.dataset.academyProgramme=payload.group;
      document.body.append(template.content);
      if(!historyChange)history.pushState({academyEntry:true},'',path);
      currentPath=path;currentGroup=payload.group;
      activateStyles(currentGroup);updateMetadata(payload);updateHeader(path);
      await mountCurrent();syncCourseView(path);
      window.scrollTo(0,0);
      ready=true;
    }catch(err){
      // A normal page load is always available if a module or stylesheet fails.
      location.replace(path);
    }finally{
      switching=false;header?.removeAttribute('aria-busy');
    }
  }
  function delegateJee(anchor,path){
    const internal=path==='/study-materials/'?document.querySelector('#root .premium-header-actions a'):document.querySelector('#root .academy-release-nav a[href="'+path+'"]');
    if(!internal)return false;
    internal.click();return true;
  }
  // The stable static fragment is also available without JavaScript. With JS, focus the
  // actual mounted main landmark without changing workspace hashes (TG/NEET use them).
  document.addEventListener('click',event=>{
    const skip=event.target instanceof Element?event.target.closest('.academy-global-skip'):null;
    if(!skip||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    const target=[...document.querySelectorAll('main,[role="main"]')].find(e=>e.getClientRects().length&&!e.closest('[hidden]'))??document.getElementById('academy-content-start');
    if(!target)return;
    event.preventDefault();
    if(!target.hasAttribute('tabindex'))target.setAttribute('tabindex','-1');
    target.focus({preventScroll:true});target.scrollIntoView({block:'start',behavior:'instant'});
  },true);
  document.addEventListener('click',event=>{
    if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||!ready||switching)return;
    const anchor=event.target instanceof Element?event.target.closest('a[href]'):null;
    if(!anchor||anchor.target||anchor.hasAttribute('download'))return;
    const url=new URL(anchor.href,location.href);if(url.origin!==location.origin||url.search||url.hash)return;
    const path=url.pathname;
    if(path===currentPath){if(anchor.closest('.academy-shell-fixed'))event.preventDefault();return;}
    // JEE Main keeps its original router and state for internal navigation.
    if(currentGroup==='jee-main'&&groupFor(path)==='jee-main'){
      if(anchor.closest('.academy-shell-fixed')&&(entries.has(path)||path==='/study-materials/')){
        event.preventDefault();event.stopImmediatePropagation();if(!delegateJee(anchor,path))location.assign(path);
      }
      return;
    }
    if(!entries.has(currentPath)||!entries.has(path))return;
    // Preserve the explicit confirmation before discarding an active, in-memory attempt.
    if(activeAttempt()&&!window.confirm('Switch programmes? Finish your active assessment first to preserve your work.')){event.preventDefault();event.stopImmediatePropagation();return;}
    event.preventDefault();event.stopImmediatePropagation();
    void switchPage(path);
  },true);
  window.addEventListener('academy:routechange',()=>{
    if(enquiryState&&location.pathname!==currentPath)closeEnquiry(enquiryState,false);
    currentPath=location.pathname;currentGroup=groupFor(currentPath);updateHeader(currentPath);syncCourseView(currentPath);
  });
  window.addEventListener('popstate',event=>{
    const path=location.pathname;if(path===currentPath)return;
    const targetGroup=groupFor(path);
    if(currentGroup==='jee-main'&&targetGroup==='jee-main')return;
    if(entries.has(currentPath)&&entries.has(path)){
      event.stopImmediatePropagation();
      if(activeAttempt()&&!window.confirm('Leave the active assessment?')){history.pushState({academyEntry:true},'',currentPath);return;}
      void switchPage(path,{historyChange:true});
    }else if(targetGroup!==currentGroup||path!==currentPath){event.stopImmediatePropagation();location.reload();}
  },true);
  // Single screen after learning format choice. No personal data is collected
  // by the public fallback; the existing secure adapter is isolated separately.
  const enquiryEntries={'/':null,'/jee/':'jee-main','/jee-advanced/':'jee-advanced','/neet/':'neet-ug','/tg-eapcet/':'tg-eapcet','/ap-eapcet/':'ap-eapcet','/classes-6-10/':'school-stem'};
  function syncCourseView(path){
    const catalogue=document.getElementById('online-courses');if(!catalogue)return;
    catalogue.hidden=!Object.hasOwn(enquiryEntries,path);
    const view=path==='/'?'home':enquiryEntries[path];
    for(const panel of catalogue.querySelectorAll('[data-course-view]'))panel.hidden=panel.dataset.courseView!==view;
  }
  let enquiryState=null;
  // Native close events are queued. Dispose before closing to clear receipt and personal fields immediately.
  function disposeEnquiry(state){
    if(state.disposed)return;
    state.disposed=true;state.dispose?.();state.dispose=null;
    state.dialog.removeEventListener('cancel',state.onCancel);
    state.dialog.removeEventListener('close',state.onClose);
    if(enquiryState===state)enquiryState=null;
  }
  function closeEnquiry(state,restoreFocus=true){
    disposeEnquiry(state);
    if(state.dialog.open)state.dialog.close();
    if(restoreFocus&&state.opener.isConnected)state.opener.focus();
  }
  async function bindSecureEnquiry(state){
    const form=state.form;if(!form||state.dispose||state.binding)return;
    state.binding=true;const status=form.querySelector('[role="status"]');status.textContent='Loading secure enquiry…';
    try{
      const {bindConfiguredEnquiryForm}=await import('/academy-enquiry/online-enquiry-firebase.mjs');
      if(enquiryState!==state||!state.dialog.open||!form.isConnected)return;
      form.dataset.landingPath=location.pathname;form.dataset.programme=state.programme??'';
      for(const radio of form.querySelectorAll('input[name="programme"]')){radio.defaultChecked=radio.value===state.programme;radio.checked=radio.defaultChecked;}
      state.dispose=bindConfiguredEnquiryForm(form);status.textContent='';
      form.querySelector('input[name="adultName"]')?.focus({preventScroll:true});
    }catch{if(enquiryState===state)status.textContent='Secure enquiry unavailable. Please close and retry, or contact us on WhatsApp.';}
    finally{state.binding=false;}
  }
  function enquiryStep(state,step){
    for(const panel of state.dialog.querySelectorAll('[data-enquiry-step]'))panel.hidden=panel.dataset.enquiryStep!==step;
    state.dialog.querySelector('[data-enquiry-step="'+step+'"]')?.querySelector('button:not(:disabled),a[href]')?.focus({preventScroll:true});
    if(step==='online'&&state.form)void bindSecureEnquiry(state);
  }
  function syncEnquiry(state){
    const d=state.dialog,programme=state.programme,level=state.level;
    for(const b of d.querySelectorAll('[data-enquiry-programme]'))b.setAttribute('aria-pressed',String(b.dataset.enquiryProgramme===programme));
    for(const b of d.querySelectorAll('[data-enquiry-class]'))b.setAttribute('aria-pressed',String(b.dataset.enquiryClass===level));
    const selected=[...d.querySelectorAll('[data-enquiry-programme]')].find(b=>b.dataset.enquiryProgramme===programme);
    const course=d.querySelector('[data-enquiry-course]');course.hidden=!state.courseTitle;course.textContent=state.courseTitle?'Interested in: '+state.courseTitle:'';
    const send=d.querySelector('[data-enquiry-send]');
    const classButton=[...d.querySelectorAll('[data-enquiry-class]')].find(b=>b.dataset.enquiryClass===level);
    send.setAttribute('aria-disabled',String(!selected||!classButton));
    if(selected&&classButton){
      const u=new URL(selected.dataset.enquiryWhatsapp);
      u.searchParams.set('text',u.searchParams.get('text')+(state.courseTitle?'\nInterested in course: '+state.courseTitle+'.':'')+'\nCurrent class: '+classButton.textContent.trim()+'.');
      send.href=u.href;
    }else{send.removeAttribute('href');}
  }
  document.addEventListener('click',event=>{
    const node=event.target instanceof Element?event.target:null;if(!node)return;
    const open=node.closest('[data-academy-enquiry-open]');
    if(open){
      const path=location.pathname;if(!Object.hasOwn(enquiryEntries,path))return;
      const d=document.getElementById('academy-enquiry-dialog');if(!d){location.reload();return;}if(d.open)return;
      if(enquiryState)disposeEnquiry(enquiryState);
      const courseProgramme=open.dataset.courseProgramme,courseTitle=open.dataset.courseTitle;
      const form=d.querySelector('#cf-enquiry-form');
      const validCourse=courseProgramme&&courseTitle&&courseProgramme===enquiryEntries[path];
      const state={dialog:d,form,opener:open,programme:enquiryEntries[path],courseTitle:validCourse?courseTitle:null,level:null,dispose:null,binding:false};
      enquiryState=state;if(!form)syncEnquiry(state);else{const course=d.querySelector('[data-enquiry-course]');course.hidden=!state.courseTitle;course.textContent=state.courseTitle?'Interested in: '+state.courseTitle:'';}
      state.onCancel=event=>{event.preventDefault();if(form?.dataset.enquiryPending!=='true')closeEnquiry(state);};
      // Fallback for native closure; ignore a queued close from an earlier opening.
      state.onClose=()=>{if(!d.open&&enquiryState===state)closeEnquiry(state);};
      d.addEventListener('cancel',state.onCancel);
      d.addEventListener('close',state.onClose);
      d.showModal();enquiryStep(state,path==='/'?'mode':'online');return;
    }
    const state=enquiryState;if(!state||!state.dialog.open||!state.dialog.contains(node))return;
    if(node.closest('[data-enquiry-close]')){if(state.form?.dataset.enquiryPending!=='true')closeEnquiry(state);return;}
    if(node.closest('[data-enquiry-online]')){enquiryStep(state,'online');return;}
    if(state.form)return;
    const p=node.closest('[data-enquiry-programme]');
    if(p){if(state.programme!==p.dataset.enquiryProgramme){state.level=null;state.courseTitle=null;}state.programme=p.dataset.enquiryProgramme;syncEnquiry(state);return;}
    const level=node.closest('[data-enquiry-class]');
    if(level){state.level=level.dataset.enquiryClass;syncEnquiry(state);return;}
    if(node.closest('[data-enquiry-send][aria-disabled="true"]'))event.preventDefault();
  });
  document.addEventListener('DOMContentLoaded',async()=>{
    try{await mountCurrent();syncCourseView(location.pathname);ready=true;}
    catch(err){
      const root=document.getElementById('root');if(root){const p=document.createElement('p');p.setAttribute('role','alert');p.textContent='Unable to load interactive features. Reload this page to retry.';root.prepend(p);}
    }
  },{once:true});
})();
