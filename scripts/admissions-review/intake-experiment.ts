// G2a: isolated, bounded, synchronous synthetic intake experiment.
// No canonical registry adoption, authentication, external contacts, database or runtime wiring.
type Scope={tenant:string;organisation:string;funnel:'physical'|'online'};
type Actor=Scope & {id:string;revision:number;active:boolean};
type Campaign=Scope & {id:string};
type Lead={leadId:string;tenantId:string;firstInquiryAt:string;lastInquiryAt:string;interestTrack:string;status:'new'};
type Inquiry={inquiryId:string;tenantId:string;leadId:string;receivedAt:string;campaignId:string|null;source:string|null};
type StoredLead={record:Lead;scope:Scope;revision:number};
type Receipt={leadId:string;inquiryId:string;leadRevision:number};
type Audit={actor:string;scope:Scope;leadId:string;inquiryId:string;revision:number;at:string};
type Request={version:1;key:string;submission:string;leadId:string|null;expectedRevision:number|null;interest:string;campaignId:string|null;source:string|null};
type State={leads:StoredLead[];inquiries:Inquiry[];receipts:{scope:Scope;actor:string;key:string;fingerprint:string;receipt:Receipt}[];submissions:{scope:Scope;id:string}[];audit:Audit[]};
const empty=():State=>({leads:[],inquiries:[],receipts:[],submissions:[],audit:[]});
function require(v:unknown,msg:string):asserts v{if(!v)throw Error(msg);}
function ref(v:unknown,kind:string):v is string{return typeof v==='string'&&new RegExp('^sample-'+kind+'-[a-z0-9]{1,24}$').test(v);}
const same=(a:Scope,b:Scope)=>a.tenant===b.tenant&&a.organisation===b.organisation&&a.funnel===b.funnel;
const scopeOf=(a:Scope):Scope=>({tenant:a.tenant,organisation:a.organisation,funnel:a.funnel});
function validScope(a:Scope){return ref(a.tenant,'tenant')&&ref(a.organisation,'org')&&['physical','online'].includes(a.funnel);}
function instant(v:unknown):v is string{if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(v))return false;const n=Date.parse(v);return Number.isFinite(n)&&new Date(n).toISOString()===v;}
function exact(value:unknown,keys:readonly string[]){
 require(value!==null&&typeof value==='object'&&!Array.isArray(value),'Request object required');
 require(Object.getPrototypeOf(value)===Object.prototype||Object.getPrototypeOf(value)===null,'Plain request required');
 require(Reflect.ownKeys(value).length===keys.length&&keys.every(k=>Object.hasOwn(value,k)),'Unexpected request fields');
 const result:Record<string,unknown>={};
 for(const k of keys){const d=Object.getOwnPropertyDescriptor(value,k)!;require('value' in d&&d.enumerable,'Data fields only');result[k]=d.value;}
 return result;
}
function parse(value:unknown):Request{
 const r=exact(value,['version','key','submission','leadId','expectedRevision','interest','campaignId','source']);
 require(r.version===1&&ref(r.key,'request')&&ref(r.submission,'submission')&&ref(r.interest,'interest'),'Invalid version or synthetic references');
 require(r.leadId===null? r.expectedRevision===null:ref(r.leadId,'lead')&&Number.isSafeInteger(r.expectedRevision)&&typeof r.expectedRevision==='number'&&r.expectedRevision>=1,'Invalid target revision');
 require(r.campaignId===null||ref(r.campaignId,'campaign'),'Invalid campaign');
 require(r.source===null||['direct','organic-search','paid-search','referral'].includes(r.source as string),'Invalid source');
 return r as Request;
}
export class IntakeExperiment{
 #actors:Actor[];#campaigns:Campaign[];#state:State=empty();
 constructor(actors:readonly Actor[],campaigns:readonly Campaign[]){
  require(actors.length>0&&actors.length<=25&&campaigns.length<=25,'Fixture capacity');
  require(actors.every(a=>validScope(a)&&ref(a.id,'actor')&&Number.isSafeInteger(a.revision)&&a.revision>=1&&typeof a.active==='boolean'),'Invalid fixture actor');
  require(campaigns.every(c=>validScope(c)&&ref(c.id,'campaign')),'Invalid fixture campaign');
  require(new Set(actors.map(a=>a.id)).size===actors.length&&new Set(campaigns.map(c=>c.id)).size===campaigns.length,'Duplicate fixture identity');
  // Organisation references cannot silently span tenants.
  const ownership=new Map<string,string>();
  for(const a of [...actors,...campaigns]){require(!ownership.has(a.organisation)||ownership.get(a.organisation)===a.tenant,'Conflicting organisation owner');ownership.set(a.organisation,a.tenant);}
  this.#actors=structuredClone([...actors]);this.#campaigns=structuredClone([...campaigns]);
 }
 #current(actorId:string,revision:number){
  const a=this.#actors.find(x=>x.id===actorId);
  require(a&&a.active&&a.revision===revision,'Fixture authority unavailable');return a;
 }
 // Local review scope predicate; does not expose actor membership or grant runtime access.
 matchesScopeForReview(actorId:string,revision:number,scope:Scope):boolean{
  try{return same(this.#current(actorId,revision),scope);}catch{return false;}
 }
 // Harness control only, not an authorization or membership API.
 revokeForTest(actorId:string){const a=this.#actors.find(x=>x.id===actorId);require(a&&a.active,'Fixture actor unavailable');a.active=false;a.revision++;}
 submit(actorId:string,membershipRevision:number,receivedAt:string,input:unknown):{outcome:'created'|'linked'|'replayed';receipt:Receipt;productionAuthorized:false}{
  const a=this.#current(actorId,membershipRevision),scope=scopeOf(a);require(instant(receivedAt),'Invalid fixture server time');
  const r=parse(input),fingerprint=JSON.stringify(r);
  // Authority is checked before receipt lookup. Time is fixture server observation, not client payload.
  const prior=this.#state.receipts.find(x=>same(x.scope,scope)&&x.actor===a.id&&x.key===r.key);
  if(prior){require(prior.fingerprint===fingerprint,'Conflicting retry');return {outcome:'replayed',receipt:structuredClone(prior.receipt),productionAuthorized:false};}
  require(!this.#state.submissions.some(x=>same(x.scope,scope)&&x.id===r.submission),'Submission already received; review required');
  require(this.#state.inquiries.length<25,'Fixture capacity reached');
  require(r.campaignId===null||this.#campaigns.some(c=>c.id===r.campaignId&&same(c,scope)),'Campaign unavailable');
  const existing=r.leadId===null?undefined:this.#state.leads.find(x=>x.record.leadId===r.leadId&&same(x.scope,scope));
  if(r.leadId!==null){require(existing&&existing.revision===r.expectedRevision,'Lead unavailable or stale');require(existing.record.interestTrack===r.interest,'Interest change held');require(receivedAt>=existing.record.lastInquiryAt,'Out-of-order observation held');}
  // All changes staged; one synchronous swap after validation. Not a durable transaction or concurrency proof.
  const next=structuredClone(this.#state);
  const leadId=existing?.record.leadId??'sample-lead-'+(next.leads.length+1);
  const inquiryId='sample-inquiry-'+(next.inquiries.length+1);
  const leadRevision=(existing?.revision??0)+1;
  const record:Lead=existing?{...existing.record,lastInquiryAt:receivedAt}:{leadId,tenantId:scope.tenant,firstInquiryAt:receivedAt,lastInquiryAt:receivedAt,interestTrack:r.interest,status:'new'};
  if(existing){const i=next.leads.findIndex(x=>x.record.leadId===leadId);next.leads[i]={record,scope,revision:leadRevision};}
  else next.leads.push({record,scope,revision:leadRevision});
  next.inquiries.push({inquiryId,tenantId:scope.tenant,leadId,receivedAt,campaignId:r.campaignId,source:r.source});
  const receipt={leadId,inquiryId,leadRevision};
  next.receipts.push({scope,actor:a.id,key:r.key,fingerprint,receipt});
  next.submissions.push({scope,id:r.submission});
  next.audit.push({actor:a.id,scope,leadId,inquiryId,revision:leadRevision,at:receivedAt});
  this.#state=next;
  return {outcome:existing?'linked':'created',receipt:structuredClone(receipt),productionAuthorized:false};
 }
 inspect(actorId:string,membershipRevision:number){
  const a=this.#current(actorId,membershipRevision);
  const leads=this.#state.leads.filter(x=>same(x.scope,a));const ids=new Set(leads.map(x=>x.record.leadId));
  return structuredClone({leads,inquiries:this.#state.inquiries.filter(x=>ids.has(x.leadId)),audit:this.#state.audit.filter(x=>same(x.scope,a)),productionAuthorized:false as const});
 }
}
