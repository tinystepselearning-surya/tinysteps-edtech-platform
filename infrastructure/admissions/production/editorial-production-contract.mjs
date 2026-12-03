// L1-06B proposed scope contract. No actual scope binding, registry allocation or authority is created.
import {collections as logical,createEditorialProductionContractCore,createEditorialContractRehearsalCore} from '../emulator/editorial-founder-service.mjs';
import {readFileSync} from 'node:fs';
import {editorialActivationPath,verifyEditorialActivation} from './editorial-activation-contract.mjs';
const config=JSON.parse(readFileSync(new URL('./editorial-release-preparation.json',import.meta.url),'utf8'));
const names=Object.freeze({...config.proposedCollections});
export const productionEditorialCollections=names;
export const proposedScopePath='config/admissions-editorial-scope-v1';
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v);
const requireThat=ok=>{if(!ok)throw Error('Editorial contract unavailable');};
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const instant=x=>typeof x==='string'&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x;
const active=(x,now)=>x?.status==='active'&&instant(x.effectiveStartAt)&&x.effectiveStartAt<=now&&(x.effectiveEndAt===null||(instant(x.effectiveEndAt)&&now<x.effectiveEndAt));
const readCanonical=new Set(['tenants','organisations','people','authIdentities','organisationMemberships','tenantMemberships','schoolPartnerships']);
const mapped=new Map(Object.keys(logical).map(k=>[logical[k],names[k]]));
const writable=new Set([logical.articles,logical.audit,logical.slugs,logical.revisions]);
function mappedPath(path,write=false){
 requireThat(typeof path==='string');
 if(!write&&(path===proposedScopePath||path===editorialActivationPath))return path;
 const parts=path.split('/');requireThat(parts.length===2&&/^[a-z0-9-]{1,128}$/i.test(parts[1]));
 const [collection,id]=parts;
 if(write)requireThat(writable.has(collection));
 if(mapped.has(collection))return mapped.get(collection)+'/'+id;
 requireThat(!write&&readCanonical.has(collection));return path;
}
export function productionEditorialRepository(physical){
 // Physical port accepts explicit collection name on queries. Never pass arbitrary paths or credentials from HTTP.
 requireThat(physical&&['read','queue','profiles','history','create','replace'].every(k=>typeof physical[k]==='function'));
 return {
  read:path=>physical.read(mappedPath(path)),
  queue:q=>physical.queue(names.articles,q),
  profiles:(tenantId,organisationId,limit)=>physical.profiles(names.profiles,tenantId,organisationId,limit),
  history:q=>physical.history(names.audit,q),
  create:(path,value)=>physical.create(mappedPath(path,true),value),
  replace:(path,value)=>{requireThat(path.startsWith(logical.articles+'/'));return physical.replace(mappedPath(path,true),value);}
 };
}
export async function verifyProposedEditorialScope(tx,grant,now){
 // A dedicated operator-approved scope record is required; existing owner grants never substitute.
 const marker=await tx.read(proposedScopePath);
 const keys=['schemaVersion','status','revision','tenantId','institutionOrganisationId','platformOrganisationId','partnershipId','permission','effectiveStartAt','effectiveEndAt'];
 requireThat(exact(marker,keys)&&marker.schemaVersion===1&&Number.isSafeInteger(marker.revision)&&marker.revision>=1&&active(marker,now)&&marker.permission==='academic-editorial'&&[marker.tenantId,marker.institutionOrganisationId,marker.platformOrganisationId,marker.partnershipId].every(uuid)&&marker.platformOrganisationId!==marker.institutionOrganisationId);
 requireThat(grant.tenantId===marker.tenantId&&grant.organisationId===marker.institutionOrganisationId);
 const [partnership,platform]=await Promise.all([tx.read('schoolPartnerships/'+marker.partnershipId),tx.read('organisations/'+marker.platformOrganisationId)]);
 // Partnership direction follows the proposed institution binding; must be independently approved before live use.
 requireThat(partnership?.schoolPartnershipId===marker.partnershipId&&partnership.tenantId===marker.tenantId&&partnership.providerOrganisationId===marker.platformOrganisationId&&partnership.customerOrganisationId===marker.institutionOrganisationId&&active(partnership,now));
 requireThat(platform?.organisationId===marker.platformOrganisationId&&platform.tenantId===marker.tenantId&&platform.status==='active'&&platform.type==='company');
 const activation=await tx.read(editorialActivationPath);
 const activationRevision=verifyEditorialActivation(activation,marker,now);
 // A reactivation must advance effectiveStartAt. Round up to the Firebase auth_time resolution.
 const minimumAuthTime=Math.ceil(Math.max(...[marker.effectiveStartAt,partnership.effectiveStartAt,activation.effectiveStartAt].map(Date.parse))/1000);
 const expiresAt=Math.min(...[marker.effectiveEndAt,partnership.effectiveEndAt,activation.effectiveEndAt].filter(x=>x!==null).map(Date.parse));
 return {revisions:[marker.revision,marker.partnershipId,marker.institutionOrganisationId,marker.platformOrganisationId,marker.effectiveStartAt,marker.effectiveEndAt,partnership.effectiveStartAt,partnership.effectiveEndAt,activationRevision,activation.effectiveStartAt,activation.effectiveEndAt],minimumAuthTime,expiresAt};
}
export function createProductionEditorialContractService({verifyToken,transaction,clock}){
 // Deliberately no Firebase Admin SDK construction or production credentials.
 // Only dependency-injected contract rehearsal, never a deployment entry point.
 requireThat(config.status==='BLOCKED'&&config.productionAuthorized===false&&typeof verifyToken==='function'&&typeof transaction==='function');
 return createEditorialProductionContractCore({verifyToken,clock,authorizeScope:verifyProposedEditorialScope,transaction:(work,options)=>transaction(physical=>work(productionEditorialRepository(physical)),options)});
}

export function createProductionEditorialContractRehearsal({verifyToken,transaction,clock}){
 requireThat(config.status==='BLOCKED'&&config.productionAuthorized===false&&typeof verifyToken==='function'&&typeof transaction==='function');
 return createEditorialContractRehearsalCore({verifyToken,clock,authorizeScope:verifyProposedEditorialScope,transaction:(work,options)=>transaction(physical=>work(productionEditorialRepository(physical)),options)});
}
