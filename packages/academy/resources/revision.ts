import type {Reference,Subject} from '../knowledge/registry';
import type {ResourceChapter} from './directory';
type Chapter={id:string;unitId:string;subject:Subject;title:string;formulas:readonly {title:string;expression:string;condition:string}[]};
export function formulaDirectory(chapters:readonly Chapter[]){
 const keys=new Set<string>();
 return chapters.flatMap(c=>c.formulas.map((f,i)=>{const id=c.unitId+':'+i;if(keys.has(id)||!f.title||!f.expression||!f.condition)throw Error('Invalid revision formula');keys.add(id);return {id,chapterId:c.id,unitId:c.unitId,subject:c.subject,chapter:c.title,...f};}));
}
export type FormulaEntry=ReturnType<typeof formulaDirectory>[number];
export function searchFormulas(rows:readonly FormulaEntry[],filter:{subject?:Subject;unitId?:string;query?:string}={}){
 const terms=(filter.query||'').trim().toLowerCase().split(/\s+/).filter(Boolean);
 return structuredClone(rows.filter(r=>(!filter.subject||r.subject===filter.subject)&&(!filter.unitId||r.unitId===filter.unitId)&&terms.every(t=>[r.title,r.expression,r.condition,r.chapter,r.subject].join(' ').toLowerCase().includes(t))));
}
export function revisionCoverage(reference:Reference,resources:readonly ResourceChapter[]){
 const byUnit=new Map(resources.map(r=>[r.unitId,r]));
 if(byUnit.size!==resources.length||byUnit.size!==reference.units.length)throw Error('Incomplete resource directory');
 const rows=reference.units.map(u=>{
 const r=byUnit.get(u.id);if(!r||r.subject!==u.subject)throw Error('Resource unit mismatch');
 const lessons=new Set(r.lessons.flatMap(l=>l.conceptIds)),questions=new Set(r.questions.flatMap(q=>q.conceptIds));
 return {unitId:u.id,subject:u.subject,title:u.title,lessons:r.lessons.length,questions:r.questions.length,concepts:r.conceptIds.map(id=>({id,lesson:lessons.has(id),question:questions.has(id)})),hasBoth:r.lessons.length>0&&r.questions.length>0,publicationReady:false as const};
 });
 const lessonIds=new Set(resources.flatMap(r=>r.lessons.flatMap(l=>l.conceptIds))),questionIds=new Set(resources.flatMap(r=>r.questions.flatMap(q=>q.conceptIds)));
 const concepts=reference.concepts.map(c=>({id:c.id,title:c.title,subject:c.subject,objective:c.objective,prerequisites:c.prerequisites.slice(),lesson:lessonIds.has(c.id),question:questionIds.has(c.id),unitIds:reference.mappings.filter(m=>m.conceptId===c.id).map(m=>m.unitId)}));
 return {rows,concepts,subjects:(['mathematics','physics','chemistry'] as const).map(subject=>{const u=rows.filter(r=>r.subject===subject),c=concepts.filter(x=>x.subject===subject);return {subject,units:u.length,withBoth:u.filter(r=>r.hasBoth).length,indexedConcepts:c.length,withLesson:c.filter(x=>x.lesson).length,withQuestion:c.filter(x=>x.question).length,withBothConcepts:c.filter(x=>x.lesson&&x.question).length};}),currentCycleVerified:false as const,facultyApproved:0,publicationReady:false as const};
}
