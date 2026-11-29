import registry from './registry.json' with {type:'json'};
import clauses from './official-clause-index.json' with {type:'json'};
import editorial from './search-editorial.json' with {type:'json'};
import {chapterTeachingBlocks} from './search-depth.ts';
import {academyOrigin} from '../site/metadata.ts';
const prefix='/tg-eapcet/';
export const sourceRecord={officialPortal:'https://eapcet.tgche.ac.in/',checkedOn:'2026-11-29',observedCycle:2026,currentCycleVerified:false,referenceCycle:2026,targetCycle:2027,sourceStatus:'Official portal displayed 2026; historical syllabus mirrors require exact clause and page reconciliation.'} as const;
const hubs=[
 ['overview','', 'programme'],['pattern','exam-pattern/','exam-guide'],['syllabus','syllabus/','exam-guide'],['study-plan','study-plan/','exam-guide'],['free-tests','free-test-centre/','exam-guide'],['engineering','engineering/','stream'],['agriculture-pharmacy','agriculture-pharmacy/','stream'],
 ...['mathematics','physics','chemistry','botany','zoology'].map(s=>[s,s+'/','subject'])
] as const;
type Kind='programme'|'exam-guide'|'stream'|'subject'|'chapter'|'topic';
export type SearchRoute={id:string;path:string;kind:Kind;heading:string;parentId:string|null;subject?:string;chapterId?:string;status:'editorial-draft'|'awaiting-editorial-content';indexable:false;publicationReady:false};
const slug=(s:string)=>s.normalize('NFKD').toLowerCase().replace(/&/g,' and ').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const contentMap=new Map(editorial.map(p=>[p.id,p]));
function make(id:string,path:string,kind:Kind,heading:string,parentId:string|null,subject?:string,chapterId?:string):SearchRoute{return {id,path,kind,heading,parentId,subject,chapterId,status:contentMap.has(id)?'editorial-draft':'awaiting-editorial-content',indexable:false,publicationReady:false};}
export function searchRoutes(){
 const routes:SearchRoute[]=hubs.map(([id,path,kind])=>{const content=contentMap.get(id);if(!content)throw Error('Missing hub editorial '+id);return make(id,prefix+path,kind as Kind,content.heading,id==='overview'?null:'overview',kind==='subject'?id:undefined);});
 for(const ch of registry.chapters){
  // Stable human-readable slug plus registry identity only when needed for topics.
  const path=prefix+ch.subject+'/'+slug(ch.title)+'/';
  routes.push(make(ch.id,path,'chapter',contentMap.get(ch.id)?.heading??ch.title,ch.subject,ch.subject,ch.id));
  const group=clauses.chapters.find(c=>c.chapterId===ch.id);if(!group)throw Error('Missing chapter topic index '+ch.id);
  for(const t of group.clauses)routes.push(make(t.id,path+'topics/'+slug(t.title)+'-'+t.id.slice(5)+'/', 'topic',t.title,ch.id,ch.subject,ch.id));
 }
 const ids=new Set<string>(),paths=new Set<string>();
 for(const r of routes){if(ids.has(r.id)||paths.has(r.path)||!/^\/tg-eapcet\/(?:[a-z0-9-]+\/)*$/.test(r.path))throw Error('Invalid duplicate route '+r.id);ids.add(r.id);paths.add(r.path);}
 if(routes.some(r=>r.parentId!==null&&!ids.has(r.parentId))||editorial.some(e=>!ids.has(e.id))||contentMap.size!==editorial.length)throw Error('Invalid search hierarchy');
 return routes;
}
export function searchMetadata(id:string){
 const r=searchRoutes().find(r=>r.id===id),e=contentMap.get(id);
 if(!r||!e)throw Error('No authored search page: '+id);
 if(e.editorialStatus!=='draft'||e.publicationReady!==false||!e.title.trim()||!e.description.trim()||!e.answer.trim()||e.sections.length<3||e.sections.some(s=>!s.heading.trim()||!s.text.trim())||!e.faqs.length||e.faqs.some(f=>!f.question.trim()||!f.answer.trim()))throw Error('Incomplete editorial page '+id);
 return {title:e.title,description:e.description,canonical:academyOrigin+r.path,robots:'noindex,nofollow',indexable:false as const,publicationReady:false as const};
}
// Historical references are review targets, not verified exact clause or page coverage.
export function chapterSearchReference(id:string){
 const chapter=registry.chapters.find(c=>c.id===id);
 const group=clauses.chapters.find(c=>c.chapterId===id);
 if(!chapter||!group)throw Error('Missing chapter reference '+id);
 const references=group.anchors.map(a=>({stream:a.stream,pages:a.pages,url:clauses.sourceURLs[a.stream as keyof typeof clauses.sourceURLs]}));
 if(!references.length||references.some(r=>!r.url||!r.pages.length))throw Error('Missing historical source target '+id);
 return {referenceCycle:clauses.referenceCycle,exactMappingVerified:false as const,academicReview:'pending' as const,author:'Tiny Steps Academy editorial draft',references,studyTopics:group.clauses.map(c=>c.title)};
}
export function authoredSearchPages(){
 const routes=searchRoutes(),available=routes.filter(r=>r.status==='editorial-draft'),byId=new Map(available.map(r=>[r.id,r]));
 return available.map(r=>{
  const e=contentMap.get(r.id)!,m=searchMetadata(r.id);
  const trail:SearchRoute[]=[r];let parent=r.parentId;while(parent){const p=byId.get(parent);if(!p)throw Error('Missing authored parent '+parent);trail.unshift(p);parent=p.parentId;}
  const related=available.filter(p=>p.id!==r.id&&(r.id==='overview'||p.parentId===r.id||p.id===r.parentId||(r.kind==='stream'&&p.kind==='subject'&&(r.id==='engineering'?['mathematics','physics','chemistry'].includes(p.id):['physics','chemistry','botany','zoology'].includes(p.id)))||(p.kind==='exam-guide'&&r.id!=='overview')));
  const breadcrumb={'@type':'BreadcrumbList',itemListElement:trail.map((p,i)=>({'@type':'ListItem',position:i+1,name:p.heading,item:academyOrigin+p.path}))};
  const schema={'@context':'https://schema.org','@graph':[{'@type':'WebPage','@id':m.canonical+'#webpage',url:m.canonical,name:e.heading,description:e.description,inLanguage:'en-IN',publisher:{'@type':'Organization',name:'Tiny Steps Academy',url:academyOrigin},about:{'@type':'Thing',name:'TG EAPCET'},breadcrumb:{'@id':m.canonical+'#breadcrumb'}},{...breadcrumb,'@id':m.canonical+'#breadcrumb'}]};
  return {route:r,metadata:m,editorial:structuredClone(e),trail,related,schema,source:sourceRecord,chapterReference:r.kind==='chapter'?chapterSearchReference(r.id):null,teachingBlocks:r.kind==='chapter'?chapterTeachingBlocks(r.id):[]};
 });
}
// Evidence is planning input only, never publication authority. There is intentionally no deploy or index switch.
export type SearchEvidence={id:string;editorialRevision:string;technicalReviewRef:string;ownerApprovalRef:string;sourceReviewRef:string;academicReviewRef:string};
export const recordedSearchEvidence:readonly SearchEvidence[]=[];
export function searchReleasePlan(evidence:readonly SearchEvidence[]=recordedSearchEvidence){
 const routes=searchRoutes(),seen=new Set<string>();
 for(const e of evidence){if(!routes.some(r=>r.id===e.id&&r.status==='editorial-draft')||seen.has(e.id))throw Error('Invalid evidence route '+e.id);for(const k of ['editorialRevision','technicalReviewRef','ownerApprovalRef','sourceReviewRef','academicReviewRef'] as const)if(typeof e[k]!=='string'||!e[k].trim())throw Error('Missing evidence '+k);seen.add(e.id);}
 const rows=routes.map(r=>({...r,evidenceSubmitted:seen.has(r.id),holdReasons:[...(r.status==='awaiting-editorial-content'?['substantive original page content required']:[]),...(!seen.has(r.id)?['route-specific review evidence required']:[]),'official current-cycle and exact syllabus reconciliation pending','technical release acceptance and explicit production promotion pending']}));
 return {mode:'OFFLINE_SEARCH_PLAN_ONLY',origin:academyOrigin,rows,authored:rows.filter(r=>r.status==='editorial-draft').length,planned:rows.length,publiclyIndexable:0,sitemapUrls:[] as string[],deployAuthorized:false,currentCycleVerified:false,publicationReady:false};
}
export const previewRobots='User-agent: *\nDisallow: /\n';

// Integration inventory is not a public route registration or permission to index.
export function searchIntegrationInventory(){
 const plan=searchReleasePlan(),pages=authoredSearchPages();
 return {mode:'PREPARATION_ONLY' as const,canonicalOrigin:academyOrigin,programmePath:prefix,authoredRoutes:pages.map(p=>({id:p.route.id,canonical:p.metadata.canonical,kind:p.route.kind,subject:p.route.subject??null,indexable:false as const,reviewStatus:'pending' as const})),unwrittenTopicRoutes:plan.rows.filter(r=>r.kind==='topic'&&r.status==='awaiting-editorial-content').length,publicSitemapUrls:plan.sitemapUrls,productionPromotionAuthorized:false as const};
}
