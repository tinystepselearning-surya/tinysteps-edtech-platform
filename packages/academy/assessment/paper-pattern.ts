import {testSubjects,type TestItem} from './test-centre.ts';
import type {Subject} from '../knowledge/registry';
import type {DraftInput,Question} from '../content/library.ts';
export const paper1Pattern={cycle:2027,paper:1,standardMinutes:180,extendedMinutes:240,mcqPerSubject:20,numericPerSubject:5,rule:{correct:4,incorrect:-1,blank:0},source:'https://cdnbbsr.s3waas.gov.in/s3f8e59f4b2fe7c5705bf878bbd494ccdf/uploads/2026/10/202610241890224107.pdf',printedPages:[16,17,20]} as const;
type Format='subject'|'paper-1';
type Item=TestItem&{type:Question['answer']['type'];conceptIds:readonly string[];difficulty:Question['difficulty']};
// Only existing exact integer keys are eligible. Never round or change an authored key.
export function integerAnswerIds(drafts:readonly DraftInput[]){return drafts.flatMap(d=>d.body.kind==='question'&&d.body.answer.type==='numeric'&&/^-?(?:0|[1-9]\d*)$/.test(d.body.answer.value)?[d.id]:[]);}
export function planPaperPattern<T extends Item>(items:readonly T[],integerIds:readonly string[],format:Format,subject:Subject,excludedIds:readonly string[]=[],rotation=0){
 if(!['subject','paper-1'].includes(format)||!testSubjects.includes(subject)||!Number.isSafeInteger(rotation)||rotation<0)throw Error('Invalid paper pattern configuration');
 const excluded=new Set(excludedIds),integers=new Set(integerIds),seen=new Set<string>();
 const pool=items.filter(q=>{if(seen.has(q.id))throw Error('Repeated question ID in catalogue');seen.add(q.id);return !excluded.has(q.id);}).slice().sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
 const selected:T[]=[],cells:{subject:Subject;type:Item['type'];requested:number;available:number;selected:number}[]=[],use=new Map<string,number>(),difficultyUse=new Map<string,number>();
 for(const s of format==='paper-1'?testSubjects:[subject])for(const type of ['single-choice','numeric'] as const){
  const candidates=pool.filter(q=>q.subject===s&&q.type===type&&(type==='single-choice'||integers.has(q.id)));
  const requested=type==='single-choice'?paper1Pattern.mcqPerSubject:paper1Pattern.numericPerSubject;
  const offset=rotation%candidates.length||0,remaining=[...candidates.slice(offset),...candidates.slice(0,offset)];
  let count=0;
  while(count<requested&&remaining.length){
   const score=(q:T)=>q.conceptIds.reduce((n,id)=>n+(use.get(id)||0),0)/Math.max(1,q.conceptIds.length);
   const difficultyCount=(q:T)=>difficultyUse.get(s+':'+q.difficulty)||0;
   let best=0;for(let i=1;i<remaining.length;i++){const a=remaining[i],b=remaining[best];if(score(a)<score(b)||score(a)===score(b)&&difficultyCount(a)<difficultyCount(b))best=i;}
   const [q]=remaining.splice(best,1);selected.push(q);count++;for(const id of new Set(q.conceptIds))use.set(id,(use.get(id)||0)+1);
   const key=s+':'+q.difficulty;difficultyUse.set(key,(difficultyUse.get(key)||0)+1);
  }
  cells.push({subject:s,type,requested,available:candidates.length,selected:count});
 }
 const requested=format==='paper-1'?75:25;
 return structuredClone({items:selected,cells,requested,complete:selected.length===requested,missing:requested-selected.length,publicationReady:false as const});
}
