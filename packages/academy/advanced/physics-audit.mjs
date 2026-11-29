// Draft-only content audit. Does not publish or approve any item.
import {validateItem,learnerItem,scoreAdvanced} from './scoring.mjs';
const check=(v,m)=>{if(!v)throw new Error(m);};
const text=v=>typeof v==='string'&&v.trim().length>0;
const unique=a=>new Set(a).size===a.length;
export function auditPhysics(batch,registry){
 check(batch.schemaVersion===1&&batch.exam==='jee-advanced'&&batch.referenceCycle===2026&&batch.targetCycle===2027&&batch.subject==='physics'&&batch.facultyApproved===false&&batch.publicationReady===false,'Draft-only batch required');
 const chapters=new Map(registry.chapters.filter(c=>c.subject==='physics').map(c=>[c.id,c]));
 const rows=[...batch.lessons,...batch.questions];check(unique(rows.map(r=>r.id)),'Duplicate resource ID');
 const objectiveIds=new Set(),lessonChapters=new Set();
 for(const r of rows){
  const c=chapters.get(r.chapterId);check(c&&r.subject==='physics'&&r.referenceCycle===2026&&r.targetCycle===2027&&r.provenance==='original-draft'&&r.review==='pending','Invalid draft provenance');
  check(r.conceptIds.length>0&&unique(r.conceptIds)&&r.conceptIds.every(id=>c.objectives.some(o=>o.id===id)),'Invalid objective mapping');
  for(const id of r.conceptIds)objectiveIds.add(id);
 }
 for(const l of batch.lessons){
  check(!lessonChapters.has(l.chapterId),'Duplicate lesson chapter');lessonChapters.add(l.chapterId);
  check(l.sourcePages.join(',')===chapters.get(l.chapterId).pages.join(','),'Source pages changed');
  check([l.title,l.explanation,l.workedExample,l.misconception,l.visualBrief].every(text)&&l.derivation.length>=3&&l.derivation.every(text),'Incomplete lesson');
  check(l.practiceIds.length===2&&unique(l.practiceIds)&&l.practiceIds.every(id=>batch.questions.some(q=>q.id===id&&q.chapterId===l.chapterId)),'Invalid practice link');
 }
 check(lessonChapters.size===chapters.size,'Incomplete chapter coverage');
 for(const c of chapters.keys()){const q=batch.questions.filter(x=>x.chapterId===c);check(q.length===2&&q.some(x=>x.format==='numeric')&&q.some(x=>x.format==='multiple-correct'),'Missing practice format');}
 check(unique(batch.questions.map(q=>q.stem.trim())),'Duplicate stem');
 for(const q of batch.questions){
  validateItem(q);check(q.difficulty==='advanced-candidate'&&text(q.stem)&&text(q.solution),'Missing question rationale');
  const v=learnerItem(q);check(!Object.hasOwn(v,'solution')&&!Object.hasOwn(v,'correct'),'Key leakage');
  const rule={full:4,wrong:-1,blank:0,partialPerCorrect:q.format==='multiple-correct'?1:0};
  check(scoreAdvanced(q,q.correct,rule).outcome==='correct','Key scoring failed');
 }
 return {chapterCount:lessonChapters.size,objectiveCount:objectiveIds.size,lessons:batch.lessons.length,questions:batch.questions.length,numeric:batch.questions.filter(q=>q.format==='numeric').length,multipleCorrect:batch.questions.filter(q=>q.format==='multiple-correct').length,facultyApproved:false,publicationReady:false,unaddressedObjectives:registry.chapters.filter(c=>c.subject==='physics').flatMap(c=>c.objectives).filter(o=>!objectiveIds.has(o.id)).map(o=>o.id)};
}
