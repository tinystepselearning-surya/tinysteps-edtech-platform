// GA01: independent destinations; no student, owner-portal or form tracking.
export const platforms=Object.freeze({
 academy:Object.freeze({origin:'https://academy.tinystepslearning.com',property:'566063784',stream:'16434657087',measurement:'G-9PG73LDPK7',container:'GTM-PRB259LF',site:'tiny-steps-academy-7a886'}),
 admissions:Object.freeze({origin:'https://admissions.tinystepslearning.com',property:'566145618',stream:'16434615485',measurement:'G-1R562HNRC8',container:'GTM-MVP46SKZ',site:'tiny-steps-admissions'})
});
const marketing=Object.freeze({
 academy:['/online-coaching/'],
 admissions:['/','/sri-raama/','/sri-raama/programmes/','/sri-raama/campuses/']
});
export function eligiblePage(platform,href){
 const p=platforms[platform];if(!p||typeof href!=='string')return null;
 try{const u=new URL(href);if(u.origin!==p.origin||u.username||u.password||u.search||u.hash)return null;
 return marketing[platform].includes(u.pathname)?p.origin+u.pathname:null;}catch{return null;}
}
export const denied=Object.freeze({analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
export const granted=Object.freeze({...denied,analytics_storage:'granted'});
export function searchSource(referrer){
 try{const u=new URL(referrer);if(u.protocol!=='https:')return '';
 const h=u.hostname;return ['www.google.com','www.google.co.in','www.bing.com','search.yahoo.com','duckduckgo.com'].includes(h)?u.origin+'/':'';}catch{return '';}
}
export function createAnalytics({platform,href,referrer='',push,load}){
 const p=platforms[platform],page=eligiblePage(platform,href);
 if(!page)return Object.freeze({eligible:false,accept:()=>false,decline:()=>false});
 let state='pending';
 return Object.freeze({eligible:true,
 accept(adult){
  if(adult!==true||state!=='pending')return false;
  state='accepted';push(['consent','default',{...denied}]);push(['consent','update',{...granted}]);
  push({event:'ts_analytics_ready',ts_page_location:page,ts_page_referrer:searchSource(referrer)});
  load('https://www.googletagmanager.com/gtm.js?id='+p.container);
  push({event:'ts_page_view',ts_page_location:page,ts_page_referrer:searchSource(referrer)});
  return true;
 },
 decline(){if(state==='declined')return false;const active=state==='accepted';state='declined';if(active)push(['consent','update',{...denied}]);return active;}
 });
}
