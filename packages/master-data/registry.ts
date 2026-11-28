// Pure, dormant domain logic. This is not an authentication or persistence boundary.
export type Kind='partner'|'campus'|'faculty'|'programme';
export type Status='draft'|'in_review'|'approved'|'retired';
export type Division='admissions'|'academy';
export type RecordData={kind:Kind;id:string;name:string;owner:Division;partnerId?:string;campusId?:string;category?:string;subjects?:string[];evidenceRef?:string};
export type Entry=RecordData&{status:Status;revision:number;author:string;reviewer?:string};
export type Actor={id:string;owner:Division;role:'editor'|'reviewer'};
export type Audit={id:string;action:'create'|'submit'|'approve'|'retire';actor:string;revision:number};
const idPattern=/^[a-z][a-z0-9-]{2,63}$/;
const kinds=['partner','campus','faculty','programme'];
const categories={partner:['academic','institutional','both'],campus:['boys','girls','coeducational'],faculty:['teaching','academic-review'],programme:['school-stem','intermediate-mpc','intermediate-bipc','jee','jee-main','jee-advanced','neet','eapcet']};
const subjects=['mathematics','physics','chemistry','biology','science'];
function check(ok:unknown,message:string):asserts ok {if(!ok)throw new Error(message);}
function key(v:unknown):v is string{return typeof v==='string'&&idPattern.test(v);}
function clean(v:unknown,max:number):v is string{return typeof v==='string'&&v.trim()===v&&v.length>0&&v.length<=max&&!/[\u0000-\u001f<>]/.test(v);}
export function validateRecord(input:unknown):RecordData{
 check(input&&typeof input==='object'&&!Array.isArray(input),'Record required');
 const x=input as Record<string,unknown>;
 check(Object.keys(x).every(k=>['kind','id','name','owner','partnerId','campusId','category','subjects','evidenceRef'].includes(k)),'Unknown record field');
 check(typeof x.kind==='string'&&kinds.includes(x.kind),'Unknown kind');
 const kind=x.kind as Kind;
 check(key(x.id)&&clean(x.name,120),'Invalid identifier or name');
 check(x.owner===(kind==='partner'||kind==='campus'?'admissions':'academy'),'Wrong record owner');
 check(typeof x.category==='string'&&categories[kind].includes(x.category),'Invalid category');
 if(kind==='partner')check(x.partnerId===undefined&&x.campusId===undefined,'Partner cannot have parent');
 if(kind==='campus')check(key(x.partnerId)&&x.campusId===undefined,'Campus requires partner');
 if(kind==='faculty'||kind==='programme') {
   check(x.partnerId===undefined||key(x.partnerId),'Invalid partner reference');
   check(x.campusId===undefined,'Academy record cannot own campus');
   check(Array.isArray(x.subjects)&&x.subjects.length>0&&x.subjects.every(s=>typeof s==='string'&&subjects.includes(s))&&new Set(x.subjects).size===x.subjects.length,'Invalid subjects');
 }else check(x.subjects===undefined,'Unexpected subjects');
 if(x.evidenceRef!==undefined)check(key(x.evidenceRef),'Invalid evidence reference');
 return structuredClone(x) as RecordData;
}
export class Registry{
 #entries=new Map<string,Entry>();
 #audit:Audit[]=[];
 #authorize(actor:Actor,owner:Division,role:Actor['role']){
  check(actor&&key(actor.id)&&actor.owner===owner&&actor.role===role,'Access denied');
 }
 #parent(x:RecordData){
  if(x.partnerId){const p=this.#entries.get(x.partnerId);check(p?.kind==='partner'&&p.status==='approved','Approved partner required');if(x.kind==='campus')check(p.category!=='academic','Institutional partner required');else check(p.category!=='institutional','Academic partner required');}
 }
 #record(x:Entry,action:Audit['action'],actor:Actor){
  this.#entries.set(x.id,structuredClone(x));
  this.#audit.push({id:x.id,action,actor:actor.id,revision:x.revision});
  return structuredClone(x);
 }
 create(input:unknown,actor:Actor):Entry{
  const x=validateRecord(input);
  this.#authorize(actor,x.owner,'editor');
  check(!this.#entries.has(x.id),'Duplicate identifier');
  this.#parent(x);
  return this.#record({...x,status:'draft',revision:1,author:actor.id},'create',actor);
 }
 transition(id:string,revision:number,action:'submit'|'approve'|'retire',actor:Actor):Entry{
  const current=this.#entries.get(id);check(current,'Unknown record');
  check(Number.isInteger(revision)&&current.revision===revision,'Stale revision');
  const x=structuredClone(current);
  if(action==='submit'){
   this.#authorize(actor,x.owner,'editor');check(x.status==='draft','Invalid transition');check(actor.id===x.author,'Author required');check(x.evidenceRef,'Evidence reference required');this.#parent(x);x.status='in_review';
  }else if(action==='approve'){
   this.#authorize(actor,x.owner,'reviewer');check(x.status==='in_review','Invalid transition');check(actor.id!==x.author,'Independent reviewer required');this.#parent(x);x.status='approved';x.reviewer=actor.id;
  }else if(action==='retire'){
   this.#authorize(actor,x.owner,'reviewer');check(x.status==='approved','Invalid transition');check(![...this.#entries.values()].some(v=>v.partnerId===id&&v.status!=='retired'),'Dependent records must retire first');x.status='retired';
  }else throw new Error('Unknown action');
  x.revision++;return this.#record(x,action,actor);
 }
 // Local review only. Do not expose this as a public API or trust a client Actor.
 list(owner:Division){return [...this.#entries.values()].filter(x=>x.owner===owner).map(x=>structuredClone(x));}
 audit(){return structuredClone(this.#audit);}
 // Candidate projection for a future verified server publisher. No evidence or reviewer identifiers.
 candidatePublicFacts(id:string){
  const x=this.#entries.get(id);check(x?.status==='approved','Approved record required');
  this.#parent(x);
  check(x.kind!=='faculty','Faculty publication requires separate consent contract');
  return {id:x.id,kind:x.kind,name:x.name,category:x.category,partnerId:x.partnerId,subjects:x.subjects?.slice(),revision:x.revision};
 }
}
