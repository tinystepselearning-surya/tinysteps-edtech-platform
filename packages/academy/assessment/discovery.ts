import type {Subject} from '../knowledge/registry';
import type {Question} from '../content/library';
export type QuestionMetadata={id:string;title:string;subject:Subject;conceptIds:string[];difficulty:Question['difficulty'];type:Question['answer']['type']};
export type BankFilter={subject?:Subject;difficulty?:QuestionMetadata['difficulty'];type?:QuestionMetadata['type'];query?:string;ids?:readonly string[]};
export function filterQuestionBank<T extends QuestionMetadata>(items:readonly T[],filter:BankFilter={}):T[]{
 const ids=filter.ids===undefined?undefined:new Set(filter.ids);
 const terms=(filter.query||'').trim().toLowerCase().split(/\s+/).filter(Boolean);
 return structuredClone(items.filter(q=>(!filter.subject||q.subject===filter.subject)&&(!filter.difficulty||q.difficulty===filter.difficulty)&&(!filter.type||q.type===filter.type)&&(!ids||ids.has(q.id))&&terms.every(t=>[q.title,q.subject,...q.conceptIds].join(' ').toLowerCase().includes(t))));
}
// Deterministic daily selection from the current draft inventory, India calendar day.
// Not a scheduled job, persistent streak or immutable exam assignment.
export function dailyPractice<T extends QuestionMetadata>(items:readonly T[],epochMs:number,countPerSubject=1):T[]{
 if(!Number.isSafeInteger(epochMs)||epochMs<0||!Number.isInteger(countPerSubject)||countPerSubject<1||countPerSubject>5)throw Error('Invalid daily selection parameters');
 const day=Math.floor((epochMs+19800000)/86400000);
 return structuredClone((['mathematics','physics','chemistry'] as const).flatMap(subject=>{
  const pool=items.filter(q=>q.subject===subject).slice().sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
  const start=(day*countPerSubject)%Math.max(1,pool.length);
  return Array.from({length:Math.min(countPerSubject,pool.length)},(_,i)=>pool[(start+i)%pool.length]);
 }));
}
export function retryQuestionIds(items:readonly {id:string;outcome:'correct'|'incorrect'|'blank'}[]){return [...new Set(items.filter(x=>x.outcome!=='correct').map(x=>x.id))];}
