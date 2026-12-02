// DAL08 — consent-gated editorial measurement, isolated from production.
// Inputs must be supplied by an authorised release/consent integration. No network, cookies or storage here.
export const origin='https://admissions.tinystepslearning.com';
export const articlePattern=/^\/sri-raama\/insights\/(?:te\/)?(intermediate|jee|neet|eapcet|career-guidance|parent-guidance)\/([a-z0-9]+(?:-[a-z0-9]+)*)\/$/;
export const depthThresholds=Object.freeze([25,50,75,90]);
export const timeThresholds=Object.freeze([30,60,120]);
const allowedKinds=['view','depth','active-time','reference','guidance'];
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const sourceKey=x=>typeof x==='string'&&/^[a-z][a-z0-9_-]{0,39}$/.test(x);
export function validateCatalogue(catalogue){
 if(!Array.isArray(catalogue))throw Error('Invalid approved catalogue');
 const seen=new Set();
 for(const r of catalogue){
  if(!exact(r,['path','sourceIds'])||!articlePattern.test(r.path)||seen.has(r.path)||!Array.isArray(r.sourceIds)||new Set(r.sourceIds).size!==r.sourceIds.length||!r.sourceIds.every(sourceKey))throw Error('Invalid approved article');
  seen.add(r.path);
 }
 return new Map(catalogue.map(r=>[r.path,{path:r.path,sourceIds:new Set(r.sourceIds)}]));
}
// Explicit, allowlisted payload. No raw URLs, query strings, free text, identifiers or user attributes.
export function editorialEvent(catalogue,path,kind,value){
 const article=validateCatalogue(catalogue).get(path),match=articlePattern.exec(path);
 if(!article||!match||!allowedKinds.includes(kind))throw Error('Unapproved editorial event');
 const params={article_slug:match[2],academic_topic:match[1],content_language:path.startsWith('/sri-raama/insights/te/')?'te-IN':'en-IN',page_location:origin+path};
 if(kind==='view'){if(value!==undefined)throw Error('Unexpected view parameter');return {name:'dal_article_view',params};}
 if(kind==='depth'){if(!depthThresholds.includes(value))throw Error('Invalid depth');return {name:'dal_read_depth',params:{...params,depth_percent:value}};}
 if(kind==='active-time'){if(!timeThresholds.includes(value))throw Error('Invalid active time');return {name:'dal_active_read',params:{...params,active_seconds:value}};}
 if(kind==='reference'){if(!article.sourceIds.has(value))throw Error('Unapproved source reference');return {name:'dal_reference_open',params:{...params,source_key:value}};}
 if(value!=='admission-guidance')throw Error('Invalid guidance destination');
 return {name:'dal_guidance_click',params:{...params,destination_kind:value}};
}
export function createEditorialTracker({catalogue,path,releaseAuthorized=false,environment='preview',sink}){
 const approvedCatalogue=structuredClone(catalogue);
 const approved=validateCatalogue(approvedCatalogue).has(path);
 const enabled=releaseAuthorized===true&&environment==='production'&&approved&&typeof sink==='function';
 let consent=false,seenView=false,last=null,active=0,stopped=false;
 const seenDepth=new Set(),seenTime=new Set(),seenReferences=new Set();let seenGuidance=false;
 const eligible=()=>enabled&&consent&&!stopped;
 function emit(kind,value){
  if(!eligible())return false;
  const event=editorialEvent(approvedCatalogue,path,kind,value);
  // An unavailable sink must not break article navigation. No retry queue.
  try{sink(event.name,event.params);return true;}catch{return false;}
 }
 function view(){if(!seenView&&eligible())seenView=emit('view');return seenView&&eligible();}
 return {
  setConsent(granted){if(stopped)return;const next=granted===true;if(next!==consent){consent=next;last=null;if(!next)active=0;}if(consent)view();},
  sample({now,visible,focused,depth}={}){
   if(!eligible()||!Number.isFinite(now)||now<0||visible!==true||focused!==true){last=null;return;}
   if(!view()){last=null;return;}
   if(last!==null&&now>=last){const delta=now-last;if(delta<=2000)active+=delta;}last=now;
   for(const t of timeThresholds)if(active>=t*1000&&!seenTime.has(t)&&emit('active-time',t))seenTime.add(t);
   if(Number.isFinite(depth)&&depth>=0&&depth<=100)for(const t of depthThresholds)if(depth>=t&&!seenDepth.has(t)&&emit('depth',t))seenDepth.add(t);
  },
  reference(id){if(!eligible()||!view()||seenReferences.has(id))return false;if(!approved||!validateCatalogue(approvedCatalogue).get(path).sourceIds.has(id))return false;const ok=emit('reference',id);if(ok)seenReferences.add(id);return ok;},
  guidance(){if(!eligible()||!view()||seenGuidance)return false;seenGuidance=emit('guidance','admission-guidance');return seenGuidance;},
  stop(){stopped=true;consent=false;last=null;}
 };
}
// Optional browser adapter; no installation, gtag lookup, consent guessing or production activation.
// The host supplies a synchronous current consent getter and an approved event sink.
export function attachEditorialMeasurement({window:win,document:doc,catalogue,path,releaseAuthorized,environment,readConsent,sink}){
 if(releaseAuthorized!==true||environment!=='production'||typeof readConsent!=='function'||!validateCatalogue(catalogue).has(path))return ()=>{};
 if(win.location.origin!==origin||win.location.pathname!==path)return ()=>{};
 const root=doc.querySelector('[data-dal-article]');
 if(!root||root.getAttribute('data-dal-article')!==path)return ()=>{};
 const tracker=createEditorialTracker({catalogue,path,releaseAuthorized,environment,sink});
 function sync(){let granted=false;try{granted=readConsent()===true;}catch{}tracker.setConsent(granted);return granted;}
 function sample(){if(!sync())return;const rect=root.getBoundingClientRect();const depth=rect.height>0?Math.max(0,Math.min(100,100*(win.innerHeight-rect.top)/rect.height)):0;tracker.sample({now:win.performance.now(),visible:doc.visibilityState==='visible',focused:doc.hasFocus(),depth});}
 function clicked(event){
  if(event.isTrusted!==true||(event.type==='auxclick'&&event.button!==1)||!sync())return;
  const a=event.target?.closest?.('a');if(!a||!root.contains(a))return;
  if(a.hasAttribute('data-dal-source'))tracker.reference(a.getAttribute('data-dal-source'));
  if(a.getAttribute('data-dal-action')==='admission-guidance'&&a.getAttribute('href')==='/sri-raama/apply/')tracker.guidance();
 }
 const listeners=[[doc,'visibilitychange',sample],[win,'focus',sample],[win,'blur',sample],[doc,'click',clicked],[doc,'auxclick',clicked]];
 for(const [target,event,fn] of listeners)target.addEventListener(event,fn);
 const interval=win.setInterval(sample,1000);sample();
 return ()=>{win.clearInterval(interval);for(const [target,event,fn] of listeners)target.removeEventListener(event,fn);tracker.stop();};
}
