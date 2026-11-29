// W06b local-only privacy lifecycle experiment. All identifiers are synthetic. No actual PII,
// legal consent, identity verification, approved retention, registry allocation or persistence.
import {createInquiryBoundary,type Grant} from './inquiry-boundary.ts';
import {IntakeExperiment} from './intake-experiment.ts';

type Scope={tenant:string;organisation:string;funnel:'physical'|'online'};
type Custodian=Scope&{id:string;revision:number;active:boolean};
type Contact={reference:string;submission:string;actorId:string;actorRevision:number;scope:Scope;adultCapacity:'adult-self'|'adult-guardian';channel:'phone'|'email';channelReference:string;createdAt:string;retainUntil:string};
type Consent={reference:string;contactReference:string;purpose:'admissions-response';noticeVersion:'review-v1';grantedAt:string;expiresAt:string;withdrawnAt:string|null;revision:number};
type RecordState={contact:Contact|null;scope:Scope;consent:Consent;erasedAt:string|null};
const ref=(v:unknown,k:string):v is string=>typeof v==='string'&&new RegExp('^sample-'+k+'-[a-z0-9]{1,24}$').test(v);
const time=(v:unknown):v is string=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString()===v;
const same=(a:Scope,b:Scope)=>a.tenant===b.tenant&&a.organisation===b.organisation&&a.funnel===b.funnel;
const validScope=(s:Scope)=>ref(s.tenant,'tenant')&&ref(s.organisation,'org')&&['physical','online'].includes(s.funnel);
function check(v:unknown,m:string):asserts v{if(!v)throw Error(m);}
function exact(v:object,keys:string[]){return v!==null&&typeof v==='object'&&Object.getPrototypeOf(v)===Object.prototype&&Reflect.ownKeys(v).length===keys.length&&keys.every(k=>{const d=Object.getOwnPropertyDescriptor(v,k);return !!d&&d.enumerable&&'value' in d;});}
const contactKeys=['reference','submission','actorId','actorRevision','scope','adultCapacity','channel','channelReference','createdAt','retainUntil'];
const consentKeys=['reference','contactReference','purpose','noticeVersion','grantedAt','expiresAt','withdrawnAt','revision'];
export class ProspectPrivacyExperiment{
 #records:RecordState[]=[];#custodians:Custodian[];#lastAt:string;
 constructor(custodians:readonly Custodian[],pairs:readonly {contact:Contact;consent:Consent}[],initialAt:string){
  check(time(initialAt)&&custodians.length<=25&&pairs.length<=25,'Invalid fixture capacity or time');
  check(custodians.every(a=>exact(a,['id','revision','active','tenant','organisation','funnel'])&&validScope(a)&&ref(a.id,'custodian')&&Number.isSafeInteger(a.revision)&&a.revision>=1&&typeof a.active==='boolean'),'Invalid custodian fixture');
  check(new Set(custodians.map(a=>a.id)).size===custodians.length,'Duplicate custodian');
  this.#custodians=structuredClone([...custodians]);this.#lastAt=initialAt;
  const tenants=new Map<string,string>();
  for(const a of custodians){check(!tenants.has(a.organisation)||tenants.get(a.organisation)===a.tenant,'Conflicting organisation scope');tenants.set(a.organisation,a.tenant);}
  for(const pair of pairs){
   check(exact(pair,['contact','consent']),'Invalid fixture pair');const {contact:c,consent:s}=pair;
   check(exact(c,contactKeys)&&exact(s,consentKeys)&&exact(c.scope,['tenant','organisation','funnel'])&&validScope(c.scope),'Invalid fixture fields');
   check(ref(c.reference,'contact')&&ref(c.submission,'submission')&&ref(c.actorId,'actor')&&Number.isSafeInteger(c.actorRevision)&&c.actorRevision>=1&&['adult-self','adult-guardian'].includes(c.adultCapacity)&&['phone','email'].includes(c.channel)&&ref(c.channelReference,'channel'),'Invalid contact fixture');
   check(time(c.createdAt)&&time(c.retainUntil)&&c.createdAt<=initialAt&&c.createdAt<c.retainUntil,'Invalid contact retention');
   check(ref(s.reference,'consent')&&s.contactReference===c.reference&&s.purpose==='admissions-response'&&s.noticeVersion==='review-v1'&&s.revision===1&&s.withdrawnAt===null&&time(s.grantedAt)&&time(s.expiresAt)&&c.createdAt<=s.grantedAt&&s.grantedAt<=initialAt&&s.grantedAt<s.expiresAt&&s.expiresAt<=c.retainUntil,'Invalid consent fixture');
   check(!tenants.has(c.scope.organisation)||tenants.get(c.scope.organisation)===c.scope.tenant,'Conflicting organisation scope');tenants.set(c.scope.organisation,c.scope.tenant);
   check(!this.#records.some(r=>r.consent.reference===s.reference||r.consent.contactReference===c.reference||r.contact?.submission===c.submission),'Duplicate contact or consent fixture');
   this.#records.push(structuredClone({contact:c,scope:c.scope,consent:s,erasedAt:null}));
  }
 }
 #currentTime(now:string){check(time(now)&&now>=this.#lastAt,'Invalid or stale observation');this.#lastAt=now;}
 #custodian(id:string,revision:number){const a=this.#custodians.find(x=>x.id===id&&x.active&&x.revision===revision);check(a,'Privacy fixture authority unavailable');return a;}
 #scoped(id:string,revision:number,consentRef:string){const a=this.#custodian(id,revision);const r=this.#records.find(x=>x.consent.reference===consentRef&&same(x.scope,a));check(r,'Privacy fixture unavailable');return r;}
 revokeCustodianForTest(id:string){const a=this.#custodians.find(x=>x.id===id&&x.active);check(a,'Custodian unavailable');a.active=false;a.revision++;}
 // Only a boolean crosses the intake boundary. No contact, scope or consent details reach public responses.
 permits(grant:Readonly<Grant>,now:string,lab:IntakeExperiment):boolean{
  this.#currentTime(now);
  const r=this.#records.find(x=>x.consent.reference===grant.consentReference),c=r?.contact,s=r?.consent;
  return !!(r&&c&&s&&r.erasedAt===null&&s.withdrawnAt===null&&s.grantedAt<=now&&now<s.expiresAt&&now<c.retainUntil&&c.submission===grant.submission&&c.actorId===grant.actorId&&c.actorRevision===grant.membershipRevision&&lab.matchesScopeForReview(grant.actorId,grant.membershipRevision,c.scope));
 }
 // Fixture-only privacy custodian operations; no real subject-access or self-service interface.
 withdraw(id:string,memberRevision:number,consentRef:string,expectedRevision:number,now:string){
  const r=this.#scoped(id,memberRevision,consentRef);this.#currentTime(now);
  check(r.consent.revision===expectedRevision&&r.consent.withdrawnAt===null&&r.erasedAt===null,'Stale or unavailable consent');
  r.consent={...r.consent,withdrawnAt:now,revision:expectedRevision+1};
  return {revision:r.consent.revision,productionAuthorized:false as const};
 }
 erase(id:string,memberRevision:number,consentRef:string,expectedRevision:number,now:string){
  const r=this.#scoped(id,memberRevision,consentRef);this.#currentTime(now);
  check(r.consent.revision===expectedRevision&&r.contact!==null&&r.erasedAt===null,'Stale or unavailable contact');
  check(r.consent.withdrawnAt!==null||now>=r.contact.retainUntil,'Erasure not eligible in fixture');
  // Retain only synthetic consent/history reference and scope; remove channel/contact payload.
  r.contact=null;r.erasedAt=now;r.consent={...r.consent,revision:expectedRevision+1};
  return {revision:r.consent.revision,productionAuthorized:false as const};
 }
 inspect(id:string,revision:number,consentRef:string,now:string){
  const r=this.#scoped(id,revision,consentRef);this.#currentTime(now);
  return {consentReference:r.consent.reference,revision:r.consent.revision,status:r.erasedAt!==null?'erased':r.consent.withdrawnAt!==null?'withdrawn':now>=r.consent.expiresAt?'expired':'active',contactRetained:r.contact!==null,productionAuthorized:false as const};
 }
}
export function createPrivacyBoundInquiryBoundary(lab:IntakeExperiment,grants:readonly Grant[],clock:()=>string,privacy:ProspectPrivacyExperiment){
 return createInquiryBoundary(lab,grants,clock,(g,now)=>privacy.permits(g,now,lab));
}
