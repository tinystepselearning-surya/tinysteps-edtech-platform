import registry from './registry.json' with {type:'json'};
import stimuli from './series-stimuli.json' with {type:'json'};
import {historicalBank,historicalSeries} from './historical-bank.ts';
import {practiceFormats,type PracticeFormat} from './reconciled-bank.ts';
import {subjects,examProfile,type Subject,type Stream,type Question} from './programme.ts';
export const TEST_REVISION='tg-preview-22A.4.1';
export type Mode='mock'|'mixed'|'subject'|'chapter'|'topic'|'format';
export const difficulties=['foundation','application','multi-step'] as const;
export type Difficulty=typeof difficulties[number];
export type Distribution='chapter-balanced'|'exam-proportional';
export type TestConfig={stream:Stream;mode:Mode;count?:number;minutes?:number;subject?:Subject;chapterId?:string;clauseId?:string;format?:PracticeFormat;paper?:number;seed?:number;difficulty?:Difficulty;distribution?:Distribution;excludeIds?:string[];includeIds?:string[]};
type Item=Question & {optionRationales?:readonly string[];difficulty?:string;format?:string};
type Diagram={kind:string;nodes:(string|number)[][];edges:number[][];alt:string};
export type DisplayQuestion={id:string;subject:Subject;chapterId:string;clauseId:string;stem:string;choices:Question['choices'];format:string;difficulty:string;targetSeconds:number;diagram?:Diagram;stimulus?:typeof stimuli[number]};
export type TestPlan={revision:string;config:TestConfig;questions:DisplayQuestion[];durationMs:number;requested:number;available:number;missing:number;complete:boolean;publicationReady:false;fee:0};
let cached:ReturnType<typeof historicalBank>|undefined;
const bank=()=>cached??=historicalBank();
const byId=()=>new Map(bank().items.map(q=>[q.id,q]));
const validInt=(n:unknown,min:number,max:number):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=min&&n<=max;
const hash=(s:string)=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;};
const formatOf=(q:Item)=>q.format??'conventional';
const difficultyOf=(q:Item)=>q.difficulty??'unclassified';
export function testCatalogue(stream:Stream){
 const p=examProfile(stream),b=bank();
 return {subjects:subjects.filter(s=>p.quotas[s]>0),chapters:registry.chapters.filter(c=>subjects.some(s=>s===c.subject&&p.quotas[s]>0)).map(c=>({id:c.id,subject:c.subject,title:c.title,count:b.items.filter(q=>q.chapterId===c.id).length})),topics:b.catalogue.filter(c=>p.quotas[c.subject]>0).map(c=>({id:c.id,subject:c.subject,chapterId:c.chapterId,title:c.title,count:c.questionIds.length})),formats:practiceFormats.map(format=>({format,count:b.formatItems.filter(q=>q.format===format&&p.quotas[q.subject]>0).length})),papers:[1,2,3],publicationReady:false as const};
}
function balance(pool:Item[],limit:number,seed:number){
 const groups=new Map<string,Item[]>();
 for(const q of pool){const k=q.subject+':'+q.chapterId;groups.set(k,[...(groups.get(k)??[]),q]);}
 const sorted=[...groups].sort((a,b)=>hash(a[0]+seed)-hash(b[0]+seed)||a[0].localeCompare(b[0])).map(([,items])=>items.sort((a,b)=>hash(a.id+seed)-hash(b.id+seed)||a.id.localeCompare(b.id)));
 const selected:Item[]=[];
 for(let i=0;selected.length<limit;i++){let any=false;for(const group of sorted){if(group[i]){selected.push(group[i]);any=true;if(selected.length===limit)break;}}if(!any)break;}
 return selected;
}
// Largest-remainder allocation; ties follow the historical subject ordering.
export function proportionalQuotas(stream:Stream,count:number){
 if(!validInt(count,1,40))throw Error('Invalid practice count');
 const p=examProfile(stream),rows=subjects.filter(s=>p.quotas[s]>0).map((subject,i)=>({subject,i,raw:count*p.quotas[subject]/p.questions,required:Math.floor(count*p.quotas[subject]/p.questions)}));
 let left=count-rows.reduce((n,r)=>n+r.required,0);
 for(const r of [...rows].sort((a,b)=>(b.raw-b.required)-(a.raw-a.required)||a.i-b.i)){if(left<=0)break;r.required++;left--;}
 return rows.map(({subject,required})=>({subject,required}));
}
export function buildTest(config:TestConfig):TestPlan{
 const p=examProfile(config.stream),b=bank(),scope=testCatalogue(config.stream),map=byId(),clauseByQuestion=new Map(b.catalogue.flatMap(c=>c.questionIds.map(id=>[id,c.id])));
 if(!['mock','mixed','subject','chapter','topic','format'].includes(config.mode))throw Error('Invalid test mode');
 const seed=config.seed??0;if(!validInt(seed,0,1000000))throw Error('Invalid selection seed');
 let items:Item[],requested:number,available:number,durationMs:number;
 const constraints=[config.difficulty,config.distribution,config.excludeIds,config.includeIds];
 if(config.mode==='mock'){
  if(constraints.some(v=>v!==undefined)||!validInt(config.paper,1,3)||config.count!==undefined||config.minutes!==undefined||config.subject!==undefined||config.chapterId!==undefined||config.clauseId!==undefined||config.format!==undefined)throw Error('Invalid full mock configuration');
  const paper=historicalSeries(config.stream).find(p=>p.index===config.paper);if(!paper)throw Error('Missing paper');
  items=paper.cells.flatMap(c=>c.selected.map(q=>{const found=map.get(q.id);if(!found)throw Error('Missing historical item');return found;}));
  requested=p.questions;available=items.length;durationMs=p.durationSeconds*1000;
  if(subjects.some(s=>items.filter(q=>q.subject===s).length!==p.quotas[s]))throw Error('Invalid paper quotas');
 }else{
  if(!validInt(config.count,1,40)||config.paper!==undefined||(config.minutes!==undefined&&!validInt(config.minutes,1,180)))throw Error('Invalid practice configuration');
  if((config.mode==='subject')!==(config.subject!==undefined)||(config.mode==='chapter')!==(config.chapterId!==undefined)||(config.mode==='topic')!==(config.clauseId!==undefined)||(config.mode==='format')!==(config.format!==undefined))throw Error('Unexpected practice filter');
  let pool:Item[]=b.items.filter(q=>p.quotas[q.subject]>0);
  if(config.mode==='subject'){if(!scope.subjects.includes(config.subject!))throw Error('Invalid subject');pool=pool.filter(q=>q.subject===config.subject);}
  if(config.mode==='chapter'){if(!scope.chapters.some(c=>c.id===config.chapterId))throw Error('Invalid chapter');pool=pool.filter(q=>q.chapterId===config.chapterId);}
  if(config.mode==='topic'){const c=scope.topics.find(c=>c.id===config.clauseId);if(!c)throw Error('Invalid topic');pool=pool.filter(q=>clauseByQuestion.get(q.id)===c.id);}
  if(config.mode==='format'){if(!practiceFormats.includes(config.format!))throw Error('Invalid format');pool=pool.filter(q=>formatOf(q)===config.format);}
  if(config.difficulty!==undefined&&!difficulties.includes(config.difficulty))throw Error('Invalid difficulty');
  if(config.distribution!==undefined&&(!['chapter-balanced','exam-proportional'].includes(config.distribution)||config.mode!=='mixed'))throw Error('Invalid distribution');
  for(const list of [config.excludeIds,config.includeIds])if(list!==undefined&&(!Array.isArray(list)||list.length>944||new Set(list).size!==list.length||list.some(id=>!map.has(id))))throw Error('Invalid question filter');
  const exclude=new Set(config.excludeIds??[]),include=config.includeIds===undefined?null:new Set(config.includeIds);
  pool=pool.filter(q=>(!config.difficulty||difficultyOf(q)===config.difficulty)&&!exclude.has(q.id)&&(!include||include.has(q.id)));
  requested=config.count;available=pool.length;
  items=config.distribution==='exam-proportional'?proportionalQuotas(config.stream,requested).flatMap(({subject,required})=>balance(pool.filter(q=>q.subject===subject),required,seed)):balance(pool,requested,seed);
  durationMs=(config.minutes!==undefined?config.minutes*60:items.reduce((n,q)=>n+q.targetSeconds,0))*1000;
 }
 const questions=items.map(q=>{
  const source=map.get(q.id)!,clauseId=clauseByQuestion.get(q.id);if(!clauseId)throw Error('Missing primary topic');
  const diagram='diagram' in source?source.diagram as Diagram:undefined;
  const stimulus=stimuli.find(s=>s.questionId===q.id);
  return {id:q.id,subject:q.subject,chapterId:q.chapterId,clauseId,stem:q.stem,choices:q.choices,format:formatOf(q),difficulty:difficultyOf(q),targetSeconds:q.targetSeconds,...(diagram?{diagram}:{}),...(stimulus?{stimulus}: {})};
 });
 return structuredClone({revision:TEST_REVISION,config,questions,durationMs,requested,available,missing:requested-questions.length,complete:questions.length===requested,publicationReady:false as const,fee:0 as const});
}
export type Attempt={revision:string;startedAt:number;deadline:number;lastAt:number;current:number;answers:Record<string,number>;marked:string[];visited:string[];timeMs:Record<string,number>;submittedAt:number|null;reason:'manual'|'expired'|null};
export type Action={type:'select';index:number}|{type:'clear'}|{type:'mark'}|{type:'goto';index:number}|{type:'submit'}|{type:'tick'};
function timestamp(now:number){if(!validInt(now,0,Number.MAX_SAFE_INTEGER-10800000))throw Error('Invalid timestamp');return now;}
export function startAttempt(plan:TestPlan,now:number):Attempt{
 timestamp(now);if(plan.revision!==TEST_REVISION||!plan.complete||!plan.questions.length||plan.durationMs<=0)throw Error('Incomplete test cannot start');
 return {revision:TEST_REVISION,startedAt:now,deadline:now+plan.durationMs,lastAt:now,current:0,answers:{},marked:[],visited:[plan.questions[0].id],timeMs:{},submittedAt:null,reason:null};
}
export function remainingMs(a:Attempt,now:number){return Math.max(0,a.deadline-Math.max(a.lastAt,a.submittedAt??timestamp(now)));}
export function advanceAttempt(plan:TestPlan,a:Attempt,action:Action,now:number):Attempt{
 timestamp(now);if(a.revision!==plan.revision||!['select','clear','mark','goto','submit','tick'].includes(action.type))throw Error('Invalid attempt action');
 if(a.submittedAt!==null)return a;
 const t=Math.min(a.deadline,Math.max(a.lastAt,now)),id=plan.questions[a.current]?.id;if(!id)throw Error('Invalid question position');
 const next:Attempt={...a,answers:{...a.answers},marked:[...a.marked],visited:[...a.visited],timeMs:{...a.timeMs,[id]:(a.timeMs[id]??0)+t-a.lastAt},lastAt:t};
 if(t>=a.deadline)return {...next,submittedAt:t,reason:'expired'};
 switch(action.type){
 case 'select':if(!validInt(action.index,0,3))throw Error('Invalid option');next.answers[id]=action.index;break;
 case 'clear':delete next.answers[id];break;
 case 'mark':next.marked=next.marked.includes(id)?next.marked.filter(x=>x!==id):[...next.marked,id];break;
 case 'goto':if(!validInt(action.index,0,plan.questions.length-1))throw Error('Invalid question');next.current=action.index;{const q=plan.questions[next.current].id;if(!next.visited.includes(q))next.visited.push(q);}break;
 case 'submit':next.submittedAt=t;next.reason='manual';break;
 }
 return next;
}
export function questionStatus(a:Attempt,id:string){return {answered:Object.hasOwn(a.answers,id),marked:a.marked.includes(id),visited:a.visited.includes(id)};}
export type AttemptEvent={at:number;action:Action};
export type SavedAttempt={revision:string;config:TestConfig;startedAt:number;events:AttemptEvent[]};
// Restore only configuration and events. Never trust stored question content, scores or answer keys.
export function restoreAttempt(saved:SavedAttempt,now:number){
 timestamp(now);if(!saved||saved.revision!==TEST_REVISION||!Array.isArray(saved.events)||saved.events.length>10000||!validInt(saved.startedAt,0,now))throw Error('Invalid saved attempt');
 const plan=buildTest(saved.config);let attempt=startAttempt(plan,saved.startedAt);
 for(const event of saved.events){if(!event||!validInt(event.at,attempt.lastAt,now)||!event.action||attempt.submittedAt!==null)throw Error('Invalid event history');attempt=advanceAttempt(plan,attempt,event.action,event.at);}
 if(attempt.submittedAt===null)attempt=advanceAttempt(plan,attempt,{type:'tick'},now);
 return {plan,attempt};
}
export function testResult(plan:TestPlan,a:Attempt){
 if(a.submittedAt===null)throw Error('Submit before viewing results');
 const b=bank(),map=byId(),clauses=new Map(b.catalogue.map(c=>[c.id,c]));
 const items=plan.questions.map(q=>{const source=map.get(q.id);if(!source)throw Error('Missing answer source');const selected=Object.hasOwn(a.answers,q.id)?a.answers[q.id]:null;return {...q,selected,correctIndex:source.correctIndex,solution:source.solution,optionRationales:source.optionRationales??[],status:selected===null?'unanswered':selected===source.correctIndex?'correct':'incorrect',timeMs:a.timeMs[q.id]??0};});
 const stats=(rows:typeof items)=>{const correct=rows.filter(q=>q.status==='correct').length,incorrect=rows.filter(q=>q.status==='incorrect').length,attempted=correct+incorrect,total=rows.length,timeMs=rows.reduce((n,q)=>n+q.timeMs,0);return {total,correct,incorrect,unanswered:total-attempted,attempted,marks:correct,accuracy:attempted?correct/attempted:null,timeMs,averageMsPerQuestion:total?timeMs/total:null};};
 const topicIds=[...new Set(items.map(q=>q.clauseId))],topics=topicIds.map(id=>{const c=clauses.get(id)!;return {clauseId:id,title:c.title,subject:c.subject,...stats(items.filter(q=>q.clauseId===id)),lessonIds:c.lessonIds,alternativeQuestions:c.questionIds.filter(q=>!items.some(x=>x.id===q)).length};});
 const recommendations=topics.filter(t=>t.incorrect+t.unanswered>0).sort((a,b)=>(b.incorrect+b.unanswered)-(a.incorrect+a.unanswered)||a.clauseId.localeCompare(b.clauseId)).map(t=>({clauseId:t.clauseId,title:t.title,subject:t.subject,reason:t.incorrect?'Review incorrect response':'Revisit unanswered topic',alternativeQuestions:t.alternativeQuestions,lessonIds:t.lessonIds}));
 return {summary:stats(items),subjects:subjects.filter(s=>items.some(q=>q.subject===s)).map(subject=>({subject,...stats(items.filter(q=>q.subject===subject))})),topics,recommendations,items,elapsedMs:a.submittedAt-a.startedAt,reason:a.reason,publicationReady:false as const};
}
