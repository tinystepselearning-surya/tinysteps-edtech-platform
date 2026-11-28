import historical from '../knowledge/jee-main-2026-reference.json' with {type:'json'};
import {validateReference,type Reference} from '../knowledge/registry.ts';
import {allDrafts} from '../content/draft-inventory.ts';
import type {DraftInput,Lesson,Question} from '../content/library.ts';
import {chapterPages} from './knowledge-pages.ts';
export const academicReference=validateReference(historical as Reference);
type Chapter=typeof chapterPages[number];
type LessonDraft=DraftInput&{body:Lesson};
type QuestionDraft=DraftInput&{body:Question};
const subjects={mathematics:'Mathematics',physics:'Physics',chemistry:'Chemistry'};
const drafts=allDrafts as DraftInput[];
const lessons=drafts.filter((d):d is LessonDraft=>d.body.kind==='lesson');
const questions=drafts.filter((d):d is QuestionDraft=>d.body.kind==='question');
const concepts=new Map(academicReference.concepts.map(c=>[c.id,c]));
const chapterFor=(conceptId:string)=>chapterPages.find(p=>academicReference.mappings.some(m=>m.conceptId===conceptId&&m.unitId===p.unitId));
const slug=(id:string)=>id.replace(/^(math|physics|chem)-/,'');
export const conceptPages=academicReference.concepts.flatMap(c=>{
 const chapter=chapterFor(c.id);
 const content=lessons.filter(l=>l.conceptIds.length===1&&l.conceptIds[0]===c.id&&['explanation','worked-example','independent-practice','misconception','retrieval'].every(k=>l.body.blocks.some(b=>b.kind===k&&b.text.trim())));
 const practice=questions.filter(q=>q.conceptIds.includes(c.id));
 if(!chapter||!content.length||!practice.length)return [];
 return [{id:('concept-'+c.id) as `concept-${string}`,path:chapter.path+'concepts/'+slug(c.id)+'/',title:c.title+' | JEE Main '+subjects[c.subject],description:c.objective+' Explore original explanations, worked examples and practice.',concept:c,chapter,lessons:content,questionIds:practice.map(q=>q.id),publicationReady:false as const}];
});
// Explicit small pilot, not automatic page-per-question. Expand after educational review.
const solvedPilot=['q-space-skew-separation','q-capacitor-series-energy','q-transition-dichromate-electrons'];
export const solvedPages=solvedPilot.map(id=>{
 const question=questions.find(q=>q.id===id);
 if(!question||!question.body.solution.trim()||question.conceptIds.length!==1)throw Error('Invalid solved pilot: '+id);
 const concept=concepts.get(question.conceptIds[0]),chapter=chapterFor(question.conceptIds[0]);
 if(!concept||!chapter)throw Error('Unmapped solved pilot: '+id);
 return {id:('solved-'+id) as `solved-${string}`,path:chapter.path+'solved-problems/'+id.replace(/^q-/,'')+'/',title:question.title+' | JEE Main worked problem',description:'Work through '+question.title.toLowerCase()+' with an original question and explained solution.',question,concept,chapter,publicationReady:false as const};
});
export const academicPages=[...conceptPages,...solvedPages];
if(new Set(academicPages.map(p=>p.path)).size!==academicPages.length||new Set(academicPages.map(p=>p.id)).size!==academicPages.length)throw Error('Duplicate academic page');
