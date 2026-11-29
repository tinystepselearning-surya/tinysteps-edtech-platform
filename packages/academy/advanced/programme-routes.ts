import registry from './syllabus-registry-2026.json' with {type:'json'};
export const origin='https://academy.tinystepslearning.com';
export const programmePath='/jee-advanced/';
export type Kind='programme'|'subject'|'chapter'|'concept'|'lab'|'practice';
export type Subject='physics'|'chemistry'|'mathematics';
export type CandidateRoute={id:string;path:string;kind:Kind;title:string;description:string;parentId?:string;subject?:Subject;chapterId?:string;conceptId?:string;review:'pending';publicationReady:false;indexable:false};
const cap=(s:string)=>s.charAt(0).toUpperCase()+s.slice(1);
const slug=(s:string)=>s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,90).replace(/-$/,'');
const draft=(r:Omit<CandidateRoute,'review'|'publicationReady'|'indexable'>):CandidateRoute=>({...r,review:'pending',publicationReady:false,indexable:false});
const root=draft({id:'advanced-home',path:programmePath,kind:'programme',title:'JEE Advanced preparation',description:'Development preview of Tiny Steps Academy JEE Advanced learning, scientific models, free practice and revision. Historical 2026 reference; academic review pending.'});
const subjects=(['physics','chemistry','mathematics'] as const).map(subject=>draft({id:'advanced-'+subject,path:programmePath+subject+'/',kind:'subject',subject,parentId:root.id,title:'JEE Advanced '+cap(subject),description:'Explore the historical JEE Advanced '+subject+' chapter registry and draft learning resources. Faculty review pending.'}));
const chapters=registry.chapters.map(c=>{
 const subject=c.subject as Subject, parent=subjects.find(s=>s.subject===subject)!;
 const chapterSlug=c.id.slice(('ja26-'+subject+'-').length);
 return draft({id:c.id,path:parent.path+chapterSlug+'/',kind:'chapter',subject,chapterId:c.id,parentId:parent.id,title:c.title,description:'Study draft reasoning, worked examples and practice for '+c.title+' in JEE Advanced '+subject+'. Historical 2026 reference; review pending.'});
});
const concepts=registry.chapters.flatMap(c=>{
 const parent=chapters.find(r=>r.id===c.id)!;
 return c.objectives.map(o=>draft({id:o.id,path:parent.path+'concepts/'+slug(o.objective)+'-'+o.id.slice(-2)+'/',kind:'concept',subject:parent.subject,chapterId:c.id,conceptId:o.id,parentId:c.id,title:o.objective,description:'Historical JEE Advanced learning objective: '+o.objective+'. Related draft resources may not fully address this objective; review pending.'}));
});
const tools=[draft({id:'advanced-lab',path:programmePath+'lab/',kind:'lab',parentId:root.id,title:'Advanced scientific and mathematical lab',description:'Explore draft interactive scientific plots and mathematical models with adjustable parameters.'}),draft({id:'advanced-practice',path:programmePath+'practice/',kind:'practice',parentId:root.id,title:'Advanced test and revision centre',description:'Configure free local practice and dual-paper simulations, review mistakes and recall chapter concepts.'})];
export const candidateRoutes:readonly CandidateRoute[]=[root,...subjects,...chapters,...concepts,...tools];
const byId=new Map(candidateRoutes.map(r=>[r.id,r])),byPath=new Map(candidateRoutes.map(r=>[r.path,r]));
export function routeById(id:string){const r=byId.get(id);if(!r)throw Error('Unknown Advanced candidate route');return r;}
export function resolveCandidate(path:string){return byPath.get(path.endsWith('/')?path:path+'/');}
export function children(id:string){return candidateRoutes.filter(r=>r.parentId===id);}
export function breadcrumbs(id:string):CandidateRoute[]{const r=routeById(id);return r.parentId?[...breadcrumbs(r.parentId),r]:[r];}
export function candidateMetadata(id:string){const r=routeById(id);return {title:r.title+' | Tiny Steps Academy — review',description:r.description,proposedCanonical:origin+r.path,robots:'noindex,nofollow',indexable:false,publicationReady:false};}
// Design candidate only. Never emit this as public JSON-LD or a public sitemap.
export function proposedBreadcrumbData(id:string){return {'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:breadcrumbs(id).map((r,i)=>({'@type':'ListItem',position:i+1,name:r.title,item:origin+r.path}))};}
export function publicationReport(){return candidateRoutes.map(r=>({id:r.id,path:r.path,kind:r.kind,review:r.review,indexable:false,publicationReady:false,blockers:['faculty-review','current-cycle-reconciliation','release-approval',...(r.kind==='concept'?['standalone-content-depth']:[])]}));}
