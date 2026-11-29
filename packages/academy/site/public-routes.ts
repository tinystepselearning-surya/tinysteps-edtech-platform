import {reviewRoutes,routeFor,type ReviewView} from './review-routes.ts';
import {isStaticReviewRoute} from './static-review.ts';
import {academyOrigin} from './metadata.ts';
import {academicStructuredData} from './structured-data.ts';
// Explicit initial release scope: existing learning resources, not unlaunched programmes or admin tools.
const student=new Set(['home','jee','about','blog','resources','learn','practice','exam-guide','question-bank','daily-practice','test-centre','performance','revision','concepts']);
export const publicRoutes=reviewRoutes.filter(r=>student.has(r.id)||/^(subject|chapter|concept|solved)-/.test(r.id));
export function isPublicRoute(id:ReviewView){return publicRoutes.some(r=>r.id===id);}
export function resolvePublicRoute(path:string){const normalized=path==='/'?'/':path.replace(/\/$/,'')+'/';return publicRoutes.find(r=>r.path===normalized);}
export function publicMetadata(id:ReviewView){
 if(!isPublicRoute(id))throw Error('Route is not released: '+id);
 const r=routeFor(id),indexable=isStaticReviewRoute(id);
 const description=id==='home'?'Explore original JEE Main study materials, Mathematics, Physics and Chemistry lessons, interactive models and independent practice with Tiny Steps Academy.':id==='jee'?'Plan your JEE Main self-study: choose chapters, practise original problems, review mistakes, take timed tests and revise formulas alongside regular preparation.':r.description.replace(/\bdraft\s+/gi,'').replace(/\bplanned\s+/gi,'').replace('simulated feedback','practice feedback').replace('simulations','practice tests');
 return {title:id==='home'?'Tiny Steps Academy | JEE Main learning and practice':id==='jee'?'JEE Main Study and Practice | Tiny Steps Academy':r.title+' | Tiny Steps Academy',description,canonical:academyOrigin+r.path,robots:indexable?'index,follow':'noindex,follow',indexable};
}
export function publicStructuredData(id:ReviewView){if(!isPublicRoute(id))throw Error('Route is not released');const data=academicStructuredData(id);if(!data)return null;return JSON.stringify(data).replaceAll('original draft','original').replaceAll('Original draft','Original').replaceAll('<','\\u003c');}
export function publicSitemap(){return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+publicRoutes.filter(r=>publicMetadata(r.id).indexable).map(r=>'  <url><loc>'+publicMetadata(r.id).canonical+'</loc></url>').join('\n')+'\n</urlset>\n';}
export const publicRobots='User-agent: *\nAllow: /\nDisallow: /review/\nSitemap: '+academyOrigin+'/sitemap.xml\n';
