// A05: local synthetic CRM; no authenticated principal or persistent security boundary.
import type {Lead} from './inquiry';
import type {Partner} from './catalogue';
export const reviewDate='2026-11-28';
export const followupDates=['2026-11-28','2026-11-29','2026-12-01','2026-12-04'] as const;
export const lossReasons=['not-interested','fee-concern','location-concern','other-institution','no-response','course-mismatch'] as const;
export type Stage='new'|'contacted'|'counselling'|'visit-scheduled'|'application-started'|'course-selected'|'payment-review'|'referral-ready'|'closed-lost';
type Actor={id:string;label:string;partnerId:string;funnel:Lead['funnel'];role:'manager'|'counsellor';queue:string|null};
export type CrmLead={inquiry:Lead;stage:Stage;assignee:string|null;revision:number;due:string|null;lossReason:typeof lossReasons[number]|null};
export type Audit={leadId:string;actorId:string;action:'intake'|'assign'|'transition'|'schedule'|'complete-followup';revision:number;detail:string;sequence:number};
const require=(v:unknown,msg:string)=>{if(!v)throw Error(msg);};
const terminal=(s:Stage)=>s==='referral-ready'||s==='closed-lost';
export function nextStages(funnel:Lead['funnel'],stage:Stage,campusId:string|null):Stage[]{
 const common:Partial<Record<Stage,Stage[]>>={new:['contacted'],'contacted':['counselling'],'application-started':['referral-ready'],'payment-review':['referral-ready'],'visit-scheduled':['application-started'],'course-selected':['payment-review']};
 if(terminal(stage))return [];
 const next=stage==='counselling'?(funnel==='campus'?(campusId?['visit-scheduled','application-started']:['application-started']):['course-selected']) as Stage[]:common[stage]??[];
 return [...next,'closed-lost'];
}
export function actorsFor(partner:Partner):Actor[]{
 const id=partner.id;const queues=[{id:id+':central-admissions',label:'Central admissions'},...partner.campuses.map(c=>({id:id+':'+c.id,label:c.name}))];
 return [{id:id+':manager',label:'Institution manager',partnerId:id,funnel:'campus',role:'manager',queue:null},
 {id:id+':academy-manager',label:'Academy manager (partner scope)',partnerId:id,funnel:'online',role:'manager',queue:null},
 ...queues.flatMap(q=>[1,2].map(n=>({id:q.id+':counsellor-'+n,label:q.label+' · Counsellor '+n,partnerId:id,funnel:'campus' as const,role:'counsellor' as const,queue:q.id}))),
 ...[1,2].map(n=>({id:id+':academy-counsellor-'+n,label:'Academy counsellor '+n,partnerId:id,funnel:'online' as const,role:'counsellor' as const,queue:'academy:online-admissions'}))];
}
export class CrmLab{
 #actors:Actor[];#rows=new Map<string,CrmLead>();#audit:Audit[]=[];
 constructor(partners:readonly Partner[]){this.#actors=structuredClone(partners.flatMap(actorsFor));require(new Set(this.#actors.map(a=>a.id)).size===this.#actors.length,'Duplicate actor');}
 #actor(id:string){const a=this.#actors.find(a=>a.id===id);if(!a)throw Error('Unknown simulated actor');return a;}
 #scope(a:Actor,l:CrmLead){return a.partnerId===l.inquiry.partnerId&&a.funnel===l.inquiry.funnel;}
 #visible(a:Actor,l:CrmLead){return this.#scope(a,l)&&(a.role==='manager'||(a.queue===l.inquiry.queue&&a.id===l.assignee));}
 #get(id:string,actorId:string,revision:number){const a=this.#actor(actorId),l=this.#rows.get(id);if(!l||!this.#visible(a,l))throw Error('Lead unavailable in selected scope');require(l.revision===revision,'Stale lead revision');return {a,l:structuredClone(l)};}
 #record(l:CrmLead,actorId:string,action:Audit['action'],detail:string){this.#rows.set(l.inquiry.id,structuredClone(l));this.#audit.push({leadId:l.inquiry.id,actorId,action,detail,revision:l.revision,sequence:this.#audit.length+1});return structuredClone(l);}
 // Only called with A04 synthetic results. This is not a trusted server intake.
 intake(lead:Lead){
  require(lead.mode==='synthetic'&&lead.status==='new','Synthetic new inquiry required');
  require(this.#actors.some(a=>a.partnerId===lead.partnerId&&a.funnel===lead.funnel&&a.queue===lead.queue),'Unknown queue');
  const old=this.#rows.get(lead.id);
  if(old){require(JSON.stringify(old.inquiry)===JSON.stringify(lead),'Conflicting inquiry identity');return structuredClone(old);}
  return this.#record({inquiry:structuredClone(lead),stage:'new',assignee:null,revision:1,due:null,lossReason:null},'synthetic-intake','intake','Inquiry routed');
 }
 list(actorId:string){const a=this.#actor(actorId);return [...this.#rows.values()].filter(l=>this.#visible(a,l)).map(l=>structuredClone(l));}
 history(actorId:string,id:string){const a=this.#actor(actorId),l=this.#rows.get(id);if(!l||!this.#visible(a,l))throw Error('Lead unavailable in selected scope');return structuredClone(this.#audit.filter(e=>e.leadId===id));}
 assignees(actorId:string,id:string){const a=this.#actor(actorId),l=this.#rows.get(id);if(!l||!this.#visible(a,l)||a.role!=='manager')return [];return this.#actors.filter(t=>t.role==='counsellor'&&this.#scope(t,l)&&t.queue===l.inquiry.queue).map(t=>({id:t.id,label:t.label}));}
 assign(actorId:string,id:string,revision:number,targetId:string){
  const {a,l}=this.#get(id,actorId,revision);require(a.role==='manager'&&!terminal(l.stage),'Manager assignment on active lead required');
  const t=this.#actor(targetId);require(t.role==='counsellor'&&this.#scope(t,l)&&t.queue===l.inquiry.queue,'Assignee outside lead queue');require(l.assignee!==t.id,'Already assigned');
  l.assignee=t.id;l.revision++;return this.#record(l,a.id,'assign',t.id);
 }
 transition(actorId:string,id:string,revision:number,next:Stage,reason?:string){
  const {a,l}=this.#get(id,actorId,revision);require(l.assignee!==null,'Assign lead first');
  require(nextStages(l.inquiry.funnel,l.stage,l.inquiry.campusId).includes(next),'Invalid stage transition');
  require(next==='closed-lost'?(lossReasons as readonly string[]).includes(reason??''):reason===undefined,'Valid loss reason required only for closure');
  const prev=l.stage;l.stage=next;l.lossReason=next==='closed-lost'?reason as CrmLead['lossReason']:null;if(terminal(next))l.due=null;l.revision++;
  return this.#record(l,a.id,'transition',prev+' → '+next+(reason?' · '+reason:''));
 }
 schedule(actorId:string,id:string,revision:number,due:string){
  const {a,l}=this.#get(id,actorId,revision);require(l.assignee&&!terminal(l.stage),'Assigned active lead required');require((followupDates as readonly string[]).includes(due),'Invalid synthetic due date');require(l.due!==due,'Follow-up already scheduled');
  l.due=due;l.revision++;return this.#record(l,a.id,'schedule',due);
 }
 completeFollowup(actorId:string,id:string,revision:number){
  const {a,l}=this.#get(id,actorId,revision);require(l.assignee&&l.due&&!terminal(l.stage),'Open follow-up required');const due=l.due!;l.due=null;l.revision++;return this.#record(l,a.id,'complete-followup',due);
 }
 reset(){this.#rows.clear();this.#audit=[];}
}
