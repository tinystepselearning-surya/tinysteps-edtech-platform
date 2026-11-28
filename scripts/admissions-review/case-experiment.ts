// G2b offline experiment: candidate ADC fields and UNALLOCATED assignment semantics.
// No runtime registration, real identity, persistent transaction, or registry adoption.
type Scope={tenant:string;organisation:string;funnel:'physical'|'online'};
type Role='central-admissions'|'institution-manager'|'branch-manager'|'branch-counsellor'|'academy-counsellor';
type Membership=Scope & {id:string;actor:string;role:Role;campus:string|null;revision:number;active:boolean;startAt:string;endAt:string|null};
type LeadFixture=Scope & {leadId:string;revision:number};
type CampusFixture={id:string;tenant:string;organisation:string};
type CaseRecord={admissionCaseId:string;tenantId:string;leadId:string;learnerProfileId:null;status:'opened';openedAt:string};
type CaseRow={record:CaseRecord;scope:Scope;campus:string|null;intent:string;revision:number};
type Assignment={id:string;caseReference:string;responsibleMembershipReference:string;effectiveStartAt:string;effectiveEndAt:string|null;decisionEvidenceReference:string};
type Audit={actorMembership:string;caseReference:string;action:'open'|'assign'|'reassign';at:string;revision:number;assignmentReference:string|null};
type Receipt={caseReference:string;revision:number;assignmentReference:string|null};
type State={cases:CaseRow[];assignments:Assignment[];audit:Audit[];receipts:{actorMembership:string;key:string;fingerprint:string;receipt:Receipt}[]};
const empty=():State=>({cases:[],assignments:[],audit:[],receipts:[]});
function check(v:unknown,msg:string):asserts v{if(!v)throw Error(msg);}
const ref=(v:unknown,k:string):v is string=>typeof v==='string'&&new RegExp('^sample-'+k+'-[a-z0-9]{1,24}$').test(v);
const rev=(v:unknown):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=1;
function instant(v:unknown):v is string{if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(v))return false;const n=Date.parse(v);return Number.isFinite(n)&&new Date(n).toISOString()===v;}
const same=(a:Scope,b:Scope)=>a.tenant===b.tenant&&a.organisation===b.organisation&&a.funnel===b.funnel;
const scopeOf=(s:Scope):Scope=>({tenant:s.tenant,organisation:s.organisation,funnel:s.funnel});
const validScope=(s:Scope)=>ref(s.tenant,'tenant')&&ref(s.organisation,'org')&&['physical','online'].includes(s.funnel);
function exact(v:unknown,keys:readonly string[]):Record<string,unknown>{
 check(v!==null&&typeof v==='object'&&!Array.isArray(v),'Plain command required');
 check(Object.getPrototypeOf(v)===Object.prototype||Object.getPrototypeOf(v)===null,'Plain command required');
 check(Reflect.ownKeys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k)),'Unexpected command fields');
 const x:Record<string,unknown>={};for(const k of keys){const d=Object.getOwnPropertyDescriptor(v,k)!;check('value' in d&&d.enumerable,'Data fields only');x[k]=d.value;}return x;
}
const effective=(m:Membership,now:string)=>m.active&&m.startAt<=now&&(m.endAt===null||now<m.endAt);
const manager=(m:Membership)=>['central-admissions','institution-manager','branch-manager'].includes(m.role);
export class CaseExperiment{
 #members:Membership[];#leads:LeadFixture[];#campuses:CampusFixture[];#state:State=empty();
 constructor(members:readonly Membership[],leads:readonly LeadFixture[],campuses:readonly CampusFixture[]){
  check(members.length>0&&members.length<=25&&leads.length<=25&&campuses.length<=25,'Fixture capacity');
  check(new Set(members.map(m=>m.id)).size===members.length&&new Set(leads.map(l=>l.leadId)).size===leads.length&&new Set(campuses.map(c=>c.id)).size===campuses.length,'Duplicate fixture identity');
  const orgs=new Map<string,string>();
  for(const x of [...members,...leads,...campuses]){check(ref(x.tenant,'tenant')&&ref(x.organisation,'org'),'Invalid fixture owner');check(!orgs.has(x.organisation)||orgs.get(x.organisation)===x.tenant,'Conflicting organisation owner');orgs.set(x.organisation,x.tenant);}
  check(campuses.every(c=>ref(c.id,'campus')),'Invalid fixture campus');
  check(leads.every(l=>validScope(l)&&ref(l.leadId,'lead')&&rev(l.revision)),'Invalid fixture lead');
  for(const m of members){
   check(validScope(m)&&ref(m.id,'membership')&&ref(m.actor,'actor')&&rev(m.revision)&&typeof m.active==='boolean'&&instant(m.startAt)&&(m.endAt===null||instant(m.endAt)&&m.startAt<m.endAt),'Invalid membership');
   check(['central-admissions','institution-manager','branch-manager','branch-counsellor','academy-counsellor'].includes(m.role),'Unknown fixture role');
   if(m.role==='branch-manager'||m.role==='branch-counsellor')check(m.funnel==='physical'&&campuses.some(c=>c.id===m.campus&&c.tenant===m.tenant&&c.organisation===m.organisation),'Invalid campus membership');
   else check(m.campus===null,'Unexpected campus membership');
   if(m.role==='institution-manager')check(m.funnel==='physical','Invalid institution scope');
   if(m.role==='academy-counsellor')check(m.funnel==='online','Invalid Academy scope');
  }
  this.#members=structuredClone([...members]);this.#leads=structuredClone([...leads]);this.#campuses=structuredClone([...campuses]);
 }
 #member(id:string,revision:number,now:string){
  check(instant(now),'Invalid fixture time');
  const last=this.#state.audit.at(-1);check(!last||now>=last.at,'Historical observation held');
  const m=this.#members.find(v=>v.id===id);
  check(m&&rev(revision)&&m.revision===revision&&effective(m,now),'Fixture membership unavailable');return m;
 }
 #managed(m:Membership,c:CaseRow){return manager(m)&&same(m,c.scope)&&(m.role!=='branch-manager'||m.campus===c.campus);}
 #replay(m:Membership,key:string,fingerprint:string){const old=this.#state.receipts.find(r=>r.actorMembership===m.id&&r.key===key);if(old){check(old.fingerprint===fingerprint,'Conflicting retry');return structuredClone(old.receipt);}return undefined;}
 #result(outcome:'created'|'assigned'|'reassigned'|'replayed',receipt:Receipt){return {outcome,receipt:structuredClone(receipt),productionAuthorized:false as const};}
 // Fixture harness control; not an IAM API.
 revokeForTest(id:string){const m=this.#members.find(v=>v.id===id);check(m&&m.active,'Fixture membership unavailable');m.active=false;m.revision++;}
 open(memberId:string,membershipRevision:number,now:string,input:unknown){
  const m=this.#member(memberId,membershipRevision,now);check(m.role==='central-admissions','Opening requires central admissions');
  const r=exact(input,['version','key','leadReference','expectedLeadRevision','intentReference','campusReference']);
  check(r.version===1&&ref(r.key,'request')&&ref(r.leadReference,'lead')&&rev(r.expectedLeadRevision)&&ref(r.intentReference,'intent'),'Invalid open command');
  const lead=this.#leads.find(l=>l.leadId===r.leadReference&&same(l,m));check(lead&&lead.revision===r.expectedLeadRevision,'Lead unavailable or stale');
  if(m.funnel==='online')check(r.campusReference===null,'Online campus forbidden');
  else check(ref(r.campusReference,'campus')&&this.#campuses.some(c=>c.id===r.campusReference&&c.tenant===m.tenant&&c.organisation===m.organisation),'Physical campus unavailable');
  const fp=JSON.stringify(['open',r]),old=this.#replay(m,r.key,fp);if(old)return this.#result('replayed',old);
  check(this.#state.cases.length<25,'Case capacity');
  // Provisional fixture guard only; not an approved case uniqueness policy.
  check(!this.#state.cases.some(c=>same(c.scope,m)&&c.record.leadId===lead.leadId&&c.intent===r.intentReference&&c.campus===r.campusReference),'Case intent already opened; review required');
  const next=structuredClone(this.#state),id='sample-case-'+(next.cases.length+1);
  next.cases.push({record:{admissionCaseId:id,tenantId:m.tenant,leadId:lead.leadId,learnerProfileId:null,status:'opened',openedAt:now},scope:scopeOf(m),campus:r.campusReference as string|null,intent:r.intentReference,revision:1});
  const receipt={caseReference:id,revision:1,assignmentReference:null};
  next.audit.push({actorMembership:m.id,caseReference:id,action:'open',at:now,revision:1,assignmentReference:null});
  next.receipts.push({actorMembership:m.id,key:r.key,fingerprint:fp,receipt});this.#state=next;
  return this.#result('created',receipt);
 }
 assign(memberId:string,membershipRevision:number,now:string,input:unknown){
  const m=this.#member(memberId,membershipRevision,now);check(manager(m),'Assignment requires manager');
  const r=exact(input,['version','key','caseReference','expectedCaseRevision','targetMembershipReference','expectedTargetRevision','decisionEvidenceReference']);
  check(r.version===1&&ref(r.key,'request')&&ref(r.caseReference,'case')&&rev(r.expectedCaseRevision)&&ref(r.targetMembershipReference,'membership')&&rev(r.expectedTargetRevision)&&ref(r.decisionEvidenceReference,'decision'),'Invalid assignment command');
  const c=this.#state.cases.find(x=>x.record.admissionCaseId===r.caseReference);check(c&&this.#managed(m,c),'Case unavailable');
  const target=this.#member(r.targetMembershipReference,r.expectedTargetRevision,now);
  check(same(c.scope,target)&&((c.scope.funnel==='physical'&&target.role==='branch-counsellor'&&target.campus===c.campus)||(c.scope.funnel==='online'&&target.role==='academy-counsellor'&&target.campus===null)),'Target outside eligible scope');
  const fp=JSON.stringify(['assign',r]),old=this.#replay(m,r.key,fp);if(old)return this.#result('replayed',old);
  check(c.revision===r.expectedCaseRevision,'Stale case revision');
  const previous=this.#state.assignments.find(a=>a.caseReference===r.caseReference&&a.effectiveEndAt===null);
  check(now>=c.record.openedAt&&(!previous||now>previous.effectiveStartAt),'Assignment time not monotonic');
  check(!previous||previous.responsibleMembershipReference!==target.id,'Already assigned');
  check(this.#state.assignments.length<50,'Assignment capacity');
  const next=structuredClone(this.#state),row=next.cases.find(x=>x.record.admissionCaseId===r.caseReference)!;
  if(previous)next.assignments.find(x=>x.id===previous.id)!.effectiveEndAt=now;
  const id='sample-assignment-'+(next.assignments.length+1);
  next.assignments.push({id,caseReference:row.record.admissionCaseId,responsibleMembershipReference:target.id,effectiveStartAt:now,effectiveEndAt:null,decisionEvidenceReference:r.decisionEvidenceReference});
  row.revision++;
  const receipt={caseReference:row.record.admissionCaseId,revision:row.revision,assignmentReference:id};
  next.audit.push({actorMembership:m.id,caseReference:row.record.admissionCaseId,action:previous?'reassign':'assign',at:now,revision:row.revision,assignmentReference:id});
  next.receipts.push({actorMembership:m.id,key:r.key,fingerprint:fp,receipt});this.#state=next;
  return this.#result(previous?'reassigned':'assigned',receipt);
 }
 inspect(memberId:string,membershipRevision:number,now:string){
  const m=this.#member(memberId,membershipRevision,now);
  const current=(id:string)=>this.#state.assignments.find(a=>a.caseReference===id&&a.effectiveEndAt===null&&a.effectiveStartAt<=now);
  const rows=this.#state.cases.filter(c=>c.record.openedAt<=now&&(this.#managed(m,c)||(!manager(m)&&same(m,c.scope)&&m.campus===c.campus&&current(c.record.admissionCaseId)?.responsibleMembershipReference===m.id)));
  const ids=new Set(rows.map(c=>c.record.admissionCaseId));
  return structuredClone({cases:rows,assignments:this.#state.assignments.filter(a=>ids.has(a.caseReference)&&a.effectiveStartAt<=now&&(manager(m)||a.effectiveEndAt===null)),audit:manager(m)?this.#state.audit.filter(a=>ids.has(a.caseReference)&&a.at<=now):[],productionAuthorized:false as const});
 }
}
