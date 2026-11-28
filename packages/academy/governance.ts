import type {Registry,Actor} from '../master-data/registry';
import type {OfferingDraft} from './catalogue';
type Phase='draft'|'in_review'|'approved';
type Review={status:Phase;revision:number;author:string;reviewer?:string};
export type Unit={id:string;subject:string;title:string;objectives:string[]};
export type Curriculum={id:string;programmeId:string;programmeRevision:number;version:number;units:Unit[];evidenceRef:string}&Review;
export type Offering=Omit<OfferingDraft,'status'|'revision'|'price'>&{curriculumId:string;curriculumVersion:number;programmeRevision:number}&Review;
export type Price={id:string;offeringId:string;version:number;currency:'INR';amountPaise:number;evidenceRef:string}&Review;
type Item=Curriculum|Offering|Price;
const key=/^[a-z][a-z0-9-]{2,63}$/;
function ensure(ok:unknown,message:string):asserts ok{if(!ok)throw new Error(message);}
function validId(x:unknown):x is string{return typeof x==='string'&&key.test(x);}
function label(x:unknown,max:number):x is string{return typeof x==='string'&&x.length>0&&x.length<=max&&x.trim()===x&&!/[<>\u0000-\u001f]/.test(x);}
function closed(x:unknown,fields:string[]):Record<string,unknown>{ensure(x&&typeof x==='object'&&!Array.isArray(x),'Object required');const v=x as Record<string,unknown>;ensure(Object.keys(v).every(k=>fields.includes(k)),'Unknown field');return v;}
function authority(a:Actor,role:Actor['role']){ensure(a&&validId(a.id)&&a.owner==='academy'&&a.role===role,'Academy role required');}
const copy=<T,>(x:T):T=>structuredClone(x);
export class AcademicGovernance{
 #curricula=new Map<string,Curriculum>();
 #offerings=new Map<string,Offering>();
 #prices=new Map<string,Price>();
 #events:{kind:string;id:string;revision:number;action:string;actor:string}[]=[];
 private readonly registry:Registry;
 private readonly draftOffering:(input:unknown,registry:Registry)=>OfferingDraft;
 constructor(registry:Registry,draftOffering:(input:unknown,registry:Registry)=>OfferingDraft){this.registry=registry;this.draftOffering=draftOffering;}
 #programme(id:string){const p=this.registry.candidatePublicFacts(id);ensure(p.kind==='programme','Approved programme required');return p;}
 #record<T extends Item>(map:Map<string,T>,x:T,kind:string,action:string,actor:Actor){map.set(x.id,copy(x));this.#events.push({kind,id:x.id,revision:x.revision,action,actor:actor.id});return copy(x);}
 #fresh<T extends Item>(map:Map<string,T>,id:string){ensure(!map.has(id),'Duplicate identifier');}
 #review<T extends Item>(map:Map<string,T>,id:string,revision:number,action:'submit'|'approve',a:Actor,kind:string,check:(x:T)=>void):T{
  const current=map.get(id);ensure(current&&current.revision===revision,'Unknown record or stale revision');
  const x=copy(current);
  if(action==='submit'){authority(a,'editor');ensure(x.status==='draft'&&a.id===x.author,'Draft author required');x.status='in_review';}
  else if(action==='approve'){authority(a,'reviewer');ensure(x.status==='in_review'&&a.id!==x.author,'Independent reviewer required');x.status='approved';x.reviewer=a.id;}
  else throw new Error('Invalid action');
  check(x);x.revision++;return this.#record(map,x,kind,action,a);
 }
 createCurriculum(input:unknown,a:Actor){
  authority(a,'editor');const x=closed(input,['id','programmeId','units','evidenceRef']);
  ensure(validId(x.id)&&validId(x.programmeId)&&validId(x.evidenceRef),'Invalid identifier or evidence');
  this.#fresh(this.#curricula,x.id);
  const p=this.#programme(x.programmeId);
  ensure(Array.isArray(x.units)&&x.units.length>0&&x.units.length<=100,'Curriculum units required');
  const units=x.units.map(value=>{const u=closed(value,['id','subject','title','objectives']);ensure(validId(u.id)&&typeof u.subject==='string'&&p.subjects?.includes(u.subject)&&label(u.title,120),'Invalid unit or subject');ensure(Array.isArray(u.objectives)&&u.objectives.length>0&&u.objectives.length<=20&&u.objectives.every(o=>label(o,240)),'Invalid objectives');return {id:u.id,subject:u.subject,title:u.title,objectives:copy(u.objectives) as string[]};});
  ensure(new Set(units.map(u=>u.id)).size===units.length,'Duplicate unit');
  const prior=[...this.#curricula.values()].filter(c=>c.programmeId===x.programmeId);
  ensure(prior.every(c=>c.status==='approved'),'Unresolved curriculum version');
  const version=Math.max(0,...prior.map(c=>c.version))+1;
  return this.#record(this.#curricula,{id:x.id,programmeId:x.programmeId,programmeRevision:p.revision,version,units,evidenceRef:x.evidenceRef,status:'draft',revision:1,author:a.id},'curriculum','create',a);
 }
 #validateCurriculum(x:Curriculum){const p=this.#programme(x.programmeId);ensure(p.revision===x.programmeRevision,'Programme revision changed');}
 reviewCurriculum(id:string,revision:number,action:'submit'|'approve',a:Actor){return this.#review(this.#curricula,id,revision,action,a,'curriculum',x=>this.#validateCurriculum(x));}
 #approvedCurriculum(id:string,programmeId:string){const c=this.#curricula.get(id);ensure(c?.status==='approved'&&c.programmeId===programmeId,'Approved matching curriculum required');this.#validateCurriculum(c);return c;}
 createOffering(input:unknown,curriculumId:string,a:Actor){
  authority(a,'editor');const d=this.draftOffering(input,this.registry);
  ensure(d.price===undefined,'Create a separate price version');this.#fresh(this.#offerings,d.id);
  const c=this.#approvedCurriculum(curriculumId,d.programmeId);
  const {price:_,...rest}=d;
  return this.#record(this.#offerings,{...rest,curriculumId,curriculumVersion:c.version,programmeRevision:c.programmeRevision,status:'draft',revision:1,author:a.id},'offering','create',a);
 }
 #validateOffering(x:Offering){const c=this.#approvedCurriculum(x.curriculumId,x.programmeId);ensure(c.version===x.curriculumVersion&&c.programmeRevision===x.programmeRevision,'Curriculum reference changed');}
 reviewOffering(id:string,revision:number,action:'submit'|'approve',a:Actor){return this.#review(this.#offerings,id,revision,action,a,'offering',x=>this.#validateOffering(x));}
 #approvedOffering(id:string){const o=this.#offerings.get(id);ensure(o?.status==='approved','Approved offering required');this.#validateOffering(o);return o;}
 createPrice(input:unknown,a:Actor){
  authority(a,'editor');const x=closed(input,['id','offeringId','currency','amountPaise','evidenceRef']);
  ensure(validId(x.id)&&validId(x.offeringId)&&validId(x.evidenceRef),'Invalid identifier or evidence');
  ensure(x.currency==='INR'&&typeof x.amountPaise==='number'&&Number.isSafeInteger(x.amountPaise)&&x.amountPaise>=0,'Invalid INR amount');
  this.#fresh(this.#prices,x.id);this.#approvedOffering(x.offeringId);
  const prior=[...this.#prices.values()].filter(p=>p.offeringId===x.offeringId);
  ensure(prior.every(p=>p.status==='approved'),'Unresolved price version');
  return this.#record(this.#prices,{id:x.id,offeringId:x.offeringId,version:Math.max(0,...prior.map(p=>p.version))+1,currency:'INR',amountPaise:x.amountPaise,evidenceRef:x.evidenceRef,status:'draft',revision:1,author:a.id},'price','create',a);
 }
 reviewPrice(id:string,revision:number,action:'submit'|'approve',a:Actor){return this.#review(this.#prices,id,revision,action,a,'price',x=>{this.#approvedOffering(x.offeringId);});}
 snapshot(){return copy({curricula:[...this.#curricula.values()],offerings:[...this.#offerings.values()],prices:[...this.#prices.values()],events:this.#events});}
 // Readiness projection only; does not authorize publication, sale or payment.
 candidateCatalogue(id:string){const o=this.#approvedOffering(id);const c=this.#approvedCurriculum(o.curriculumId,o.programmeId);const p=[...this.#prices.values()].filter(p=>p.offeringId===id&&p.status==='approved').sort((a,b)=>b.version-a.version)[0];ensure(p,'Approved price required');return copy({id:o.id,title:o.title,audience:o.audience,format:o.format,delivery:o.delivery,academicYear:o.academicYear,curriculum:{id:c.id,version:c.version,units:c.units},price:{id:p.id,version:p.version,currency:p.currency,amountPaise:p.amountPaise}});}
}
