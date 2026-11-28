// Exact static route allowlist for the non-indexed development review only.
import {chapterPages,subjectPages} from './knowledge-pages.ts';
import {academicPages} from './academic-pages.ts';
export const reviewRoutes=[
 {id:'home',path:'/',title:'Tiny Steps Academy',description:'Online STEM and competitive examination preparation.'},
 {id:'live',path:'/online-courses/live-programmes/',title:'Online preparation programmes',description:'Explore planned long-term, revision and test preparation pathways.'},
 {id:'jee',path:'/jee/',title:'JEE preparation',description:'Explore engineering entrance preparation and draft Mathematics, Physics and Chemistry resources.'},
 {id:'neet',path:'/neet/',title:'NEET preparation',description:'Explore the planned medical entrance preparation pathway.'},
 {id:'foundation',path:'/classes-6-10/',title:'School STEM foundations',description:'Explore planned school mathematics and science pathways.'},
 {id:'blog',path:'/blog/',title:'Academic articles and study guides',description:'Original draft guides for effective study and revision.'},
 {id:'about',path:'/about-us/',title:'About Tiny Steps Academy',description:'Learn about our academic approach and evidence requirements.'},
 {id:'results',path:'/results/',title:'Academic achievements',description:'Institutional evidence and historical achievements pending verification.'},
 {id:'counselling',path:'/counselling/',title:'Find your preparation pathway',description:'Explore academic preferences without sharing contact information.'},
 {id:'resources',path:'/study-materials/',title:'JEE Main study materials',description:'Browse draft chapter resources and original questions.'},
 {id:'learn',path:'/learn/',title:'Learn concepts',description:'Explore draft lessons and worked examples.'},
 {id:'practice',path:'/practice/',title:'Practice and tests',description:'Try original draft practice questions and simulated feedback.'},
 {id:'academic',path:'/review/academic/',title:'Academic engineering review',description:'Fictional academic governance simulation.'},
 {id:'content',path:'/review/content/',title:'Content engineering review',description:'Fictional authoring and review simulation.'},
 {id:'site-plan',path:'/review/site-plan/',title:'Website structure review',description:'Internal planned page inventory and evidence requirements.'},
 {id:'exam-guide',path:'/jee-main/exam/',title:'JEE Main examination guide',description:'Official examination resources and historical-reference scope.'},
 {id:'question-bank',path:'/jee-main/question-bank/',title:'JEE Main question bank',description:'Filter original draft questions and prepare a custom practice set.'},
 {id:'daily-practice',path:'/jee-main/daily-practice/',title:'Daily practice problems',description:'Rotating draft PCM practice selection.'},
 {id:'test-centre',path:'/jee-main/test-centre/',title:'Timed test centre',description:'Chapter and PCM part-syllabus test simulations.'},
 {id:'performance',path:'/my-learning/',title:'My learning and revision',description:'Local session results, lesson steps viewed and missed-question revision.'},
 {id:'revision',path:'/jee-main/revision/',title:'Formula and revision centre',description:'Search original chapter formulae and revision entries.'},
 {id:'concepts',path:'/jee-main/concepts/',title:'Concept and prerequisite explorer',description:'Explore indexed concepts and draft learning resources.'},
 {id:'coverage',path:'/review/academic-coverage/',title:'Academic coverage review',description:'Inspect draft resource links and missing concept materials.'},
 ...subjectPages.map(p=>({id:p.id,path:p.path,title:p.title,description:'Explore JEE Main '+p.subject+' chapters, original draft lessons, worked examples and practice by historical syllabus unit.'})),
 ...chapterPages.map(p=>({id:p.id,path:p.path,title:p.title+' | JEE Main '+p.subject[0].toUpperCase()+p.subject.slice(1),description:p.summary+' Original JEE Main '+p.subject+' notes, formulas and practice.'})),
 ...academicPages.map(({id,path,title,description})=>({id,path,title,description}))
] as const;
export type ReviewView=typeof reviewRoutes[number]['id'];
export function routeFor(id:ReviewView){const r=reviewRoutes.find(x=>x.id===id);if(!r)throw Error('Unknown review route');return r;}
export function resolveReviewRoute(path:string){const normalized=path==='/'?'/':path.replace(/\/$/,'')+'/';return reviewRoutes.find(x=>x.path===normalized);}
export function reviewRouteFile(path:string){const r=reviewRoutes.find(x=>x.path===path);if(!r)throw Error('Unknown review path');return r.path==='/'?'index.html':r.path.slice(1)+'index.html';}
