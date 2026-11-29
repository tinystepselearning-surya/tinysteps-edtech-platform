// Isolated draft audit; associations do not prove objective mastery.
import {validateItem,learnerItem,scoreAdvanced} from './scoring.mjs';
const check=(v,m)=>{if(!v)throw new Error(m);};
const text=v=>typeof v==='string'&&v.trim().length>0;
const unique=a=>new Set(a).size===a.length;
export function auditChemistry(batch,registry){
 check(batch.schemaVersion===1&&batch.exam==='jee-advanced'&&batch.referenceCycle===2026&&batch.targetCycle===2027&&batch.subject==='chemistry'&&batch.facultyApproved===false&&batch.publicationReady===false,'Draft batch required');
 const chapters=new Map(registry.chapters.filter(c=>c.subject==='chemistry').map(c=>[c.id,c]));
 const rows=[...batch.lessons,...batch.questions],objectiveIds=new Set(),lessonChapters=new Set();
 check(unique(rows.map(r=>r.id)),'Duplicate resource ID');
 for(const r of rows){
  const c=chapters.get(r.chapterId);check(c&&r.subject==='chemistry'&&r.referenceCycle===2026&&r.targetCycle===2027&&r.provenance==='original-draft'&&r.review==='pending','Invalid draft provenance');
  check(r.conceptIds.length>0&&unique(r.conceptIds)&&r.conceptIds.every(id=>c.objectives.some(o=>o.id===id)),'Invalid objective mapping');
  for(const id of r.conceptIds)objectiveIds.add(id);
 }
 for(const l of batch.lessons){
  check(!lessonChapters.has(l.chapterId),'Duplicate lesson chapter');lessonChapters.add(l.chapterId);
  check(l.sourcePages.join(',')===chapters.get(l.chapterId).pages.join(','),'Source pages changed');
  check([l.title,l.explanation,l.workedExample,l.misconception,l.visualBrief].every(text)&&l.derivation.length>=3&&l.derivation.every(text),'Incomplete lesson');
  check(l.practiceIds.length===2&&unique(l.practiceIds)&&l.practiceIds.every(id=>batch.questions.some(q=>q.id===id&&q.chapterId===l.chapterId)),'Invalid practice link');
 }
 check(lessonChapters.size===chapters.size,'Missing chapter');
 for(const c of chapters.keys()){const q=batch.questions.filter(x=>x.chapterId===c);check(q.length>=2&&q.some(x=>x.format==='multiple-correct')&&q.some(x=>x.format==='numeric'||x.format==='single-choice'),'Missing response variety');}
 check(unique(batch.questions.map(q=>q.stem.trim())),'Duplicate stem');
 for(const q of batch.questions){
  validateItem(q);check(['advanced-candidate','bridge-or-advanced-candidate'].includes(q.difficulty)&&text(q.stem)&&text(q.solution),'Missing question rationale');
  if(q.options)check(unique(q.options.map(o=>o.text.trim())),'Duplicate option text');
  const v=learnerItem(q);check(!Object.hasOwn(v,'solution')&&!Object.hasOwn(v,'correct'),'Key leakage');
  const rule={full:4,wrong:-1,blank:0,partialPerCorrect:q.format==='multiple-correct'?1:0};
  check(scoreAdvanced(q,q.correct,rule).outcome==='correct','Key scoring failed');
 }
 return {chapterCount:lessonChapters.size,objectiveCount:objectiveIds.size,lessons:batch.lessons.length,questions:batch.questions.length,counts:Object.fromEntries(['numeric','single-choice','multiple-correct'].map(f=>[f,batch.questions.filter(q=>q.format===f).length])),facultyApproved:false,publicationReady:false,unlinkedObjectives:[...chapters.values()].flatMap(c=>c.objectives).filter(o=>!objectiveIds.has(o.id)).map(o=>o.id)};
}
