// L1-06D: separate, held editorial activation contract. No credentials or cloud writes.
import {createHash} from 'node:crypto';
export const editorialActivationPath='config/admissions-editorial-activation-v1';
const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const need=ok=>{if(!ok)throw Error('Editorial activation unavailable');};
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(x);
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const instant=x=>typeof x==='string'&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x;
export const scopeBindingDigest=scope=>sha([scope.schemaVersion,scope.revision,scope.tenantId,scope.institutionOrganisationId,scope.platformOrganisationId,scope.partnershipId,scope.permission,scope.effectiveStartAt,scope.effectiveEndAt]);
export function verifyEditorialActivation(record,scope,now){
 need(exact(record,['schemaVersion','status','revision','scopeDigest','effectiveStartAt','effectiveEndAt','publicPublicationEnabled']));
 need(record.schemaVersion===1&&record.status==='active'&&Number.isSafeInteger(record.revision)&&record.revision>=1&&hex(record.scopeDigest)&&record.scopeDigest===scopeBindingDigest(scope)&&instant(now)&&instant(record.effectiveStartAt)&&record.effectiveStartAt<=now&&instant(record.effectiveEndAt)&&now<record.effectiveEndAt&&record.publicPublicationEnabled===false);
 return record.revision;
}
// No activation endpoint. Only a deterministic emergency-disable proposal for a trusted operator.
export function planEditorialDeactivation(record,expectedRevision){
 need(record?.schemaVersion===1&&['active','disabled'].includes(record.status)&&Number.isSafeInteger(record.revision)&&record.revision>=1&&record.revision===expectedRevision&&record.revision<Number.MAX_SAFE_INTEGER&&record.publicPublicationEnabled===false);
 if(record.status==='disabled')return {mode:'HELD_PLAN_ONLY',changed:false,next:structuredClone(record),productionAuthorized:false};
 return {mode:'HELD_PLAN_ONLY',changed:true,next:{...structuredClone(record),status:'disabled',revision:record.revision+1},productionAuthorized:false};
}
