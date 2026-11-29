import {reviewRoutes,routeFor,type ReviewView} from './review-routes.ts';
import {isStaticReviewRoute} from './static-review.ts';
import {academyOrigin} from './metadata.ts';
import {academicStructuredData} from './structured-data.ts';
import {chapterPages,subjectPages} from './knowledge-pages.ts';
import {conceptPages,solvedPages} from './academic-pages.ts';
// Explicit initial release scope: existing learning resources, not unlaunched programmes or admin tools.
const student=new Set(['home','jee','about','blog','resources','learn','practice','exam-guide','question-bank','daily-practice','test-centre','performance','revision','concepts']);
export const publicRoutes=reviewRoutes.filter(r=>student.has(r.id)||/^(subject|chapter|concept|solved)-/.test(r.id));
export function isPublicRoute(id:ReviewView){return publicRoutes.some(r=>r.id===id);}
export function resolvePublicRoute(path:string){const normalized=path==='/'?'/':path.replace(/\/$/,'')+'/';return publicRoutes.find(r=>r.path===normalized);}
export function publicMetadata(id:ReviewView){
 if(!isPublicRoute(id))throw Error('Route is not released: '+id);
 const r=routeFor(id),indexable=isStaticReviewRoute(id);
 const subject=subjectPages.find(p=>p.id===id),chapter=chapterPages.find(p=>p.id===id),concept=conceptPages.find(p=>p.id===id),solved=solvedPages.find(p=>p.id===id);
 const description=id==='home'?'Explore school STEM foundations and engineering or medical entrance preparation at Tiny Steps Academy. Find your learning pathway, concepts and practice resources.':id==='jee'?'Plan your JEE Main self-study: choose chapters, practise original problems, review mistakes, take timed tests and revise formulas alongside regular preparation.':id==='resources'?'Explore JEE Main Mathematics, Physics and Chemistry chapter notes, worked examples, formulas and original questions by historical syllabus unit.':id==='revision'?'Search JEE Main formulas by subject or chapter, check when each formula applies and practise active recall with original revision cards.':id==='exam-guide'?'Find official NTA JEE Main examination resources and understand the historical syllabus scope of Tiny Steps Academy study materials.':subject?'Study JEE Main '+subject.subject+' chapter notes, worked examples, formulas and original practice questions arranged by historical syllabus unit.':chapter?chapter.summary+' Review formulas, worked examples and original JEE Main '+chapter.subject+' practice.':concept?concept.concept.objective+' Study explanations, examples and original JEE Main practice.':solved?'Solve '+solved.question.title.toLowerCase()+' with an original worked explanation in '+solved.chapter.title.toLowerCase()+'.':r.description.replace(/\bdraft\s+/gi,'').replace(/\bplanned\s+/gi,'').replace('simulated feedback','practice feedback').replace('simulations','practice tests');
 const title=id==='home'?'Tiny Steps Academy | STEM & Entrance Exam Learning':id==='jee'?'JEE Main Study and Practice | Tiny Steps Academy':r.title+' | Tiny Steps Academy';
 return {title,description,canonical:academyOrigin+r.path,robots:indexable?'index,follow':'noindex,follow',indexable};
}
// Public entity graph describes visible educational material, not a certification or rich-result promise.
export function publicStructuredData(id:ReviewView){
 const m=publicMetadata(id);if(!m.indexable)return null;
 const data=academicStructuredData(id),siteId=academyOrigin+'/#website',publisherId=academyOrigin+'/#publisher';
 const base=data?.['@graph']||[];
 const page={...(base[0]||{}),'@type':'WebPage','@id':m.canonical+'#webpage',url:m.canonical,name:routeFor(id).title,description:m.description,inLanguage:'en',isPartOf:{'@id':siteId},publisher:{'@id':publisherId}};
 const graph:object[]=[page,...base.slice(1)];
 if(id==='home')graph.push({'@type':'WebSite','@id':siteId,url:academyOrigin+'/',name:'Tiny Steps Academy',inLanguage:'en',publisher:{'@id':publisherId}},{'@type':'Organization','@id':publisherId,name:'Tiny Steps Academy',url:academyOrigin+'/'});
 return JSON.stringify({'@context':'https://schema.org','@graph':graph}).replaceAll('<','\\u003c');
}
export function publicSitemap(){return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+publicRoutes.filter(r=>publicMetadata(r.id).indexable).map(r=>'  <url><loc>'+publicMetadata(r.id).canonical+'</loc></url>').join('\n')+'\n</urlset>\n';}
export const publicRobots=['User-agent: *','Allow: /','Disallow: /review/','','User-agent: OAI-SearchBot','Allow: /','Disallow: /review/','','Sitemap: '+academyOrigin+'/sitemap.xml',''].join('\n');
