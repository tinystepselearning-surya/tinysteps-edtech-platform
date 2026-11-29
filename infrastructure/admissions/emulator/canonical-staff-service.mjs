// P05.7: production-shaped canonical experiment, isolated emulator only.
import {createHash,randomUUID} from 'node:crypto';
import {assertEmulatorEnvironment,projectId} from './staff-service.mjs';
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(x);
const exact=(x,keys)=>x&&Object.getPrototypeOf(x)===Object.prototype&&Reflect.ownKeys(x).length===keys.length&&keys.every(k=>{const d=Object.getOwnPropertyDescriptor(x,k);return d?.enumerable&&'value'in d;});
const need=x=>{if(!x)throw Error('Staff operation unavailable');};
const hash=x=>createHash('sha256').update(x).digest('hex');
const revision=x=>Number.isSafeInteger(x)&&x>=1&&x<Number.MAX_SAFE_INTEGER;
const snapshot=s=>s.exists?s.data():null;
const currentStart=x=>{const ms=x instanceof Date?x.getTime():typeof x?.toMillis==='function'?x.toMillis():NaN;return Number.isFinite(ms)&&ms<=Date.now();};
// The three review-only extensions are deliberately NOT allocated canonical record families.
export const reviewCollections=Object.freeze({grant:'reviewCanonicalStaffGrants',link:'reviewCanonicalStaffLinks',receipt:'reviewCanonicalStaffReceipts'});
export const reviewGrantKey=uid=>hash(uid);
export function createCanonicalStaffService({auth,db}){
 function guard(){assertEmulatorEnvironment();need(auth.app.options.projectId===projectId&&db.projectId===projectId);}
 guard();
 const ref=(collection,id)=>db.collection(collection).doc(id);
 const get=async(tx,collection,id)=>snapshot(await tx.get(ref(collection,id)));
 async function tokenClaims(token){
  guard();need(typeof token==='string'&&token.length>0&&token.length<=8192);
  const t=await auth.verifyIdToken(token,true);
  need(t.aud===projectId&&t.email_verified===true&&t.firebase?.sign_in_provider==='password'&&typeof t.uid==='string'&&t.uid.length>0);
  return t;
 }
 async function linked(tx,link,scope){
  need(link&&['personId','authIdentityId','organisationMembershipId','tenantMembershipId'].every(k=>uuid(link[k]))&&new Set([link.personId,link.authIdentityId,link.organisationMembershipId,link.tenantMembershipId]).size===4);
  const [p,i,m,t]=await Promise.all([get(tx,'people',link.personId),get(tx,'authIdentities',link.authIdentityId),get(tx,'organisationMemberships',link.organisationMembershipId),get(tx,'tenantMemberships',link.tenantMembershipId)]);
  need(p?.personId===link.personId&&p.kind==='adult'&&p.status==='active'&&typeof p.displayName==='string'&&p.displayName.length>0&&p.displayName.length<=100);
  need(i?.authIdentityId===link.authIdentityId&&i.personId===p.personId&&i.provider==='firebase'&&typeof i.providerSubject==='string'&&i.providerSubject.length>0&&i.status==='active');
  need(m?.organisationMembershipId===link.organisationMembershipId&&m.personId===p.personId&&m.organisationId===scope.organisationId&&m.status==='active'&&m.role==='member'&&m.effectiveEndAt===null&&currentStart(m.effectiveStartAt));
  need(t?.tenantMembershipId===link.tenantMembershipId&&t.personId===p.personId&&t.tenantId===scope.tenantId&&t.status==='active'&&t.effectiveEndAt===null&&currentStart(t.effectiveStartAt));
  return {p,i,m,t};
 }
 async function actor(tx,t){
  // Separate synthetic pilot grant: the existing bootstrap/session grant is never consulted.
  const a=await get(tx,reviewCollections.grant,reviewGrantKey(t.uid));
  need(a&&a.kind==='review-pilot'&&a.permission==='canonical-staff-review'&&a.status==='active'&&a.providerSubject===t.uid&&revision(a.revision)&&uuid(a.tenantId)&&uuid(a.organisationId));
  const [tenant,org]=await Promise.all([get(tx,'tenants',a.tenantId),get(tx,'organisations',a.organisationId)]);
  need(tenant?.tenantId===a.tenantId&&tenant.status==='active'&&org?.organisationId===a.organisationId&&org.tenantId===a.tenantId&&org.status==='active');
  const {i}=await linked(tx,a,a);need(i.providerSubject===t.uid);
  const aliases=await tx.get(db.collection('authIdentities').where('providerSubject','==',t.uid).limit(2));
  need(aliases.size===1&&aliases.docs[0].id===a.authIdentityId);
  return a;
 }
 async function target(tx,a,personId){
  need(uuid(personId)&&personId!==a.personId);
  const link=await get(tx,reviewCollections.link,personId);
  need(link?.personId===personId&&link.kind==='ordinary-review-staff'&&link.tenantId===a.tenantId&&link.organisationId===a.organisationId&&revision(link.revision));
  const {p,i}=await linked(tx,link,a);
  // Person is globally identified. This experiment forbids editing a shared identity.
  // Bounded queries intentionally reject any additional membership or identity, including historical links.
  const rows=await Promise.all(['organisationMemberships','tenantMemberships','authIdentities'].map(k=>tx.get(db.collection(k).where('personId','==',personId).limit(2))));
  need(rows.every((s,n)=>s.size===1&&s.docs[0].id===[link.organisationMembershipId,link.tenantMembershipId,link.authIdentityId][n]));
  const providerAliases=await tx.get(db.collection('authIdentities').where('providerSubject','==',i.providerSubject).limit(2));
  need(providerAliases.size===1&&providerAliases.docs[0].id===link.authIdentityId);
  const privileged=await get(tx,reviewCollections.grant,reviewGrantKey(i.providerSubject));
  need(!privileged);
  // Also reject any existing production-shaped admin grant (regardless of status).
  const admin=await tx.get(db.collection('admissionsAdministrationGrants').where('personId','==',personId).limit(1));
  need(admin.empty);
  return {link,p};
 }
 const publicDetail=({link,p})=>({personId:p.personId,displayName:p.displayName,status:p.status,revision:link.revision,productionAuthorized:false});
 async function detail(token,input){
  const t=await tokenClaims(token);need(exact(input,['personId'])&&uuid(input.personId));
  return db.runTransaction(async tx=>{const a=await actor(tx,t);return publicDetail(await target(tx,a,input.personId));},{readOnly:true});
 }
 async function rename(token,input){
  const t=await tokenClaims(token);
  need(exact(input,['version','requestId','personId','expectedRevision','displayName'])&&input.version===1&&uuid(input.requestId)&&uuid(input.personId)&&revision(input.expectedRevision)&&typeof input.displayName==='string'&&/^Sample Staff [A-Za-z][A-Za-z0-9 -]{0,39}$/.test(input.displayName));
  const fingerprint=hash(JSON.stringify([input.version,input.personId,input.expectedRevision,input.displayName]));
  const auditId=randomUUID();
  return db.runTransaction(async tx=>{
   const a=await actor(tx,t),v=await target(tx,a,input.personId);
   const receiptId=hash(JSON.stringify([a.personId,a.tenantId,a.organisationId,input.requestId]));
   const old=await get(tx,reviewCollections.receipt,receiptId);
   if(old){need(old.fingerprint===fingerprint&&old.actorPersonId===a.personId&&old.tenantId===a.tenantId&&old.organisationId===a.organisationId&&old.personId===v.p.personId);return {personId:old.personId,revision:old.revision,productionAuthorized:false};}
   need(v.link.revision===input.expectedRevision&&v.p.displayName!==input.displayName);
   const at=new Date(),next=v.link.revision+1;
   tx.update(ref('people',v.p.personId),{displayName:input.displayName,updatedAt:at,updatedBy:a.personId});
   tx.update(ref(reviewCollections.link,v.p.personId),{revision:next});
   tx.create(ref('auditLogs',auditId),{auditEventId:auditId,scopeType:'tenant',tenantId:a.tenantId,actorPersonId:a.personId,action:'staff-review-rename',entityReference:v.p.personId,occurredAt:at});
   tx.create(ref(reviewCollections.receipt,receiptId),{fingerprint,actorPersonId:a.personId,tenantId:a.tenantId,organisationId:a.organisationId,personId:v.p.personId,revision:next,auditEventId:auditId});
   return {personId:v.p.personId,revision:next,productionAuthorized:false};
  });
 }
 return Object.freeze({detail,rename});
}
