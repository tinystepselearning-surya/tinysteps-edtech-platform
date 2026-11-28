// W06d.1: bounded staff administration experiment, not deployed Auth or Firestore authority.
// Existing OS identity semantics are candidates; admissions-specific grants are unallocated.
const roles=Object.freeze(['acquisition','central-admissions','branch-manager','branch-counsellor','institution-manager','academy-counsellor']);
export {roles};
const ref=(x,k)=>typeof x==='string'&&new RegExp('^sample-'+k+'-[a-z0-9]{1,24}$').test(x);
const revision=x=>Number.isSafeInteger(x)&&x>=1;
const instant=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x;
const need=(ok,message)=>{if(!ok)throw Error(message);};
const exact=(x,keys)=>x&&Object.getPrototypeOf(x)===Object.prototype&&Reflect.ownKeys(x).length===keys.length&&keys.every(k=>{const d=Object.getOwnPropertyDescriptor(x,k);return d?.enumerable&&'value'in d;});
const same=(a,b)=>a.tenant===b.tenant&&a.organisation===b.organisation;
const scope=x=>({tenant:x.tenant,organisation:x.organisation});
const validScope=x=>ref(x.tenant,'tenant')&&ref(x.organisation,'org');
const fields={create:['displayName'],rename:['personId','expectedRevision','displayName'],map:['personId','expectedRevision','role','campus','funnel'],unmap:['personId','expectedRevision','assignmentId'],activate:['personId','expectedRevision'],suspend:['personId','expectedRevision'],restore:['personId','expectedRevision'],archive:['personId','expectedRevision']};
const sampleName=x=>typeof x==='string'&&/^Sample Staff [A-Z][A-Za-z0-9 -]{0,39}$/.test(x);
export class StaffAdministrationExperiment{
 #admins;#campuses;#state={people:[],loginPlans:[],memberships:[],assignments:[],audit:[],receipts:[]};#lastAt;
 constructor(admins,campuses,now){
  need(instant(now)&&Array.isArray(admins)&&admins.length>0&&admins.length<=25&&Array.isArray(campuses)&&campuses.length<=25,'Invalid fixtures');
  need(admins.every(a=>exact(a,['id','tenant','organisation','active','revision'])&&ref(a.id,'admin')&&validScope(a)&&typeof a.active==='boolean'&&revision(a.revision)),'Invalid admin');
  need(campuses.every(c=>exact(c,['id','tenant','organisation'])&&ref(c.id,'campus')&&validScope(c)),'Invalid campus');
  need(new Set(admins.map(a=>a.id)).size===admins.length&&new Set(campuses.map(c=>c.id)).size===campuses.length,'Duplicate fixture');
  const owners=new Map();for(const x of [...admins,...campuses]){need(!owners.has(x.organisation)||owners.get(x.organisation)===x.tenant,'Conflicting ownership');owners.set(x.organisation,x.tenant);}
  this.#admins=structuredClone(admins);this.#campuses=structuredClone(campuses);this.#lastAt=now;
 }
 #admin(id,rev){const a=this.#admins.find(x=>x.id===id&&x.active&&x.revision===rev);need(a,'Administration unavailable');return a;}
 revokeForTest(id){const a=this.#admins.find(x=>x.id===id&&x.active);need(a,'Admin unavailable');a.active=false;a.revision++;}
 execute(id,rev,now,input){
  const a=this.#admin(id,rev);
  need(instant(now)&&now>=this.#lastAt,'Invalid observation');
  need(input&&Object.getPrototypeOf(input)===Object.prototype,'Invalid command');
  const action=Object.getOwnPropertyDescriptor(input,'action')?.value;
  need(Object.hasOwn(fields,action)&&exact(input,['version','key','action',...fields[action]])&&input.version===1&&ref(input.key,'request'),'Unexpected command');
  if(action==='create'||action==='rename')need(sampleName(input.displayName),'Sample name required');
  if(action!=='create')need(ref(input.personId,'person')&&revision(input.expectedRevision),'Invalid target');
  if(action==='map'){
   need(roles.includes(input.role)&&['physical','online'].includes(input.funnel),'Unknown role or funnel');
   const branch=['branch-manager','branch-counsellor'].includes(input.role);
   need(branch?input.funnel==='physical'&&this.#campuses.some(c=>c.id===input.campus&&same(c,a)):input.campus===null,'Campus scope invalid');
   need(input.role==='academy-counsellor'?input.funnel==='online':(['institution-manager','branch-manager','branch-counsellor'].includes(input.role)?input.funnel==='physical':true),'Role/funnel invalid');
  }
  if(action==='unmap')need(ref(input.assignmentId,'assignment'),'Invalid assignment');
  const fingerprint=JSON.stringify(Object.fromEntries(['version','key','action',...fields[action]].map(k=>[k,input[k]])));
  const prior=this.#state.receipts.find(r=>r.admin===id&&r.key===input.key);
  if(prior){need(prior.fingerprint===fingerprint,'Conflicting replay');this.#lastAt=now;return structuredClone(prior.result);}
  need(this.#state.audit.length<150,'Audit capacity');
  const next=structuredClone(this.#state);let person;
  if(action==='create'){
   need(next.people.length<25,'Staff capacity');
   const n=next.people.length+1;
   person={personId:'sample-person-'+n,kind:'adult',displayName:input.displayName,status:'active',revision:1,...scope(a)};
   next.people.push(person);
   // No Firebase UID fabricated. Login plan is a pending provider operation, not an AUT record.
   next.loginPlans.push({id:'sample-login-'+n,personId:person.personId,state:'invite-pending'});
   next.memberships.push({id:'sample-membership-'+n,personId:person.personId,...scope(a),state:'active',startAt:now,endAt:null});
  }else{
   person=next.people.find(x=>x.personId===input.personId&&same(x,a));
   need(person&&person.revision===input.expectedRevision&&person.status!=='archived','Target unavailable or stale');
   const login=next.loginPlans.find(x=>x.personId===person.personId);
   const member=next.memberships.find(x=>x.personId===person.personId);
   const assigned=next.assignments.filter(x=>x.personId===person.personId&&x.endAt===null);
   if(action==='rename')person.displayName=input.displayName;
   if(action==='map'){
    need(person.status==='active'&&member.state==='active','Staff inactive');
    need(next.assignments.length<50&&!assigned.some(x=>x.role===input.role&&x.campus===input.campus&&x.funnel===input.funnel),'Duplicate or full mapping');
    next.assignments.push({id:'sample-assignment-'+(next.assignments.length+1),personId:person.personId,...scope(a),role:input.role,campus:input.campus,funnel:input.funnel,startAt:now,endAt:null});
   }
   if(action==='unmap'){
    const x=assigned.find(x=>x.id===input.assignmentId);need(x,'Assignment unavailable');need(now>=x.startAt,'Invalid time');x.endAt=now;
   }
   if(action==='activate'){need(person.status==='active'&&login.state==='invite-pending'&&assigned.length>0,'Cannot activate');login.state='sample-active';}
   if(action==='suspend'){need(person.status==='active','Already inactive');person.status='suspended';login.state='disabled';}
   if(action==='restore'){need(person.status==='suspended','Not suspended');person.status='active';login.state='invite-pending';}
   if(action==='archive'){person.status='archived';login.state='archived';member.state='inactive';member.endAt=now;for(const x of assigned)x.endAt=now;}
   person.revision++;
  }
  const result={personId:person.personId,revision:person.revision,productionAuthorized:false};
  next.audit.push({actor:id,scope:scope(a),action,entityReference:person.personId,revision:person.revision,occurredAt:now});
  next.receipts.push({admin:id,key:input.key,fingerprint,result});
  this.#state=next;this.#lastAt=now;return structuredClone(result);
 }
 list(id,rev){
  const a=this.#admin(id,rev),people=this.#state.people.filter(p=>same(p,a)),ids=new Set(people.map(p=>p.personId));
  return structuredClone({people,loginPlans:this.#state.loginPlans.filter(x=>ids.has(x.personId)),memberships:this.#state.memberships.filter(x=>ids.has(x.personId)),assignments:this.#state.assignments.filter(x=>ids.has(x.personId)),audit:this.#state.audit.filter(x=>same(x.scope,a)),productionAuthorized:false});
 }
 accessForReview(id,rev,personId){
  const s=this.list(id,rev);const p=s.people.find(x=>x.personId===personId);
  return p?.status==='active'&&s.loginPlans.some(x=>x.personId===personId&&x.state==='sample-active')&&s.memberships.some(x=>x.personId===personId&&x.state==='active')?s.assignments.filter(x=>x.personId===personId&&x.endAt===null):[];
 }
}
