// Candidate release scope, not permission to deploy. Never infer public access from source presence.
export const programmeRegistry=[
 {id:'jee-main',title:'JEE Main',namespace:'/jee-main/',entry:'/jee/',access:'existing-public-candidate'},
 {id:'neet',title:'NEET UG',namespace:'/neet/',entry:'/neet/',access:'review-only'},
 {id:'jee-advanced',title:'JEE Advanced',namespace:'/jee-advanced/',entry:'/jee-advanced/',access:'review-only'},
 {id:'tg-eapcet',title:'TG EAPCET',namespace:'/tg-eapcet/',entry:'/tg-eapcet/',access:'review-only'},
 {id:'ap-eapcet',title:'AP EAPCET',namespace:'/ap-eapcet/',entry:'/ap-eapcet/',access:'review-only'},
 {id:'school-stem',title:'School STEM',namespace:'/classes-6-10/',entry:'/classes-6-10/',access:'review-only'}
] as const;
export const deploymentAuthorized=false;
export const reviewOnlyNamespaces=programmeRegistry.filter(p=>p.access==='review-only').map(p=>p.namespace);
const normalize=(path:string)=>path==='/'?'/':path.replace(/\/$/,'')+'/';
export function isReviewOnlyProgrammePath(path:string){const normalized=normalize(path);return reviewOnlyNamespaces.some(p=>normalized.startsWith(p));}
export function verifyExistingPublicScope(routes:readonly {id:string;path:string}[]){
 const ids=new Set<string>(),paths=new Set<string>();
 for(const r of routes){
  if(!r.path.startsWith('/')||r.path!==normalize(r.path)||r.path.includes('//')||/[?#%\\]/.test(r.path)||r.path.split('/').some(p=>p==='.'||p==='..'))throw Error('Invalid canonical public route: '+r.path);
  if(ids.has(r.id)||paths.has(r.path))throw Error('Duplicate route: '+r.id+' '+r.path);
  if(isReviewOnlyProgrammePath(r.path)||r.path.startsWith('/review/'))throw Error('Review-only route in public scope: '+r.path);
  ids.add(r.id);paths.add(r.path);
 }
 for(const p of programmeRegistry)if(p.access==='existing-public-candidate'&&!paths.has(p.entry))throw Error('Missing existing programme entry '+p.entry);
 return {routeCount:routes.length,reviewOnlyProgrammes:programmeRegistry.filter(p=>p.access==='review-only').length,deployAuthorized:deploymentAuthorized};
}
