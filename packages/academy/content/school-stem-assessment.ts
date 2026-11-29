import {chapters} from './school-stem-curriculum.ts';
import {chapterBankItems,type AssessmentItem} from './school-stem-chapter-bank.ts';
import type {Question} from './school-stem.ts';
export const assessmentLevels=['understand','apply','reason'] as const;
export type AssessmentLevel=Question['level'];
export type AssessmentFilter='all'|AssessmentLevel;
export const chapterBanks=chapters.map(c=>({chapterId:c.id,grade:c.grade,title:c.topic,sourceStatus:c.sourceStatus,questions:chapterBankItems.filter(q=>q.chapterId===c.id)}));
export function banksFor(grade:6|7){return chapterBanks.filter(b=>b.grade===grade);}
export type AssessmentPlan={grade:6|7;chapterIds:readonly string[];level:AssessmentFilter;items:readonly AssessmentItem[]};
export function prepareStemAssessment(grade:6|7,chapterIds:readonly string[],level:AssessmentFilter='all'):AssessmentPlan{
 if(grade!==6&&grade!==7)throw Error('Unsupported grade');
 if(chapterIds.length<1||chapterIds.length>3||new Set(chapterIds).size!==chapterIds.length)throw Error('Choose one to three unique chapters');
 if(level!=='all'&&!(assessmentLevels as readonly string[]).includes(level))throw Error('Unknown learning level');
 const allowed=banksFor(grade);
 if(chapterIds.some(id=>!allowed.some(b=>b.chapterId===id)))throw Error('Chapter outside selected grade');
 const selected=allowed.filter(b=>chapterIds.includes(b.chapterId));
 const items=assessmentLevels.flatMap(l=>level==='all'||level===l?selected.flatMap(b=>b.questions.filter(q=>q.level===l)):[]);
 if(!items.length||new Set(items.map(q=>q.id)).size!==items.length)throw Error('Invalid question selection');
 return {grade,chapterIds:selected.map(b=>b.chapterId),level,items};
}
export type StemAnswers=Readonly<Record<string,number>>;
export function evaluateStemAssessment(plan:AssessmentPlan,answers:StemAnswers){
 const ids=new Set(plan.items.map(q=>q.id));
 for(const [id,value] of Object.entries(answers)){const q=plan.items.find(q=>q.id===id);if(!ids.has(id)||!q||!Number.isInteger(value)||value<0||value>=q.choices.length)throw Error('Invalid response');}
 const outcomes=plan.items.map(q=>({itemId:q.id,chapterId:q.chapterId,level:q.level,status:answers[q.id]===undefined?'unanswered' as const:answers[q.id]===q.correct?'correct' as const:'incorrect' as const}));
 function summarize(rows:typeof outcomes){return {total:rows.length,correct:rows.filter(r=>r.status==='correct').length,incorrect:rows.filter(r=>r.status==='incorrect').length,unanswered:rows.filter(r=>r.status==='unanswered').length};}
 return {...summarize(outcomes),outcomes,byLevel:assessmentLevels.map(level=>({level,...summarize(outcomes.filter(r=>r.level===level))})).filter(r=>r.total>0),byChapter:plan.chapterIds.map(chapterId=>({chapterId,...summarize(outcomes.filter(r=>r.chapterId===chapterId))})),reviewItemIds:outcomes.filter(r=>r.status!=='correct').map(r=>r.itemId)};
}
export function prepareStemReview(plan:AssessmentPlan,answers:StemAnswers):AssessmentPlan|null{
 const review=new Set(evaluateStemAssessment(plan,answers).reviewItemIds);
 if(!review.size)return null;
 const items=plan.items.filter(q=>review.has(q.id));
 return {...plan,chapterIds:plan.chapterIds.filter(id=>items.some(q=>q.chapterId===id)),items};
}
