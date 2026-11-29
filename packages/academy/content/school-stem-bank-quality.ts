import {lessons} from './school-stem.ts';
import {chapters,links} from './school-stem-curriculum.ts';
import {chapterChecks} from './school-stem-expansion.ts';
import {mixedItems,type MixedItem} from './school-stem-mixed-assessment.ts';
import {starterMathAudit} from './school-stem-mcq-audit.ts';
import {starterScienceAudit} from './school-stem-science-audit.ts';
import {remainingBankAudit,remainingWrittenReview} from './school-stem-remaining-bank-audit.ts';
import {expandedAnswerAudit,expandedWrittenReview} from './school-stem-expanded-audit.ts';
import {lessonAnswerAudit} from './school-stem-lesson-audit.ts';
import {numericAudit} from './school-stem-quality-review.ts';
type Item={id:string;chapterId:string;origin:'lesson'|'checkpoint'|'bank';question:MixedItem};
const toMcq=(q:typeof lessons[number]['questions'][number],chapterId:string):MixedItem=>({...q,chapterId,kind:'mcq',origin:'independent-chapter-bank'});
export function academicItems():Item[]{
 const chapterFor=(id:string)=>links.find(l=>l.lessonId===id&&l.kind==='selected-concept')?.chapterId??'';
 return [...lessons.flatMap(l=>l.questions.map(q=>({id:q.id,chapterId:chapterFor(l.id),origin:'lesson' as const,question:toMcq(q,chapterFor(l.id))}))),...chapterChecks.flatMap(c=>c.questions.map(q=>({id:q.id,chapterId:chapterFor(c.lessonId),origin:'checkpoint' as const,question:toMcq(q,chapterFor(c.lessonId))}))),...mixedItems.map(q=>({id:q.id,chapterId:q.chapterId,origin:'bank' as const,question:q}))];
}
export const normalizeStem=(s:string)=>s.normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,' ').trim();
export function inspectAcademicItems(items:readonly Item[]){
 const seen=new Set<string>(),issues:{id:string;reason:string}[]=[],prompts=new Map<string,string[]>();
 const counts={mcq:0,numeric:0,written:0};const keys=[0,0,0,0];
 for(const {id,chapterId,question:q} of items){
  const issue=(reason:string)=>issues.push({id,reason});
  if(seen.has(id))issue('Duplicate identifier');seen.add(id);
  if(!chapters.some(c=>c.id===chapterId))issue('Missing chapter mapping');
  if(!q.prompt.trim())issue('Empty prompt');
  const normalized=normalizeStem(q.prompt);prompts.set(normalized,[...(prompts.get(normalized)??[]),id]);counts[q.kind]++;
  if(q.kind==='mcq'){
   if(q.choices.length!==4||q.choices.some(c=>!c.trim())||new Set(q.choices.map(normalizeStem)).size!==4)issue('Invalid or duplicate choices');
   if(!Number.isInteger(q.correct)||q.correct<0||q.correct>=q.choices.length)issue('Invalid key');else keys[q.correct]++;
   if(!q.explanation.trim())issue('Missing explanation');
  }else if(q.kind==='numeric'){
   if(!Number.isFinite(q.answer)||!q.explanation.trim())issue('Invalid numerical key or explanation');
  }else{
   if(!q.modelAnswer.trim()||q.rubric.length!==2||q.rubric.some(x=>!x.trim())||new Set(q.rubric.map(normalizeStem)).size!==2)issue('Missing or repeated written review criterion');
  }
 }
 return {total:items.length,counts,keys,issues,exactPromptGroups:[...prompts.entries()].filter(([,ids])=>ids.length>1).map(([prompt,ids])=>({prompt,ids}))};
}
export function academicQualityStatus(grade:6|7){
 const items=academicItems().filter(i=>chapters.some(c=>c.id===i.chapterId&&c.grade===grade));
 const checked=new Set([...starterMathAudit(),...starterScienceAudit(),...expandedAnswerAudit(),...remainingBankAudit(),...lessonAnswerAudit()].filter(x=>x.match&&x.uniqueChoice).map(x=>x.itemId).concat(numericAudit().filter(x=>x.match).map(x=>x.id)));
 const writtenChecked=new Set([...expandedWrittenReview(),...remainingWrittenReview()].filter(x=>x.exists).map(x=>x.id));
 const report=inspectAcademicItems(items);
 return {...report,independentlyChecked:items.filter(i=>checked.has(i.id)).length,remainingObjective:items.filter(i=>i.question.kind!=='written'&&!checked.has(i.id)).length,writtenReviewed:items.filter(i=>i.question.kind==='written'&&writtenChecked.has(i.id)).length,writtenPending:items.filter(i=>i.question.kind==='written'&&!writtenChecked.has(i.id)).length};
}
