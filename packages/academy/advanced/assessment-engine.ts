import {validateItem,scoreAdvanced,learnerItem} from './scoring.mjs';
import type {Item,Subject,Format,Rule,Response,Outcome} from './assessment-types.ts';
export const subjects:Subject[]=['physics','chemistry','mathematics'];
export const formats:Format[]=['single-choice','multiple-correct','numeric'];
export type Config={mode:'practice'|'dual';subject:Subject|'all';chapterId:string;format:Format|'all';difficulty:string;count:number;minutes:number;seed:number;rules:Record<Format,Rule>};
export type Paper={id:string;items:Item[];durationMs:number};
export type Plan={config:Config;papers:Paper[]};
type Row={id:string;subject:Subject;conceptIds:string[];stem:string;format:Format;options?:Item['options'];response:Response;correct:Item['correct'];solution:string;alternativeSolution?:string;outcome:Outcome;points:number;maximum:number;seconds:number;review:boolean};
export type Result={paperId:string;score:number;maximum:number;correct:number;partial:number;incorrect:number;blank:number;elapsedSeconds:number;reason:'submitted'|'deadline';rows:Row[];subjects:{subject:Subject;score:number;maximum:number;answered:number;correct:number;seconds:number}[];conceptEvidence:{conceptId:string;correct:number;partial:number;incorrect:number;blank:number}[];masteryEstablished:false};
type Attempt={paper:Paper;started:number;deadline:number;last:number;entered:number;index:number;visited:Set<string>;review:Set<string>;responses:Map<string,Response>;time:Map<string,number>;result?:Result};
function require(ok:unknown,m:string):asserts ok{if(!ok)throw new Error(m);}
const copy=<T,>(v:T):T=>structuredClone(v);
const integer=(n:number,min:number,max:number)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
export const defaultRules:Record<Format,Rule>={'single-choice':{full:3,wrong:-1,blank:0,partialPerCorrect:0},'multiple-correct':{full:4,wrong:-2,blank:0,partialPerCorrect:1},numeric:{full:4,wrong:0,blank:0,partialPerCorrect:0}};
export const defaultConfig:Config={mode:'practice',subject:'all',chapterId:'',format:'all',difficulty:'all',count:12,minutes:30,seed:1,rules:defaultRules};
function validateConfig(c:Config){
 require(c.mode==='practice'||c.mode==='dual','Invalid mode');require(c.subject==='all'||subjects.includes(c.subject),'Invalid subject');require(c.format==='all'||formats.includes(c.format),'Invalid format');
 require(['all','advanced-candidate','bridge-or-advanced-candidate','unclassified'].includes(c.difficulty),'Invalid difficulty filter');
 require(typeof c.chapterId==='string'&&integer(c.count,1,90)&&integer(c.minutes,1,240)&&integer(c.seed,0,2147483647),'Invalid count, duration or seed');
 if(c.mode==='dual')require(c.subject==='all'&&!c.chapterId&&c.count%3===0,'Dual papers require all subjects and a question count divisible by three');
 for(const f of formats){const r=c.rules[f];require(r&&integer(r.full,1,100)&&integer(r.wrong,-100,0)&&r.blank===0&&integer(r.partialPerCorrect,0,100),'Invalid scoring rule');require(f==='multiple-correct'?3*r.partialPerCorrect<r.full:r.partialPerCorrect===0,'Partial credit must be less than full credit even for four correct choices');}
}
function shuffle<T>(a:T[],seed:number){let state=seed>>>0;const out=a.slice();for(let i=out.length-1;i>0;i--){state=(Math.imul(state,1664525)+1013904223)>>>0;const j=state%(i+1);[out[i],out[j]]=[out[j],out[i]];}return out;}
export function validateBank(bank:Item[]){
 require(bank.length>0&&new Set(bank.map(q=>q.id)).size===bank.length,'Empty or duplicate bank');
 for(const q of bank){require(subjects.includes(q.subject)&&q.review==='pending'&&q.provenance==='original-draft'&&q.stem.trim()&&q.solution.trim()&&q.conceptIds.length>0,'Only original pending-review drafts allowed');validateItem(q);}
}
export function eligible(bank:Item[],c:Config){return bank.filter(q=>(c.subject==='all'||q.subject===c.subject)&&(!c.chapterId||q.chapterId===c.chapterId)&&(c.format==='all'||q.format===c.format)&&(c.difficulty==='all'||(q.difficulty??'unclassified')===c.difficulty));}
export function createPlan(bank:Item[],config:Config):Plan{
 validateBank(bank);validateConfig(config);const c=copy(config),pool=shuffle(eligible(bank,c),c.seed);
 const durationMs=c.minutes*60000;
 if(c.mode==='practice'){require(pool.length>=c.count,'Insufficient eligible questions: '+pool.length);return {config:c,papers:[{id:'practice',items:copy(pool.slice(0,c.count)),durationMs}]};}
 const n=c.count/3,first:Item[]=[],second:Item[]=[];
 for(const subject of subjects){const p=pool.filter(q=>q.subject===subject);require(p.length>=2*n,'Insufficient '+subject+' questions for two distinct papers: '+p.length+' available, '+2*n+' needed');first.push(...p.slice(0,n));second.push(...p.slice(n,2*n));}
 return {config:c,papers:[{id:'paper-1',items:copy(first),durationMs},{id:'paper-2',items:copy(second),durationMs}]};
}
function validResponse(q:Item,response:Response,rule:Rule){if(response===null)return;scoreAdvanced(q,response,rule);}
export class AdvancedSession{
 #plan:Plan;#clock:()=>number;#attempts:Attempt[]=[];
 constructor(bank:Item[],config:Config,clock:()=>number=()=>Date.now()){this.#plan=createPlan(bank,config);this.#clock=clock;}
 #now(){const n=this.#clock();require(integer(n,0,Number.MAX_SAFE_INTEGER-86400000),'Invalid clock');return n;}
 #active(){const a=this.#attempts.at(-1);require(a,'No paper started');return a;}
 #time(a:Attempt){return Math.max(a.last,this.#now());}
 #accrue(a:Attempt,now:number){const end=Math.min(now,a.deadline),q=a.paper.items[a.index];a.time.set(q.id,(a.time.get(q.id)??0)+Math.max(0,end-a.entered));a.entered=end;a.last=now;}
 #finish(a:Attempt,now:number){
  if(a.result)return a.result;
  this.#accrue(a,now);
  const rows:Row[]=a.paper.items.map(q=>{const response=a.responses.get(q.id)??null,r=this.#plan.config.rules[q.format],s=scoreAdvanced(q,response,r);return {...learnerItem(q),response:copy(response),correct:copy(q.correct),solution:q.solution,alternativeSolution:q.alternativeSolution,...s,maximum:r.full,seconds:Math.floor((a.time.get(q.id)??0)/1000),review:a.review.has(q.id)};});
  const sum=(r:Row[],k:'points'|'maximum'|'seconds')=>r.reduce((n,x)=>n+x[k],0),count=(outcome:Outcome)=>rows.filter(x=>x.outcome===outcome).length;
  const evidence=new Map<string,{conceptId:string;correct:number;partial:number;incorrect:number;blank:number}>();
  for(const row of rows)for(const id of row.conceptIds){const e=evidence.get(id)??{conceptId:id,correct:0,partial:0,incorrect:0,blank:0};e[row.outcome]++;evidence.set(id,e);}
  a.result={paperId:a.paper.id,score:sum(rows,'points'),maximum:sum(rows,'maximum'),correct:count('correct'),partial:count('partial'),incorrect:count('incorrect'),blank:count('blank'),elapsedSeconds:Math.floor((Math.min(now,a.deadline)-a.started)/1000),reason:now>=a.deadline?'deadline':'submitted',rows,subjects:subjects.map(subject=>{const r=rows.filter(q=>q.subject===subject);return {subject,score:sum(r,'points'),maximum:sum(r,'maximum'),answered:r.filter(x=>x.outcome!=='blank').length,correct:r.filter(x=>x.outcome==='correct').length,seconds:sum(r,'seconds')};}),conceptEvidence:[...evidence.values()],masteryEstablished:false};return a.result;
 }
 #allFinished(){return this.#attempts.length===this.#plan.papers.length&&this.#attempts.every(a=>!!a.result);}
 #resultForView(r:Result):Result{const out=copy(r);if(!this.#allFinished()){out.rows=[];out.conceptEvidence=[];}return out;}
 #tick(a:Attempt){if(a.result)return;const now=this.#time(a);if(now>=a.deadline)this.#finish(a,now);else a.last=now;}
 #open(){const a=this.#active();this.#tick(a);require(!a.result,'Paper closed');return a;}
 startNext(){const prev=this.#attempts.at(-1);if(prev){this.#tick(prev);require(prev.result,'Submit current paper first');}require(this.#attempts.length<this.#plan.papers.length,'All papers completed');const paper=this.#plan.papers[this.#attempts.length],now=Math.max(this.#now(),prev?.last??0);this.#attempts.push({paper,started:now,deadline:now+paper.durationMs,last:now,entered:now,index:0,visited:new Set([paper.items[0].id]),review:new Set(),responses:new Map(),time:new Map()});return this.view();}
 view(){const a=this.#active();this.#tick(a);return {paperId:a.paper.id,paperNumber:this.#attempts.length,totalPapers:this.#plan.papers.length,remainingSeconds:a.result?0:Math.max(0,Math.ceil((a.deadline-a.last)/1000)),index:a.index,status:a.result?'submitted' as const:'active' as const,items:a.paper.items.map(learnerItem),responses:Object.fromEntries([...a.responses].map(([id,v])=>[id,copy(v)])),visited:[...a.visited],review:[...a.review],rules:copy(this.#plan.config.rules),result:a.result?this.#resultForView(a.result):undefined,hasNext:this.#attempts.length<this.#plan.papers.length};}
 save(response:Response,mark=false){const a=this.#open(),q=a.paper.items[a.index];validResponse(q,response,this.#plan.config.rules[q.format]);if(response===null)a.responses.delete(q.id);else a.responses.set(q.id,copy(response));if(mark)a.review.add(q.id);else a.review.delete(q.id);return this.view();}
 navigate(index:number){const a=this.#open();require(integer(index,0,a.paper.items.length-1),'Invalid question index');this.#accrue(a,a.last);a.index=index;a.visited.add(a.paper.items[index].id);return this.view();}
 submit(){const a=this.#active();if(!a.result)this.#finish(a,this.#time(a));return this.view();}
 summary(){for(const a of this.#attempts)this.#tick(a);const results=this.#attempts.flatMap(a=>a.result?[this.#resultForView(a.result)]:[]);return {complete:results.length===this.#plan.papers.length,score:results.reduce((n,x)=>n+x.score,0),maximum:results.reduce((n,x)=>n+x.maximum,0),results};}
}
