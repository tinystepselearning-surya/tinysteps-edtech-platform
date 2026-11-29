import {chapters,links,prerequisites} from './school-stem-curriculum.ts';
import {chapterBankItems} from './school-stem-chapter-bank.ts';
import {expansionMcqs,numericItems,writtenItems,type ExtendedMcq,type NumericItem,type WrittenItem} from './school-stem-expanded-bank.ts';
import {scenarioMcqs} from './school-stem-scenario-bank.ts';
import {completionMcqs,completionWritten} from './school-stem-completion-bank.ts';
export type MixedItem=ExtendedMcq|NumericItem|WrittenItem;
export type MixedFormat='all'|MixedItem['kind'];
export type MixedAnswer=number|string;
export type MixedAnswers=Readonly<Record<string,MixedAnswer>>;
export type MixedPlan={grade:6|7;chapterIds:readonly string[];format:MixedFormat;items:readonly MixedItem[]};
export const mixedItems:readonly MixedItem[]=[...chapterBankItems.map(q=>({...q,kind:'mcq' as const})),...expansionMcqs,...scenarioMcqs,...numericItems,...writtenItems,...completionMcqs,...completionWritten];
export const expandedBanks=chapters.map(c=>({chapterId:c.id,grade:c.grade,title:c.topic,sourceStatus:c.sourceStatus,items:mixedItems.filter(q=>q.chapterId===c.id)}));
export function expandedBanksFor(grade:6|7){return expandedBanks.filter(b=>b.grade===grade);}
export function prepareMixedAssessment(grade:6|7,chapterIds:readonly string[],format:MixedFormat='all'):MixedPlan{
 if(grade!==6&&grade!==7)throw Error('Unsupported grade');
 if(!['all','mcq','numeric','written'].includes(format))throw Error('Invalid format');
 if(chapterIds.length<1||chapterIds.length>3||new Set(chapterIds).size!==chapterIds.length)throw Error('Choose one to three unique chapters');
 const banks=expandedBanksFor(grade);
 if(chapterIds.some(id=>!banks.some(b=>b.chapterId===id)))throw Error('Chapter outside grade');
 const selected=banks.filter(b=>chapterIds.includes(b.chapterId));
 if(selected.some(b=>!b.items.some(q=>format==='all'||q.kind===format)))throw Error('Selected chapter has no items for this format');
 const items=selected.flatMap(b=>b.items.filter(q=>format==='all'||q.kind===format));
 if(!items.length||new Set(items.map(q=>q.id)).size!==items.length)throw Error('No unique eligible items');
 return {grade,chapterIds:banks.filter(b=>items.some(q=>q.chapterId===b.chapterId)).map(b=>b.chapterId),format,items};
}
export function parseStemNumber(value:string):number|null{
 const normalized=value.trim().replace(/\u2212/g,'-');
 if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(normalized)||normalized.length>40)return null;
 const n=Number(normalized);return Number.isFinite(n)?n:null;
}
export function isMixedAnswered(q:MixedItem,value:MixedAnswer|undefined):boolean{
 return q.kind==='mcq'?typeof value==='number'&&Number.isInteger(value)&&value>=0&&value<q.choices.length:typeof value==='string'&&value.trim().length>0;
}
export function evaluateMixedAssessment(plan:MixedPlan,answers:MixedAnswers){
 for(const [id,value] of Object.entries(answers)){
  const q=plan.items.find(q=>q.id===id);
  if(!q)throw Error('Unknown response');
  if(q.kind==='mcq'?!isMixedAnswered(q,value):typeof value!=='string'||value.length>(q.kind==='numeric'?40:2000))throw Error('Invalid response');
 }
 const outcomes=plan.items.map(q=>{
  const answer=answers[q.id];
  let status:'correct'|'incorrect'|'unanswered'|'self-review';
  if(!isMixedAnswered(q,answer))status='unanswered';
  else if(q.kind==='written')status='self-review';
  else if(q.kind==='mcq')status=answer===q.correct?'correct':'incorrect';
  else{const n=parseStemNumber(String(answer));status=n!==null&&Math.abs(n-q.answer)<=1e-9*Math.max(1,Math.abs(q.answer))?'correct':'incorrect';}
  return {id:q.id,chapterId:q.chapterId,kind:q.kind,level:q.level,status};
 });
 const summarize=(rows:typeof outcomes)=>({total:rows.length,correct:rows.filter(x=>x.status==='correct').length,incorrect:rows.filter(x=>x.status==='incorrect').length,unanswered:rows.filter(x=>x.status==='unanswered').length,selfReview:rows.filter(x=>x.status==='self-review').length});
 const reviewIds=outcomes.filter(x=>x.status==='incorrect'||x.status==='unanswered').map(x=>x.id);
 const reviewChapters=[...new Set(outcomes.filter(x=>x.status==='incorrect'||x.status==='unanswered'||x.status==='self-review').map(x=>x.chapterId))];
 const lessonIds=[...new Set(links.filter(l=>reviewChapters.includes(l.chapterId)&&l.kind==='selected-concept').map(l=>l.lessonId))];
 const prerequisiteIds=[...new Set(prerequisites.filter(p=>lessonIds.includes(p.lessonId)).flatMap(p=>p.requires))];
 return {...summarize(outcomes),outcomes,objectiveTotal:outcomes.filter(x=>x.kind!=='written').length,byChapter:plan.chapterIds.map(chapterId=>({chapterId,...summarize(outcomes.filter(x=>x.chapterId===chapterId))})),reviewIds,lessonIds,prerequisiteIds};
}
export function prepareMixedRetry(plan:MixedPlan,answers:MixedAnswers):MixedPlan|null{
 const ids=new Set(evaluateMixedAssessment(plan,answers).reviewIds);
 const items=plan.items.filter(q=>ids.has(q.id));
 return items.length?{...plan,chapterIds:plan.chapterIds.filter(id=>items.some(q=>q.chapterId===id)),items}:null;
}
