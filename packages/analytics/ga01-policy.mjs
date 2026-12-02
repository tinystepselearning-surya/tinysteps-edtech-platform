// GA01D/E: page-local, adult-opt-in commercial discovery only; never form or learning telemetry.
export const platforms=Object.freeze({
 academy:Object.freeze({origin:'https://academy.tinystepslearning.com',property:'566063784',stream:'16434657087',measurement:'G-9PG73LDPK7',container:'GTM-PRB259LF',site:'tiny-steps-academy-7a886'}),
 admissions:Object.freeze({origin:'https://admissions.tinystepslearning.com',property:'566145618',stream:'16434615485',measurement:'G-1R562HNRC8',container:'GTM-MVP46SKZ',site:'tiny-steps-admissions'})
});
// Exact source-backed marketing routes. School STEM and BITSAT guidance, interactive
// workspaces and forms are excluded from tag loading even if linked on these pages.
export const academyProgrammes=Object.freeze(['jee-main','jee-advanced','neet-ug','tg-eapcet','ap-eapcet']);
export const admissionsProgrammes=Object.freeze(['mpc','bipc','jee','neet','eapcet','mec','cec']);
export const campusKeys=Object.freeze(['kukatpally','nizampet','mehdipatnam','gudimalkapur','miyapur-ac','miyapur-girls']);
// Separate host-only, property-specific analytics cookie namespaces.
// Never reuse or delete the main English site's default _ga cookies.
export function analyticsCookieSettings(platform){
 if(!Object.hasOwn(platforms,platform))throw Error('Unknown analytics platform');
 return Object.freeze({cookie_domain:'none',cookie_prefix:'ts_'+platform});
}
export function analyticsCookieNames(platform){
 const {cookie_prefix}=analyticsCookieSettings(platform);
 return Object.freeze([cookie_prefix+'_ga',cookie_prefix+'_ga_'+platforms[platform].measurement.slice(2)]);
}
const aHub='/online-coaching/',sHub='/sri-raama/';
// Outbound destination classification only; these learning entries remain ineligible for tag loading.
const canonicalAcademyDestinations=new Set(['/','/jee/','/jee-advanced/','/neet/','/tg-eapcet/','/ap-eapcet/','/classes-6-10/']);
const academyRows=academyProgrammes.map(k=>[aHub+k+'/', ['programme',k]]);
const admissionsRows=admissionsProgrammes.map(k=>[sHub+'programmes/'+k+'/', ['programme',k]]);
const campusRows=campusKeys.map(k=>[sHub+'campuses/'+k+'/', ['campus',k]]);
const marketing={
 academy:new Map([[aHub,['discovery','online-coaching']],...academyRows]),
 admissions:new Map([['/',['discovery','admissions-home']],[sHub,['discovery','sri-raama']],[sHub+'programmes/',['directory','programmes']],[sHub+'campuses/',['directory','campuses']],[sHub+'achievements/',['evidence','achievements']],...admissionsRows,...campusRows])
};
export function eligiblePage(platform,href){
 if(!Object.hasOwn(platforms,platform)||typeof href!=='string')return null;
 const p=platforms[platform];try{const u=new URL(href);if(u.origin!==p.origin||u.username||u.password||u.search||u.hash||href.includes('?')||href.includes('#'))return null;
 return marketing[platform].has(u.pathname)?p.origin+u.pathname:null;}catch{return null;}
}
export function pageContext(platform,href){
 const page=eligiblePage(platform,href);if(!page)return null;
 const [kind,key]=marketing[platform].get(new URL(page).pathname);
 return {ts_page_location:page,ts_page_kind:kind,ts_content_key:key,ts_funnel:platform==='academy'?'online':'offline'};
}
export const denied=Object.freeze({analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
export const granted=Object.freeze({...denied,analytics_storage:'granted'});
export function searchSource(referrer){
 try{const u=new URL(referrer);if(u.protocol!=='https:'||u.username||u.password||u.port)return '';
 const h=u.hostname;return ['www.google.com','www.google.co.in','www.bing.com','search.yahoo.com','duckduckgo.com'].includes(h)?u.origin+'/':'';}catch{return '';}
}
const action=(event,target)=>({event,ts_target_key:target});
// Return only constant event names and allowlisted keys. Never copy an href, link text,
// phone number, prefilled message, email address, query parameter or form field into events.
export function classifyLink(platform,page,href){
 if(!eligiblePage(platform,page)||typeof href!=='string'||href.length>4096)return null;
 let u;try{u=new URL(href,page);}catch{return null;}
 if(u.username||u.password)return null;
 if(u.protocol==='tel:'&&platform==='admissions'&&!u.search&&!u.hash&&/^\+?\d{10,15}$/.test(u.pathname))return action('ts_contact_click','phone');
 if(u.protocol==='mailto:'&&platform==='admissions'&&u.pathname==='admissions@sriraama.in')return action('ts_contact_click','email');
 if(u.origin==='https://wa.me'&&u.pathname==='/919618398383'&&platform==='academy')return action('ts_contact_click','whatsapp');
 if(u.protocol!=='https:'||u.search||href.includes('?'))return null;
 if(u.origin===platforms[platform].origin){
  const path=u.pathname;
  if(platform==='admissions'&&((path===sHub+'apply/'&&(!u.hash||u.hash==='#admissions-enquiry'))||(path===new URL(page).pathname&&u.hash==='#admissions-enquiry')))return action('ts_enquiry_cta_click','offline-enquiry');
  if(u.hash&&!(platform==='admissions'&&u.hash==='#admissions-enquiry'))return null;
  if(path===new URL(page).pathname)return null;
  const entry=marketing[platform].get(path);
  if(!entry)return null;
  const [kind,key]=entry;
  if(kind==='programme')return action('ts_programme_select',key);
  if(kind==='campus')return action('ts_campus_select',key);
  if(kind==='evidence')return action('ts_achievements_select','achievements');
  if(kind==='directory'||kind==='discovery')return action('ts_discovery_select',key);
 }
 if(u.hash)return null;
 if(platform==='academy'&&u.origin===platforms.admissions.origin&&marketing.admissions.has(u.pathname))return action('ts_pathway_select','offline-admissions');
 if(platform==='admissions'&&u.origin===platforms.academy.origin&&(marketing.academy.has(u.pathname)||canonicalAcademyDestinations.has(u.pathname)))return action('ts_pathway_select','online-coaching');
 return null;
}
export function createAnalytics({platform,href,referrer='',push,load}){
 const p=Object.hasOwn(platforms,platform)?platforms[platform]:null,context=pageContext(platform,href);
 if(!context)return Object.freeze({eligible:false,accept:()=>false,decline:()=>false,engage:()=>false});
 let state='pending';const seen=new Set();
 return Object.freeze({eligible:true,
 accept(adult){
  if(adult!==true||state!=='pending')return false;
  state='accepted';push(['consent','default',{...denied}]);push(['consent','update',{...granted}]);
  const fields={...context,ts_page_referrer:searchSource(referrer)};
  push({event:'ts_analytics_ready',...fields});
  load('https://www.googletagmanager.com/gtm.js?id='+p.container);
  push({event:'ts_page_view',...fields});
  return true;
 },
 engage(href,currentPage){
  if(state!=='accepted'||eligiblePage(platform,currentPage)!==context.ts_page_location)return false;
  const row=classifyLink(platform,context.ts_page_location,href);if(!row)return false;
  const key=row.event+':'+row.ts_target_key;if(seen.has(key))return false;
  seen.add(key);push({...row,...context});return true;
 },
 decline(){if(state==='declined')return false;const active=state==='accepted';state='declined';if(active)push(['consent','update',{...denied}]);return active;}
 });
}
