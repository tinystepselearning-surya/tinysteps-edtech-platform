// Isolated CRM lifecycle fixture. No production authorization, storage or actual consent. Serialized single-process simulation only.
function invariant(ok,message){if(!ok)throw Error(message)}

function closed(value,keys){
 invariant(value!==null&&typeof value==="object"&&!Array.isArray(value)&&[Object.prototype,null].includes(Object.getPrototypeOf(value)),"plain fixture required");
 invariant(Reflect.ownKeys(value).length===keys.length&&keys.every(k=>Object.hasOwn(value,k)),"fixture fields");
 const out={};for(const k of keys){const d=Object.getOwnPropertyDescriptor(value,k);invariant(d.enumerable&&Object.hasOwn(d,"value"),"fixture data only");out[k]=d.value}return out
}

function ref(v,k){return typeof v==="string"&&new RegExp("^sample-"+k+"-[a-z0-9]{1,24}$").test(v)}

function instant(v){return typeof v==="string"&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString()===v}

function rev(v){return Number.isSafeInteger(v)&&v>=1}

function scopeTuple(value){
 const s=closed(value,["tenant","organisation","funnel","campus"]);
 invariant(ref(s.tenant,"tenant")&&ref(s.organisation,"org")&&["physical","online"].includes(s.funnel)&&(s.campus===null||ref(s.campus,"campus"))&&!(s.funnel==="online"&&s.campus!==null),"scope invalid");
 return [s.tenant,s.organisation,s.funnel,s.campus]
}

function createLifecycleFixture(scope,initialGeneration=1){
 const partition=JSON.stringify(scopeTuple(scope));invariant(rev(initialGeneration),"generation invalid");
 let state={generation:initialGeneration,leads:new Map(),prospects:new Map(),consents:new Map(),inquiries:new Map(),cases:new Map(),receipts:new Map(),events:[]};
 const roles={consent:"acquisition",intake:"acquisition",qualify:"acquisition",open:"central-admissions"};
 const fields={consent:["contact","decision","notice"],intake:["receipt","inquiry","lead","prospect","family","contact","interest","cycle","mode","receivedAt","expiresAt"],qualify:["lead","decision","evidence"],open:["lead","caseId","offering","cycle","evidence"]};
 const interests=["jee-main","jee-advanced","neet-ug","tg-eapcet","ap-eapcet","mpc","bipc","mec","cec","school-stem","undecided"];
 function action(input,authority,asOf){
  const a=closed(authority,["scope","actor","role","active","generation","startAt","endAt"]);
  const e=closed(input,["kind","operation","expectedRevision","payload"]);
  invariant(Object.hasOwn(roles,e.kind)&&ref(e.operation,"request"),"unknown fixture operation");
  invariant(instant(asOf)&&JSON.stringify(scopeTuple(a.scope))===partition&&ref(a.actor,"actor")&&a.role===roles[e.kind]&&a.active===true&&a.generation===state.generation&&instant(a.startAt)&&a.startAt<=asOf&&(a.endAt===null||instant(a.endAt)&&asOf<a.endAt),"current fixture authority required");
  const p=closed(e.payload,fields[e.kind]);const checkRef=(k,type=k)=>invariant(ref(p[k],type),"invalid "+k);
  if(e.kind==="consent"){checkRef("contact");checkRef("notice");invariant(["granted","withdrawn"].includes(p.decision),"invalid decision")}
  if(e.kind==="intake"){for(const k of ["receipt","inquiry","lead","prospect","contact","cycle"])checkRef(k);invariant(p.family===null||ref(p.family,"family"),"invalid family");invariant(interests.includes(p.interest)&&["new","repeat","distinct-prospect","new-cycle"].includes(p.mode),"invalid intake mode");invariant(instant(p.receivedAt)&&instant(p.expiresAt)&&p.receivedAt<=asOf&&asOf<p.expiresAt,"receipt expired or future")}
  if(e.kind==="qualify"){checkRef("lead");checkRef("evidence","decision");invariant(["qualified","closed"].includes(p.decision),"invalid qualification")}
  if(e.kind==="open"){checkRef("lead");checkRef("caseId","case");checkRef("offering");checkRef("cycle");checkRef("evidence","decision")}
  invariant(e.expectedRevision===null||rev(e.expectedRevision),"invalid expected revision");
  const key=JSON.stringify([partition,a.actor,e.kind,e.operation]);const signature=JSON.stringify([e.expectedRevision,p]);
  const old=state.receipts.get(key);
  if(old){invariant(old.signature===signature,"operation conflict");invariant(asOf>=old.committedAt,"clock regression");return Object.freeze({...old.result,replayed:true})}
  const next={...state,leads:new Map(state.leads),prospects:new Map(state.prospects),consents:new Map(state.consents),inquiries:new Map(state.inquiries),cases:new Map(state.cases),receipts:new Map(state.receipts),events:[...state.events]};
  let target,revision;
  const currentConsent=contact=>{const c=state.consents.get(contact);return c?.decision==="granted"&&c.at<=asOf};
  if(e.kind==="consent"){
   const c=state.consents.get(p.contact);invariant(e.expectedRevision===(c?.revision??null),"consent revision mismatch");
   invariant(!c||asOf>=c.at,"consent chronology");invariant(p.decision!=="withdrawn"||c?.decision==="granted","no grant to withdraw");
   invariant(!c||c.decision!==p.decision,"unchanged consent");
   revision=(c?.revision??0)+1;target=p.contact;next.consents.set(target,{decision:p.decision,notice:p.notice,at:asOf,revision});
  }else if(e.kind==="intake"){
   invariant(currentConsent(p.contact),"callback consent unavailable");
   const consent=state.consents.get(p.contact);invariant(consent.at<=p.receivedAt,"receipt precedes current consent");
   invariant(!state.inquiries.has(p.receipt)&&![...state.inquiries.values()].some(i=>i.inquiry===p.inquiry),"duplicate receipt or inquiry");
   const l=state.leads.get(p.lead),prospect=state.prospects.get(p.prospect);
   if(p.mode==="repeat"){
    invariant(l&&prospect&&l.status==="received"&&l.revision===e.expectedRevision&&l.prospect===p.prospect&&l.interest===p.interest&&l.cycle===p.cycle&&prospect.contact===p.contact&&prospect.family===p.family&&p.receivedAt>=l.lastAt,"repeat mismatch");
    revision=l.revision+1;next.leads.set(p.lead,{...l,revision,lastAt:p.receivedAt});
   }else{
    invariant(!l&&e.expectedRevision===null,"new lead conflict");
    const related=[...state.prospects.entries()].filter(([,x])=>x.contact===p.contact||(p.family!==null&&x.family===p.family));
    if(p.mode==="new"){invariant(!prospect&&related.length===0,"explicit identity review required")}
    if(p.mode==="distinct-prospect"){invariant(!prospect&&related.length>0,"distinct prospect evidence required")}
    if(p.mode==="new-cycle"){invariant(prospect&&prospect.contact===p.contact&&prospect.family===p.family&&![...state.leads.values()].some(x=>x.prospect===p.prospect&&x.cycle===p.cycle),"new cycle conflict")}
    if(!prospect)next.prospects.set(p.prospect,{contact:p.contact,family:p.family});
    revision=1;next.leads.set(p.lead,{prospect:p.prospect,interest:p.interest,cycle:p.cycle,status:"received",revision,firstAt:p.receivedAt,lastAt:p.receivedAt});
   }
   next.inquiries.set(p.receipt,{inquiry:p.inquiry,lead:p.lead,at:p.receivedAt});target=p.lead;
  }else if(e.kind==="qualify"){
   const l=state.leads.get(p.lead);invariant(l&&l.revision===e.expectedRevision&&l.status==="received"&&l.lastAt<=asOf,"qualification state or revision");
   if(p.decision==="qualified")invariant(l.interest!=="undecided"&&currentConsent(state.prospects.get(l.prospect).contact),"qualification prerequisites");
   revision=l.revision+1;target=p.lead;next.leads.set(target,{...l,status:p.decision,revision,qualificationEvidence:p.evidence,qualifiedAt:asOf});
  }else{
   const l=state.leads.get(p.lead);invariant(l&&l.status==="qualified"&&l.revision===e.expectedRevision&&l.cycle===p.cycle&&l.qualificationEvidence===p.evidence&&l.qualifiedAt<=asOf&&l.lastAt<=asOf&&currentConsent(state.prospects.get(l.prospect).contact),"case prerequisites");
   invariant(!state.cases.has(p.caseId)&&![...state.cases.values()].some(c=>c.lead===p.lead||c.prospect===l.prospect&&c.offering===p.offering&&c.cycle===p.cycle),"case uniqueness");
   target=p.caseId;revision=1;next.cases.set(target,{lead:p.lead,prospect:l.prospect,offering:p.offering,cycle:p.cycle,stage:"opened",revision});
  }
  invariant(rev(revision),"revision overflow");
  const result=Object.freeze({target,revision,replayed:false,productionAuthorized:false,marketingAuthorized:false,admissionConfirmed:false});
  next.events.push(Object.freeze({kind:e.kind,target,revision,actor:a.actor,at:asOf,operation:e.operation}));
  next.receipts.set(key,{signature,result,committedAt:asOf});
  state=next;return result
 }
 function advanceGeneration(value){invariant(rev(value)&&value>state.generation,"generation must increase");state={...state,generation:value}}
 function counts(){return Object.freeze({prospects:state.prospects.size,leads:state.leads.size,inquiries:state.inquiries.size,cases:state.cases.size,consents:state.consents.size,receipts:state.receipts.size,events:state.events.length})}
 return Object.freeze({action,advanceGeneration,counts})
}
export {createLifecycleFixture};
