// A03 offline SEO planning only. No indexable output or schema assertions about real institutions.
import type {Page} from './catalogue';
export const ORIGIN='https://admissions.tinystepslearning.com';
export const ROBOTS='noindex,nofollow';
export type Crumb={name:string;path:string};
export function proposedUrl(path:string){
 if(!/^\/(?:[a-z0-9]+(?:-[a-z0-9]+)*\/)*$/.test(path))throw Error('Invalid canonical path');
 return ORIGIN+path;
}
export function breadcrumbs(page:Page,inventory:readonly Page[]):Crumb[]{
 const segments=page.path.split('/').filter(Boolean);
 const paths=['/',...segments.map((_,i)=>'/'+segments.slice(0,i+1).join('/')+'/')];
 return paths.map(path=>{
  const p=inventory.find(x=>x.path===path);if(!p)throw Error('Missing parent route: '+path);
  return {name:p.kind==='home'?'Admissions':p.kind==='institution'?p.partner!.name:p.kind==='directory'?'Campuses':p.kind==='programmes'?'Programmes':p.kind==='guidance'?'Admission guidance':p.campus?.name??p.programme?.name??p.title,path};
 });
}
export function seoPlan(page:Page,inventory:readonly Page[]){
 if(inventory.filter(p=>p.path===page.path).length!==1||!inventory.includes(page))throw Error('Unregistered page');
 const canonicalCandidate=proposedUrl(page.path);
 const trail=breadcrumbs(page,inventory);
 const local=page.campus;
 const partner=page.partner;
 const searchIntent=local?'Campus admissions and study-format discovery in '+local.area:page.kind==='programme'?'Programme eligibility and preparation guidance for '+page.programme?.name:page.kind==='home'?'Institutional admissions discovery':page.kind==='directory'?'Compare campus locations and study formats':page.kind==='guidance'?'Application and counselling guidance':page.kind==='programmes'?'Compare academic pathways':'Institutional admissions and campus discovery';
 const contentRequirements=local?['Verified campus name and full postal address','Campus-specific streams and academic cycle','Accurate map location, access and visit instructions','Confirmed '+local.mode+' arrangements','Authorized contacts and admissions process','Distinct campus-specific questions and sourced answers']:page.kind==='programme'?['Confirmed programme owner and delivery mode','Current eligibility, duration and curriculum','Verified application process and fee disclosure']:page.kind==='guidance'?['Authorized application procedure and contact channels','Current eligibility and dates','Privacy and consent notice']:['Verified institutional identity and affiliation','Useful navigation and accurate descriptions','Approved programme and campus claims'];
 const schemaTemplates=[{type:'WebPage',requiredFields:['name','description','url','inLanguage']},...(trail.length>1?[{type:'BreadcrumbList',requiredFields:['itemListElement']}]:[]),...(page.kind==='institution'?[{type:'EducationalOrganization',requiredFields:['name','url','legal identity and relationship evidence']}]:[]),...(local?[{type:'EducationalOrganization',requiredFields:['name','address','telephone','url','parentOrganization','verified distinct identity']}]:[])];
 return {path:page.path,canonicalCandidate,title:page.title,description:page.description,robots:ROBOTS,searchIntent,contentRequirements,breadcrumbs:trail,schemaTemplates,partnerId:partner?.id??null,campusId:local?.id??null,indexEligible:false as const,schemaEnabled:false as const,blockers:['Independent institutional and content approval required','Authenticated, version-bound publication workflow not implemented',...(local?['Verified campus facts and distinct-location decision required where applicable']:[])]};
}
export function buildSeoManifest(inventory:readonly Page[]){
 const seen=new Set<string>(),titles=new Set<string>(),descriptions=new Set<string>();
 const routes=inventory.map(p=>{
  const plan=seoPlan(p,inventory);
  if(seen.has(plan.canonicalCandidate)||titles.has(plan.title)||descriptions.has(plan.description))throw Error('Duplicate route or metadata: '+p.path);
  seen.add(plan.canonicalCandidate);titles.add(plan.title);descriptions.add(plan.description);
  return plan;
 });
 return {mode:'INTERNAL_PLAN_ONLY',origin:ORIGIN,routes,indexableCount:0,publicationEnabled:false as const,sitemapCandidates:[] as string[]};
}
