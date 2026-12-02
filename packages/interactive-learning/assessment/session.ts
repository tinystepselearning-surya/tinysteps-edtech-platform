import {grade,type Pathway,type PracticeItem,type Response} from '../activities/academic-practice.ts';
import {buildAssessmentBank,filterBank,bankVersion,type BankFilter,type BankItem} from './bank.ts';
export type Rule={full:number;wrong:number;blank:0;partialPerCorrect:number};
export function practiceRule(pathway:Pathway,kind:PracticeItem['kind']):Rule{
 // Explicit local practice defaults, NOT a claim about official paper patterns or scoring.
 if(pathway==='JEE Advanced')return kind==='multiple'?{full:4,wrong:-2,blank:0,partialPerCorrect:1}:kind==='numeric'?{full:4,wrong:0,blank:0,partialPerCorrect:0}:{full:3,wrong:-1,blank:0,partialPerCorrect:0};
 return pathway.includes('EAPCET')?{full:1,wrong:0,blank:0,partialPerCorrect:0}:{full:4,wrong:-1,blank:0,partialPerCorrect:0};
}
export type Config={pathway:Pathway;filter:BankFilter;count:number;minutes:number;seed:number;itemIds?:readonly string[]};
function check(ok:unknown,message:string):asserts ok{if(!ok)throw new Error(message);}
const int=(n:number,min:number,max:number)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const copy=<T,>(x:T):T=>structuredClone(x);
function shuffle<T>(input:readonly T[],seed:number){let state=seed>>>0;const out=input.slice();for(let i=out.length-1;i>0;i--){state=(Math.imul(state,1664525)+1013904223)>>>0;const j=state%(i+1);[out[i],out[j]]=[out[j],out[i]];}return out;}
const normalizedPrompt=(q:BankItem)=>q.item.prompt.trim().replace(/\s+/g,' ').toLowerCase();
export function createAssessmentPlan(config:Config){
 check(int(config.count,1,60)&&int(config.minutes,1,120)&&int(config.seed,0,2147483647),'Invalid assessment count, duration or seed');
 const pool=shuffle(filterBank(buildAssessmentBank(config.pathway),config.filter),config.seed),selected:BankItem[]=[],used=new Set<string>(),labs=new Map<string,number>(),subjects=new Map<string,number>();
 if(config.itemIds!==undefined){
  check(Array.isArray(config.itemIds)&&config.itemIds.length===config.count&&new Set(config.itemIds).size===config.count,'Invalid explicit question selection');
  const eligible=new Map(pool.map(q=>[q.id,q]));
  for(const id of config.itemIds){const q=eligible.get(id);check(q&&!used.has(normalizedPrompt(q)),'Question outside scope or duplicate prompt');selected.push(q);used.add(normalizedPrompt(q));}
  return {version:bankVersion,config:copy(config),items:copy(selected),maximum:selected.reduce((n,q)=>n+practiceRule(config.pathway,q.item.kind).full,0)};
 }
 // Prefer balanced subject and laboratory representation; never repeat an identical normalized stem.
 while(selected.length<config.count){
  let best:BankItem|undefined;
  for(const q of pool){if(used.has(normalizedPrompt(q)))continue;if(!best||(subjects.get(q.subject)??0)<(subjects.get(best.subject)??0)||((subjects.get(q.subject)??0)===(subjects.get(best.subject)??0)&&(labs.get(q.lab)??0)<(labs.get(best.lab)??0)))best=q;}
  if(!best)break;
  selected.push(best);used.add(normalizedPrompt(best));labs.set(best.lab,(labs.get(best.lab)??0)+1);subjects.set(best.subject,(subjects.get(best.subject)??0)+1);
 }
 check(selected.length===config.count,'Insufficient distinct eligible questions: '+selected.length+' of '+config.count);
 return {version:bankVersion,config:copy(config),items:copy(selected),maximum:selected.reduce((n,q)=>n+practiceRule(config.pathway,q.item.kind).full,0)};
}
export function isValidNumericalResponse(value:unknown):value is string{return typeof value==='string'&&value.length<=32&&/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[-+]?\d+)?$/i.test(value.trim())&&Number.isFinite(Number(value));}
function validateResponse(q:PracticeItem,response:Response){
 if(response===null)return;
 const valid=(n:unknown)=>typeof n==='number'&&Number.isInteger(n)&&q.kind!=='numeric'&&n>=0&&n<q.options.length;
 if(q.kind==='single'){check(valid(response),'Invalid single response');return;}
 if(q.kind==='multiple'){check(Array.isArray(response)&&response.length>0&&new Set(response).size===response.length&&response.every(valid),'Invalid multiple response');return;}
 check(isValidNumericalResponse(response),'Invalid numerical response');
}
export type Outcome='correct'|'partial'|'incorrect'|'blank';
export function scoreItem(pathway:Pathway,q:PracticeItem,response:Response):{outcome:Outcome;points:number;maximum:number}{
 validateResponse(q,response);const rule=practiceRule(pathway,q.kind);
 if(response===null)return {outcome:'blank',points:0,maximum:rule.full};
 if(grade(q,response))return {outcome:'correct',points:rule.full,maximum:rule.full};
 if(q.kind==='multiple'&&Array.isArray(response)&&rule.partialPerCorrect>0&&response.every(x=>q.answer.includes(x))&&response.length*rule.partialPerCorrect<rule.full)return {outcome:'partial',points:response.length*rule.partialPerCorrect,maximum:rule.full};
 return {outcome:'incorrect',points:rule.wrong,maximum:rule.full};
}
function learnerItem(q:BankItem){const {item,...metadata}=q;return {...metadata,kind:item.kind,prompt:item.prompt,level:item.level,...(item.kind==='numeric'?{}:{options:[...item.options]}),rule:practiceRule(q.pathway,item.kind)};}
type ReviewRow=ReturnType<typeof learnerItem>&{elapsedMs:number;visited:boolean;response:Response;marked:boolean;key:PracticeItem['answer'];explanation:string;outcome:Outcome;points:number;maximum:number};
type Summary={correct:number;partial:number;incorrect:number;blank:number;score:number;maximum:number};
function summarize(rows:readonly ReviewRow[]):Summary{return rows.reduce((s,q)=>({...s,[q.outcome]:s[q.outcome]+1,score:s.score+q.points,maximum:s.maximum+q.maximum}),{correct:0,partial:0,incorrect:0,blank:0,score:0,maximum:0});}
type Result=Summary&{elapsedMs:number;attempted:number;attemptedAccuracy:number|null;completion:number;reason:'submitted'|'deadline';rows:ReviewRow[];subjects:(Summary&{subject:string})[];concepts:(Summary&{lab:string})[];masteryEstablished:false};
export class AssessmentSession{
 #plan:ReturnType<typeof createAssessmentPlan>;#clock:()=>number;#last:number;#deadline:number;#index=0;#started:number;#entered:number;#durations=new Map<string,number>();#visited=new Set<string>();#answers=new Map<string,Response>();#marked=new Set<string>();#result?:Result;
 constructor(config:Config,clock:()=>number=()=>Date.now()){this.#plan=createAssessmentPlan(config);this.#clock=clock;this.#last=this.#now();this.#started=this.#last;this.#entered=this.#last;this.#deadline=this.#last+config.minutes*60000;this.#visited.add(this.#plan.items[0].id);}
 #now(){const n=this.#clock();check(int(n,0,Number.MAX_SAFE_INTEGER-7200000),'Invalid clock');return n;}
 #time(){this.#last=Math.max(this.#last,this.#now());return this.#last;}
 #accrue(now:number){const end=Math.min(now,this.#deadline),id=this.#plan.items[this.#index].id;this.#durations.set(id,(this.#durations.get(id)??0)+Math.max(0,end-this.#entered));this.#entered=end;}
 #finish(reason:Result['reason']){
  if(this.#result)return;
  this.#accrue(this.#last);
  const rows=this.#plan.items.map(q=>{const response=this.#answers.get(q.id)??null;return {...learnerItem(q),elapsedMs:this.#durations.get(q.id)??0,visited:this.#visited.has(q.id),response:copy(response),marked:this.#marked.has(q.id),key:copy(q.item.answer),explanation:q.item.explanation,...scoreItem(q.pathway,q.item,response)};});
  const summary=summarize(rows),attempted=rows.length-summary.blank;
  this.#result={...summary,elapsedMs:Math.min(this.#last,this.#deadline)-this.#started,attempted,attemptedAccuracy:attempted?summary.correct/attempted:null,completion:attempted/rows.length,reason,rows,subjects:[...new Set(rows.map(q=>q.subject))].map(subject=>({subject,...summarize(rows.filter(q=>q.subject===subject))})),concepts:[...new Set(rows.map(q=>q.lab))].map(lab=>({lab,...summarize(rows.filter(q=>q.lab===lab))})),masteryEstablished:false};
 }
 #tick(){const now=this.#time();if(now>=this.#deadline)this.#finish('deadline');return now;}
 #active(){this.#tick();check(!this.#result,'Assessment already submitted');}
 view(){
  const now=this.#tick(),items=this.#plan.items.map(learnerItem);
  return copy({version:this.#plan.version,config:this.#plan.config,index:this.#index,items,answers:items.map(q=>this.#answers.get(q.id)??null),marked:items.map(q=>this.#marked.has(q.id)),visited:items.map(q=>this.#visited.has(q.id)),remainingSeconds:this.#result?0:Math.max(0,Math.ceil((this.#deadline-now)/1000)),maximum:this.#plan.maximum,result:this.#result});
 }
 answer(response:Response){this.#active();const q=this.#plan.items[this.#index];validateResponse(q.item,response);if(response===null)this.#answers.delete(q.id);else this.#answers.set(q.id,copy(response));return this.view();}
 navigate(index:number){this.#active();check(int(index,0,this.#plan.items.length-1),'Invalid question index');this.#accrue(this.#last);this.#index=index;this.#visited.add(this.#plan.items[index].id);return this.view();}
 toggleReview(){this.#active();const id=this.#plan.items[this.#index].id;if(this.#marked.has(id))this.#marked.delete(id);else this.#marked.add(id);return this.view();}
 submit(){this.#tick();this.#finish('submitted');return this.view();}
}

export type ReviewFilter='all'|'needs-review'|'correct'|'partial'|'incorrect'|'blank'|'marked';
export function reviewRows(result:Result,filter:ReviewFilter,subject:string='all'){
 check(['all','needs-review','correct','partial','incorrect','blank','marked'].includes(filter),'Invalid review filter');
 return result.rows.map((row,index)=>({row,index})).filter(({row})=>(subject==='all'||row.subject===subject)&&(filter==='all'||(filter==='marked'?row.marked:filter==='needs-review'?row.outcome!=='correct':row.outcome===filter)));
}
