// Structural audit is not a substitute for reviewing prose, diagrams and investigations.
import {lessons,pathways} from './school-stem.ts';
import {chapters,links,prerequisites} from './school-stem-curriculum.ts';
import {lessonProseReviews} from './school-stem-prose-audit.ts';
import {modelReviews} from './school-stem-visual-review.ts';
export const targetedLessonNotes=[
 {lessonId:'stem-fair-tests',note:'Fair comparison varies paper type while controlling dimensions, water amount, temperature and observation duration.'},
 {lessonId:'stem-germination',note:'Species-specific light requirements; avoid generalising germination and later photosynthetic growth.'},
 {lessonId:'stem-gap-stars-planets',note:'Reflecting sunlight explains visible planets in this Solar System example; brightness is not a reliable classifier.'},
 {lessonId:'stem-gap-integer-products',note:'Zero multiplication proof uses distributivity and cancellation instead of circular reasoning.'},
 {lessonId:'stem-gap-mirror-symmetry',note:'Reflection preserves perpendicular distance; points on the axis stay fixed.'},
 {lessonId:'stem-gap-adolescent-growth',note:'Fictional examples protect privacy and avoid comparisons of individual puberty milestones.'},
 {lessonId:'stem-gap-day-night',note:'Illuminated hemisphere model explicitly omits twilight and atmospheric effects.'},
 {lessonId:'stem-depth-sorting-evidence',note:'Paper-card investigation avoids handling iron filings; clarity does not establish drinking-water safety.'},
 {lessonId:'stem-complete-plant-transport-evidence',note:'Teacher-prepared evidence is distinguished from whole-plant mechanism; no learner cutting or chemical handling.'},
 {lessonId:'stem-quality-life-cycle-evidence',note:'Life-cycle examples are species-dependent rather than universal developmental sequences.'},
 {lessonId:'stem-quality-moon-illumination',note:'Ordinary phases exclude eclipses; model illustrates visible illumination, not orbital scale.'},
 {lessonId:'stem-quality-thermal-balance',note:'Equal-mass same-liquid approximation requires negligible other heat capacities and no losses or phase change.'},
 {lessonId:'stem-close-circle-chords',note:'Triangle inequality establishes a precise upper bound of two radii.'},
 {lessonId:'stem-close-congruence-correspondence',note:'Corresponding sides are equal only under the stated congruence.'}
] as const;
export function inspectLessonLibrary(){
 const ids=new Set(lessons.map(l=>l.id)),issues:{id:string;reason:string}[]=[];
 const reviewed=new Set(lessonProseReviews.map(r=>r.lessonId));
 if(reviewed.size!==lessonProseReviews.length||lessonProseReviews.some(r=>!ids.has(r.lessonId)||!r.note.trim()))issues.push({id:'library',reason:'Invalid source-prose review evidence'});
 const graph=new Map<string,readonly string[]>();
 for(const p of prerequisites){
  if(graph.has(p.lessonId))issues.push({id:p.lessonId,reason:'Duplicate prerequisite record'});
  graph.set(p.lessonId,p.requires);
  if(!ids.has(p.lessonId)||p.requires.some(id=>!ids.has(id)))issues.push({id:p.lessonId,reason:'Unknown prerequisite identity'});
  if(new Set(p.requires).size!==p.requires.length)issues.push({id:p.lessonId,reason:'Duplicate prerequisite edge'});
 }
 const done=new Set<string>(),active=new Set<string>();
 function visit(id:string){if(active.has(id)){issues.push({id,reason:'Prerequisite cycle'});return;}if(done.has(id))return;active.add(id);for(const dep of graph.get(id)??[])visit(dep);active.delete(id);done.add(id);}
 for(const l of lessons){
  const p=pathways.find(p=>p.id===l.pathwayId);
  const mappings=links.filter(m=>m.lessonId===l.id&&m.kind==='selected-concept');
  if(!reviewed.has(l.id))issues.push({id:l.id,reason:'Missing AI source-prose review'});
  if(!p||mappings.length!==1||!chapters.some(c=>c.id===mappings[0]?.chapterId&&c.grade===p.grade))issues.push({id:l.id,reason:'Grade or chapter mapping mismatch'});
  if([l.title,l.explanation,l.example,l.investigate,l.misconception].some(x=>!x.trim()))issues.push({id:l.id,reason:'Missing instructional field'});
  if(l.questions.length!==3||new Set(l.questions.map(q=>q.level)).size!==3)issues.push({id:l.id,reason:'Progressive practice incomplete'});
  if(l.model&&!modelReviews.some(m=>m.model===l.model))issues.push({id:l.id,reason:'Visual model lacks documented assumptions'});
  for(const dep of graph.get(l.id)??[]){const d=lessons.find(x=>x.id===dep);const dp=pathways.find(x=>x.id===d?.pathwayId);if(dp&&p&&dp.grade>p.grade)issues.push({id:l.id,reason:'Prerequisite from later grade'});}
  visit(l.id);
 }
 if(ids.size!==lessons.length)issues.push({id:'library',reason:'Duplicate lesson identity'});
 return {total:lessons.length,issues,edges:prerequisites.reduce((n,p)=>n+p.requires.length,0),visuals:lessons.filter(l=>l.model).length,proseReviewed:lessons.filter(l=>reviewed.has(l.id)).length,targetedNotes:targetedLessonNotes.length,manualAcceptance:'pending' as const};
}
