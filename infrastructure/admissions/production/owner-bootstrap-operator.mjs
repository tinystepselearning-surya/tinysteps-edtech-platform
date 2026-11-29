// Production operator protocol. No automatic execution; CLI apply is held by release manifests.
import {buildOwnerRecords,checkPlan,collections,markerId} from './owner-bootstrap-plan.mjs';
const project='tiny-steps-admissions',db='projects/'+project+'/databases/(default)',root=db+'/documents/',api='https://firestore.googleapis.com/v1/';
const ensure=(v,m)=>{if(!v)throw Error(m);};
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(x);
const fieldsByFamily={TEN:'tenantId',ORG:'organisationId',PER:'personId',AUT:'authIdentityId',MEM:'organisationMembershipId',TMB:'tenantMembershipId',AUD:'auditEventId',ownerGrant:'grantId'};
export const requiredPermissions=['datastore.entities.get','datastore.entities.list','datastore.entities.create'];
const exceptionId='ADMISSIONS-OWNER-BOOTSTRAP-ONLY-2026-11-29';
function exceptionApproved(binding,release){
 const a=binding.localBootstrapException,b=release.localBootstrapException;
 return a?.id===exceptionId&&b?.id===exceptionId&&a.ownerApproved===true&&b.ownerApproved===true&&a.independentReviewWaived===true&&b.independentReviewWaived===true&&a.scope===b.scope&&a.scope==='nine initial owner records, tiny-steps-admissions/(default), no shared registry allocation, no other data or applications';
}
export function requireApplyApproval(binding,release){
 const local=exceptionApproved(binding,release);
 ensure(binding.version===2&&binding.projectId===project&&binding.databaseId==='(default)'&&binding.status==='APPROVED_ADMISSIONS_BINDING'&&binding.productionAuthorized===true&&binding.approval?.ownerScope===true&&(binding.approval?.registryStorageBinding===true||local)&&binding.approval?.productionWrite===true,'Storage binding not approved');
 ensure(release.version===1&&release.status==='APPROVED_BOOTSTRAP_ONLY'&&release.productionAuthorized===true&&release.target?.projectId===project&&release.target?.projectNumber==='528333125571'&&release.target?.databaseId==='(default)'&&release.approval?.ownerScope===true&&((release.approval?.registryStorageBinding===true&&release.approval?.iamAndExclusiveWriter===true)||local)&&release.approval?.releaseApproval===true,'Bootstrap release not approved');
}
export function encode(v){
 if(v===null)return {nullValue:null};
 if(v instanceof Date){ensure(Number.isFinite(v.getTime()),'Invalid timestamp');return {timestampValue:v.toISOString()};}
 if(typeof v==='string')return {stringValue:v};
 if(typeof v==='boolean')return {booleanValue:v};
 if(Number.isSafeInteger(v))return {integerValue:String(v)};
 if(v&&Object.getPrototypeOf(v)===Object.prototype)return {mapValue:{fields:Object.fromEntries(Object.entries(v).map(([k,x])=>[k,encode(x)]))}};
 throw Error('Unsupported bootstrap value');
}
export function decode(v){
 ensure(v&&typeof v==='object'&&Object.keys(v).length===1,'Invalid stored value');
 if(Object.hasOwn(v,'nullValue'))return null;
 if(Object.hasOwn(v,'timestampValue'))return new Date(v.timestampValue);
 if(Object.hasOwn(v,'stringValue'))return v.stringValue;
 if(Object.hasOwn(v,'booleanValue'))return v.booleanValue;
 if(Object.hasOwn(v,'integerValue')){const n=Number(v.integerValue);ensure(Number.isSafeInteger(n),'Invalid integer');return n;}
 if(Object.hasOwn(v,'mapValue'))return decodeFields(v.mapValue.fields??{});
 throw Error('Unexpected stored value');
}
function decodeFields(fields){return Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,decode(v)]));}
const toWrite=r=>({update:{name:root+r.path,fields:Object.fromEntries(Object.entries(r.data).map(([k,v])=>[k,encode(v)]))},currentDocument:{exists:false}});
export function buildCreateWrites(records){checkPlan(records);return records.map(toWrite);}
function validateRead(rows,uid){
 checkPlan(rows);
 const get=f=>rows.find(r=>r.family===f).data;
 const m=get('CFG'),p=get('PER'),a=get('AUT'),o=get('ORG'),t=get('TEN'),mem=get('MEM'),tm=get('TMB'),g=get('ownerGrant'),ev=get('AUD');
 ensure(m.configurationEntryId===markerId&&m.configurationKey===markerId&&m.scopeType==='platform'&&m.tenantId===null&&m.revision===1,'Bootstrap marker conflict');
 for(const r of rows){if(r.family==='CFG')continue;ensure(uuid(r.data[fieldsByFamily[r.family]])&&r.path===collections[r.family]+'/'+r.data[fieldsByFamily[r.family]],'Document identifier conflict');}
 ensure(a.provider==='firebase'&&a.providerSubject===uid&&a.status==='active'&&p.kind==='adult'&&p.status==='active'&&t.status==='active'&&t.name==='Tiny Steps Admissions'&&o.status==='active'&&o.type==='company'&&o.name==='Tiny Steps'&&mem.status==='active'&&mem.role==='member'&&mem.isPrimary===true&&mem.effectiveEndAt===null&&tm.status==='active'&&tm.effectiveEndAt===null&&g.revision===1&&ev.action==='admissions-owner-bootstrap'&&ev.scopeType==='tenant','Existing owner authority unavailable');
 return true;
}
async function readEstablished(request,uid){
 const markerPath=collections.CFG+'/'+markerId;
 const marker=await request(api+root+markerPath,undefined,{allow404:true});
 if(marker===null)return false;
 ensure(marker.name===root+markerPath,'Unexpected marker response');
 const data=decodeFields(marker.fields),rows=[{family:'CFG',path:markerPath,data}];
 for(const [family,key] of Object.entries(fieldsByFamily)){
  const id=data.value?.[key];ensure(uuid(id),'Invalid bootstrap link');
  const path=collections[family]+'/'+id,r=await request(api+root+path);
  ensure(r.name===root+path,'Unexpected document response');rows.push({family,path,data:decodeFields(r.fields)});
 }
 validateRead(rows,uid);return true;
}
// Only called by the operator after current identity, rules, inventory and release checks.
// Marker read + create preconditions make repeated execution and concurrent first installs safe.
// Quiescence outside this bootstrap and IAM approval are still required; no arbitrary writer can be excluded by a client script.
export async function runBootstrap({request,uid,displayName,apply=false,binding,release,preflight}){
 if(apply)requireApplyApproval(binding,release);
 const p=await preflight();
 ensure(p.projectActive&&p.billingEnabled&&p.owner.uidMatches&&p.owner.emailMatches&&p.owner.enabled&&p.owner.emailVerified&&p.owner.signInObserved&&p.rules.matchesRepositoryDenyAll,'Current owner or infrastructure verification failed');
 if(await readEstablished(request,uid))return {state:'already-established',writeCount:0,ownerAuthorityObserved:true,portalDeployed:false};
 const list=await request(api+root.slice(0,-1)+':listCollectionIds',{pageSize:100});
 ensure(Array.isArray(list.collectionIds??[])&&!(list.collectionIds??[]).length&&!list.nextPageToken,'Existing database requires reconciliation');
 const permissions=await request('https://cloudresourcemanager.googleapis.com/v1/projects/'+project+':testIamPermissions',{permissions:requiredPermissions});
 const missing=requiredPermissions.filter(x=>!(permissions.permissions??[]).includes(x));
 if(!apply)return {state:'preview',writeCount:0,proposedWriteCount:9,firstInstallEmpty:true,missingPermissions:missing,ownerAuthorityObserved:false,productionAuthorized:false};
 ensure(!missing.length,'Operator Firestore permissions unavailable');
 const records=buildOwnerRecords({uid,displayName,at:new Date()});validateRead(records,uid);
 const writes=buildCreateWrites(records);
 // No automatic retry of a write. On ambiguous network failure rerun preview to reconcile marker.
 let result;
 try{result=await request(api+db+'/documents:commit',{writes});}catch{throw Error('Commit outcome uncertain; run preview to reconcile. Do not manually edit records.');}
 ensure(Array.isArray(result.writeResults)&&result.writeResults.length===9,'Commit response inconclusive; run preview to reconcile');
 ensure(await readEstablished(request,uid),'Commit confirmation unavailable; run preview to reconcile');
 return {state:'owner-established',writeCount:9,ownerAuthorityObserved:true,portalDeployed:false};
}
