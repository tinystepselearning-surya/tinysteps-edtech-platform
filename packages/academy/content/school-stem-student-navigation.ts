import {lessonsFor,pathways,type Grade} from './school-stem.ts';
import {chapters,links} from './school-stem-curriculum.ts';
type Filters={strand:string;chapter:string;query:string};
const normalize=(s:string)=>s.normalize('NFKC').toLocaleLowerCase('en-IN').trim();
export function searchStemLessons(grade:Grade,filters:Filters){
 const terms=normalize(filters.query).split(/\s+/).filter(Boolean);
 return lessonsFor(grade).filter(l=>{
  if(filters.strand!=='all'&&l.pathwayId!==filters.strand)return false;
  const mapped=links.filter(m=>m.lessonId===l.id);
  if(filters.chapter!=='all'&&!mapped.some(m=>m.chapterId===filters.chapter))return false;
  const topics=chapters.filter(c=>mapped.some(m=>m.chapterId===c.id)).map(c=>c.topic);
  const subject=pathways.find(p=>p.id===l.pathwayId)?.subject??'';
  const haystack=normalize([l.title,subject,...topics,l.explanation].join(' '));
  return terms.every(t=>haystack.includes(t));
 });
}

// Stable, local-only lesson fragments. Reject unsupported grades and unknown IDs.
export function stemLessonFromHash(hash:string):{grade:6|7;lessonId:string}|null{
 const match=/^#stem-lesson=([a-z0-9-]+)$/.exec(hash);if(!match)return null;
 for(const grade of [6,7] as const)if(lessonsFor(grade).some(l=>l.id===match[1]))return {grade,lessonId:match[1]};
 return null;
}
export function stemLessonHref(lessonId:string):string{
 const hash='#stem-lesson='+lessonId;
 if(!stemLessonFromHash(hash))throw Error('Unknown available STEM lesson '+lessonId);
 return hash;
}
