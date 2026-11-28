// A04: synthetic inquiry workflow simulation. NOT a server endpoint or a production privacy boundary.
// No personal information, network, storage, analytics, actual consent or delivery.
import type {Page} from './catalogue';
export const noticeVersion='review-a04-v1';
export const contactTokens=['sample-household-a','sample-household-b','sample-household-c'] as const;
export const requestTokens=['sample-request-1','sample-request-2','sample-request-3','sample-request-4','sample-request-5','sample-request-6'] as const;
export const sources=['direct','organic-search','google-maps','paid-search','referral','walk-in'] as const;
export const campaigns=['none','sample-campus-campaign','sample-academy-campaign'] as const;
export const cycles=['2027-28','2028-29'] as const;
export const onlineCourses=['foundation','annual','crash'] as const;
export const exams=['school-stem','jee','neet','tg-eapcet'] as const;
export type Source=typeof sources[number];
export type Request={
 funnel:'campus'|'online'; campusId:string|null; pathway:string; courseKind:string|null;
 intent:'counselling'|'campus-visit'; cycle:typeof cycles[number]; contactToken:typeof contactTokens[number];
 requestToken:typeof requestTokens[number]; source:Source; campaign:typeof campaigns[number];
 consent:true;noticeVersion:typeof noticeVersion;
};
type Context={partnerId:string;pagePath:string;campusId:string|null;pathway:string|null};
export type Lead={id:string;partnerId:string;funnel:Request['funnel'];campusId:string|null;pathway:string;courseKind:string|null;intent:Request['intent'];cycle:Request['cycle'];contactToken:Request['contactToken'];source:Source;campaign:Request['campaign'];landingPath:string;queue:string;status:'new';noticeVersion:string;mode:'synthetic'};
const check=(v:unknown,msg:string)=>{if(!v)throw Error(msg);};
function member<T extends string>(values:readonly T[],value:unknown):value is T{return typeof value==='string'&&(values as readonly string[]).includes(value);}
export function inquiryContext(inventory:readonly Page[],path:string):Context{
 const p=inventory.find(p=>p.path===path);
 if(!p?.partner)throw Error('Institution route required');
 return {partnerId:p.partner.id,pagePath:p.path,campusId:p.campus?.id??null,pathway:p.programme?.slug??null};
}
const fields=['funnel','campusId','pathway','courseKind','intent','cycle','contactToken','requestToken','source','campaign','consent','noticeVersion'] as const;
export function validateInquiry(inventory:readonly Page[],contextPath:string,input:unknown):{context:Context;request:Request;queue:string}{
 const context=inquiryContext(inventory,contextPath);
 check(input!==null&&typeof input==='object'&&!Array.isArray(input),'Request object required');
 const x=input as Record<string,unknown>;
 check(Object.keys(x).length===fields.length&&fields.every(k=>Object.hasOwn(x,k)),'Unknown or missing request field');
 check(member(contactTokens,x.contactToken)&&member(requestTokens,x.requestToken),'Synthetic tokens only');
 check(x.consent===true&&x.noticeVersion===noticeVersion,'Current simulated consent required');
 check(member(cycles,x.cycle)&&member(sources,x.source)&&member(campaigns,x.campaign),'Invalid cycle or attribution');
 check(x.funnel==='campus'||x.funnel==='online','Invalid funnel');
 const partner=inventory.find(p=>p.path===context.pagePath)!.partner!;
 const allowedPathways=inventory.filter(p=>p.partner?.id===context.partnerId&&p.kind==='programme').map(p=>p.programme!.slug);
 let queue:string;
 if(x.funnel==='campus'){
  check(x.campusId===null||partner.campuses.some(c=>c.id===x.campusId),'Campus outside institution');
  check(!context.campusId||context.campusId===x.campusId,'Campus route mismatch');
  check(member(allowedPathways,x.pathway)||x.pathway==='undecided','Invalid campus pathway');
  check(!context.pathway||x.pathway===context.pathway,'Programme route mismatch');
  check(x.courseKind===null,'Campus request cannot select online course');
  check(x.intent==='counselling'||(x.intent==='campus-visit'&&x.campusId!==null),'Campus visit requires campus');
  check(x.campaign!=='sample-academy-campaign','Campaign belongs to online funnel');
  queue=partner.id+(x.campusId?':'+x.campusId:':central-admissions');
 }else{
  check(!context.campusId,'Campus route cannot originate online funnel');
  check(x.campusId===null&&x.intent==='counselling','Online requests cannot select campus or visit');
  check(member(exams,x.pathway)&&member(onlineCourses,x.courseKind),'Invalid online course');
  check((x.courseKind==='foundation')===(x.pathway==='school-stem'),'Incompatible online pathway and course');
  check(!context.pathway||context.pathway===x.pathway,'Programme route mismatch');
  check(x.source!=='walk-in'&&x.source!=='google-maps'&&x.campaign!=='sample-campus-campaign','Attribution not configured for online funnel');
  queue='academy:online-admissions';
 }
 return {context,request:structuredClone(x) as Request,queue};
}
// Preserve first-touch attribution on repeated inquiries. Scope identity by institution, funnel,
// campus, pathway, course kind, cycle and synthetic household. Distinct siblings cannot be inferred;
// production deduplication is a review/merge candidate, not automatic household suppression.
export class InquiryLab{
 #inventory:readonly Page[];
 constructor(inventory:readonly Page[]){this.#inventory=structuredClone(inventory);}
 #leads:Lead[]=[];
 #requests=new Map<string,{fingerprint:string;leadId:string}>();
 submit(path:string,input:unknown):{outcome:'created'|'duplicate'|'replayed';lead:Lead}{
  const {context,request:r,queue}=validateInquiry(this.#inventory,path,input);
  const scope=JSON.stringify([context.partnerId,r.requestToken]);
  const fingerprint=JSON.stringify([context.pagePath,...fields.map(k=>r[k])]);
  const old=this.#requests.get(scope);
  if(old){check(old.fingerprint===fingerprint,'Request token reused for different payload');return {outcome:'replayed',lead:structuredClone(this.#leads.find(l=>l.id===old.leadId)!)};}
  const existing=this.#leads.find(l=>l.partnerId===context.partnerId&&l.funnel===r.funnel&&l.campusId===r.campusId&&l.pathway===r.pathway&&l.courseKind===r.courseKind&&l.cycle===r.cycle&&l.contactToken===r.contactToken&&l.intent===r.intent);
  const lead:Lead=existing??{id:'sample-lead-'+(this.#leads.length+1),partnerId:context.partnerId,funnel:r.funnel,campusId:r.campusId,pathway:r.pathway,courseKind:r.courseKind,intent:r.intent,cycle:r.cycle,contactToken:r.contactToken,source:r.source,campaign:r.campaign,landingPath:context.pagePath,queue,status:'new',noticeVersion:r.noticeVersion,mode:'synthetic'};
  if(!existing)this.#leads.push(lead);
  this.#requests.set(scope,{fingerprint,leadId:lead.id});
  return {outcome:existing?'duplicate':'created',lead:structuredClone(lead)};
 }
 list(){return structuredClone(this.#leads);}
 reset(){this.#leads=[];this.#requests.clear();}
}
