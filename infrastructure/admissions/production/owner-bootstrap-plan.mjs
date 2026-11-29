// P02.2: concrete candidate record shapes, no live write entry point.
import {randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
const binding=JSON.parse(readFileSync(new URL('./owner-bootstrap-binding.proposed.json',import.meta.url),'utf8'));
export const collections=Object.freeze({...binding.storageCandidates});
export const markerId=binding.bootstrapMarker;
const ensure=(x,m)=>{if(!x)throw Error(m);};
const id=()=>randomUUID();
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(x);
export function buildOwnerRecords({uid,displayName,at,ids}){
 ensure(typeof uid==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(uid),'Invalid owner UID');
 ensure(typeof displayName==='string'&&displayName.trim()===displayName&&displayName.length>=1&&displayName.length<=100&&!/[\u0000-\u001f\u007f]/.test(displayName),'Invalid owner name');
 ensure(at instanceof Date&&Number.isFinite(at.getTime()),'Invalid timestamp');
 const keys=['tenantId','organisationId','personId','authIdentityId','organisationMembershipId','tenantMembershipId','auditEventId','grantId'];
 const v=ids??Object.fromEntries(keys.map(k=>[k,id()]));
 ensure(Object.keys(v).length===keys.length&&keys.every(k=>uuid(v[k]))&&new Set(Object.values(v)).size===keys.length,'Invalid independent identifiers');
 const {tenantId,organisationId,personId,authIdentityId,organisationMembershipId,tenantMembershipId,auditEventId,grantId}=v;
 const audit={schemaVersion:1,createdAt:at,updatedAt:at,createdBy:personId,updatedBy:personId};
 const rec=(family,docId,data)=>({family,path:collections[family]+'/'+docId,data});
 return [
  rec('TEN',tenantId,{tenantId,name:binding.scopeLabels.tenant,status:'active'}),
  rec('ORG',organisationId,{organisationId,type:'company',name:binding.scopeLabels.organisation,status:'active',tenantId,...audit}),
  rec('PER',personId,{personId,kind:'adult',status:'active',displayName,...audit}),
  rec('AUT',authIdentityId,{authIdentityId,personId,provider:'firebase',providerSubject:uid,status:'active',...audit}),
  rec('MEM',organisationMembershipId,{organisationMembershipId,organisationId,personId,role:'member',status:'active',isPrimary:true,effectiveStartAt:at,effectiveEndAt:null,...audit}),
  rec('TMB',tenantMembershipId,{tenantMembershipId,tenantId,personId,status:'active',effectiveStartAt:at,effectiveEndAt:null}),
  rec('CFG',markerId,{configurationEntryId:markerId,scopeType:'platform',tenantId:null,configurationKey:markerId,revision:1,value:{tenantId,organisationId,personId,authIdentityId,organisationMembershipId,tenantMembershipId,auditEventId,grantId}}),
  rec('AUD',auditEventId,{auditEventId,scopeType:'tenant',tenantId,actorPersonId:personId,action:'admissions-owner-bootstrap',entityReference:grantId,occurredAt:at}),
  rec('ownerGrant',grantId,{grantId,tenantId,organisationId,personId,authIdentityId,permission:binding.ownerPermission,kind:'owner',status:'active',revision:1,createdAt:at})
 ];
}
export function checkPlan(records){
 ensure(Array.isArray(records)&&records.length===9,'Nine records required');
 const find=f=>{const rows=records.filter(r=>r.family===f);ensure(rows.length===1,'Missing or duplicate record '+f);return rows[0];};
 const m=find('CFG').data.value,a=find('AUT').data,p=find('PER').data,g=find('ownerGrant').data,o=find('ORG').data,t=find('TEN').data,mem=find('MEM').data,tm=find('TMB').data,ev=find('AUD').data;
 ensure(find('CFG').path===collections.CFG+'/'+markerId&&m.personId===p.personId&&m.authIdentityId===a.authIdentityId&&m.tenantId===t.tenantId&&m.organisationId===o.organisationId&&m.organisationMembershipId===mem.organisationMembershipId&&m.tenantMembershipId===tm.tenantMembershipId&&m.grantId===g.grantId&&m.auditEventId===ev.auditEventId&&o.tenantId===t.tenantId&&a.personId===p.personId&&mem.personId===p.personId&&mem.organisationId===o.organisationId&&tm.personId===p.personId&&tm.tenantId===t.tenantId&&g.personId===p.personId&&g.authIdentityId===a.authIdentityId&&g.tenantId===t.tenantId&&g.organisationId===o.organisationId&&g.permission===binding.ownerPermission&&g.kind==='owner'&&g.status==='active'&&ev.actorPersonId===p.personId&&ev.tenantId===t.tenantId&&ev.entityReference===g.grantId,'Owner record linkage conflict');
 ensure(records.every(r=>r.path.startsWith(collections[r.family]+'/')&&r.path.split('/').length===2)&&new Set(records.map(r=>r.path)).size===9,'Invalid storage path');
 return true;
}
// Production preflight cannot apply this plan. Only the isolated integration adapter can write.
export function assertProductionApplyBlocked(){
 ensure(binding.status==='PROPOSED_NOT_ALLOCATED'&&binding.productionAuthorized===false&&binding.approval.productionWrite===false,'Unexpected binding state: independent release implementation required');
 throw Error('Production bootstrap is blocked: storage binding and explicit release approval required');
}
