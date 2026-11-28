import type {Reference,Subject} from '../knowledge/registry';
// Dormant local authoring domain. No real identity, source certification or publication authority.
export type ContentActor={id:string;role:'author'|'reviewer';subjects:Subject[]};
export type Block={kind:'explanation'|'worked-example'|'independent-practice'|'retrieval'|'misconception';text:string};
export type Lesson={kind:'lesson';blocks:Block[]};
export type Choice={id:string;text:string;rationale:string};
export type Question={kind:'question';difficulty:'foundation'|'application'|'challenge';stem:string;solution:string;answer:{type:'single-choice';choices:Choice[];correctId:string}|{type:'numeric';value:string}};
export type DraftInput={id:string;title:string;conceptIds:string[];provenance:{kind:'original-draft';referenceCycle:2026};body:Lesson|Question};
export type Revision=DraftInput&{subject:Subject;version:number;revision:number;status:'draft'|'in_review'|'approved'|'rejected'|'withdrawn';author:string;reviewer?:string;reviewNote?:string};
type Action='create'|'amend'|'submit'|'approve'|'reject'|'withdraw';
const copy=<T,>(v:T):T=>structuredClone(v);
function require(ok:unknown,msg:string):asserts ok{if(!ok)throw new Error(msg);}
function id(v:unknown):v is string{return typeof v==='string'&&/^[a-z][a-z0-9-]{2,79}$/.test(v);}
function label(v:unknown,max=2000):v is string{return typeof v==='string'&&v.length>0&&v.length<=max&&v.trim()===v&&!/[<>\u0000-\u0008\u000b-\u001f]/.test(v);}
function closed(v:unknown,keys:string[]):Record<string,unknown>{require(v&&typeof v==='object'&&!Array.isArray(v),'Object required');const x=v as Record<string,unknown>;require(Object.keys(x).length===keys.length&&Object.keys(x).every(k=>keys.includes(k)),'Unexpected or missing field');return x;}
function auth(a:ContentActor,subject:Subject,role:ContentActor['role']){require(a&&id(a.id)&&a.role===role&&Array.isArray(a.subjects)&&a.subjects.includes(subject),'Subject-scoped role required');}
const blockKinds=['explanation','worked-example','independent-practice','retrieval','misconception'] as const;
function validateBody(input:unknown):Lesson|Question{
 require(input&&typeof input==='object','Content body required');
 if((input as {kind?:unknown}).kind==='lesson'){
  const x=closed(input,['kind','blocks']);require(Array.isArray(x.blocks)&&x.blocks.length>=5&&x.blocks.length<=30,'Lesson needs structured blocks');
  const blocks=x.blocks.map(v=>{const b=closed(v,['kind','text']);require(typeof b.kind==='string'&&(blockKinds as readonly string[]).includes(b.kind)&&label(b.text),'Invalid lesson block');return {kind:b.kind as Block['kind'],text:b.text};});
  for(const k of blockKinds)require(blocks.some(b=>b.kind===k),'Missing lesson block: '+k);
  require(blocks.findIndex(b=>b.kind==='explanation')<blocks.findIndex(b=>b.kind==='worked-example')&&blocks.findIndex(b=>b.kind==='worked-example')<blocks.findIndex(b=>b.kind==='independent-practice'),'Explain, model and practise in sequence');
  return {kind:'lesson',blocks};
 }
 const q=closed(input,['kind','difficulty','stem','solution','answer']);require(q.kind==='question'&&(q.difficulty==='foundation'||q.difficulty==='application'||q.difficulty==='challenge')&&label(q.stem)&&label(q.solution,4000),'Invalid question');
 require(q.answer&&typeof q.answer==='object','Answer required');let answer:Question['answer'];
 if((q.answer as {type?:unknown}).type==='single-choice'){
  const a=closed(q.answer,['type','choices','correctId']);require(Array.isArray(a.choices)&&a.choices.length===4&&id(a.correctId),'Four choices and one correct ID required');
  const choices=a.choices.map(v=>{const c=closed(v,['id','text','rationale']);require(id(c.id)&&label(c.text,500)&&label(c.rationale,1000),'Invalid choice');return {id:c.id,text:c.text,rationale:c.rationale};});
  require(new Set(choices.map(c=>c.id)).size===4&&new Set(choices.map(c=>c.text.toLowerCase().replace(/\s+/g,' '))).size===4&&choices.some(c=>c.id===a.correctId),'Duplicate or invalid choices');
  answer={type:'single-choice',choices,correctId:a.correctId};
 }else{
  const a=closed(q.answer,['type','value']);require(a.type==='numeric'&&typeof a.value==='string'&&/^-?(?:0|[1-9]\d{0,11})(?:\.\d{0,7}[1-9])?$/.test(a.value)&&a.value!=='-0','Canonical finite decimal answer required');answer={type:'numeric',value:a.value};
 }
 return {kind:'question',difficulty:q.difficulty,stem:q.stem,solution:q.solution,answer};
}
export class ContentLibrary{
 #items=new Map<string,Revision[]>();#events:{id:string;version:number;revision:number;action:Action;actor:string}[]=[];
 #concepts:Map<string,Subject>;
 constructor(reference:Reference,validate:(r:Reference)=>Reference){const r=validate(reference);this.#concepts=new Map(r.concepts.map(c=>[c.id,c.subject]));}
 #validate(v:unknown):DraftInput&{subject:Subject}{
  const x=closed(v,['id','title','conceptIds','provenance','body']);require(id(x.id)&&label(x.title,160)&&Array.isArray(x.conceptIds)&&x.conceptIds.length>=1&&x.conceptIds.length<=12&&new Set(x.conceptIds).size===x.conceptIds.length&&x.conceptIds.every(c=>id(c)&&this.#concepts.has(c)),'Unknown or duplicate concept');
  const subject=this.#concepts.get(x.conceptIds[0])!;require(x.conceptIds.every(c=>this.#concepts.get(c)===subject),'One subject per content record');
  const p=closed(x.provenance,['kind','referenceCycle']);require(p.kind==='original-draft'&&p.referenceCycle===2026,'Only original historical-reference drafts supported');
  return {id:x.id,title:x.title,conceptIds:copy(x.conceptIds),provenance:{kind:'original-draft',referenceCycle:2026},body:validateBody(x.body),subject};
 }
 #write(x:Revision,action:Action,a:ContentActor){const list=this.#items.get(x.id)||[];this.#items.set(x.id,[...list,copy(x)]);this.#events.push({id:x.id,version:x.version,revision:x.revision,action,actor:a.id});return copy(x);}
 #latest(id:string){return this.#items.get(id)?.at(-1);}
 create(v:unknown,a:ContentActor){const x=this.#validate(v);auth(a,x.subject,'author');require(!this.#items.has(x.id),'Duplicate content ID');return this.#write({...x,version:1,revision:1,status:'draft',author:a.id},'create',a);}
 amend(v:unknown,expectedRevision:number,a:ContentActor){
  const x=this.#validate(v),prior=this.#latest(x.id);require(prior&&prior.revision===expectedRevision,'Unknown record or stale revision');
  auth(a,prior.subject,'author');require(x.subject===prior.subject&&x.body.kind===prior.body.kind,'Subject and content kind immutable');
  require(prior.status==='approved'||prior.status==='rejected'||prior.status==='withdrawn','Resolve pending review first');
  return this.#write({...x,version:prior.version+1,revision:prior.revision+1,status:'draft',author:a.id},'amend',a);
 }
 transition(id:string,expectedRevision:number,action:'submit'|'approve'|'reject'|'withdraw',a:ContentActor,note?:string){
  const current=this.#latest(id);require(current&&current.revision===expectedRevision,'Unknown record or stale revision');const x=copy(current);
  if(action==='submit'){auth(a,x.subject,'author');require(x.status==='draft'&&a.id===x.author&&note===undefined,'Draft author required');x.status='in_review';}
  else if(action==='approve'||action==='reject'){auth(a,x.subject,'reviewer');require(x.status==='in_review'&&a.id!==x.author&&label(note,1000),'Independent reviewer and review note required');x.status=action==='approve'?'approved':'rejected';x.reviewer=a.id;x.reviewNote=note;}
  else if(action==='withdraw'){auth(a,x.subject,'reviewer');require(x.status==='approved'&&a.id!==x.author&&label(note,1000),'Independent withdrawal reason required');x.status='withdrawn';x.reviewer=a.id;x.reviewNote=note;}
  else throw new Error('Unknown transition');
  x.revision++;return this.#write(x,action,a);
 }
 // Read only the requested current revision, or the current catalogue, without copying history or audit events.
 latestRevision(id:string){const row=this.#latest(id);return row?copy(row):undefined;}
 latestRevisions(){return copy([...this.#items.values()].map(v=>v.at(-1)!));}
 snapshot(){return copy({latest:[...this.#items.values()].map(v=>v.at(-1)!),history:[...this.#items.values()].flat(),events:this.#events});}
 readiness(id:string){const x=this.#latest(id);require(x,'Unknown content');return {id,version:x.version,reviewStatus:x.status,cycleVerified:false,publicationReady:false,reason:'Current syllabus reconciliation and authenticated faculty review pending'};}
 // No publication API and no student-facing answer projection.
}
