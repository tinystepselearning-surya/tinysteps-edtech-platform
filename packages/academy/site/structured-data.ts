import {chapterPages,subjectPages} from './knowledge-pages.ts';
import {conceptPages,solvedPages} from './academic-pages.ts';
import {routeFor,type ReviewView} from './review-routes.ts';
import {reviewMetadata} from './metadata.ts';
// Only describe the actual page and visible breadcrumb trail; no FAQ, rating,
// course, author, dates, or certification claims inferred from draft resources.
export function academicStructuredData(id:ReviewView){
 const concept=conceptPages.find(p=>p.id===id),solved=solvedPages.find(p=>p.id===id),page=concept||solved;
 const chapter=page?.chapter||chapterPages.find(p=>p.id===id);
 if(!chapter)return null;
 const subject=subjectPages.find(p=>p.subject===chapter.subject)!;
 const name=concept?.concept.title||solved?.question.title||chapter.title;
 const trail=[{id:'resources' as const,name:'Study materials'},{id:subject.id,name:subject.title},{id:chapter.id,name:chapter.title}];
 const crumbs:{id:ReviewView;name:string}[]=trail;
 if(page)crumbs.push({id,name});
 const m=reviewMetadata(id);
 return {'@context':'https://schema.org','@graph':[
  {'@type':'WebPage','@id':m.canonical+'#webpage',url:m.canonical,name,description:routeFor(id).description,inLanguage:'en',breadcrumb:{'@id':m.canonical+'#breadcrumb'}},
  {'@type':'BreadcrumbList','@id':m.canonical+'#breadcrumb',itemListElement:crumbs.map((c,i)=>({'@type':'ListItem',position:i+1,name:c.name,item:reviewMetadata(c.id).canonical}))}
 ]};
}
export function structuredDataText(id:ReviewView){const data=academicStructuredData(id);return data?JSON.stringify(data).replaceAll('<','\\u003c'):null;}
