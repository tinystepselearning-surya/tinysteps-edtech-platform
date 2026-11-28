// Offline G1d contract fixtures. No production authorization, persistence or API registration.
type Ref<K extends string> = `sample-${K}-${string}`;
type Stage='opened'|'counselling'|'recommendation'|'referral-ready'|'referred'|'closed';
export type Payloads={
 intakeInquiry:{syntheticSubmissionReference:Ref<'submission'>;interestReference:Ref<'interest'>};
 qualifyLead:{leadReference:Ref<'lead'>;qualificationDecision:'qualified'|'closed'};
 openCase:{leadReference:Ref<'lead'>;intentReference:Ref<'intent'>};
 assignCase:{caseReference:Ref<'case'>;targetMembershipReference:Ref<'membership'>};
 recordRecommendation:{caseReference:Ref<'case'>;offeringReference:Ref<'offering'>;recommendationReference:Ref<'recommendation'>};
 transitionCase:{caseReference:Ref<'case'>;destinationState:Stage;decisionEvidenceReference:Ref<'decision'>};
 scheduleTask:{caseReference:Ref<'case'>;dueAt:string;taskType:'counselling-followup'|'document-followup'};
 completeTask:{taskReference:Ref<'task'>;outcomeReference:Ref<'outcome'>};
 requestVisit:{caseReference:Ref<'case'>;campusReference:Ref<'campus'>};
 submitApplication:{caseReference:Ref<'case'>;applicationEvidenceReference:Ref<'application'>};
 requestReferral:{caseReference:Ref<'case'>;destinationReference:Ref<'destination'>};
};
export type Command=keyof Payloads;
export type Role='acquisition'|'central-admissions'|'branch-manager'|'branch-counsellor'|'institution-manager'|'academy-counsellor';
type Rule={fields:Record<string,string>;roles:readonly Role[];revision:'create-only'|'existing'};
export const rules={
 intakeInquiry:{fields:{syntheticSubmissionReference:'submission',interestReference:'interest'},roles:['acquisition'],revision:'create-only'},
 qualifyLead:{fields:{leadReference:'lead',qualificationDecision:'qualification'},roles:['acquisition'],revision:'existing'},
 openCase:{fields:{leadReference:'lead',intentReference:'intent'},roles:['central-admissions'],revision:'existing'},
 assignCase:{fields:{caseReference:'case',targetMembershipReference:'membership'},roles:['central-admissions','branch-manager','institution-manager'],revision:'existing'},
 recordRecommendation:{fields:{caseReference:'case',offeringReference:'offering',recommendationReference:'recommendation'},roles:['central-admissions','branch-counsellor','academy-counsellor'],revision:'existing'},
 transitionCase:{fields:{caseReference:'case',destinationState:'stage',decisionEvidenceReference:'decision'},roles:['central-admissions','branch-counsellor','academy-counsellor'],revision:'existing'},
 scheduleTask:{fields:{caseReference:'case',dueAt:'instant',taskType:'taskType'},roles:['central-admissions','branch-counsellor','academy-counsellor'],revision:'existing'},
 completeTask:{fields:{taskReference:'task',outcomeReference:'outcome'},roles:['central-admissions','branch-counsellor','academy-counsellor'],revision:'existing'},
 requestVisit:{fields:{caseReference:'case',campusReference:'campus'},roles:['central-admissions','branch-counsellor'],revision:'existing'},
 submitApplication:{fields:{caseReference:'case',applicationEvidenceReference:'application'},roles:['central-admissions','branch-counsellor'],revision:'existing'},
 requestReferral:{fields:{caseReference:'case',destinationReference:'destination'},roles:['central-admissions','branch-counsellor','academy-counsellor'],revision:'existing'}
} as const satisfies Record<Command,Rule>;
const stages=['opened','counselling','recommendation','referral-ready','referred','closed'] as const;
function check(v:unknown,msg:string):asserts v{if(!v)throw Error(msg);}
function exact(v:unknown,keys:readonly string[]):Record<string,unknown>{
 check(v!==null&&typeof v==='object'&&!Array.isArray(v),'Object required');
 check(Object.getPrototypeOf(v)===Object.prototype||Object.getPrototypeOf(v)===null,'Plain object required');
 check(Reflect.ownKeys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k)),'Unknown or missing field');
 const out:Record<string,unknown>={};
 for(const k of keys){const d=Object.getOwnPropertyDescriptor(v,k)!;check('value' in d&&d.enumerable,'Plain data field required');out[k]=d.value;}
 return out;
}
const synthetic=(v:unknown,k:string):v is string=>typeof v==='string'&&new RegExp('^sample-'+k+'-[a-z0-9]{1,24}$').test(v);
const revision=(v:unknown):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=1;
function instant(v:unknown):v is string{
 if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(v))return false;
 const n=Date.parse(v);return Number.isFinite(n)&&new Date(n).toISOString()===v;
}
function validField(k:string,v:unknown){
 if(k==='instant')return instant(v);
 if(k==='stage')return (stages as readonly unknown[]).includes(v);
 if(k==='qualification')return v==='qualified'||v==='closed';
 if(k==='taskType')return v==='counselling-followup'||v==='document-followup';
 return synthetic(v,k);
}
export function parseCommand<K extends Command>(name:K,value:unknown):{contractVersion:1;idempotencyKey:string;expectedRevision:number|null;payload:Payloads[K]}{
 check(Object.hasOwn(rules,name),'Unknown command');
 const rule:Rule=rules[name],x=exact(value,['contractVersion','idempotencyKey','expectedRevision','payload']);
 check(x.contractVersion===1,'Unsupported version');check(synthetic(x.idempotencyKey,'request'),'Synthetic key required');
 check(rule.revision==='create-only'?x.expectedRevision===null:revision(x.expectedRevision),'Invalid revision');
 const p=exact(x.payload,Object.keys(rule.fields));
 for(const [f,k] of Object.entries(rule.fields))check(validField(k,p[f]),'Invalid '+f);
 return {contractVersion:1,idempotencyKey:x.idempotencyKey,expectedRevision:x.expectedRevision as number|null,payload:p as Payloads[K]};
}
export type Context={actor:string;tenant:string;organisation:string;campus:string|null;role:Role;funnel:'physical'|'online';membershipRevision:number;purpose:'admissions';serverTime:string};
export type Membership={actor:string;tenant:string;organisation:string;campus:string|null;role:Role;funnel:Context['funnel'];revision:number;active:boolean;startAt:string;endAt:string|null;delegated:boolean};
export type Resource={tenant:string;organisation:string;campus:string|null;funnel:Context['funnel'];assignedActor:string|null;revision:number};
export type Decision={candidate:boolean;reason:string;productionAuthorized:false};
const deny=(reason:string):Decision=>({candidate:false,reason,productionAuthorized:false});
const positive=(reason:string):Decision=>({candidate:true,reason,productionAuthorized:false});
// Fixture-only evaluation. All contexts, resources and memberships are supplied locally, not trusted server evidence.
export function reviewScope(name:Command,c:Context,m:Membership,r:Resource):Decision{
 if(!Object.hasOwn(rules,name)||!c||!m||!r)return deny('unknown-context');
 if(!synthetic(c.actor,'actor')||!synthetic(c.tenant,'tenant')||!synthetic(c.organisation,'org')||!(c.campus===null||synthetic(c.campus,'campus'))||!(r.campus===null||synthetic(r.campus,'campus'))||!instant(c.serverTime)||c.purpose!=='admissions'||!revision(c.membershipRevision)||!revision(r.revision))return deny('invalid-context');
 if(!instant(m.startAt)||!(m.endAt===null||instant(m.endAt))||m.active!==true||m.delegated!==true||m.startAt>c.serverTime||(m.endAt!==null&&c.serverTime>=m.endAt))return deny('inactive-or-undelegated');
 if(!['physical','online'].includes(c.funnel)||m.actor!==c.actor||m.tenant!==c.tenant||m.organisation!==c.organisation||m.campus!==c.campus||m.role!==c.role||m.funnel!==c.funnel||m.revision!==c.membershipRevision)return deny('membership-mismatch');
 const rule:Rule=rules[name];if(!rule.roles.includes(c.role))return deny('role-mismatch');
 if(r.tenant!==c.tenant||r.organisation!==c.organisation||r.funnel!==c.funnel)return deny('foreign-resource');
 if(c.funnel==='online'&&(c.campus!==null||r.campus!==null||name==='requestVisit'||name==='submitApplication'))return deny('online-campus-conflict');
 if(['branch-manager','branch-counsellor'].includes(c.role)&&(c.funnel!=='physical'||c.campus===null||c.campus!==r.campus))return deny('campus-mismatch');
 if(['acquisition','central-admissions','institution-manager','academy-counsellor'].includes(c.role)&&c.campus!==null)return deny('organisation-scope-mismatch');
 if(c.role==='institution-manager'&&c.funnel!=='physical'||c.role==='academy-counsellor'&&c.funnel!=='online')return deny('funnel-mismatch');
 if(['branch-counsellor','academy-counsellor'].includes(c.role)&&r.assignedActor!==c.actor)return deny('assignment-mismatch');
 return positive('synthetic-scope-match-only');
}
export function reviewTransition(from:unknown,to:unknown):Decision{
 const edges:Record<Stage,readonly Stage[]>={opened:['counselling','closed'],counselling:['recommendation','closed'],recommendation:['referral-ready','closed'],'referral-ready':['referred','closed'],referred:[],closed:[]};
 if(typeof from!=='string'||!Object.hasOwn(edges,from)||!edges[from as Stage].includes(to as Stage))return deny('transition-held-or-invalid');
 return positive('synthetic-transition-shape-only');
}
