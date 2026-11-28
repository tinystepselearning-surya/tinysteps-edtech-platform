import type {ContentLibrary,Question,Revision} from '../content/library';
import type {Subject} from '../knowledge/registry';
// Local simulation only. Production must enforce authority, time and scoring on a trusted server.
type Item=Omit<Revision,'body'>&{body:Question};
type Ref={id:string;version:number;revision:number};
type Rule={correct:number;incorrect:number;blank:0};
type Section={id:string;subject:Subject;items:Ref[];rule:Rule};
type Blueprint={id:string;version:1;title:string;mode:'practice-simulation';durationSeconds:number;sections:Section[]};
type Answer={type:'single-choice';choiceId:string}|{type:'numeric';value:string};
type Attempt={id:string;actor:string;blueprint:Blueprint;items:Item[];startedAt:number;deadline:number;lastTime:number;revision:number;answers:Map<string,Answer>;status:'active'|'submitted'|'invalidated';result?:Result};
type Outcome='correct'|'incorrect'|'blank';
type Result={attemptId:string;blueprintId:string;score:number;maximum:number;correct:number;incorrect:number;blank:number;submittedAt:number;reason:'submitted'|'deadline';items:(ReturnType<typeof metadata>&{rule:Rule;outcome:Outcome;points:number;solution:string;answer:Question['answer'];response?:Answer})[];conceptEvidence:{conceptId:string;correct:number;incorrect:number;blank:number}[];masteryEstablished:false};
function require(ok:unknown,msg:string):asserts ok{if(!ok)throw new Error(msg);}
const validId=(v:unknown):v is string=>typeof v==='string'&&/^[a-z][a-z0-9-]{2,79}$/.test(v);
const copy=<T,>(v:T):T=>structuredClone(v);
const subjects=['mathematics','physics','chemistry'];
function object(v:unknown,keys:string[]):Record<string,unknown>{require(v&&typeof v==='object'&&!Array.isArray(v),'Object required');const x=v as Record<string,unknown>;require(Object.keys(x).length===keys.length&&Object.keys(x).every(k=>keys.includes(k)),'Unexpected or missing field');return x;}
function int(v:unknown,min:number,max:number):v is number{return typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;}
function decimal(v:unknown):string{require(typeof v==='string'&&v.length<=30&&/^[+-]?(?:\d{1,12}(?:\.\d{1,8})?|\.\d{1,8})$/.test(v),'Invalid decimal response');const negative=v.startsWith('-');const [w='',f='']=v.replace(/^[+-]/,'').split('.');const whole=w.replace(/^0+/,'')||'0',frac=f.replace(/0+$/,'');return (negative&&(whole!=='0'||frac)?'-':'')+whole+(frac?'.'+frac:'');}
function asItem(r:Revision):r is Item{return r.body.kind==='question'&&r.status==='approved';}
function metadata(r:Item){return {id:r.id,version:r.version,revision:r.revision,title:r.title,subject:r.subject,conceptIds:r.conceptIds.slice(),difficulty:r.body.difficulty,type:r.body.answer.type};}
export class PracticeEngine{
 #library:ContentLibrary;#clock:()=>number;#blueprints=new Map<string,Blueprint>();#attempts=new Map<string,Attempt>();
 constructor(library:ContentLibrary,clock:()=>number){this.#library=library;this.#clock=clock;}
 #now(){const n=this.#clock();require(int(n,0,Number.MAX_SAFE_INTEGER-86400000),'Invalid clock');return n;}
 #current(ref:Ref){const r=this.#library.snapshot().latest.find(x=>x.id===ref.id);require(r&&asItem(r)&&r.version===ref.version&&r.revision===ref.revision,'Question approval or version no longer current');return r;}
 discover(filter:{subject?:Subject;conceptId?:string;difficulty?:Question['difficulty'];type?:Question['answer']['type']}={}){return this.#library.snapshot().latest.filter(asItem).filter(r=>(!filter.subject||r.subject===filter.subject)&&(!filter.conceptId||r.conceptIds.includes(filter.conceptId))&&(!filter.difficulty||r.body.difficulty===filter.difficulty)&&(!filter.type||r.body.answer.type===filter.type)).map(metadata);}
 createBlueprint(value:unknown){
  const x=object(value,['id','title','mode','durationSeconds','sections']);require(validId(x.id)&&typeof x.title==='string'&&x.title.trim()===x.title&&x.title.length>0&&x.title.length<=160&&x.mode==='practice-simulation'&&int(x.durationSeconds,1,86400)&&Array.isArray(x.sections)&&x.sections.length>0&&x.sections.length<=20,'Invalid simulation blueprint');
  require(!this.#blueprints.has(x.id),'Duplicate blueprint');const seen=new Set<string>(),sectionIds=new Set<string>();
  const sections=x.sections.map(v=>{const s=object(v,['id','subject','items','rule']);require(validId(s.id)&&!sectionIds.has(s.id)&&typeof s.subject==='string'&&subjects.includes(s.subject)&&Array.isArray(s.items)&&s.items.length>0&&s.items.length<=100,'Invalid section');sectionIds.add(s.id);
   const rule=object(s.rule,['correct','incorrect','blank']);require(int(rule.correct,1,100)&&int(rule.incorrect,-100,0)&&rule.blank===0,'Invalid marking rule');
   const items=s.items.map(v=>{const a=object(v,['id','version','revision']);require(validId(a.id)&&int(a.version,1,Number.MAX_SAFE_INTEGER)&&int(a.revision,1,Number.MAX_SAFE_INTEGER)&&!seen.has(a.id),'Invalid or repeated question reference');seen.add(a.id);const ref={id:a.id,version:a.version,revision:a.revision};require(this.#current(ref).subject===s.subject,'Section subject mismatch');return ref;});
   return {id:s.id,subject:s.subject as Subject,items,rule:{correct:rule.correct,incorrect:rule.incorrect,blank:0 as const}};
  });require(seen.size<=300,'Too many questions');
  const b:Blueprint={id:x.id,version:1,title:x.title,mode:'practice-simulation',durationSeconds:x.durationSeconds,sections};this.#blueprints.set(b.id,copy(b));return copy(b);
 }
 #read(id:string,actor:string){const a=this.#attempts.get(id);require(a&&a.actor===actor,'Attempt unavailable');return a;}
 #checkCurrent(a:Attempt){try{for(const section of a.blueprint.sections)for(const ref of section.items)this.#current(ref);}catch{a.status='invalidated';a.revision++;throw new Error('Attempt invalidated: question approval or version changed');}}
 #time(a:Attempt){const now=this.#now();require(now>=a.lastTime,'Clock regression');a.lastTime=now;return now;}
 #view(a:Attempt){return {id:a.id,revision:a.revision,status:a.status,title:a.blueprint.title,startedAt:a.startedAt,deadline:a.deadline,answers:Object.fromEntries([...a.answers].map(([k,v])=>[k,copy(v)])),sections:a.blueprint.sections.map(s=>({id:s.id,subject:s.subject,rule:copy(s.rule),items:s.items.map(ref=>{const r=a.items.find(i=>i.id===ref.id)!;return {...metadata(r),stem:r.body.stem,choices:r.body.answer.type==='single-choice'?r.body.answer.choices.map(c=>({id:c.id,text:c.text})):undefined};})}))};}
 start(blueprintId:string,attemptId:string,actor:string){require(validId(attemptId)&&validId(actor)&&!this.#attempts.has(attemptId),'Invalid or duplicate attempt');const b=this.#blueprints.get(blueprintId);require(b,'Unknown blueprint');const items=b.sections.flatMap(s=>s.items.map(ref=>this.#current(ref)));const now=this.#now();const a:Attempt={id:attemptId,actor,blueprint:copy(b),items:copy(items),startedAt:now,deadline:now+b.durationSeconds*1000,lastTime:now,revision:1,answers:new Map(),status:'active'};this.#attempts.set(a.id,a);return this.#view(a);}
 view(id:string,actor:string){return this.#view(this.#read(id,actor));}
 save(id:string,actor:string,revision:number,questionId:string,value:unknown){const a=this.#read(id,actor);require(a.status==='active'&&a.revision===revision,'Closed attempt or stale revision');this.#checkCurrent(a);require(this.#time(a)<a.deadline,'Time expired; submit saved answers');const q=a.items.find(x=>x.id===questionId);require(q,'Question not in attempt');
  if(value===null)a.answers.delete(questionId);else if(q.body.answer.type==='single-choice'){const v=object(value,['type','choiceId']);require(v.type==='single-choice'&&typeof v.choiceId==='string'&&q.body.answer.choices.some(c=>c.id===v.choiceId),'Invalid choice');a.answers.set(questionId,{type:'single-choice',choiceId:v.choiceId});}
  else {const v=object(value,['type','value']);require(v.type==='numeric','Numeric response required');a.answers.set(questionId,{type:'numeric',value:decimal(v.value)});}
  a.revision++;return this.#view(a);
 }
 submit(id:string,actor:string,revision:number):Result{const a=this.#read(id,actor);if(a.status==='submitted')return copy(a.result!);require(a.status==='active'&&a.revision===revision,'Closed attempt or stale revision');this.#checkCurrent(a);const now=this.#time(a);
  const evidence=new Map<string,{conceptId:string;correct:number;incorrect:number;blank:number}>();const rows:Result['items']=[];let maximum=0;
  for(const s of a.blueprint.sections)for(const ref of s.items){const q=a.items.find(r=>r.id===ref.id)!;const answer=q.body.answer,response=a.answers.get(q.id);const outcome:Outcome=!response?'blank':answer.type==='single-choice'&&response.type==='single-choice'&&answer.correctId===response.choiceId||answer.type==='numeric'&&response.type==='numeric'&&decimal(answer.value)===response.value?'correct':'incorrect';
   maximum+=s.rule.correct;rows.push({...metadata(q),rule:copy(s.rule),outcome,points:s.rule[outcome],solution:q.body.solution,answer:copy(answer),...(response?{response:copy(response)}:{})});
   for(const conceptId of q.conceptIds){const e=evidence.get(conceptId)||{conceptId,correct:0,incorrect:0,blank:0};e[outcome]++;evidence.set(conceptId,e);}
  }
  const result:Result={attemptId:a.id,blueprintId:a.blueprint.id,score:rows.reduce((n,r)=>n+r.points,0),maximum,correct:rows.filter(r=>r.outcome==='correct').length,incorrect:rows.filter(r=>r.outcome==='incorrect').length,blank:rows.filter(r=>r.outcome==='blank').length,submittedAt:Math.min(now,a.deadline),reason:now>=a.deadline?'deadline':'submitted',items:rows,conceptEvidence:[...evidence.values()],masteryEstablished:false};
  a.result=copy(result);a.status='submitted';a.revision++;return copy(result);
 }
}
