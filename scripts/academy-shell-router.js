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
      clearCurrent();
      const template=document.createElement('template');template.innerHTML=payload.body;
      while(header.nextSibling)header.nextSibling.remove();
      document.body.className=payload.bodyClass;
      document.body.dataset.academyProgramme=payload.group;
      document.body.append(template.content);
      if(!historyChange)history.pushState({academyEntry:true},'',path);
      currentPath=path;currentGroup=payload.group;
      activateStyles(currentGroup);updateMetadata(payload);updateHeader(path);
      await mountCurrent();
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
    currentPath=location.pathname;currentGroup=groupFor(currentPath);updateHeader(currentPath);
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
  document.addEventListener('DOMContentLoaded',async()=>{
    try{await mountCurrent();ready=true;}
    catch(err){
      const root=document.getElementById('root');if(root){const p=document.createElement('p');p.setAttribute('role','alert');p.textContent='Unable to load interactive features. Reload this page to retry.';root.prepend(p);}
    }
  },{once:true});
})();
