// P05.7: production-shaped canonical experiment, isolated emulator only.
import {createHash,randomUUID,randomBytes,timingSafeEqual} from 'node:crypto';
import {assertEmulatorEnvironment,projectId} from './staff-service.mjs';
import {roleDefinitions,isBranchRole,validRoleFunnel,candidateCommands} from '../../../scripts/admissions-review/staff-role-policy.mjs';
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(x);
const exact=(x,keys)=>x&&Object.getPrototypeOf(x)===Object.prototype&&Reflect.ownKeys(x).length===keys.length&&keys.every(k=>{const d=Object.getOwnPropertyDescriptor(x,k);return d?.enumerable&&'value'in d;});
const need=x=>{if(!x)throw Error('Staff operation unavailable');};
const hash=x=>createHash('sha256').update(x).digest('hex');
const revision=x=>Number.isSafeInteger(x)&&x>=1&&x<Number.MAX_SAFE_INTEGER;
const snapshot=s=>s.exists?s.data():null;
const currentStart=x=>{const ms=x instanceof Date?x.getTime():typeof x?.toMillis==='function'?x.toMillis():NaN;return Number.isFinite(ms)&&ms<=Date.now();};
// The three review-only extensions are deliberately NOT allocated canonical record families.
export const reviewCollections=Object.freeze({grant:'reviewCanonicalStaffGrants',link:'reviewCanonicalStaffLinks',receipt:'reviewCanonicalStaffReceipts',provisioning:'reviewCanonicalProvisioning',emailReservation:'reviewCanonicalEmailReservations',lifecycle:'reviewCanonicalLifecycle'});
export const reviewGrantKey=uid=>hash(uid);
export function createCanonicalStaffService({auth,db,afterProviderCreated=async()=>{},deliverInvitation=null,enableActivationReview=false,afterProviderEnabled=async()=>{},afterProviderDisabled=async()=>{}}){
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
   const lifecycle=await get(tx,reviewCollections.lifecycle,input.personId);
   if(lifecycle)need(lifecycle.state==='active-no-role'&&sameScope(lifecycle,a)&&lifecycle.revision===v.link.revision);
   if(old){need(old.fingerprint===fingerprint&&old.actorPersonId===a.personId&&old.tenantId===a.tenantId&&old.organisationId===a.organisationId&&old.personId===v.p.personId);return {personId:old.personId,revision:old.revision,productionAuthorized:false};}
   need(v.link.revision===input.expectedRevision&&v.p.displayName!==input.displayName);
   const at=new Date(),next=v.link.revision+1;
   tx.update(ref('people',v.p.personId),{displayName:input.displayName,updatedAt:at,updatedBy:a.personId});
   tx.update(ref(reviewCollections.link,v.p.personId),{revision:next});
   if(lifecycle)tx.update(ref(reviewCollections.lifecycle,v.p.personId),{revision:next});
   tx.create(ref('auditLogs',auditId),{auditEventId:auditId,scopeType:'tenant',tenantId:a.tenantId,actorPersonId:a.personId,action:'staff-review-rename',entityReference:v.p.personId,occurredAt:at});
   tx.create(ref(reviewCollections.receipt,receiptId),{fingerprint,actorPersonId:a.personId,tenantId:a.tenantId,organisationId:a.organisationId,personId:v.p.personId,revision:next,auditEventId:auditId});
   return {personId:v.p.personId,revision:next,productionAuthorized:false};
  });
 }
 // P05.8: durable disabled-account reservation; no invitation, enable or provider update.
 const leaseMs=30000;
 const sameScope=(a,b)=>a.tenantId===b.tenantId&&a.organisationId===b.organisationId;
 const safeIntent=v=>({personId:v.personId,state:v.state,productionAuthorized:false});
 const reservationId=(a,key)=>hash(JSON.stringify(['provision',a.personId,a.tenantId,a.organisationId,key]));
 async function reserveStaff(token,input){
  const t=await tokenClaims(token);
  need(exact(input,['version','requestId','displayName','email'])&&input.version===1&&uuid(input.requestId)&&typeof input.displayName==='string'&&/^Sample Staff [A-Za-z][A-Za-z0-9 -]{0,39}$/.test(input.displayName)&&typeof input.email==='string'&&/^sample-[a-z0-9-]{1,48}@example\.invalid$/.test(input.email));
  const fingerprint=hash(JSON.stringify([input.version,input.displayName,input.email]));
  const ids=Object.fromEntries(['personId','authIdentityId','organisationMembershipId','tenantMembershipId','outboxEventId','auditEventId'].map(k=>[k,randomUUID()]));
  const providerSubject='staff-'+randomUUID(),emailKey=hash(input.email);
  return db.runTransaction(async tx=>{
   const a=await actor(tx,t),key=reservationId(a,input.requestId);
   const prior=await get(tx,reviewCollections.provisioning,key);
   if(prior){need(sameScope(prior,a)&&prior.actorPersonId===a.personId&&prior.fingerprint===fingerprint);return safeIntent(prior);}
   need(!await get(tx,reviewCollections.emailReservation,emailKey));
   const v={...ids,requestId:input.requestId,tenantId:a.tenantId,organisationId:a.organisationId,actorPersonId:a.personId,grantRevision:a.revision,providerSubject,email:input.email,emailKey,displayName:input.displayName,fingerprint,state:'reserved',fence:0,leaseUntil:0};
   tx.create(ref(reviewCollections.provisioning,key),v);
   tx.create(ref(reviewCollections.emailReservation,emailKey),{personId:v.personId,reservationKey:key});
   tx.create(ref('outboxEvents',v.outboxEventId),{outboxEventId:v.outboxEventId,scopeType:'tenant',tenantId:a.tenantId,eventType:'staff-review-provision-reserved',sourceRecordKey:v.personId,sourceRevision:1,status:'pending',idempotencyKey:key});
   tx.create(ref('auditLogs',v.auditEventId),{auditEventId:v.auditEventId,scopeType:'tenant',tenantId:a.tenantId,actorPersonId:a.personId,action:'staff-review-provision-reserved',entityReference:v.personId,occurredAt:new Date()});
   return safeIntent(v);
  });
 }
 async function recoverStaff(token,input){
  const t=await tokenClaims(token);need(exact(input,['requestId'])&&uuid(input.requestId));
  const readIntent=async tx=>{
   const a=await actor(tx,t),key=reservationId(a,input.requestId),v=await get(tx,reviewCollections.provisioning,key);
   need(v&&sameScope(v,a)&&v.actorPersonId===a.personId&&v.grantRevision===a.revision);
   const e=await get(tx,reviewCollections.emailReservation,v.emailKey),o=await get(tx,'outboxEvents',v.outboxEventId);
   need(e?.personId===v.personId&&e.reservationKey===key&&o?.outboxEventId===v.outboxEventId&&o.tenantId===a.tenantId&&o.sourceRecordKey===v.personId&&o.idempotencyKey===key&&o.status===(v.state==='completed'?'completed':'pending'));
   return {a,key,v};
  };
  const claim=await db.runTransaction(async tx=>{
   const {key,v}=await readIntent(tx);
   if(v.state==='completed')return {done:true,v};
   need(['reserved','leased'].includes(v.state)&&Number.isSafeInteger(v.fence)&&v.fence>=0&&v.fence<Number.MAX_SAFE_INTEGER&&Number.isSafeInteger(v.leaseUntil)&&v.leaseUntil<=Date.now());
   const fence=v.fence+1,leaseUntil=Date.now()+leaseMs;
   tx.update(ref(reviewCollections.provisioning,key),{state:'leased',fence,leaseUntil});
   return {done:false,v:{...v,state:'leased',fence,leaseUntil}};
  });
  if(claim.done)return safeIntent(claim.v);
  const v=claim.v;
  const checkLease=async tx=>{
   const x=await readIntent(tx);
   need(x.v.state==='leased'&&x.v.fence===v.fence&&x.v.leaseUntil>Date.now()&&x.v.providerSubject===v.providerSubject&&x.v.email===v.email&&x.v.personId===v.personId);
   return x;
  };
  // Recheck current token and persisted lease before the external operation.
  // Firebase Auth itself does not support the Firestore fence. Only create the
  // reserved UID in a disabled state; never mutate/enable an existing account.
  need((await tokenClaims(token)).uid===t.uid);
  await db.runTransaction(checkLease,{readOnly:true});
  let u;
  try{u=await auth.getUser(v.providerSubject);}
  catch(e){
   if(e.code!=='auth/user-not-found')throw Error('Staff operation unavailable');
   try{u=await auth.createUser({uid:v.providerSubject,email:v.email,disabled:true,emailVerified:false});}
   catch(e){
    if(e.code!=='auth/uid-already-exists')throw Error('Staff operation unavailable');
    u=await auth.getUser(v.providerSubject);
   }
  }
  need(u.uid===v.providerSubject&&u.email===v.email&&u.disabled===true&&u.emailVerified===false);
  await afterProviderCreated(); // fault injection for emulator tests only.
  need((await tokenClaims(token)).uid===t.uid);
  const observed=await auth.getUser(v.providerSubject);
  need(observed.uid===v.providerSubject&&observed.email===v.email&&observed.disabled===true&&observed.emailVerified===false);
  const completedAudit=randomUUID();
  return db.runTransaction(async tx=>{
   const {a,key,v:current}=await checkLease(tx);
   const aliases=await tx.get(db.collection('authIdentities').where('providerSubject','==',observed.uid).limit(1));
   need(aliases.empty);
   const at=new Date(),audit={schemaVersion:1,createdAt:at,updatedAt:at,createdBy:a.personId,updatedBy:a.personId};
   tx.create(ref('people',current.personId),{personId:current.personId,kind:'adult',status:'active',displayName:current.displayName,...audit});
   tx.create(ref('authIdentities',current.authIdentityId),{authIdentityId:current.authIdentityId,personId:current.personId,provider:'firebase',providerSubject:observed.uid,status:'disabled',...audit});
   tx.create(ref('organisationMemberships',current.organisationMembershipId),{organisationMembershipId:current.organisationMembershipId,organisationId:a.organisationId,personId:current.personId,role:'member',status:'inactive',isPrimary:true,effectiveStartAt:null,effectiveEndAt:null,...audit});
   tx.create(ref('tenantMemberships',current.tenantMembershipId),{tenantMembershipId:current.tenantMembershipId,tenantId:a.tenantId,personId:current.personId,status:'inactive',effectiveStartAt:null,effectiveEndAt:null});
   tx.create(ref(reviewCollections.link,current.personId),{personId:current.personId,authIdentityId:current.authIdentityId,organisationMembershipId:current.organisationMembershipId,tenantMembershipId:current.tenantMembershipId,tenantId:a.tenantId,organisationId:a.organisationId,kind:'ordinary-review-staff',revision:1});
   // Preserve durable idempotency and uniqueness, remove the raw email from the completed intent.
   const {email,displayName,...remaining}=current;
   tx.set(ref(reviewCollections.provisioning,key),{...remaining,state:'completed',leaseUntil:0});
   tx.update(ref('outboxEvents',current.outboxEventId),{status:'completed'});
   tx.create(ref('auditLogs',completedAudit),{auditEventId:completedAudit,scopeType:'tenant',tenantId:a.tenantId,actorPersonId:a.personId,action:'staff-review-provision-disabled',entityReference:current.personId,occurredAt:at});
   return safeIntent({...current,state:'completed'});
  });
 }
 // P05.9: invitation possession proof and disabled-only lifecycle orchestration.
 // Real provider verification, passwords, enabling login and active memberships are still held.
 const ttlMs=15*60*1000;
 const safeLifecycle=x=>({personId:x.personId,state:x.state,revision:x.revision,deliveryState:x.deliveryState??null,loginEnabled:false,productionAuthorized:false});
 const matches=(secret,digest)=>typeof secret==='string'&&/^[a-f0-9]{64}$/.test(secret)&&typeof digest==='string'&&/^[a-f0-9]{64}$/.test(digest)&&timingSafeEqual(Buffer.from(hash(secret),'hex'),Buffer.from(digest,'hex'));
 async function disabledTarget(tx,a,personId){
  need(uuid(personId)&&personId!==a.personId);
  const l=await get(tx,reviewCollections.link,personId);
  need(l?.personId===personId&&l.kind==='ordinary-review-staff'&&sameScope(l,a)&&revision(l.revision)&&['authIdentityId','organisationMembershipId','tenantMembershipId'].every(k=>uuid(l[k]))&&new Set([personId,l.authIdentityId,l.organisationMembershipId,l.tenantMembershipId]).size===4);
  const [p,i,m,t]=await Promise.all([get(tx,'people',personId),get(tx,'authIdentities',l.authIdentityId),get(tx,'organisationMemberships',l.organisationMembershipId),get(tx,'tenantMemberships',l.tenantMembershipId)]);
  need(p?.personId===personId&&p.kind==='adult'&&p.status==='active'&&i?.authIdentityId===l.authIdentityId&&i.personId===personId&&i.provider==='firebase'&&i.status==='disabled'&&typeof i.providerSubject==='string'&&i.providerSubject.startsWith('staff-'));
  need(m?.organisationMembershipId===l.organisationMembershipId&&m.personId===personId&&m.organisationId===a.organisationId&&m.role==='member'&&m.status==='inactive'&&m.effectiveStartAt===null&&m.effectiveEndAt===null);
  need(t?.tenantMembershipId===l.tenantMembershipId&&t.personId===personId&&t.tenantId===a.tenantId&&t.status==='inactive'&&t.effectiveStartAt===null&&t.effectiveEndAt===null);
  const rows=await Promise.all(['organisationMemberships','tenantMemberships','authIdentities'].map(k=>tx.get(db.collection(k).where('personId','==',personId).limit(2))));
  need(rows.every((s,n)=>s.size===1&&s.docs[0].id===[l.organisationMembershipId,l.tenantMembershipId,l.authIdentityId][n]));
  const aliases=await tx.get(db.collection('authIdentities').where('providerSubject','==',i.providerSubject).limit(2));
  need(aliases.size===1&&aliases.docs[0].id===l.authIdentityId);
  need(!await get(tx,reviewCollections.grant,reviewGrantKey(i.providerSubject)));
  for(const collection of ['admissionsAdministrationGrants','roleAssignments']){
   const rows=await tx.get(db.collection(collection).where('personId','==',personId).limit(1));need(rows.empty);
  }
  const intents=await tx.get(db.collection(reviewCollections.provisioning).where('personId','==',personId).limit(2));
  need(intents.size===1);
  const v=intents.docs[0].data();need(v.state==='completed'&&sameScope(v,a)&&v.providerSubject===i.providerSubject&&v.authIdentityId===l.authIdentityId&&v.organisationMembershipId===l.organisationMembershipId&&v.tenantMembershipId===l.tenantMembershipId);
  const e=await get(tx,reviewCollections.emailReservation,v.emailKey);need(e?.personId===personId&&e.reservationKey===intents.docs[0].id);
  return {l,p,i,m,t,v};
 }
 const audit=(tx,a,personId,action,id)=>tx.create(ref('auditLogs',id),{auditEventId:id,scopeType:'tenant',tenantId:a.tenantId,actorPersonId:a.personId,action,entityReference:personId,occurredAt:new Date()});
 async function lifecycleStatus(token,input){
  const t=await tokenClaims(token);need(exact(input,['personId'])&&uuid(input.personId));
  return db.runTransaction(async tx=>{
   const a=await actor(tx,t),x=await disabledTarget(tx,a,input.personId),old=await get(tx,reviewCollections.lifecycle,input.personId);
   if(old)need(sameScope(old,a)&&old.personId===input.personId&&old.revision===x.l.revision);
   return safeLifecycle(old??{personId:input.personId,state:'provisioned-disabled',revision:x.l.revision});
  },{readOnly:true});
 }
 async function issueCanonicalInvitation(token,input){
  const t=await tokenClaims(token);need(typeof deliverInvitation==='function'&&exact(input,['personId','expectedRevision'])&&uuid(input.personId)&&revision(input.expectedRevision));
  const prepared=await db.runTransaction(async tx=>{const a=await actor(tx,t);return disabledTarget(tx,a,input.personId);},{readOnly:true});
  const u=await auth.getUser(prepared.i.providerSubject);
  need(u.uid===prepared.i.providerSubject&&u.disabled===true&&u.emailVerified===false&&typeof u.email==='string'&&hash(u.email)===prepared.v.emailKey);
  const secret=randomBytes(32).toString('hex'),inviteId=randomUUID(),notificationIntentId=randomUUID(),auditId=randomUUID();
  const result=await db.runTransaction(async tx=>{
   const a=await actor(tx,t),x=await disabledTarget(tx,a,input.personId),old=await get(tx,reviewCollections.lifecycle,input.personId);
   need(x.l.revision===input.expectedRevision&&x.i.providerSubject===u.uid&&x.v.emailKey===hash(u.email));
   need(!old||sameScope(old,a)&&old.revision===x.l.revision&&['issued','cancelled'].includes(old.state));
   const prior=old?.state==='issued'?await get(tx,'notificationIntents',old.notificationIntentId):null;
   if(old?.state==='issued')need(prior?.tenantId===a.tenantId&&prior.recipientPersonId===input.personId);
   const v={personId:input.personId,tenantId:a.tenantId,organisationId:a.organisationId,issuer:a.personId,issuerUid:t.uid,issuerRevision:a.revision,inviteId,notificationIntentId,revision:x.l.revision+1,state:'issued',deliveryState:'pending',secretDigest:hash(secret),expiresAt:Date.now()+ttlMs};
   if(prior)tx.update(ref('notificationIntents',old.notificationIntentId),{status:'superseded'});
   tx.set(ref(reviewCollections.lifecycle,input.personId),v);tx.update(ref(reviewCollections.link,input.personId),{revision:v.revision});
   tx.create(ref('notificationIntents',notificationIntentId),{notificationIntentId,tenantId:a.tenantId,recipientPersonId:input.personId,intentType:'staff-review-invitation',sourceEventKey:inviteId,idempotencyKey:inviteId,status:'pending'});
   audit(tx,a,input.personId,'staff-review-invitation-issued',auditId);return v;
  });
  let deliveryState='adapter-accepted';
  try{await deliverInvitation({email:u.email,personId:input.personId,secret,expiresAt:result.expiresAt});}catch{deliveryState='uncertain';}
  return db.runTransaction(async tx=>{
   const a=await actor(tx,t),x=await disabledTarget(tx,a,input.personId),v=await get(tx,reviewCollections.lifecycle,input.personId),n=await get(tx,'notificationIntents',notificationIntentId);
   need(v?.inviteId===inviteId&&v.state==='issued'&&v.revision===x.l.revision&&sameScope(v,a)&&n?.tenantId===a.tenantId&&n.recipientPersonId===input.personId&&n.status==='pending');
   tx.update(ref(reviewCollections.lifecycle,input.personId),{deliveryState});
   tx.update(ref('notificationIntents',notificationIntentId),{status:deliveryState});
   return safeLifecycle({...v,deliveryState});
  });
 }
 async function proveCanonicalInvitation(input){
  guard();need(typeof deliverInvitation==='function'&&exact(input,['personId','secret'])&&uuid(input.personId));
  const auditId=randomUUID();
  return db.runTransaction(async tx=>{
   const v=await get(tx,reviewCollections.lifecycle,input.personId);
   need(v?.state==='issued'&&Number.isSafeInteger(v.expiresAt)&&v.expiresAt>Date.now()&&matches(input.secret,v.secretDigest));
   // Resolve the original issuer's CURRENT canonical authority; no recipient-supplied scope.
   const a=await actor(tx,{uid:v.issuerUid});need(a.personId===v.issuer&&a.revision===v.issuerRevision&&sameScope(a,v));
   const x=await disabledTarget(tx,a,input.personId),n=await get(tx,'notificationIntents',v.notificationIntentId);
   need(v.revision===x.l.revision&&n?.tenantId===a.tenantId&&n.recipientPersonId===input.personId&&['pending','adapter-accepted','uncertain'].includes(n.status));
   const next=v.revision+1,{secretDigest,expiresAt,issuerUid,...rest}=v;
   tx.set(ref(reviewCollections.lifecycle,input.personId),{...rest,state:'proof-recorded',revision:next});
   tx.update(ref(reviewCollections.link,input.personId),{revision:next});
   tx.update(ref('notificationIntents',v.notificationIntentId),{status:'synthetic-proof-recorded'});
   audit(tx,a,input.personId,'staff-review-invitation-proof',auditId);
   return safeLifecycle({...rest,state:'proof-recorded',revision:next});
  });
 }
 // Explicit readiness review and cancellation. Neither operation can enable access.
 async function reviewLifecycle(token,input){
  const t=await tokenClaims(token);need(exact(input,['personId','expectedRevision','action'])&&uuid(input.personId)&&revision(input.expectedRevision)&&['review-activation','cancel-invitation'].includes(input.action));
  const auditId=randomUUID();
  return db.runTransaction(async tx=>{
   const a=await actor(tx,t),x=await disabledTarget(tx,a,input.personId),v=await get(tx,reviewCollections.lifecycle,input.personId);
   need(v&&sameScope(v,a)&&v.revision===x.l.revision&&v.revision===input.expectedRevision);
   const activation=input.action==='review-activation';
   need(activation?v.state==='proof-recorded':['issued','proof-recorded','activation-held'].includes(v.state));
   const n=await get(tx,'notificationIntents',v.notificationIntentId);need(n?.tenantId===a.tenantId&&n.recipientPersonId===input.personId);
   const next=v.revision+1,state=activation?'activation-held':'cancelled';
   const {secretDigest,expiresAt,issuerUid,...rest}=v;
   tx.set(ref(reviewCollections.lifecycle,input.personId),{...rest,state,revision:next});
   tx.update(ref(reviewCollections.link,input.personId),{revision:next});
   if(!activation)tx.update(ref('notificationIntents',v.notificationIntentId),{status:'cancelled'});
   audit(tx,a,input.personId,'staff-review-'+state,auditId);
   return safeLifecycle({...rest,state,revision:next});
  });
 }
 // P05.10: opt-in emulator activation. No real recipient proof or role authority.
 // Only one enable attempt per target. Recovery observes, never retries enable.
 async function activationContext(tx,t,personId){
  need(enableActivationReview===true&&uuid(personId));
  const a=await actor(tx,t),v=await get(tx,reviewCollections.lifecycle,personId);
  need(v&&v.personId===personId&&sameScope(v,a)&&revision(v.revision));
  return {a,v};
 }
 async function startActivation(token,input){
  const t=await tokenClaims(token);
  need(enableActivationReview===true&&exact(input,['personId','expectedRevision'])&&uuid(input.personId)&&revision(input.expectedRevision));
  const check=async tx=>{
   const {a,v}=await activationContext(tx,t,input.personId),x=await disabledTarget(tx,a,input.personId);
   need(v.state==='activation-held'&&v.revision===x.l.revision&&v.revision===input.expectedRevision&&v.issuer===a.personId&&v.issuerRevision===a.revision);
   return {a,v,x};
  };
  const {x}=await db.runTransaction(check,{readOnly:true});
  // Verification and password setup must already be established by the isolated test fixture.
  const u=await auth.getUser(x.i.providerSubject);
  need(u.uid===x.i.providerSubject&&u.disabled===true&&u.emailVerified===true&&typeof u.email==='string'&&hash(u.email)===x.v.emailKey);
  const operationId=randomUUID(),auditId=randomUUID();
  const reserved=await db.runTransaction(async tx=>{
   const {a,v,x}=await check(tx);
   need(x.i.providerSubject===u.uid&&x.v.emailKey===hash(u.email));
   const next=v.revision+1;
   tx.update(ref(reviewCollections.lifecycle,input.personId),{state:'enable-pending',revision:next,operationId,activationActor:a.personId,activationGrantRevision:a.revision});
   tx.update(ref(reviewCollections.link,input.personId),{revision:next});
   audit(tx,a,input.personId,'staff-review-enable-reserved',auditId);
   return {personId:input.personId,expectedRevision:next,operationId};
  });
  // No other entry point may attempt enable; an uncertain enable is never automatically replayed.
  need((await tokenClaims(token)).uid===t.uid);
  await db.runTransaction(async tx=>{
   const {a,v}=await activationContext(tx,t,input.personId),x=await disabledTarget(tx,a,input.personId);
   need(v.state==='enable-pending'&&v.operationId===operationId&&v.revision===reserved.expectedRevision&&v.revision===x.l.revision&&v.activationActor===a.personId&&v.activationGrantRevision===a.revision&&x.i.providerSubject===u.uid);
  },{readOnly:true});
  const current=await auth.getUser(u.uid);
  need(current.disabled===true&&current.emailVerified===true&&current.email===u.email);
  await auth.updateUser(u.uid,{disabled:false});
  await afterProviderEnabled();
  return recoverActivation(token,reserved);
 }
 async function recoverActivation(token,input){
  const t=await tokenClaims(token);
  need(enableActivationReview===true&&exact(input,['personId','expectedRevision','operationId'])&&uuid(input.personId)&&revision(input.expectedRevision)&&uuid(input.operationId));
  const check=async tx=>{
   const {a,v}=await activationContext(tx,t,input.personId),x=await disabledTarget(tx,a,input.personId);
   need(v.state==='enable-pending'&&v.operationId===input.operationId&&v.revision===input.expectedRevision&&v.revision===x.l.revision&&v.activationActor===a.personId&&v.activationGrantRevision===a.revision);
   return {a,v,x};
  };
  const {x}=await db.runTransaction(check,{readOnly:true});
  const u=await auth.getUser(x.i.providerSubject);
  need(u.uid===x.i.providerSubject&&u.disabled===false&&u.emailVerified===true&&typeof u.email==='string'&&hash(u.email)===x.v.emailKey);
  need((await tokenClaims(token)).uid===t.uid);
  const auditId=randomUUID();
  return db.runTransaction(async tx=>{
   const {a,v,x}=await check(tx);need(x.i.providerSubject===u.uid&&x.v.emailKey===hash(u.email));
   const next=v.revision+1,at=new Date(),meta={updatedAt:at,updatedBy:a.personId};
   tx.update(ref('authIdentities',x.l.authIdentityId),{status:'active',...meta});
   tx.update(ref('organisationMemberships',x.l.organisationMembershipId),{status:'active',effectiveStartAt:at,...meta});
   tx.update(ref('tenantMemberships',x.l.tenantMembershipId),{status:'active',effectiveStartAt:at});
   tx.update(ref(reviewCollections.link,input.personId),{revision:next});
   tx.update(ref(reviewCollections.lifecycle,input.personId),{state:'active-no-role',revision:next});
   audit(tx,a,input.personId,'staff-review-activation-completed',auditId);
   return {personId:input.personId,state:'active-no-role',revision:next,loginEnabled:true,businessAccess:false,productionAuthorized:false};
  });
 }
 // Dedicated status for opt-in provider operations, not a recipient access grant.
 async function providerLifecycleStatus(token,input){
  const t=await tokenClaims(token);need(exact(input,['personId'])&&uuid(input.personId));
  return db.runTransaction(async tx=>{
   const {a,v}=await activationContext(tx,t,input.personId);
   need(['enable-pending','active-no-role','revoke-pending','revoked','restored-disabled','archived'].includes(v.state));
   const l=await get(tx,reviewCollections.link,input.personId);
   need(l?.personId===input.personId&&sameScope(l,a)&&l.revision===v.revision);
   return {personId:input.personId,state:v.state,revision:v.revision,operationId:v.operationId,businessAccess:false,productionAuthorized:false};
  },{readOnly:true});
 }
 async function revokeCanonicalAccess(token,input){
  const t=await tokenClaims(token);need(enableActivationReview===true&&exact(input,['personId','expectedRevision'])&&uuid(input.personId)&&revision(input.expectedRevision));
  const operationId=randomUUID(),auditId=randomUUID();
  const pending=await db.runTransaction(async tx=>{
   const {a,v}=await activationContext(tx,t,input.personId),x=await target(tx,a,input.personId);
   need(v.state==='active-no-role'&&v.revision===x.link.revision&&v.revision===input.expectedRevision);
   const roles=await tx.get(db.collection('roleAssignments').where('personId','==',input.personId).limit(1));need(roles.empty);
   const i=await get(tx,'authIdentities',x.link.authIdentityId);
   need(i?.status==='active'&&i.providerSubject.startsWith('staff-'));
   const next=v.revision+1,at=new Date(),meta={updatedAt:at,updatedBy:a.personId};
   // Deny canonical access BEFORE provider calls; no restore path in this experiment.
   tx.update(ref('people',input.personId),{status:'suspended',...meta});
   tx.update(ref('authIdentities',x.link.authIdentityId),{status:'disabled',...meta});
   tx.update(ref('organisationMemberships',x.link.organisationMembershipId),{status:'inactive',effectiveEndAt:at,...meta});
   tx.update(ref('tenantMemberships',x.link.tenantMembershipId),{status:'inactive',effectiveEndAt:at});
   tx.update(ref(reviewCollections.link,input.personId),{revision:next});
   tx.update(ref(reviewCollections.lifecycle,input.personId),{state:'revoke-pending',revision:next,operationId,revokeProviderSubject:i.providerSubject});
   audit(tx,a,input.personId,'staff-review-access-denied',auditId);
   return {personId:input.personId,expectedRevision:next,operationId};
  });
  return recoverRevocation(token,pending);
 }
 async function recoverRevocation(token,input){
  const t=await tokenClaims(token);
  need(enableActivationReview===true&&exact(input,['personId','expectedRevision','operationId'])&&uuid(input.personId)&&revision(input.expectedRevision)&&uuid(input.operationId));
  const check=async tx=>{
   const {a,v}=await activationContext(tx,t,input.personId);
   need(v.state==='revoke-pending'&&v.revision===input.expectedRevision&&v.operationId===input.operationId);
   const l=await get(tx,reviewCollections.link,input.personId);
   need(l?.personId===input.personId&&sameScope(l,a)&&l.revision===v.revision);
   const [p,i,m,tm]=await Promise.all([get(tx,'people',input.personId),get(tx,'authIdentities',l.authIdentityId),get(tx,'organisationMemberships',l.organisationMembershipId),get(tx,'tenantMemberships',l.tenantMembershipId)]);
   need(p?.personId===input.personId&&p.status==='suspended'&&i?.authIdentityId===l.authIdentityId&&i.personId===input.personId&&i.status==='disabled'&&i.provider==='firebase'&&i.providerSubject===v.revokeProviderSubject&&i.providerSubject.startsWith('staff-')&&m?.organisationMembershipId===l.organisationMembershipId&&m.personId===input.personId&&m.organisationId===a.organisationId&&m.status==='inactive'&&tm?.tenantMembershipId===l.tenantMembershipId&&tm.personId===input.personId&&tm.tenantId===a.tenantId&&tm.status==='inactive');
   const memberships=await Promise.all(['organisationMemberships','tenantMemberships','authIdentities'].map(k=>tx.get(db.collection(k).where('personId','==',input.personId).limit(2))));
   need(memberships.every((s,n)=>s.size===1&&s.docs[0].id===[l.organisationMembershipId,l.tenantMembershipId,l.authIdentityId][n]));
   const aliases=await tx.get(db.collection('authIdentities').where('providerSubject','==',i.providerSubject).limit(2));need(aliases.size===1&&aliases.docs[0].id===l.authIdentityId);
   need(!await get(tx,reviewCollections.grant,reviewGrantKey(i.providerSubject)));
   for(const collection of ['admissionsAdministrationGrants','roleAssignments'])need((await tx.get(db.collection(collection).where('personId','==',input.personId).limit(1))).empty);
   const intents=await tx.get(db.collection(reviewCollections.provisioning).where('personId','==',input.personId).limit(2));
   need(intents.size===1);const provision=intents.docs[0].data();need(provision.state==='completed'&&sameScope(provision,a)&&provision.providerSubject===i.providerSubject);
   return {a,v,l,i,provision};
  };
  const x=await db.runTransaction(check,{readOnly:true});
  const u=await auth.getUser(x.i.providerSubject);
  need(u.uid===x.i.providerSubject&&typeof u.email==='string'&&hash(u.email)===x.provision.emailKey);
  // Repeating a disable/revoke is monotonic because restoration is not implemented.
  if(!u.disabled)await auth.updateUser(u.uid,{disabled:true});
  await auth.revokeRefreshTokens(u.uid);
  await afterProviderDisabled();
  const observed=await auth.getUser(u.uid);need(observed.disabled===true&&observed.email===u.email);
  need((await tokenClaims(token)).uid===t.uid);
  const auditId=randomUUID();
  return db.runTransaction(async tx=>{
   const {a,v,l,i}=await check(tx);need(i.providerSubject===observed.uid);
   const next=v.revision+1;
   tx.update(ref(reviewCollections.link,input.personId),{revision:next});
   tx.update(ref(reviewCollections.lifecycle,input.personId),{state:'revoked',revision:next,revokeProviderSubject:null});
   audit(tx,a,input.personId,'staff-review-provider-revoked',auditId);
   return {personId:input.personId,state:'revoked',revision:next,loginEnabled:false,businessAccess:false,productionAuthorized:false};
  });
 }
 // P05.11: terminal/disabled profile changes; no second provider enable.
 async function retainedTarget(tx,a,personId){
  need(uuid(personId)&&personId!==a.personId);
  const l=await get(tx,reviewCollections.link,personId);
  need(l?.personId===personId&&l.kind==='ordinary-review-staff'&&sameScope(l,a)&&revision(l.revision)&&['authIdentityId','organisationMembershipId','tenantMembershipId'].every(k=>uuid(l[k]))&&new Set([personId,l.authIdentityId,l.organisationMembershipId,l.tenantMembershipId]).size===4);
  const [p,i,m,t]=await Promise.all([get(tx,'people',personId),get(tx,'authIdentities',l.authIdentityId),get(tx,'organisationMemberships',l.organisationMembershipId),get(tx,'tenantMemberships',l.tenantMembershipId)]);
  need(p?.personId===personId&&p.kind==='adult'&&i?.authIdentityId===l.authIdentityId&&i.personId===personId&&i.provider==='firebase'&&typeof i.providerSubject==='string'&&i.providerSubject.startsWith('staff-'));
  need(m?.organisationMembershipId===l.organisationMembershipId&&m.personId===personId&&m.organisationId===a.organisationId&&m.role==='member'&&t?.tenantMembershipId===l.tenantMembershipId&&t.personId===personId&&t.tenantId===a.tenantId);
  const rows=await Promise.all(['organisationMemberships','tenantMemberships','authIdentities'].map(k=>tx.get(db.collection(k).where('personId','==',personId).limit(2))));
  need(rows.every((s,n)=>s.size===1&&s.docs[0].id===[l.organisationMembershipId,l.tenantMembershipId,l.authIdentityId][n]));
  const aliases=await tx.get(db.collection('authIdentities').where('providerSubject','==',i.providerSubject).limit(2));
  need(aliases.size===1&&aliases.docs[0].id===l.authIdentityId&&!await get(tx,reviewCollections.grant,reviewGrantKey(i.providerSubject)));
  for(const collection of ['admissionsAdministrationGrants','roleAssignments'])need((await tx.get(db.collection(collection).where('personId','==',personId).limit(1))).empty);
  const intents=await tx.get(db.collection(reviewCollections.provisioning).where('personId','==',personId).limit(2));
  need(intents.size===1);
  const provision=intents.docs[0].data();
  need(provision.state==='completed'&&sameScope(provision,a)&&provision.providerSubject===i.providerSubject&&provision.authIdentityId===l.authIdentityId&&provision.organisationMembershipId===l.organisationMembershipId&&provision.tenantMembershipId===l.tenantMembershipId);
  const email=await get(tx,reviewCollections.emailReservation,provision.emailKey);
  need(email?.personId===personId&&email.reservationKey===intents.docs[0].id);
  return {l,p,i,m,t,provision};
 }
 async function reconcileStaff(token,input){
  const t=await tokenClaims(token);need(exact(input,['personId'])&&uuid(input.personId));
  const inspect=async tx=>{
   const a=await actor(tx,t),x=await retainedTarget(tx,a,input.personId),v=await get(tx,reviewCollections.lifecycle,input.personId);
   need(!v||sameScope(v,a)&&v.personId===input.personId&&v.revision===x.l.revision);
   return {x,state:v?.state??'provisioned-disabled'};
  };
  const {x,state}=await db.runTransaction(inspect,{readOnly:true});
  let provider='unavailable';
  try{const u=await auth.getUser(x.i.providerSubject);provider=u.uid===x.i.providerSubject&&typeof u.email==='string'&&hash(u.email)===x.provision.emailKey?(u.disabled?'disabled':u.emailVerified?'enabled-verified':'enabled-unverified'):'identity-mismatch';}catch(e){if(e.code==='auth/user-not-found')provider='missing';}
  need((await tokenClaims(token)).uid===t.uid);
  const again=await db.runTransaction(inspect,{readOnly:true});
  need(again.x.l.revision===x.l.revision&&again.state===state&&again.x.i.providerSubject===x.i.providerSubject&&again.x.provision.emailKey===x.provision.emailKey);
  const active=state==='active-no-role',archived=state==='archived',suspended=['revoked','revoke-pending'].includes(state);
  const pending=['enable-pending','revoke-pending'].includes(state);
  const canonicalMatch=again.x.p.status===(archived?'archived':suspended?'suspended':'active')&&again.x.i.status===(active?'active':archived?'archived':'disabled')&&again.x.m.status===(active?'active':'inactive')&&again.x.t.status===(active?'active':'inactive');
  return {personId:input.personId,state,revision:x.l.revision,provider,canonicalMatch,disposition:pending?'operation-pending':canonicalMatch&&provider===(active?'enabled-verified':'disabled')?'consistent-observation':'review-required',businessAccess:false,productionAuthorized:false};
 }
 async function retainStaff(token,input){
  const t=await tokenClaims(token);need(enableActivationReview===true&&exact(input,['personId','expectedRevision','action'])&&uuid(input.personId)&&revision(input.expectedRevision)&&['restore-profile','archive'].includes(input.action));
  const check=async tx=>{
   const {a,v}=await activationContext(tx,t,input.personId),x=await retainedTarget(tx,a,input.personId);
   need(v.revision===input.expectedRevision&&v.revision===x.l.revision&&x.i.status==='disabled'&&x.m.status==='inactive'&&x.t.status==='inactive'&&x.m.effectiveEndAt&&x.t.effectiveEndAt);
   need(input.action==='restore-profile'?v.state==='revoked'&&x.p.status==='suspended':(v.state==='revoked'&&x.p.status==='suspended'||v.state==='restored-disabled'&&x.p.status==='active'));
   return {a,v,x};
  };
  const {x}=await db.runTransaction(check,{readOnly:true});
  const u=await auth.getUser(x.i.providerSubject);
  need(u.uid===x.i.providerSubject&&u.disabled===true&&typeof u.email==='string'&&hash(u.email)===x.provision.emailKey);
  need((await tokenClaims(token)).uid===t.uid);
  const auditId=randomUUID();
  return db.runTransaction(async tx=>{
   const {a,v,x}=await check(tx);need(x.i.providerSubject===u.uid&&x.provision.emailKey===hash(u.email));
   const archive=input.action==='archive',state=archive?'archived':'restored-disabled',next=v.revision+1,meta={updatedAt:new Date(),updatedBy:a.personId};
   tx.update(ref('people',input.personId),{status:archive?'archived':'active',...meta});
   if(archive)tx.update(ref('authIdentities',x.l.authIdentityId),{status:'archived',...meta});
   tx.update(ref(reviewCollections.link,input.personId),{revision:next});
   tx.update(ref(reviewCollections.lifecycle,input.personId),{state,revision:next});
   audit(tx,a,input.personId,'staff-review-'+state,auditId);
   return {personId:input.personId,state,revision:next,loginEnabled:false,businessAccess:false,productionAuthorized:false};
  });
 }
 async function cancelUnclaimedProvisioning(token,input){
  const t=await tokenClaims(token);need(exact(input,['requestId'])&&uuid(input.requestId));
  const auditId=randomUUID();
  return db.runTransaction(async tx=>{
   const a=await actor(tx,t),key=reservationId(a,input.requestId),v=await get(tx,reviewCollections.provisioning,key);
   need(v&&sameScope(v,a)&&v.actorPersonId===a.personId&&v.grantRevision===a.revision&&v.fence===0&&v.leaseUntil===0);
   const e=await get(tx,reviewCollections.emailReservation,v.emailKey),o=await get(tx,'outboxEvents',v.outboxEventId);
   need(e?.personId===v.personId&&e.reservationKey===key&&o?.outboxEventId===v.outboxEventId&&o.tenantId===a.tenantId&&o.sourceRecordKey===v.personId&&o.idempotencyKey===key);
   if(v.state==='cancelled'){need(o.status==='cancelled');return safeIntent(v);}
   need(v.state==='reserved'&&o.status==='pending');
   const {email,displayName,...rest}=v;
   tx.set(ref(reviewCollections.provisioning,key),{...rest,state:'cancelled'});
   tx.update(ref('outboxEvents',v.outboxEventId),{status:'cancelled'});
   audit(tx,a,v.personId,'staff-review-unclaimed-provision-cancelled',auditId);
   return safeIntent({...rest,state:'cancelled'});
  });
 }
 // Permission integration is an eligibility preview, never a role grant or CRM permission.
 async function responsibilityPreview(token,input){
  const t=await tokenClaims(token);
  need(exact(input,['personId','expectedRevision','role','funnel','campusId'])&&uuid(input.personId)&&revision(input.expectedRevision)&&validRoleFunnel(input.role,input.funnel));
  return db.runTransaction(async tx=>{
   const a=await actor(tx,t),x=await target(tx,a,input.personId);
   need(x.link.revision===input.expectedRevision);
   const v=await get(tx,reviewCollections.lifecycle,input.personId);
   need(v?.state==='active-no-role'&&v.revision===x.link.revision&&sameScope(v,a));
   const definition=roleDefinitions.find(r=>r.id===input.role);
   if(isBranchRole(input.role)){
    need(uuid(input.campusId));
    const campus=await get(tx,'campuses',input.campusId);
    need(campus?.campusId===input.campusId&&sameScope(campus,a)&&campus.status==='active');
   }else need(input.campusId===null);
   return {personId:input.personId,revision:x.link.revision,role:definition.id,scope:definition.scope,funnel:input.funnel,campusId:input.campusId,candidateCommands:candidateCommands(input.role),assignmentStatus:'held',businessAccess:false,administrativeGrant:false,productionAuthorized:false};
  },{readOnly:true});
 }
 // P05.13: authentication is independent of inventory and does not read staff records.
 async function workspaceSession(token){
  const t=await tokenClaims(token);
  return db.runTransaction(async tx=>{
   await actor(tx,t);
   return {authenticated:true,activationReviewEnabled:enableActivationReview===true,invitationReviewEnabled:typeof deliverInvitation==='function',productionAuthorized:false};
  },{readOnly:true});
 }
 // P05.12: bounded workspace queries. Only the pilot's own reservation inventory.
 async function workspaceList(token,input){
  const t=await tokenClaims(token);need(exact(input,['limit','after'])&&Number.isInteger(input.limit)&&input.limit>=1&&input.limit<=8&&(input.after===null||/^[a-f0-9]{64}$/.test(input.after)));
  return db.runTransaction(async tx=>{
   const a=await actor(tx,t);
   let q=db.collection(reviewCollections.provisioning).where('actorPersonId','==',a.personId).orderBy('__name__');
   if(input.after){const cursor=await get(tx,reviewCollections.provisioning,input.after);need(cursor&&sameScope(cursor,a)&&cursor.actorPersonId===a.personId);q=q.startAfter(ref(reviewCollections.provisioning,input.after));}
   const rows=await tx.get(q.limit(input.limit+1)),people=[];
   for(const row of rows.docs.slice(0,input.limit)){
    const v=row.data();need(sameScope(v,a)&&v.actorPersonId===a.personId&&uuid(v.personId)&&['reserved','leased','cancelled','completed'].includes(v.state));
    if(v.state==='completed'){
     const x=await retainedTarget(tx,a,v.personId),lifecycle=await get(tx,reviewCollections.lifecycle,v.personId);
     need(!lifecycle||sameScope(lifecycle,a)&&lifecycle.personId===v.personId&&lifecycle.revision===x.l.revision);
     people.push({personId:v.personId,displayName:x.p.displayName,state:lifecycle?.state??'provisioned-disabled',revision:x.l.revision});
    }else people.push({personId:v.personId,displayName:v.state==='cancelled'?'Cancelled reservation':v.displayName,state:v.state,revision:null,requestId:uuid(v.requestId)&&reservationId(a,v.requestId)===row.id&&v.grantRevision===a.revision?v.requestId:null});
   }
   return {people,nextCursor:rows.size>input.limit?rows.docs[input.limit-1].id:null,activationReviewEnabled:enableActivationReview===true,productionAuthorized:false};
  },{readOnly:true});
 }
 async function workspaceProfile(token,input){
  const t=await tokenClaims(token);need(exact(input,['personId'])&&uuid(input.personId));
  return db.runTransaction(async tx=>{
   const a=await actor(tx,t),x=await retainedTarget(tx,a,input.personId),v=await get(tx,reviewCollections.lifecycle,input.personId);
   need(!v||sameScope(v,a)&&v.personId===input.personId&&v.revision===x.l.revision);
   return {personId:input.personId,displayName:x.p.displayName,profileStatus:x.p.status,identityStatus:x.i.status,membershipStatus:x.m.status,tenantMembershipStatus:x.t.status,revision:x.l.revision,state:v?.state??'provisioned-disabled',deliveryState:v?.deliveryState??null,operationId:v?.operationId??null,activationReviewEnabled:enableActivationReview===true,invitationReviewEnabled:typeof deliverInvitation==='function',productionAuthorized:false};
  },{readOnly:true});
 }
 async function workspaceAudit(token,input){
  const t=await tokenClaims(token);need(exact(input,['personId','after'])&&uuid(input.personId)&&(input.after===null||uuid(input.after)));
  return db.runTransaction(async tx=>{
   const a=await actor(tx,t);await retainedTarget(tx,a,input.personId);
   let q=db.collection('auditLogs').where('entityReference','==',input.personId).orderBy('__name__');
   if(input.after){const e=await get(tx,'auditLogs',input.after);need(e?.tenantId===a.tenantId&&e.entityReference===input.personId);q=q.startAfter(ref('auditLogs',input.after));}
   const rows=await tx.get(q.limit(11));
   const events=rows.docs.slice(0,10).map(row=>{const e=row.data();need(e.auditEventId===row.id&&e.tenantId===a.tenantId&&e.entityReference===input.personId&&typeof e.action==='string'&&e.action.startsWith('staff-review-'));return {action:e.action,occurredAt:e.occurredAt.toDate().toISOString()};});
   return {events,nextCursor:rows.size>10?rows.docs[9].id:null,productionAuthorized:false};
  },{readOnly:true});
 }
 // P06A: separately authorized institution/campus review. No partner delegation or public route.
 const institutionGrants='reviewInstitutionAdministrationGrants',institutionReceipts='reviewInstitutionCommandReceipts',campusNames='reviewInstitutionCampusNames';
 const institutionMasters='reviewInstitutionMasters',campusMasters='reviewInstitutionCampusMasters',organisationNames='reviewInstitutionOrganisationNames',partnershipDrafts='reviewInstitutionPartnershipDrafts';
 async function institutionContext(tx,t,organisationId){
  need(uuid(organisationId));
  const a=await actor(tx,t),key=hash(JSON.stringify([a.personId,a.tenantId,organisationId]));
  const grant=await get(tx,institutionGrants,key),org=await get(tx,'organisations',organisationId);
  need(grant?.kind==='institution-review-pilot'&&grant.permission==='campus-master-review'&&grant.status==='active'&&grant.actorPersonId===a.personId&&grant.staffGrantRevision===a.revision&&grant.tenantId===a.tenantId&&grant.organisationId===organisationId&&revision(grant.revision));
  need(org?.organisationId===organisationId&&org.tenantId===a.tenantId&&org.type==='school'&&org.status==='active'&&typeof org.name==='string');
  return {a,grant,org};
 }
 async function institutionOverview(token,input){
  const t=await tokenClaims(token);need(exact(input,['organisationId','limit','after'])&&uuid(input.organisationId)&&Number.isInteger(input.limit)&&input.limit>=1&&input.limit<=10&&(input.after===null||uuid(input.after)));
  return db.runTransaction(async tx=>{
   const {a,grant,org}=await institutionContext(tx,t,input.organisationId);
   let q=db.collection('campuses').where('organisationId','==',org.organisationId).orderBy('__name__');
   if(input.after){const previous=await get(tx,'campuses',input.after);need(previous?.campusId===input.after&&previous.tenantId===a.tenantId&&previous.organisationId===org.organisationId);q=q.startAfter(ref('campuses',input.after));}
   const rows=await tx.get(q.limit(input.limit+1));
   const campuses=[];
   for(const row of rows.docs.slice(0,input.limit)){
    const v=row.data();need(v.campusId===row.id&&v.tenantId===a.tenantId&&v.organisationId===org.organisationId&&typeof v.name==='string'&&v.timeZone==='Asia/Kolkata'&&['active','inactive'].includes(v.status));
    const m=await get(tx,campusMasters,v.campusId);
    need(!m||m.campusId===v.campusId&&sameScope(m,v)&&revision(m.revision)&&['draft','activation-held','archived'].includes(m.state)&&v.status==='inactive');
    campuses.push({campusId:v.campusId,name:v.name,timeZone:v.timeZone,status:v.status,reviewState:m?.state??'unmanaged',revision:m?.revision??null});
   }
   return {organisationId:org.organisationId,name:org.name,grantRevision:grant.revision,campuses,nextCursor:rows.size>input.limit?rows.docs[input.limit-1].id:null,partnershipDelegation:false,productionAuthorized:false};
  },{readOnly:true});
 }
 async function createReviewCampus(token,input){
  const t=await tokenClaims(token);
  need(exact(input,['version','requestId','organisationId','expectedGrantRevision','name'])&&input.version===1&&uuid(input.requestId)&&uuid(input.organisationId)&&revision(input.expectedGrantRevision)&&typeof input.name==='string'&&/^Sample Campus [A-Za-z][A-Za-z0-9 -]{0,39}$/.test(input.name)&&input.name===input.name.trim());
  const campusId=randomUUID(),auditId=randomUUID(),normalized=input.name.toLowerCase().replace(/ +/g,' ');
  return db.runTransaction(async tx=>{
   const {a,grant,org}=await institutionContext(tx,t,input.organisationId);
   need(grant.revision===input.expectedGrantRevision);
   const key=hash(JSON.stringify([a.personId,a.tenantId,org.organisationId,input.requestId])),fingerprint=hash(JSON.stringify([input.version,input.organisationId,input.expectedGrantRevision,input.name]));
   const prior=await get(tx,institutionReceipts,key);
   if(prior){
    need(prior.fingerprint===fingerprint&&prior.actorPersonId===a.personId&&prior.tenantId===a.tenantId&&prior.organisationId===org.organisationId&&uuid(prior.campusId));
    const existing=await get(tx,'campuses',prior.campusId);
    need(existing?.campusId===prior.campusId&&existing.tenantId===a.tenantId&&existing.organisationId===org.organisationId);
    // Creation receipt is historical; subsequent lifecycle changes do not re-create the campus.
    return {campusId:prior.campusId,status:'inactive',productionAuthorized:false};
   }
   const nameKey=hash(JSON.stringify([a.tenantId,org.organisationId,normalized]));
   need(!await get(tx,campusNames,nameKey));
   // This reservation protects candidate writes only. No claim of uniqueness over imported legacy data.
   const exactNames=await tx.get(db.collection('campuses').where('organisationId','==',org.organisationId).where('name','==',input.name).limit(1));need(exactNames.empty);
   tx.create(ref('campuses',campusId),{campusId,tenantId:a.tenantId,organisationId:org.organisationId,name:input.name,timeZone:'Asia/Kolkata',status:'inactive'});
   tx.create(ref(campusNames,nameKey),{tenantId:a.tenantId,organisationId:org.organisationId,campusId});
   tx.create(ref(campusMasters,campusId),{campusId,tenantId:a.tenantId,organisationId:org.organisationId,revision:1,state:'draft',nameKey});
   tx.create(ref(institutionReceipts,key),{fingerprint,actorPersonId:a.personId,tenantId:a.tenantId,organisationId:org.organisationId,campusId});
   audit(tx,a,campusId,'institution-review-campus-created',auditId);
   return {campusId,status:'inactive',productionAuthorized:false};
  });
 }
 // P06B: separate tenant onboarding and partnership review authority.
 const normalizedName=s=>s.toLowerCase().replace(/ +/g,' ');
 const fictionalName=(s,prefix)=>typeof s==='string'&&s===s.trim()&&(prefix==='School'?/^Sample School [A-Za-z][A-Za-z0-9 -]{0,39}$/:/^Sample Campus [A-Za-z][A-Za-z0-9 -]{0,39}$/).test(s);
 async function domainGrant(tx,t,permission){
  const a=await actor(tx,t),key=hash(JSON.stringify([a.personId,a.tenantId,permission]));
  const g=await get(tx,'reviewInstitutionDomainGrants',key);
  need(g?.kind==='institution-domain-review'&&g.permission===permission&&g.status==='active'&&g.actorPersonId===a.personId&&g.tenantId===a.tenantId&&g.staffGrantRevision===a.revision&&revision(g.revision));
  return {a,g};
 }
 const receiptKey=(a,operation,requestId)=>hash(JSON.stringify([a.personId,a.tenantId,operation,requestId]));
 const receiptMatches=(r,a,fingerprint)=>r?.actorPersonId===a.personId&&r.tenantId===a.tenantId&&r.fingerprint===fingerprint;
 async function onboardReviewInstitution(token,input){
  const t=await tokenClaims(token);need(exact(input,['version','requestId','expectedGrantRevision','name'])&&input.version===1&&uuid(input.requestId)&&revision(input.expectedGrantRevision)&&fictionalName(input.name,'School'));
  const organisationId=randomUUID(),auditId=randomUUID();
  return db.runTransaction(async tx=>{
   const {a,g}=await domainGrant(tx,t,'institution-onboarding-review');need(g.revision===input.expectedGrantRevision);
   const key=receiptKey(a,'onboard',input.requestId),fingerprint=hash(JSON.stringify([input.version,input.name,input.expectedGrantRevision])),prior=await get(tx,institutionReceipts,key);
   if(prior){need(receiptMatches(prior,a,fingerprint)&&uuid(prior.organisationId));return {organisationId:prior.organisationId,status:'paused',revision:1,productionAuthorized:false};}
   const nameKey=hash(JSON.stringify([a.tenantId,normalizedName(input.name)]));
   need(!await get(tx,organisationNames,nameKey));
   need((await tx.get(db.collection('organisations').where('tenantId','==',a.tenantId).where('name','==',input.name).limit(1))).empty);
   const at=new Date();
   tx.create(ref('organisations',organisationId),{organisationId,tenantId:a.tenantId,type:'school',name:input.name,status:'paused',countryCode:'IN',schemaVersion:1,createdAt:at,updatedAt:at,createdBy:a.personId,updatedBy:a.personId});
   tx.create(ref(institutionMasters,organisationId),{organisationId,tenantId:a.tenantId,revision:1,state:'draft',legalIdentityVerified:false,nameKey});
   tx.create(ref(organisationNames,nameKey),{tenantId:a.tenantId,organisationId});
   tx.create(ref(institutionReceipts,key),{actorPersonId:a.personId,tenantId:a.tenantId,fingerprint,organisationId});
   audit(tx,a,organisationId,'institution-review-onboarded-paused',auditId);
   return {organisationId,status:'paused',revision:1,productionAuthorized:false};
  });
 }
 async function onboardingOverview(token,input){
  const t=await tokenClaims(token);need(exact(input,['limit','after'])&&Number.isInteger(input.limit)&&input.limit>=1&&input.limit<=10&&(input.after===null||uuid(input.after)));
  return db.runTransaction(async tx=>{
   const {a,g}=await domainGrant(tx,t,'institution-onboarding-review');
   let q=db.collection(institutionMasters).where('tenantId','==',a.tenantId).orderBy('__name__');
   if(input.after){const previous=await get(tx,institutionMasters,input.after);need(previous?.organisationId===input.after&&previous.tenantId===a.tenantId);q=q.startAfter(ref(institutionMasters,input.after));}
   const rows=await tx.get(q.limit(input.limit+1)),institutions=[];
   for(const row of rows.docs.slice(0,input.limit)){
    const m=row.data(),org=await get(tx,'organisations',row.id);
    need(m.organisationId===row.id&&m.tenantId===a.tenantId&&revision(m.revision)&&m.legalIdentityVerified===false&&['draft','activation-held','archived'].includes(m.state)&&org?.organisationId===row.id&&org.tenantId===a.tenantId&&org.type==='school'&&org.status===(m.state==='archived'?'archived':'paused'));
    institutions.push({organisationId:row.id,name:org.name,status:org.status,reviewState:m.state,revision:m.revision,legalIdentityVerified:false});
   }
   return {institutions,grantRevision:g.revision,nextCursor:rows.size>input.limit?rows.docs[input.limit-1].id:null,productionAuthorized:false};
  },{readOnly:true});
 }
 async function reviewInstitutionLifecycle(token,input){
  const t=await tokenClaims(token);need(exact(input,['version','requestId','organisationId','expectedGrantRevision','expectedRevision','action'])&&input.version===1&&uuid(input.requestId)&&uuid(input.organisationId)&&revision(input.expectedGrantRevision)&&revision(input.expectedRevision)&&['review-readiness','archive'].includes(input.action));
  const auditId=randomUUID();
  return db.runTransaction(async tx=>{
   const {a,g}=await domainGrant(tx,t,'institution-onboarding-review');need(g.revision===input.expectedGrantRevision);
   const org=await get(tx,'organisations',input.organisationId),m=await get(tx,institutionMasters,input.organisationId);
   need(org?.organisationId===input.organisationId&&org.tenantId===a.tenantId&&org.type==='school'&&m?.organisationId===org.organisationId&&m.tenantId===a.tenantId&&m.legalIdentityVerified===false&&revision(m.revision));
   const key=receiptKey(a,'institution-lifecycle',input.requestId),fingerprint=hash(JSON.stringify([input.organisationId,input.expectedGrantRevision,input.expectedRevision,input.action])),prior=await get(tx,institutionReceipts,key);
   if(prior){need(receiptMatches(prior,a,fingerprint)&&prior.organisationId===org.organisationId);return {...prior.result,productionAuthorized:false};}
   need(org.status==='paused'&&m.revision===input.expectedRevision&&['draft','activation-held'].includes(m.state));
   need(input.action==='archive'||m.state==='draft');
   // Never archive an institution with dependent campus/partnership records in this slice.
   if(input.action==='archive'){
    need((await tx.get(db.collection('campuses').where('organisationId','==',org.organisationId).limit(1))).empty);
    for(const collection of ['schoolPartnerships',partnershipDrafts])for(const field of ['customerOrganisationId','providerOrganisationId'])need((await tx.get(db.collection(collection).where(field,'==',org.organisationId).limit(1))).empty);
    need((await tx.get(db.collection('organisationMemberships').where('organisationId','==',org.organisationId).limit(1))).empty);
   }
   const result={organisationId:org.organisationId,status:input.action==='archive'?'archived':'paused',state:input.action==='archive'?'archived':'activation-held',revision:m.revision+1};
   tx.update(ref('organisations',org.organisationId),{status:result.status,updatedAt:new Date(),updatedBy:a.personId});
   tx.update(ref(institutionMasters,org.organisationId),{state:result.state,revision:result.revision});
   tx.create(ref(institutionReceipts,key),{actorPersonId:a.personId,tenantId:a.tenantId,organisationId:org.organisationId,fingerprint,result});
   audit(tx,a,org.organisationId,'institution-review-'+result.state,auditId);return {...result,productionAuthorized:false};
  });
 }
 async function campusLifecycle(token,input){
  const t=await tokenClaims(token);need(exact(input,['version','requestId','organisationId','campusId','expectedGrantRevision','expectedRevision','action','name'])&&input.version===1&&uuid(input.requestId)&&uuid(input.organisationId)&&uuid(input.campusId)&&revision(input.expectedGrantRevision)&&revision(input.expectedRevision)&&['rename','review-readiness','archive'].includes(input.action)&&(input.action==='rename'?fictionalName(input.name,'Campus'):input.name===null));
  const auditId=randomUUID();
  return db.runTransaction(async tx=>{
   const {a,grant,org}=await institutionContext(tx,t,input.organisationId);need(grant.revision===input.expectedGrantRevision);
   const v=await get(tx,'campuses',input.campusId),m=await get(tx,campusMasters,input.campusId);
   need(v?.campusId===input.campusId&&v.tenantId===a.tenantId&&v.organisationId===org.organisationId&&v.status==='inactive'&&m?.campusId===v.campusId&&sameScope(m,v)&&revision(m.revision));
   const key=receiptKey(a,'campus-lifecycle',input.requestId),fingerprint=hash(JSON.stringify([input.organisationId,input.campusId,input.expectedGrantRevision,input.expectedRevision,input.action,input.name])),prior=await get(tx,institutionReceipts,key);
   if(prior){need(receiptMatches(prior,a,fingerprint)&&prior.organisationId===org.organisationId&&prior.campusId===v.campusId);return {...prior.result,productionAuthorized:false};}
   need(m.revision===input.expectedRevision&&['draft','activation-held'].includes(m.state)&& (input.action!=='review-readiness'||m.state==='draft'));
   const currentName=await get(tx,campusNames,m.nameKey);need(currentName?.campusId===v.campusId&&sameScope(currentName,v)&&m.nameKey===hash(JSON.stringify([a.tenantId,org.organisationId,normalizedName(v.name)])));
   let nameKey=m.nameKey;
   if(input.action==='rename'){
    need(input.name!==v.name);
    nameKey=hash(JSON.stringify([a.tenantId,org.organisationId,normalizedName(input.name)]));
    if(nameKey!==m.nameKey){
     need(!await get(tx,campusNames,nameKey));need((await tx.get(db.collection('campuses').where('organisationId','==',org.organisationId).where('name','==',input.name).limit(1))).empty);
    }
   }
   if(input.action==='archive'){need((await tx.get(db.collection(planning).where('campusId','==',v.campusId).limit(1))).empty);need((await tx.get(db.collection(crmRoster).where('campusId','==',v.campusId).limit(1))).empty);need((await tx.get(db.collection(crmAssignments).where('campusId','==',v.campusId).limit(1))).empty);}
   const state=input.action==='archive'?'archived':input.action==='review-readiness'?'activation-held':'draft',result={campusId:v.campusId,state,status:'inactive',revision:m.revision+1};
   // Keep prior name reservations as historical aliases; no reuse or physical deletion.
   if(nameKey!==m.nameKey)tx.create(ref(campusNames,nameKey),{tenantId:a.tenantId,organisationId:org.organisationId,campusId:v.campusId});
   if(input.action==='rename')tx.update(ref('campuses',v.campusId),{name:input.name});
   tx.update(ref(campusMasters,v.campusId),{revision:result.revision,state,nameKey});
   tx.create(ref(institutionReceipts,key),{actorPersonId:a.personId,tenantId:a.tenantId,organisationId:org.organisationId,campusId:v.campusId,fingerprint,result});
   audit(tx,a,v.campusId,'institution-review-campus-'+input.action,auditId);
   return {...result,productionAuthorized:false};
  });
 }
 // Fictional BPT-shaped proposal only, kept outside the canonical collection.
 const validDay=s=>typeof s==='string'&&/^20[0-9]{2}-[0-9]{2}-[0-9]{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
 async function proposePartnership(token,input){
  const t=await tokenClaims(token);need(exact(input,['version','requestId','expectedGrantRevision','customerOrganisationId','providerOrganisationId','startDay','endDay'])&&input.version===1&&uuid(input.requestId)&&revision(input.expectedGrantRevision)&&uuid(input.customerOrganisationId)&&uuid(input.providerOrganisationId)&&input.customerOrganisationId!==input.providerOrganisationId&&validDay(input.startDay)&&validDay(input.endDay)&&input.startDay<input.endDay);
  const proposalId=randomUUID(),auditId=randomUUID();
  return db.runTransaction(async tx=>{
   const {a,g}=await domainGrant(tx,t,'partnership-review');need(g.revision===input.expectedGrantRevision);
   // Both parties must be in the pilot tenant, one is the pilot's operating company.
   const customer=await get(tx,'organisations',input.customerOrganisationId),provider=await get(tx,'organisations',input.providerOrganisationId);
   const parties=[customer,provider];need(parties.every(x=>x?.tenantId===a.tenantId&&['active','paused'].includes(x.status))&&customer.organisationId===input.customerOrganisationId&&provider.organisationId===input.providerOrganisationId);
   const company=parties.find(x=>x.organisationId===a.organisationId),school=parties.find(x=>x.organisationId!==a.organisationId);
   need(company?.type==='company'&&company.status==='active'&&school?.type==='school'&&school.status==='paused');
   const master=await get(tx,institutionMasters,school.organisationId);need(master?.organisationId===school.organisationId&&master.tenantId===a.tenantId&&['draft','activation-held'].includes(master.state)&&master.legalIdentityVerified===false);
   const key=receiptKey(a,'partnership-proposal',input.requestId),fingerprint=hash(JSON.stringify([input.expectedGrantRevision,input.customerOrganisationId,input.providerOrganisationId,input.startDay,input.endDay])),prior=await get(tx,institutionReceipts,key);
   if(prior){need(receiptMatches(prior,a,fingerprint)&&uuid(prior.proposalId));return {proposalId:prior.proposalId,status:'held',delegationApproved:false,productionAuthorized:false};}
   // Single held proposal per unordered party pair; overlaps/direction changes require review.
   const pair=hash(JSON.stringify([a.tenantId,...[customer.organisationId,provider.organisationId].sort()]));
   need(!await get(tx,'reviewInstitutionPartnershipPairs',pair));
   tx.create(ref(partnershipDrafts,proposalId),{proposalId,tenantId:a.tenantId,customerOrganisationId:customer.organisationId,providerOrganisationId:provider.organisationId,startDay:input.startDay,endDay:input.endDay,status:'held',delegationApproved:false,physicalScopeApproved:false,onlineScopeApproved:false});
   tx.create(ref('reviewInstitutionPartnershipPairs',pair),{proposalId,tenantId:a.tenantId});
   tx.create(ref(institutionReceipts,key),{actorPersonId:a.personId,tenantId:a.tenantId,fingerprint,proposalId});
   audit(tx,a,proposalId,'institution-review-partnership-proposed',auditId);return {proposalId,status:'held',delegationApproved:false,productionAuthorized:false};
  });
 }
 // P06C: bounded capability discovery; not a grant issuer or operational authority.
 async function institutionWorkspaceContext(token,input){
  const t=await tokenClaims(token);need(exact(input,[]));
  return db.runTransaction(async tx=>{
   const a=await actor(tx,t),permissions={};
   for(const permission of ['institution-onboarding-review','partnership-review']){
    const key=hash(JSON.stringify([a.personId,a.tenantId,permission])),g=await get(tx,'reviewInstitutionDomainGrants',key);
    permissions[permission]=g?.kind==='institution-domain-review'&&g.permission===permission&&g.status==='active'&&g.actorPersonId===a.personId&&g.tenantId===a.tenantId&&g.staffGrantRevision===a.revision&&revision(g.revision)?g.revision:null;
   }
   const rows=await tx.get(db.collection(institutionGrants).where('actorPersonId','==',a.personId).orderBy('__name__').limit(11)),campusScopes=[];
   for(const row of rows.docs.slice(0,10)){
    const g=row.data();
    if(g.kind!=='institution-review-pilot'||g.permission!=='campus-master-review'||g.status!=='active'||g.tenantId!==a.tenantId||g.staffGrantRevision!==a.revision||!uuid(g.organisationId)||!revision(g.revision)||row.id!==hash(JSON.stringify([a.personId,a.tenantId,g.organisationId])))continue;
    const org=await get(tx,'organisations',g.organisationId);
    if(org?.organisationId!==g.organisationId||org.tenantId!==a.tenantId||org.type!=='school'||org.status!=='active')continue;
    campusScopes.push({organisationId:org.organisationId,name:org.name,grantRevision:g.revision});
   }
   const company=await get(tx,'organisations',a.organisationId);
   return {permissions,campusScopes,scopeListTruncated:rows.size>10,operatingCompany:permissions['partnership-review']!==null&&company?.type==='company'?{organisationId:a.organisationId,name:company.name}:null,productionAuthorized:false};
  },{readOnly:true});
 }
 async function partnershipOverview(token,input){
  const t=await tokenClaims(token);need(exact(input,['limit','after'])&&Number.isInteger(input.limit)&&input.limit>=1&&input.limit<=10&&(input.after===null||uuid(input.after)));
  return db.runTransaction(async tx=>{
   const {a,g}=await domainGrant(tx,t,'partnership-review');
   let q=db.collection(partnershipDrafts).where('tenantId','==',a.tenantId).orderBy('__name__');
   if(input.after){const row=await get(tx,partnershipDrafts,input.after);need(row?.proposalId===input.after&&row.tenantId===a.tenantId);q=q.startAfter(ref(partnershipDrafts,input.after));}
   const rows=await tx.get(q.limit(input.limit+1)),proposals=[];
   for(const row of rows.docs.slice(0,input.limit)){
    const v=row.data();need(v.proposalId===row.id&&v.tenantId===a.tenantId&&v.status==='held'&&v.delegationApproved===false&&v.physicalScopeApproved===false&&v.onlineScopeApproved===false&&validDay(v.startDay)&&validDay(v.endDay)&&v.startDay<v.endDay&&[v.customerOrganisationId,v.providerOrganisationId].includes(a.organisationId));
    const parties=await Promise.all([get(tx,'organisations',v.customerOrganisationId),get(tx,'organisations',v.providerOrganisationId)]);
    need(parties.every((p,n)=>p?.organisationId===[v.customerOrganisationId,v.providerOrganisationId][n]&&p.tenantId===a.tenantId&&typeof p.name==='string'));
    proposals.push({proposalId:v.proposalId,customerOrganisationId:v.customerOrganisationId,customerName:parties[0].name,providerOrganisationId:v.providerOrganisationId,providerName:parties[1].name,startDay:v.startDay,endDay:v.endDay,status:'held',delegationApproved:false});
   }
   return {proposals,grantRevision:g.revision,nextCursor:rows.size>input.limit?rows.docs[input.limit-1].id:null,productionAuthorized:false};
  },{readOnly:true});
 }
 // P07A: unallocated review catalogue; never write canonical PRG/CRS or financial records.
 const academicDrafts='reviewAcademicCatalogueDrafts',academicNames='reviewAcademicCatalogueNames',academicReceipts='reviewAcademicCatalogueReceipts';
 const channelOk=x=>['physical','online'].includes(x);
 const draftKind=x=>['programme','course'].includes(x);
 async function academicContext(tx,t,input){
  const a=await actor(tx,t),permission='academic-catalogue-'+input.channel+'-review',key=hash(JSON.stringify([a.personId,a.tenantId,input.organisationId,permission]));
  const g=await get(tx,'reviewAcademicCatalogueGrants',key),org=await get(tx,'organisations',input.organisationId);
  need(g?.kind==='academic-catalogue-review'&&g.permission===permission&&g.status==='active'&&g.actorPersonId===a.personId&&g.staffGrantRevision===a.revision&&g.tenantId===a.tenantId&&g.organisationId===input.organisationId&&revision(g.revision));
  need(org?.organisationId===input.organisationId&&org.tenantId===a.tenantId&&org.status==='active'&&(input.channel==='physical'?org.type==='school':org.type==='company'&&org.organisationId===a.organisationId));
  return {a,g,org};
 }
 const draftScope=(v,a,input)=>v?.tenantId===a.tenantId&&v.organisationId===input.organisationId&&v.channel===input.channel;
 async function academicCatalogueOverview(token,input){
  const t=await tokenClaims(token);need(exact(input,['organisationId','channel','limit','after'])&&uuid(input.organisationId)&&channelOk(input.channel)&&Number.isInteger(input.limit)&&input.limit>=1&&input.limit<=10&&(input.after===null||uuid(input.after)));
  return db.runTransaction(async tx=>{
   const {a,g}=await academicContext(tx,t,input);
   let q=db.collection(academicDrafts).where('scopeKey','==',hash(JSON.stringify([a.tenantId,input.organisationId,input.channel]))).orderBy('__name__');
   if(input.after){const v=await get(tx,academicDrafts,input.after);need(draftScope(v,a,input)&&v.draftId===input.after&&v.scopeKey===hash(JSON.stringify([a.tenantId,input.organisationId,input.channel])));q=q.startAfter(ref(academicDrafts,input.after));}
   const rows=await tx.get(q.limit(input.limit+1)),drafts=rows.docs.slice(0,input.limit).map(row=>{
    const v=row.data();need(v.draftId===row.id&&draftScope(v,a,input)&&v.scopeKey===hash(JSON.stringify([a.tenantId,input.organisationId,input.channel]))&&draftKind(v.kind)&&revision(v.revision)&&['draft','review-held','archived'].includes(v.state));
    return {draftId:v.draftId,kind:v.kind,name:v.name,programmeDraftId:v.programmeDraftId,revision:v.revision,state:v.state};
   });
   return {drafts,grantRevision:g.revision,nextCursor:rows.size>input.limit?rows.docs[input.limit-1].id:null,productionAuthorized:false};
  },{readOnly:true});
 }
 async function createAcademicDraft(token,input){
  const t=await tokenClaims(token);need(exact(input,['version','requestId','organisationId','channel','expectedGrantRevision','kind','name','programmeDraftId'])&&input.version===1&&uuid(input.requestId)&&uuid(input.organisationId)&&channelOk(input.channel)&&revision(input.expectedGrantRevision)&&draftKind(input.kind)&&typeof input.name==='string'&&input.name===input.name.trim()&&(input.kind==='programme'?/^Sample Programme [A-Za-z][A-Za-z0-9 -]{0,39}$/.test(input.name)&&input.programmeDraftId===null:/^Sample Course [A-Za-z][A-Za-z0-9 -]{0,39}$/.test(input.name)&&uuid(input.programmeDraftId)));
  const draftId=randomUUID(),auditId=randomUUID();
  return db.runTransaction(async tx=>{
   const {a,g}=await academicContext(tx,t,input);need(g.revision===input.expectedGrantRevision);
   const scopeKey=hash(JSON.stringify([a.tenantId,input.organisationId,input.channel])),key=hash(JSON.stringify([a.personId,scopeKey,'create',input.requestId])),fingerprint=hash(JSON.stringify([input.version,input.expectedGrantRevision,input.kind,input.name,input.programmeDraftId]));
   const old=await get(tx,academicReceipts,key);
   if(old){need(receiptMatches(old,a,fingerprint)&&old.scopeKey===scopeKey&&uuid(old.result?.draftId));return old.result;}
   if(input.kind==='course'){
    const p=await get(tx,academicDrafts,input.programmeDraftId);
    need(draftScope(p,a,input)&&p.draftId===input.programmeDraftId&&p.kind==='programme'&&p.state==='draft');
   }
   const nameKey=hash(JSON.stringify([scopeKey,input.kind,input.programmeDraftId,normalizedName(input.name)]));need(!await get(tx,academicNames,nameKey));
   const result={draftId,kind:input.kind,state:'draft',revision:1,productionAuthorized:false};
   tx.create(ref(academicDrafts,draftId),{draftId,scopeKey,tenantId:a.tenantId,organisationId:input.organisationId,channel:input.channel,kind:input.kind,name:input.name,programmeDraftId:input.programmeDraftId,state:'draft',revision:1});
   tx.create(ref(academicNames,nameKey),{draftId,scopeKey});
   tx.create(ref(academicReceipts,key),{actorPersonId:a.personId,tenantId:a.tenantId,scopeKey,fingerprint,result});
   audit(tx,a,draftId,'academic-review-'+input.kind+'-created',auditId);return result;
  });
 }
 async function reviewAcademicDraft(token,input){
  const t=await tokenClaims(token);need(exact(input,['version','requestId','organisationId','channel','expectedGrantRevision','draftId','expectedRevision','action'])&&input.version===1&&uuid(input.requestId)&&uuid(input.organisationId)&&channelOk(input.channel)&&revision(input.expectedGrantRevision)&&uuid(input.draftId)&&revision(input.expectedRevision)&&['review-readiness','archive'].includes(input.action));
  const auditId=randomUUID();
  return db.runTransaction(async tx=>{
   const {a,g}=await academicContext(tx,t,input);need(g.revision===input.expectedGrantRevision);
   const scopeKey=hash(JSON.stringify([a.tenantId,input.organisationId,input.channel])),v=await get(tx,academicDrafts,input.draftId);
   need(draftScope(v,a,input)&&v.scopeKey===scopeKey&&v.draftId===input.draftId&&draftKind(v.kind)&&revision(v.revision));
   const key=hash(JSON.stringify([a.personId,scopeKey,'lifecycle',input.requestId])),fingerprint=hash(JSON.stringify([input.version,input.expectedGrantRevision,input.draftId,input.expectedRevision,input.action])),old=await get(tx,academicReceipts,key);
   if(old){need(receiptMatches(old,a,fingerprint)&&old.scopeKey===scopeKey&&old.result?.draftId===v.draftId);return old.result;}
   need(v.revision===input.expectedRevision&&['draft','review-held'].includes(v.state)&&(input.action==='archive'||v.state==='draft'));
   if(v.kind==='programme'){
    const children=await tx.get(db.collection(academicDrafts).where('programmeDraftId','==',v.draftId).limit(1));
    // Until programme/course dependency semantics are approved, retain linked programmes.
    if(input.action==='archive')need(children.empty);
   }else{
    const parent=await get(tx,academicDrafts,v.programmeDraftId);need(draftScope(parent,a,input)&&parent.kind==='programme'&&parent.state!=='archived');
   }
   if(input.action==='archive'&&v.kind==='course')need((await tx.get(db.collection(planning).where('courseDraftId','==',v.draftId).limit(1))).empty);
   const result={draftId:v.draftId,kind:v.kind,state:input.action==='archive'?'archived':'review-held',revision:v.revision+1,productionAuthorized:false};
   tx.update(ref(academicDrafts,v.draftId),{state:result.state,revision:result.revision});
   tx.create(ref(academicReceipts,key),{actorPersonId:a.personId,tenantId:a.tenantId,scopeKey,fingerprint,result});
   audit(tx,a,v.draftId,'academic-review-'+result.state,auditId);return result;
  });
 }
 // P07B: independent planning grants and review-only academic year / offering / intake records.
 const planning='reviewAcademicPlanningDrafts',planningKeys='reviewAcademicPlanningKeys',planningReceipts='reviewAcademicPlanningReceipts';
 const planKind=x=>['year','offering','intake'].includes(x);
 const safeInt=(x,min,max)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
 const planFormats=['day','semi-residential','residential-non-ac','residential-ac','residential-semi-ac'];
 const planScope=(a,input)=>hash(JSON.stringify([a.tenantId,input.organisationId,input.channel]));
 async function planningContext(tx,t,input){
  const {a,g,org}=await academicContext(tx,t,input),permission='academic-planning-'+input.channel+'-review';
  const p=await get(tx,'reviewAcademicPlanningGrants',hash(JSON.stringify([a.personId,a.tenantId,input.organisationId,permission])));
  need(p?.kind==='academic-planning-review'&&p.permission===permission&&p.status==='active'&&p.actorPersonId===a.personId&&p.tenantId===a.tenantId&&p.organisationId===input.organisationId&&p.staffGrantRevision===a.revision&&p.catalogueGrantRevision===g.revision&&revision(p.revision));
  return {a,p,org,scopeKey:planScope(a,input)};
 }
 async function planningRecord(tx,a,input,id,kind){
  const v=await get(tx,planning,id);
  need(v?.draftId===id&&draftScope(v,a,input)&&v.scopeKey===planScope(a,input)&&v.kind===kind&&revision(v.revision)&&['draft','review-held','archived'].includes(v.state));
  return v;
 }
 async function offeringDependencies(tx,a,input,data){
  const year=await planningRecord(tx,a,input,data.yearDraftId,'year');
  const course=await get(tx,academicDrafts,data.courseDraftId);
  need(year.state!=='archived'&&course?.draftId===data.courseDraftId&&draftScope(course,a,input)&&course.kind==='course'&&['draft','review-held'].includes(course.state));
  const programme=await get(tx,academicDrafts,course.programmeDraftId);
  need(programme?.draftId===course.programmeDraftId&&draftScope(programme,a,input)&&programme.kind==='programme'&&['draft','review-held'].includes(programme.state));
  if(input.channel==='physical'){
   const campus=await get(tx,'campuses',data.campusId),master=await get(tx,campusMasters,data.campusId);
   need(campus?.campusId===data.campusId&&campus.tenantId===a.tenantId&&campus.organisationId===input.organisationId&&campus.status==='inactive'&&master?.campusId===data.campusId&&sameScope(master,campus)&&['draft','activation-held'].includes(master.state));
  }else need(data.campusId===null&&data.studyFormat==='online');
  return {year,course,programme};
 }
 async function intakeDependencies(tx,a,input,data){
  const offering=await planningRecord(tx,a,input,data.offeringDraftId,'offering');need(offering.state!=='archived');
  const {year}=await offeringDependencies(tx,a,input,offering);
  // Admission planning can precede teaching. Dates are inclusive local calendar days.
  need(data.admissionStartDay>=String(year.startYear-1)+'-01-01'&&data.admissionEndDay<=year.endDay);
  return {offering,year};
 }
 const planResult=v=>({draftId:v.draftId,kind:v.kind,state:v.state,revision:v.revision,productionAuthorized:false});
 async function createPlanningDraft(token,input){
  const t=await tokenClaims(token);need(exact(input,['version','requestId','organisationId','channel','expectedGrantRevision','kind','data'])&&input.version===1&&uuid(input.requestId)&&uuid(input.organisationId)&&channelOk(input.channel)&&revision(input.expectedGrantRevision)&&planKind(input.kind));
  const d=input.data;
  if(input.kind==='year')need(exact(d,['startYear','endYear','startDay','endDay'])&&safeInt(d.startYear,2001,2098)&&d.endYear===d.startYear+1&&validDay(d.startDay)&&validDay(d.endDay)&&d.startDay.slice(0,4)===String(d.startYear)&&d.endDay.slice(0,4)===String(d.endYear));
  if(input.kind==='offering')need(exact(d,['yearDraftId','courseDraftId','campusId','studyFormat','durationMinutes','maxStudentsPerSession'])&&uuid(d.yearDraftId)&&uuid(d.courseDraftId)&&(input.channel==='physical'?uuid(d.campusId)&&planFormats.includes(d.studyFormat):d.campusId===null&&d.studyFormat==='online')&&safeInt(d.durationMinutes,1,720)&&safeInt(d.maxStudentsPerSession,1,1000));
  if(input.kind==='intake')need(exact(d,['offeringDraftId','admissionStartDay','admissionEndDay','proposedCapacity'])&&uuid(d.offeringDraftId)&&validDay(d.admissionStartDay)&&validDay(d.admissionEndDay)&&d.admissionStartDay<=d.admissionEndDay&&safeInt(d.proposedCapacity,1,10000));
  const draftId=randomUUID(),auditId=randomUUID();
  return db.runTransaction(async tx=>{
   const {a,p,scopeKey}=await planningContext(tx,t,input);need(p.revision===input.expectedGrantRevision);
   const key=hash(JSON.stringify([a.personId,scopeKey,'plan-create',input.requestId])),fingerprint=hash(JSON.stringify([input.version,input.expectedGrantRevision,input.kind,Object.keys(d).sort().map(k=>[k,d[k]])])),old=await get(tx,planningReceipts,key);
   if(old){need(receiptMatches(old,a,fingerprint)&&old.scopeKey===scopeKey&&uuid(old.result?.draftId));return old.result;}
   let natural;
   if(input.kind==='year'){
    natural=[d.startYear];
    // The adjacent start-year slots cover every possible overlap for a two-calendar-year period.
    for(const n of [d.startYear-1,d.startYear+1]){
     const adjacent=await get(tx,planningKeys,hash(JSON.stringify([scopeKey,'year',n])));
     if(adjacent){const y=await planningRecord(tx,a,input,adjacent.draftId,'year');need(y.endDay<d.startDay||y.startDay>d.endDay);}
    }
   }else if(input.kind==='offering'){
    await offeringDependencies(tx,a,input,d);natural=[d.yearDraftId,d.courseDraftId,d.campusId,d.studyFormat];
   }else{
    await intakeDependencies(tx,a,input,d);natural=[d.offeringDraftId];
   }
   const nameKey=hash(JSON.stringify([scopeKey,input.kind,...natural]));need(!await get(tx,planningKeys,nameKey));
   const v={...d,draftId,tenantId:a.tenantId,organisationId:input.organisationId,channel:input.channel,scopeKey,kind:input.kind,state:'draft',revision:1};
   const result=planResult(v);
   tx.create(ref(planning,draftId),v);tx.create(ref(planningKeys,nameKey),{draftId,scopeKey,kind:input.kind});
   if(v.kind==='intake')tx.create(ref('reviewAcademicCapacityHistory',hash(JSON.stringify([v.draftId,1]))),{intakeDraftId:v.draftId,scopeKey,revision:1,previousCapacity:null,proposedCapacity:v.proposedCapacity,actorPersonId:a.personId,occurredAt:new Date()});
   tx.create(ref(planningReceipts,key),{actorPersonId:a.personId,tenantId:a.tenantId,scopeKey,fingerprint,result});
   audit(tx,a,draftId,'academic-planning-'+input.kind+'-created',auditId);return result;
  });
 }
 async function planningOverview(token,input){
  const t=await tokenClaims(token);need(exact(input,['organisationId','channel','kind','limit','after'])&&uuid(input.organisationId)&&channelOk(input.channel)&&planKind(input.kind)&&safeInt(input.limit,1,10)&&(input.after===null||uuid(input.after)));
  return db.runTransaction(async tx=>{
   const {a,p,scopeKey}=await planningContext(tx,t,input);
   let q=db.collection(planning).where('scopeKey','==',scopeKey).where('kind','==',input.kind).orderBy('__name__');
   if(input.after){await planningRecord(tx,a,input,input.after,input.kind);q=q.startAfter(ref(planning,input.after));}
   const rows=await tx.get(q.limit(input.limit+1)),drafts=rows.docs.slice(0,input.limit).map(row=>{
    const v=row.data();need(v.draftId===row.id&&draftScope(v,a,input)&&v.kind===input.kind&&v.scopeKey===scopeKey&&revision(v.revision)&&['draft','review-held','archived'].includes(v.state));
    const base=planResult(v);
    if(v.kind==='year')return {...base,startYear:v.startYear,endYear:v.endYear,startDay:v.startDay,endDay:v.endDay};
    if(v.kind==='offering')return {...base,yearDraftId:v.yearDraftId,courseDraftId:v.courseDraftId,campusId:v.campusId,studyFormat:v.studyFormat,durationMinutes:v.durationMinutes,maxStudentsPerSession:v.maxStudentsPerSession};
    return {...base,offeringDraftId:v.offeringDraftId,admissionStartDay:v.admissionStartDay,admissionEndDay:v.admissionEndDay,proposedCapacity:v.proposedCapacity,confirmedCapacity:null,availableSeats:null,admissionsOpen:false};
   });
   return {drafts,grantRevision:p.revision,nextCursor:rows.size>input.limit?rows.docs[input.limit-1].id:null,productionAuthorized:false};
  },{readOnly:true});
 }
 async function reviewPlanningDraft(token,input){
  const t=await tokenClaims(token);need(exact(input,['version','requestId','organisationId','channel','expectedGrantRevision','kind','draftId','expectedRevision','action','proposedCapacity'])&&input.version===1&&uuid(input.requestId)&&uuid(input.organisationId)&&channelOk(input.channel)&&revision(input.expectedGrantRevision)&&planKind(input.kind)&&uuid(input.draftId)&&revision(input.expectedRevision)&&['review-readiness','archive','revise-capacity'].includes(input.action)&&(input.action==='revise-capacity'?input.kind==='intake'&&safeInt(input.proposedCapacity,1,10000):input.proposedCapacity===null));
  const auditId=randomUUID();
  return db.runTransaction(async tx=>{
   const {a,p,scopeKey}=await planningContext(tx,t,input);need(p.revision===input.expectedGrantRevision);
   const v=await planningRecord(tx,a,input,input.draftId,input.kind),key=hash(JSON.stringify([a.personId,scopeKey,'plan-lifecycle',input.requestId])),fingerprint=hash(JSON.stringify([input.version,input.expectedGrantRevision,input.kind,input.draftId,input.expectedRevision,input.action,input.proposedCapacity])),old=await get(tx,planningReceipts,key);
   if(old){need(receiptMatches(old,a,fingerprint)&&old.scopeKey===scopeKey&&old.result?.draftId===v.draftId);return old.result;}
   need(v.revision===input.expectedRevision&&['draft','review-held'].includes(v.state)&&(input.action!=='review-readiness'||v.state==='draft'));
   if(input.action==='archive'){
    if(v.kind==='year'||v.kind==='offering')need((await tx.get(db.collection(planning).where(v.kind==='year'?'yearDraftId':'offeringDraftId','==',v.draftId).limit(1))).empty);
    if(v.kind==='offering')need((await tx.get(db.collection(commercial).where('offeringDraftId','==',v.draftId).limit(1))).empty);
   }else if(v.kind==='offering')await offeringDependencies(tx,a,input,v);
   else if(v.kind==='intake')await intakeDependencies(tx,a,input,v);
   if(input.action==='revise-capacity')need(v.proposedCapacity!==input.proposedCapacity);
   const changes={state:input.action==='archive'?'archived':input.action==='review-readiness'?'review-held':'draft',revision:v.revision+1};
   if(input.action==='revise-capacity')changes.proposedCapacity=input.proposedCapacity;
   const result=planResult({...v,...changes});
   tx.update(ref(planning,v.draftId),changes);
   if(input.action==='revise-capacity')tx.create(ref('reviewAcademicCapacityHistory',hash(JSON.stringify([v.draftId,changes.revision]))),{intakeDraftId:v.draftId,scopeKey,revision:changes.revision,previousCapacity:v.proposedCapacity,proposedCapacity:changes.proposedCapacity,actorPersonId:a.personId,occurredAt:new Date()});
   tx.create(ref(planningReceipts,key),{actorPersonId:a.personId,tenantId:a.tenantId,scopeKey,fingerprint,result});
   audit(tx,a,v.draftId,'academic-planning-'+input.action,auditId);return result;
  });
 }
 // P07C: isolated commercial configuration; no agreements, charges or payment execution.
 const commercial='reviewCommercialDrafts',commercialKeys='reviewCommercialKeys',commercialReceipts='reviewCommercialReceipts';
 const commercialKind=x=>['product','offer'].includes(x);
 const commercialResult=v=>({draftId:v.draftId,kind:v.kind,state:v.state,revision:v.revision,productionAuthorized:false});
 async function commercialContext(tx,t,input){
  const {a,p,scopeKey}=await planningContext(tx,t,input),permission='commercial-configuration-'+input.channel+'-review';
  const g=await get(tx,'reviewCommercialConfigurationGrants',hash(JSON.stringify([a.personId,a.tenantId,input.organisationId,permission])));
  need(g?.kind==='commercial-configuration-review'&&g.permission===permission&&g.status==='active'&&g.actorPersonId===a.personId&&g.tenantId===a.tenantId&&g.organisationId===input.organisationId&&g.staffGrantRevision===a.revision&&g.planningGrantRevision===p.revision&&revision(g.revision));
  return {a,g,scopeKey};
 }
 async function commercialRecord(tx,a,input,id,kind){
  const v=await get(tx,commercial,id);
  need(v?.draftId===id&&draftScope(v,a,input)&&v.scopeKey===planScope(a,input)&&v.kind===kind&&revision(v.revision)&&['draft','review-held','archived'].includes(v.state));
  return v;
 }
 async function commercialOffering(tx,a,input,id){
  const o=await planningRecord(tx,a,input,id,'offering');need(o.state!=='archived');
  const {year}=await offeringDependencies(tx,a,input,o);return {o,year};
 }
 function validateTerms(d,channel){
  need(exact(d,['productDraftId','startDay','endDay','currency','tuitionMinor','accommodationMinor','additionalMinor','concessionMinor','concessionReason','installments'])&&uuid(d.productDraftId)&&validDay(d.startDay)&&validDay(d.endDay)&&d.startDay<=d.endDay&&d.currency==='INR');
  for(const k of ['tuitionMinor','accommodationMinor','additionalMinor','concessionMinor'])need(safeInt(d[k],0,100000000));
  need(d.tuitionMinor>0&&d.concessionMinor<=d.tuitionMinor&&(channel==='physical'||d.accommodationMinor===0));
  need(d.concessionMinor===0?d.concessionReason===null:['scholarship','discount','special-review'].includes(d.concessionReason));
  const grossMinor=d.tuitionMinor+d.accommodationMinor+d.additionalMinor,netMinor=grossMinor-d.concessionMinor;
  need(netMinor>0&&Array.isArray(d.installments)&&d.installments.length>=1&&d.installments.length<=12);
  let sum=0,previous=null;
  for(const row of d.installments){
   need(exact(row,['dueDay','amountMinor'])&&validDay(row.dueDay)&&safeInt(row.amountMinor,1,300000000)&&(!previous||row.dueDay>previous));
   previous=row.dueDay;sum+=row.amountMinor;
  }
  need(sum===netMinor);return {grossMinor,netMinor};
 }
 async function createCommercialDraft(token,input){
  const t=await tokenClaims(token);need(exact(input,['version','requestId','organisationId','channel','expectedGrantRevision','kind','data'])&&input.version===1&&uuid(input.requestId)&&uuid(input.organisationId)&&channelOk(input.channel)&&revision(input.expectedGrantRevision)&&commercialKind(input.kind));
  const d=input.data;
  if(input.kind==='product')need(exact(d,['offeringDraftId','name','productType'])&&uuid(d.offeringDraftId)&&typeof d.name==='string'&&d.name===d.name.trim()&&/^Sample Product [A-Za-z][A-Za-z0-9 -]{0,39}$/.test(d.name)&&(input.channel==='physical'?d.productType==='annual-education':['online-long-term','online-crash'].includes(d.productType)));
  const totals=input.kind==='offer'?validateTerms(d,input.channel):null;
  const draftId=randomUUID(),auditId=randomUUID();
  return db.runTransaction(async tx=>{
   const {a,g,scopeKey}=await commercialContext(tx,t,input);need(g.revision===input.expectedGrantRevision);
   const key=hash(JSON.stringify([a.personId,scopeKey,'commercial-create',input.requestId])),canonicalData=input.kind==='product'?[d.offeringDraftId,d.name,d.productType]:[d.productDraftId,d.startDay,d.endDay,d.currency,d.tuitionMinor,d.accommodationMinor,d.additionalMinor,d.concessionMinor,d.concessionReason,d.installments.map(x=>[x.dueDay,x.amountMinor])],fingerprint=hash(JSON.stringify([input.version,input.expectedGrantRevision,input.kind,canonicalData])),old=await get(tx,commercialReceipts,key);
   if(old){need(receiptMatches(old,a,fingerprint)&&old.scopeKey===scopeKey&&uuid(old.result?.draftId));return old.result;}
   let product=null,offerKey=null,terms={};
   if(input.kind==='product'){
    await commercialOffering(tx,a,input,d.offeringDraftId);
    offerKey=hash(JSON.stringify([scopeKey,'product',d.offeringDraftId,d.productType]));need(!await get(tx,commercialKeys,offerKey));
    terms={offerCount:0};
   }else{
    product=await commercialRecord(tx,a,input,d.productDraftId,'product');need(product.state!=='archived'&&safeInt(product.offerCount,0,19));
    const {o,year}=await commercialOffering(tx,a,input,product.offeringDraftId);
    const earliest=String(year.startYear-1)+'-01-01';
    need(d.startDay>=earliest&&d.endDay<=year.endDay&&d.installments.every(x=>x.dueDay>=d.startDay&&x.dueDay<=year.endDay));
    if(input.channel==='physical'&&o.studyFormat==='day')need(d.accommodationMinor===0);
    const history=await tx.get(db.collection(commercial).where('productDraftId','==',product.draftId).limit(21));
    need(history.size===product.offerCount&&history.docs.every(row=>{const v=row.data();return v.draftId===row.id&&draftScope(v,a,input)&&v.kind==='offer'&&validDay(v.startDay)&&validDay(v.endDay)&&(v.endDay<d.startDay||v.startDay>d.endDay);}));
    terms={...totals,billingBasis:input.channel==='physical'?'annual-obligation':'programme-obligation',offeringDraftId:product.offeringDraftId,productType:product.productType};
   }
   const v={...d,...terms,draftId,tenantId:a.tenantId,organisationId:input.organisationId,channel:input.channel,scopeKey,kind:input.kind,state:'draft',revision:1};
   const result=commercialResult(v);
   tx.create(ref(commercial,draftId),v);
   if(offerKey)tx.create(ref(commercialKeys,offerKey),{draftId,scopeKey});
   if(product)tx.update(ref(commercial,product.draftId),{offerCount:product.offerCount+1,revision:product.revision+1,state:'draft'});
   tx.create(ref(commercialReceipts,key),{actorPersonId:a.personId,tenantId:a.tenantId,scopeKey,fingerprint,result});
   audit(tx,a,draftId,'commercial-review-'+input.kind+'-created',auditId);return result;
  });
 }
 async function commercialOverview(token,input){
  const t=await tokenClaims(token);need(exact(input,['organisationId','channel','kind','limit','after'])&&uuid(input.organisationId)&&channelOk(input.channel)&&commercialKind(input.kind)&&safeInt(input.limit,1,10)&&(input.after===null||uuid(input.after)));
  return db.runTransaction(async tx=>{
   const {a,g,scopeKey}=await commercialContext(tx,t,input);
   let q=db.collection(commercial).where('scopeKey','==',scopeKey).where('kind','==',input.kind).orderBy('__name__');
   if(input.after){await commercialRecord(tx,a,input,input.after,input.kind);q=q.startAfter(ref(commercial,input.after));}
   const rows=await tx.get(q.limit(input.limit+1)),drafts=rows.docs.slice(0,input.limit).map(row=>{
    const v=row.data();need(v.draftId===row.id&&draftScope(v,a,input)&&v.scopeKey===scopeKey&&v.kind===input.kind&&revision(v.revision)&&['draft','review-held','archived'].includes(v.state));
    const base=commercialResult(v);
    if(v.kind==='product')return {...base,name:v.name,offeringDraftId:v.offeringDraftId,productType:v.productType,offerCount:v.offerCount};
    return {...base,productDraftId:v.productDraftId,offeringDraftId:v.offeringDraftId,startDay:v.startDay,endDay:v.endDay,currency:v.currency,tuitionMinor:v.tuitionMinor,accommodationMinor:v.accommodationMinor,additionalMinor:v.additionalMinor,concessionMinor:v.concessionMinor,concessionReason:v.concessionReason,grossMinor:v.grossMinor,netMinor:v.netMinor,installments:v.installments,billingBasis:v.billingBasis,approved:false,chargeCreated:false};
   });
   return {drafts,grantRevision:g.revision,nextCursor:rows.size>input.limit?rows.docs[input.limit-1].id:null,productionAuthorized:false};
  },{readOnly:true});
 }
 async function reviewCommercialDraft(token,input){
  const t=await tokenClaims(token);need(exact(input,['version','requestId','organisationId','channel','expectedGrantRevision','kind','draftId','expectedRevision','action'])&&input.version===1&&uuid(input.requestId)&&uuid(input.organisationId)&&channelOk(input.channel)&&revision(input.expectedGrantRevision)&&commercialKind(input.kind)&&uuid(input.draftId)&&revision(input.expectedRevision)&&['review-readiness','archive'].includes(input.action));
  const auditId=randomUUID();
  return db.runTransaction(async tx=>{
   const {a,g,scopeKey}=await commercialContext(tx,t,input);need(g.revision===input.expectedGrantRevision);
   const v=await commercialRecord(tx,a,input,input.draftId,input.kind),key=hash(JSON.stringify([a.personId,scopeKey,'commercial-lifecycle',input.requestId])),fingerprint=hash(JSON.stringify([input.version,input.expectedGrantRevision,input.kind,input.draftId,input.expectedRevision,input.action])),old=await get(tx,commercialReceipts,key);
   if(old){need(receiptMatches(old,a,fingerprint)&&old.scopeKey===scopeKey&&old.result?.draftId===v.draftId);return old.result;}
   need(v.revision===input.expectedRevision&&['draft','review-held'].includes(v.state)&&(input.action!=='review-readiness'||v.state==='draft'));
   if(input.action==='archive'&&v.kind==='product')need(v.offerCount===0&&(await tx.get(db.collection(commercial).where('productDraftId','==',v.draftId).limit(1))).empty);
   if(input.action==='review-readiness'){
    await commercialOffering(tx,a,input,v.offeringDraftId);
    if(v.kind==='offer'){const p=await commercialRecord(tx,a,input,v.productDraftId,'product');need(p.state!=='archived'&&p.offeringDraftId===v.offeringDraftId);}
   }
   const changes={state:input.action==='archive'?'archived':'review-held',revision:v.revision+1},result=commercialResult({...v,...changes});
   tx.update(ref(commercial,v.draftId),changes);tx.create(ref(commercialReceipts,key),{actorPersonId:a.personId,tenantId:a.tenantId,scopeKey,fingerprint,result});
   audit(tx,a,v.draftId,'commercial-review-'+input.action,auditId);return result;
  });
 }
 // P07D: bounded capability discovery and planning campus references, never a grant issuer.
 async function academicWorkspaceContext(token,input){
  const t=await tokenClaims(token);need(exact(input,[]));
  return db.runTransaction(async tx=>{
   const a=await actor(tx,t),rows=await tx.get(db.collection('reviewAcademicCatalogueGrants').where('actorPersonId','==',a.personId).orderBy('__name__').limit(11)),scopes=[];
   for(const row of rows.docs.slice(0,10)){
    const g=row.data(),parts=typeof g.permission==='string'?g.permission.match(/^academic-catalogue-(physical|online)-review$/):null;
    if(!parts||g.kind!=='academic-catalogue-review'||g.status!=='active'||g.actorPersonId!==a.personId||g.tenantId!==a.tenantId||g.staffGrantRevision!==a.revision||!uuid(g.organisationId)||!revision(g.revision)||row.id!==hash(JSON.stringify([a.personId,a.tenantId,g.organisationId,g.permission])))continue;
    const channel=parts[1],org=await get(tx,'organisations',g.organisationId);
    if(org?.organisationId!==g.organisationId||org.tenantId!==a.tenantId||org.status!=='active'||!(channel==='physical'?org.type==='school':org.type==='company'&&org.organisationId===a.organisationId)||typeof org.name!=='string')continue;
    const permission='academic-planning-'+channel+'-review',p=await get(tx,'reviewAcademicPlanningGrants',hash(JSON.stringify([a.personId,a.tenantId,g.organisationId,permission])));
    const matches=(x,kind,perm)=>x?.kind===kind&&x.permission===perm&&x.status==='active'&&x.actorPersonId===a.personId&&x.tenantId===a.tenantId&&x.organisationId===g.organisationId&&x.staffGrantRevision===a.revision&&revision(x.revision);
    const planningRevision=matches(p,'academic-planning-review',permission)&&p.catalogueGrantRevision===g.revision?p.revision:null;
    let commercialRevision=null;
    if(planningRevision!==null){
     const cp='commercial-configuration-'+channel+'-review',v=await get(tx,'reviewCommercialConfigurationGrants',hash(JSON.stringify([a.personId,a.tenantId,g.organisationId,cp])));
     if(matches(v,'commercial-configuration-review',cp)&&v.planningGrantRevision===planningRevision)commercialRevision=v.revision;
    }
    scopes.push({organisationId:g.organisationId,name:org.name,channel,catalogueRevision:g.revision,planningRevision,commercialRevision});
   }
   return {scopes,scopeListTruncated:rows.size>10,productionAuthorized:false};
  },{readOnly:true});
 }
 async function planningCampusReferences(token,input){
  const t=await tokenClaims(token);need(exact(input,['organisationId','channel','limit','after'])&&uuid(input.organisationId)&&input.channel==='physical'&&safeInt(input.limit,1,10)&&(input.after===null||uuid(input.after)));
  return db.runTransaction(async tx=>{
   const {a}=await planningContext(tx,t,input);
   let q=db.collection('campuses').where('organisationId','==',input.organisationId).orderBy('__name__');
   if(input.after){const v=await get(tx,'campuses',input.after);need(v?.campusId===input.after&&v.tenantId===a.tenantId&&v.organisationId===input.organisationId);q=q.startAfter(ref('campuses',input.after));}
   const rows=await tx.get(q.limit(input.limit+1)),campuses=[];
   for(const row of rows.docs.slice(0,input.limit)){
    const v=row.data();need(v.campusId===row.id&&v.tenantId===a.tenantId&&v.organisationId===input.organisationId);
    const m=await get(tx,campusMasters,row.id);
    if(v.status==='inactive'&&m?.campusId===row.id&&sameScope(m,v)&&['draft','activation-held'].includes(m.state)&&typeof v.name==='string')campuses.push({campusId:row.id,name:v.name});
   }
   return {campuses,nextCursor:rows.size>input.limit?rows.docs[input.limit-1].id:null,productionAuthorized:false};
  },{readOnly:true});
 }
 // P08A: synthetic CRM foundation. No canonical prospect/contact/consent or enrolment writes.
 const crmLeads='reviewCrmLeads',crmInquiries='reviewCrmInquiries',crmCases='reviewCrmCases',crmSubmissions='reviewCrmSubmissionKeys',crmReceipts='reviewCrmReceipts',crmDecisions='reviewCrmQualificationEvidence',crmCaseKeys='reviewCrmCaseKeys';
 const reviewInterests=['mpc','bipc','jee','neet','tg-eapcet','undecided'];
 async function crmContext(tx,t,input,domain){
  const a=await actor(tx,t),permission='crm-'+domain+'-'+input.channel+'-review',scopeKey=planScope(a,input);
  const g=await get(tx,'reviewCrmGrants',hash(JSON.stringify([a.personId,a.tenantId,input.organisationId,permission]))),org=await get(tx,'organisations',input.organisationId);
  need(g?.kind==='crm-'+domain+'-review'&&g.permission===permission&&g.status==='active'&&g.actorPersonId===a.personId&&g.tenantId===a.tenantId&&g.organisationId===input.organisationId&&g.staffGrantRevision===a.revision&&revision(g.revision));
  need(org?.organisationId===input.organisationId&&org.tenantId===a.tenantId&&org.status==='active'&&(input.channel==='physical'?org.type==='school':org.type==='company'&&org.organisationId===a.organisationId));
  return {a,g,scopeKey};
 }
 const crmScope=(v,a,input)=>draftScope(v,a,input)&&v.scopeKey===planScope(a,input);
 const crmKey=(a,s,op,id)=>hash(JSON.stringify([a.personId,s,op,id]));
 const crmReceipt=(old,a,s,f)=>receiptMatches(old,a,f)&&old.scopeKey===s;
 async function crmLead(tx,a,input,id){
  const l=await get(tx,crmLeads,id);
  need(l?.leadId===id&&crmScope(l,a,input)&&revision(l.revision)&&reviewInterests.includes(l.interestTrack)&&['received','review-ready','review-closed'].includes(l.state)&&safeInt(l.inquiryCount,1,1000)&&l.learnerProfileId===null);
  return l;
 }
 async function receiveReviewInquiry(token,input){
  const t=await tokenClaims(token);need(exact(input,['version','requestId','organisationId','channel','expectedGrantRevision','submissionReference','leadId','expectedRevision','interestTrack'])&&input.version===1&&uuid(input.requestId)&&uuid(input.organisationId)&&channelOk(input.channel)&&revision(input.expectedGrantRevision)&&uuid(input.submissionReference)&&reviewInterests.includes(input.interestTrack)&&(input.leadId===null?input.expectedRevision===null:uuid(input.leadId)&&revision(input.expectedRevision)));
  const newLeadId=randomUUID(),inquiryId=randomUUID(),auditId=randomUUID();
  return db.runTransaction(async tx=>{
   const {a,g,scopeKey}=await crmContext(tx,t,input,'acquisition');need(g.revision===input.expectedGrantRevision);
   const key=crmKey(a,scopeKey,'receive',input.requestId),f=hash(JSON.stringify([input.version,input.expectedGrantRevision,input.submissionReference,input.leadId,input.expectedRevision,input.interestTrack])),prior=await get(tx,crmReceipts,key);
   if(prior){need(crmReceipt(prior,a,scopeKey,f)&&uuid(prior.result?.inquiryId)&&uuid(prior.result?.leadId));return prior.result;}
   const submissionKey=hash(JSON.stringify([scopeKey,input.submissionReference]));need(!await get(tx,crmSubmissions,submissionKey));
   let l=null;if(input.leadId!==null){l=await crmLead(tx,a,input,input.leadId);need(l.revision===input.expectedRevision&&l.state==='received'&&l.interestTrack===input.interestTrack&&l.inquiryCount<1000&&l.familyKey===undefined&&l.prospectKey===undefined);}
   const now=new Date(),leadId=l?.leadId??newLeadId;
   if(l){const last=l.lastInquiryAt?.toMillis?.()??NaN;need(Number.isFinite(last)&&last<=now.getTime());}
   const scope={tenantId:a.tenantId,organisationId:input.organisationId,channel:input.channel,scopeKey};
   const nextRevision=l?l.revision+1:1,result={inquiryId,leadId,revision:nextRevision,state:'received',productionAuthorized:false};
   if(l)tx.update(ref(crmLeads,leadId),{lastInquiryAt:now,inquiryCount:l.inquiryCount+1,revision:nextRevision});
   else tx.create(ref(crmLeads,leadId),{...scope,leadId,firstInquiryAt:now,lastInquiryAt:now,interestTrack:input.interestTrack,state:'received',revision:1,inquiryCount:1,learnerProfileId:null});
   tx.create(ref(crmInquiries,inquiryId),{...scope,inquiryId,leadId,receivedAt:now,source:'synthetic-review',campaignId:null,interestTrack:input.interestTrack});
   tx.create(ref(crmSubmissions,submissionKey),{scopeKey,inquiryId,leadId});
   tx.create(ref(crmReceipts,key),{actorPersonId:a.personId,tenantId:a.tenantId,scopeKey,fingerprint:f,result});
   audit(tx,a,inquiryId,'crm-review-inquiry-received',auditId);return result;
  });
 }
 async function reviewLeadQualification(token,input){
  const t=await tokenClaims(token);need(exact(input,['version','requestId','organisationId','channel','expectedGrantRevision','leadId','expectedRevision','decision'])&&input.version===1&&uuid(input.requestId)&&uuid(input.organisationId)&&channelOk(input.channel)&&revision(input.expectedGrantRevision)&&uuid(input.leadId)&&revision(input.expectedRevision)&&['ready-for-case-review','close-review'].includes(input.decision));
  const decisionId=randomUUID(),auditId=randomUUID();
  return db.runTransaction(async tx=>{
   const {a,g,scopeKey}=await crmContext(tx,t,input,'acquisition');need(g.revision===input.expectedGrantRevision);
   const l=await crmLead(tx,a,input,input.leadId),key=crmKey(a,scopeKey,'qualify',input.requestId),f=hash(JSON.stringify([input.version,input.expectedGrantRevision,input.leadId,input.expectedRevision,input.decision])),old=await get(tx,crmReceipts,key);
   if(old){need(crmReceipt(old,a,scopeKey,f)&&old.result?.leadId===l.leadId);return old.result;}
   need(l.state==='received'&&l.revision===input.expectedRevision&&(input.decision==='close-review'||l.interestTrack!=='undecided'));
   if(l.familyKey!==undefined||l.prospectKey!==undefined){
    need(typeof l.familyKey==='string'&&typeof l.prospectKey==='string'&&uuid(l.latestEvidenceId));
    const evidence=await get(tx,crmEvidence,l.latestEvidenceId);
    need(evidence?.evidenceId===l.latestEvidenceId&&crmScope(evidence,a,input)&&evidence.leadId===l.leadId&&evidence.familyKey===l.familyKey&&evidence.prospectKey===l.prospectKey&&evidence.consentVerified===false&&evidence.contactVerified===false&&evidence.marketingAuthorized===false);
    if(l.latestReopeningId!==undefined){
     need(uuid(l.latestReopeningId));const reopening=await get(tx,crmReopen,l.latestReopeningId);
     need(reopening?.evidenceId===l.latestReopeningId&&crmScope(reopening,a,input)&&reopening.leadId===l.leadId&&uuid(reopening.previousEvidenceId)&&reopening.previousEvidenceId!==l.latestEvidenceId&&evidence.recordedAt.toMillis()>=reopening.recordedAt.toMillis());
    }
   }
   const state=input.decision==='close-review'?'review-closed':'review-ready',result={leadId:l.leadId,decisionId,state,revision:l.revision+1,productionAuthorized:false};
   tx.create(ref(crmDecisions,decisionId),{decisionId,leadId:l.leadId,tenantId:a.tenantId,organisationId:input.organisationId,channel:input.channel,scopeKey,decision:input.decision,sourceRevision:l.revision,resultRevision:result.revision,actorPersonId:a.personId,recordedAt:new Date(),actualQualification:false});
   tx.update(ref(crmLeads,l.leadId),{state,revision:result.revision,decisionId});
   tx.create(ref(crmReceipts,key),{actorPersonId:a.personId,tenantId:a.tenantId,scopeKey,fingerprint:f,result});
   audit(tx,a,l.leadId,'crm-review-qualification-'+state,auditId);return result;
  });
 }
 async function openReviewAdmissionCase(token,input){
  const t=await tokenClaims(token);need(exact(input,['version','requestId','organisationId','channel','expectedGrantRevision','leadId','expectedRevision'])&&input.version===1&&uuid(input.requestId)&&uuid(input.organisationId)&&channelOk(input.channel)&&revision(input.expectedGrantRevision)&&uuid(input.leadId)&&revision(input.expectedRevision));
  const admissionCaseId=randomUUID(),auditId=randomUUID();
  return db.runTransaction(async tx=>{
   const {a,g,scopeKey}=await crmContext(tx,t,input,'case');need(g.revision===input.expectedGrantRevision);
   const l=await crmLead(tx,a,input,input.leadId),key=crmKey(a,scopeKey,'case',input.requestId),f=hash(JSON.stringify([input.version,input.expectedGrantRevision,input.leadId,input.expectedRevision])),old=await get(tx,crmReceipts,key);
   if(old){need(crmReceipt(old,a,scopeKey,f)&&old.result?.leadId===l.leadId);return old.result;}
   need(l.state==='review-ready'&&l.revision===input.expectedRevision&&uuid(l.decisionId));
   const d=await get(tx,crmDecisions,l.decisionId);need(d?.decisionId===l.decisionId&&crmScope(d,a,input)&&d.leadId===l.leadId&&d.decision==='ready-for-case-review'&&d.resultRevision===l.revision&&d.sourceRevision===l.revision-1&&d.actualQualification===false);
   const caseKey=hash(JSON.stringify([scopeKey,l.leadId]));need(!await get(tx,crmCaseKeys,caseKey));
   const result={admissionCaseId,leadId:l.leadId,state:'review-held',revision:1,productionAuthorized:false};
   tx.create(ref(crmCases,admissionCaseId),{...result,tenantId:a.tenantId,organisationId:input.organisationId,channel:input.channel,scopeKey,decisionId:d.decisionId,leadRevision:l.revision,openedAt:new Date(),learnerProfileId:null,campusId:null,assignedPersonId:null,actualAdmission:false});
   tx.create(ref(crmCaseKeys,caseKey),{scopeKey,leadId:l.leadId,admissionCaseId});
   tx.create(ref(crmReceipts,key),{actorPersonId:a.personId,tenantId:a.tenantId,scopeKey,fingerprint:f,result});
   audit(tx,a,admissionCaseId,'crm-review-case-opened',auditId);return result;
  });
 }
 // Shared minimal DTO for list and direct lookup; no raw contact or fixture matching keys.
 function crmRecordView(kind,v,channel,leadId=null){
    if(kind==='lead'){need(revision(v.revision)&&['received','review-ready','review-closed'].includes(v.state)&&v.learnerProfileId===null&&reviewInterests.includes(v.interestTrack)&&safeInt(v.inquiryCount,1,1000));return {leadId:v.leadId,interestTrack:v.interestTrack,state:v.state,revision:v.revision,inquiryCount:v.inquiryCount,firstInquiryAt:v.firstInquiryAt.toDate().toISOString(),lastInquiryAt:v.lastInquiryAt.toDate().toISOString()};}
    if(kind==='inquiry'){need(v.leadId===leadId&&(v.source==='synthetic-review'||v.syntheticOnly===true&&safeSource(channel,v.source))&&v.campaignId===null);return {inquiryId:v.inquiryId,leadId:v.leadId,receivedAt:v.receivedAt.toDate().toISOString(),source:v.source,interestTrack:v.interestTrack};}
    need(v.state==='review-held'&&v.actualAdmission===false&&v.learnerProfileId===null&&v.assignedPersonId===null&&v.campusId===null&&revision(v.revision));return {admissionCaseId:v.admissionCaseId,leadId:v.leadId,state:v.state,revision:v.revision,openedAt:v.openedAt.toDate().toISOString(),actualAdmission:false};
 }
 // Direct lookup for the future workspace. Existing review authority and collections only.
 async function crmRecordDetail(token,input){
  const t=await tokenClaims(token);
  need(exact(input,['organisationId','channel','kind','recordId'])&&uuid(input.organisationId)&&channelOk(input.channel)&&['lead','case','lead-case'].includes(input.kind)&&uuid(input.recordId));
  return db.runTransaction(async tx=>{
   const {a,g,scopeKey}=await crmContext(tx,t,input,input.kind==='lead'?'acquisition':'case');
   if(input.kind==='lead-case'){
    const l=await crmLead(tx,a,input,input.recordId),key=await get(tx,crmCaseKeys,hash(JSON.stringify([scopeKey,l.leadId])));
    if(!key)return {record:null,grantRevision:g.revision,productionAuthorized:false};
    need(key.scopeKey===scopeKey&&key.leadId===l.leadId&&uuid(key.admissionCaseId));const v=await get(tx,crmCases,key.admissionCaseId);
    need(v?.admissionCaseId===key.admissionCaseId&&v.leadId===l.leadId&&crmScope(v,a,input));return {record:crmRecordView('case',v,input.channel),grantRevision:g.revision,productionAuthorized:false};
   }
   const collection=input.kind==='lead'?crmLeads:crmCases,idKey=input.kind==='lead'?'leadId':'admissionCaseId';
   const v=await get(tx,collection,input.recordId);
   need(v?.[idKey]===input.recordId&&crmScope(v,a,input));
   return {record:crmRecordView(input.kind,v,input.channel),grantRevision:g.revision,productionAuthorized:false};
  },{readOnly:true});
 }
 async function crmOverview(token,input){
  const t=await tokenClaims(token),fields=['organisationId','channel','kind','leadId','limit','after'],stateOnly=exact(input,[...fields,'leadState']),interestOnly=exact(input,[...fields,'leadInterest']),both=exact(input,[...fields,'leadState','leadInterest']),filterState=stateOnly||both,filterInterest=interestOnly||both;need((exact(input,fields)||(stateOnly||interestOnly||both)&&input.kind==='lead'&&(!filterState||['received','review-ready','review-closed'].includes(input.leadState))&&(!filterInterest||reviewInterests.includes(input.leadInterest)))&&uuid(input.organisationId)&&channelOk(input.channel)&&['lead','inquiry','case'].includes(input.kind)&&(input.kind==='inquiry'?uuid(input.leadId):input.leadId===null)&&safeInt(input.limit,1,10)&&(input.after===null||uuid(input.after)));
  return db.runTransaction(async tx=>{
   const {a,g,scopeKey}=await crmContext(tx,t,input,input.kind==='case'?'case':'acquisition');
   const [collection,idKey]=input.kind==='lead'?[crmLeads,'leadId']:input.kind==='inquiry'?[crmInquiries,'inquiryId']:[crmCases,'admissionCaseId'];
   if(input.kind==='inquiry')await crmLead(tx,a,input,input.leadId);
   let q=db.collection(collection).where('scopeKey','==',scopeKey);
   if(input.kind==='inquiry')q=q.where('leadId','==',input.leadId);
   if(filterState)q=q.where('state','==',input.leadState);
   if(filterInterest)q=q.where('interestTrack','==',input.leadInterest);
   q=q.orderBy('__name__');
   if(input.after){const v=await get(tx,collection,input.after);need(crmScope(v,a,input)&&v[idKey]===input.after&&(input.kind!=='inquiry'||v.leadId===input.leadId)&&(!filterState||v.state===input.leadState)&&(!filterInterest||v.interestTrack===input.leadInterest));q=q.startAfter(ref(collection,input.after));}
   const rows=await tx.get(q.limit(input.limit+1)),records=rows.docs.slice(0,input.limit).map(row=>{
    const v=row.data();need(v[idKey]===row.id&&crmScope(v,a,input)&&(!filterState||v.state===input.leadState)&&(!filterInterest||v.interestTrack===input.leadInterest));
    return crmRecordView(input.kind,v,input.channel,input.leadId);
   });
   return {records,grantRevision:g.revision,nextCursor:rows.size>input.limit?rows.docs[input.limit-1].id:null,productionAuthorized:false};
  },{readOnly:true});
 }
 // P08B: synthetic source attribution and family/prospect candidates, never real contacts.
 const crmSources=['website','whatsapp','telephone','walk-in','referral','digital-marketing'];
 const crmEvidence='reviewCrmProspectEvidence',crmReopen='reviewCrmReopeningEvidence';
 const fixtureKey=(scopeKey,type,id)=>hash(JSON.stringify([scopeKey,type,id]));
 const safeSource=(channel,source)=>crmSources.includes(source)&&(channel==='physical'||source!=='walk-in');
 async function findReviewDuplicateCandidates(token,input){
  const t=await tokenClaims(token);need(exact(input,['organisationId','channel','familyReference','prospectReference','limit','after'])&&uuid(input.organisationId)&&channelOk(input.channel)&&uuid(input.familyReference)&&uuid(input.prospectReference)&&safeInt(input.limit,1,10)&&(input.after===null||uuid(input.after)));
  return db.runTransaction(async tx=>{
   const {a,g,scopeKey}=await crmContext(tx,t,input,'acquisition'),familyKey=fixtureKey(scopeKey,'family',input.familyReference),prospectKey=fixtureKey(scopeKey,'prospect',input.prospectReference);
   let q=db.collection(crmLeads).where('scopeKey','==',scopeKey).where('familyKey','==',familyKey).orderBy('__name__');
   if(input.after){const v=await crmLead(tx,a,input,input.after);need(v.familyKey===familyKey);q=q.startAfter(ref(crmLeads,input.after));}
   const rows=await tx.get(q.limit(input.limit+1)),candidates=rows.docs.slice(0,input.limit).map(row=>{
    const v=row.data();need(v.leadId===row.id&&crmScope(v,a,input)&&v.familyKey===familyKey&&typeof v.prospectKey==='string'&&revision(v.revision)&&['received','review-ready','review-closed'].includes(v.state)&&reviewInterests.includes(v.interestTrack));
    return {leadId:v.leadId,revision:v.revision,state:v.state,interestTrack:v.interestTrack,match:v.prospectKey===prospectKey?'same-synthetic-prospect':'shared-synthetic-family',identityVerified:false};
   });
   return {candidates,grantRevision:g.revision,nextCursor:rows.size>input.limit?rows.docs[input.limit-1].id:null,automaticMerge:false,productionAuthorized:false};
  },{readOnly:true});
 }
 async function receiveChannelReviewInquiry(token,input){
  const t=await tokenClaims(token);need(exact(input,['version','requestId','organisationId','channel','expectedGrantRevision','submissionReference','source','interestTrack','familyReference','prospectReference','campusPreference','campaignReference','consentScenario','leadId','expectedRevision','separateReason'])&&input.version===2&&uuid(input.requestId)&&uuid(input.organisationId)&&channelOk(input.channel)&&revision(input.expectedGrantRevision)&&uuid(input.submissionReference)&&safeSource(input.channel,input.source)&&reviewInterests.includes(input.interestTrack)&&uuid(input.familyReference)&&uuid(input.prospectReference)&&(input.channel==='physical'?(input.campusPreference===null||uuid(input.campusPreference)):input.campusPreference===null)&&(input.campaignReference===null||input.source==='digital-marketing'&&uuid(input.campaignReference))&&['not-captured','sample-affirmed','sample-declined'].includes(input.consentScenario)&&(input.leadId===null?input.expectedRevision===null&&[null,'distinct-prospect','uncertain-match','new-admission-cycle'].includes(input.separateReason):uuid(input.leadId)&&revision(input.expectedRevision)&&input.separateReason===null));
  const newLeadId=randomUUID(),inquiryId=randomUUID(),auditId=randomUUID(),evidenceId=randomUUID();
  return db.runTransaction(async tx=>{
   const {a,g,scopeKey}=await crmContext(tx,t,input,'acquisition');need(g.revision===input.expectedGrantRevision);
   const familyKey=fixtureKey(scopeKey,'family',input.familyReference),prospectKey=fixtureKey(scopeKey,'prospect',input.prospectReference);
   const key=crmKey(a,scopeKey,'receive-channel',input.requestId),f=hash(JSON.stringify([input.version,input.expectedGrantRevision,input.submissionReference,input.source,input.interestTrack,input.familyReference,input.prospectReference,input.campusPreference,input.campaignReference,input.consentScenario,input.leadId,input.expectedRevision,input.separateReason])),prior=await get(tx,crmReceipts,key);
   if(prior){need(crmReceipt(prior,a,scopeKey,f)&&uuid(prior.result?.leadId)&&uuid(prior.result?.inquiryId));return prior.result;}
   const submissionKey=hash(JSON.stringify([scopeKey,input.submissionReference]));need(!await get(tx,crmSubmissions,submissionKey));
   if(input.campusPreference!==null){const campus=await get(tx,'campuses',input.campusPreference),master=await get(tx,campusMasters,input.campusPreference);need(campus?.campusId===input.campusPreference&&campus.tenantId===a.tenantId&&campus.organisationId===input.organisationId&&campus.status==='inactive'&&master?.campusId===campus.campusId&&sameScope(master,campus)&&['draft','activation-held'].includes(master.state));}
   const groupKey=fixtureKey(scopeKey,'family-group',input.familyReference),group=await get(tx,'reviewCrmFamilyGroups',groupKey);
   if(group)need(group.scopeKey===scopeKey&&group.familyKey===familyKey&&safeInt(group.leadCount,1,1000));
   let l=null;
   if(input.leadId!==null){l=await crmLead(tx,a,input,input.leadId);need(group&&l.familyKey===familyKey&&l.prospectKey===prospectKey&&l.revision===input.expectedRevision&&l.state==='received'&&l.interestTrack===input.interestTrack&&l.inquiryCount<1000);}
   else{
    // Serialize new records sharing a fixture family. No automatic linking, even for exact tokens.
    if(group){need(group.leadCount<1000&&input.separateReason!==null);if(input.separateReason==='distinct-prospect')need((await tx.get(db.collection(crmLeads).where('scopeKey','==',scopeKey).where('familyKey','==',familyKey).where('prospectKey','==',prospectKey).limit(1))).empty);}
    else need(input.separateReason===null);
   }
   const now=new Date(),leadId=l?.leadId??newLeadId,scope={tenantId:a.tenantId,organisationId:input.organisationId,channel:input.channel,scopeKey};
   if(l){const last=l.lastInquiryAt?.toMillis?.()??NaN;need(Number.isFinite(last)&&last<=now.getTime());}
   const result={inquiryId,leadId,revision:l?l.revision+1:1,state:'received',duplicateReviewRequired:!l&&!!group,productionAuthorized:false};
   if(l)tx.update(ref(crmLeads,leadId),{lastInquiryAt:now,inquiryCount:l.inquiryCount+1,revision:result.revision,latestEvidenceId:evidenceId});
   else{
    tx.create(ref(crmLeads,leadId),{...scope,leadId,firstInquiryAt:now,lastInquiryAt:now,interestTrack:input.interestTrack,state:'received',revision:1,inquiryCount:1,learnerProfileId:null,familyKey,prospectKey,latestEvidenceId:evidenceId});
    if(group)tx.update(ref('reviewCrmFamilyGroups',groupKey),{leadCount:group.leadCount+1});else tx.create(ref('reviewCrmFamilyGroups',groupKey),{scopeKey,familyKey,leadCount:1});
   }
   tx.create(ref(crmInquiries,inquiryId),{...scope,inquiryId,leadId,receivedAt:now,source:input.source,campaignId:null,interestTrack:input.interestTrack,evidenceId,syntheticOnly:true});
   tx.create(ref(crmEvidence,evidenceId),{...scope,evidenceId,inquiryId,leadId,familyKey,prospectKey,campusPreference:input.campusPreference,campaignKey:input.campaignReference===null?null:fixtureKey(scopeKey,'campaign',input.campaignReference),consentScenario:input.consentScenario,consentVerified:false,contactVerified:false,marketingAuthorized:false,separateReason:input.separateReason,actorPersonId:a.personId,recordedAt:now});
   tx.create(ref(crmSubmissions,submissionKey),{scopeKey,inquiryId,leadId});tx.create(ref(crmReceipts,key),{actorPersonId:a.personId,tenantId:a.tenantId,scopeKey,fingerprint:f,result});
   audit(tx,a,inquiryId,'crm-review-channel-inquiry-received',auditId);return result;
  });
 }
 async function reopenReviewLead(token,input){
  const t=await tokenClaims(token);need(exact(input,['version','requestId','organisationId','channel','expectedGrantRevision','leadId','expectedRevision','interestTrack','reason'])&&input.version===2&&uuid(input.requestId)&&uuid(input.organisationId)&&channelOk(input.channel)&&revision(input.expectedGrantRevision)&&uuid(input.leadId)&&revision(input.expectedRevision)&&reviewInterests.includes(input.interestTrack)&&['repeat-enquiry','interest-changed'].includes(input.reason));
  const evidenceId=randomUUID(),auditId=randomUUID();
  return db.runTransaction(async tx=>{
   const {a,g,scopeKey}=await crmContext(tx,t,input,'acquisition');need(g.revision===input.expectedGrantRevision);
   const l=await crmLead(tx,a,input,input.leadId),key=crmKey(a,scopeKey,'reopen',input.requestId),f=hash(JSON.stringify([input.version,input.expectedGrantRevision,input.leadId,input.expectedRevision,input.interestTrack,input.reason])),prior=await get(tx,crmReceipts,key);
   if(prior){need(crmReceipt(prior,a,scopeKey,f)&&prior.result?.leadId===l.leadId);return prior.result;}
   need(typeof l.familyKey==='string'&&typeof l.prospectKey==='string'&&uuid(l.latestEvidenceId)&&l.revision===input.expectedRevision&&['review-ready','review-closed'].includes(l.state)&&uuid(l.decisionId)&&(input.reason==='repeat-enquiry'?input.interestTrack===l.interestTrack:input.interestTrack!==l.interestTrack));
   const d=await get(tx,crmDecisions,l.decisionId);
   need(d?.decisionId===l.decisionId&&crmScope(d,a,input)&&d.leadId===l.leadId&&d.resultRevision===l.revision&&d.actualQualification===false);
   need(!await get(tx,crmCaseKeys,hash(JSON.stringify([scopeKey,l.leadId]))));
   need((await tx.get(db.collection(crmCases).where('leadId','==',l.leadId).limit(1))).empty);
   const result={leadId:l.leadId,state:'received',revision:l.revision+1,productionAuthorized:false};
   tx.create(ref(crmReopen,evidenceId),{evidenceId,tenantId:a.tenantId,organisationId:input.organisationId,channel:input.channel,scopeKey,leadId:l.leadId,previousDecisionId:l.decisionId,previousEvidenceId:l.latestEvidenceId,previousInterest:l.interestTrack,interestTrack:input.interestTrack,reason:input.reason,sourceRevision:l.revision,resultRevision:result.revision,actorPersonId:a.personId,recordedAt:new Date()});
   tx.update(ref(crmLeads,l.leadId),{state:'received',revision:result.revision,interestTrack:input.interestTrack,decisionId:null,latestReopeningId:evidenceId});
   tx.create(ref(crmReceipts,key),{actorPersonId:a.personId,tenantId:a.tenantId,scopeKey,fingerprint:f,result});audit(tx,a,l.leadId,'crm-review-lead-reopened',auditId);return result;
  });
 }
 async function prospectReviewProfile(token,input){
  const t=await tokenClaims(token);need(exact(input,['organisationId','channel','leadId'])&&uuid(input.organisationId)&&channelOk(input.channel)&&uuid(input.leadId));
  return db.runTransaction(async tx=>{
   const {a,g}=await crmContext(tx,t,input,'acquisition'),l=await crmLead(tx,a,input,input.leadId);need(uuid(l.latestEvidenceId));
   const e=await get(tx,crmEvidence,l.latestEvidenceId);need(e?.evidenceId===l.latestEvidenceId&&crmScope(e,a,input)&&e.leadId===l.leadId&&e.familyKey===l.familyKey&&e.prospectKey===l.prospectKey&&e.consentVerified===false&&e.contactVerified===false&&e.marketingAuthorized===false);
   const i=await get(tx,crmInquiries,e.inquiryId);need(i?.inquiryId===e.inquiryId&&crmScope(i,a,input)&&i.leadId===l.leadId&&i.evidenceId===e.evidenceId&&i.syntheticOnly===true&&safeSource(input.channel,i.source));
   return {leadId:l.leadId,state:l.state,revision:l.revision,interestTrack:l.interestTrack,inquiryCount:l.inquiryCount,latestSource:i.source,campusPreference:e.campusPreference,campaignAttributed:e.campaignKey!==null,consentScenario:e.consentScenario,contactVerified:false,consentVerified:false,marketingAuthorized:false,grantRevision:g.revision,productionAuthorized:false};
  },{readOnly:true});
 }
 // P08C: separate review workflow; canonical case remains held, roster is not identity or access.
 const crmWorkflows='reviewCrmWorkflows',crmRoster='reviewCrmCounsellorRoster',crmAssignments='reviewCrmAssignmentHistory',crmTasks='reviewCrmTasks',crmTransitions='reviewCrmTransitionEvidence';
 const pipelineStages=['unassigned','assigned','counselling-review','follow-up-review','recommendation-review','closed-review'];
 const taskTypes=['contact-review','counselling-review','follow-up-review'];
 const taskOutcomes=['sample-completed','sample-no-response','sample-reschedule-needed'];
 async function pipelineContext(tx,t,input){
  const {a,g,scopeKey}=await crmContext(tx,t,input,'case'),permission='crm-pipeline-'+input.channel+'-review';
  const p=await get(tx,'reviewCrmGrants',hash(JSON.stringify([a.personId,a.tenantId,input.organisationId,permission])));
  need(p?.kind==='crm-pipeline-review'&&p.permission===permission&&p.status==='active'&&p.actorPersonId===a.personId&&p.tenantId===a.tenantId&&p.organisationId===input.organisationId&&p.staffGrantRevision===a.revision&&p.caseGrantRevision===g.revision&&revision(p.revision));
  return {a,p,scopeKey};
 }
 async function pipelineCase(tx,a,input,id,existing=null){
  const v=existing??await get(tx,crmCases,id);
  need(v?.admissionCaseId===id&&crmScope(v,a,input)&&v.state==='review-held'&&v.actualAdmission===false&&v.learnerProfileId===null&&v.assignedPersonId===null&&v.campusId===null&&v.revision===1);
  const l=await crmLead(tx,a,input,v.leadId);
  need(l.state==='review-ready'&&l.revision===v.leadRevision&&l.decisionId===v.decisionId);
  const key=await get(tx,crmCaseKeys,hash(JSON.stringify([v.scopeKey,l.leadId])));
  need(key?.scopeKey===v.scopeKey&&key.leadId===l.leadId&&key.admissionCaseId===id);
  return v;
 }
 async function pipelineWorkflow(tx,a,input,id,existing=null){
  await pipelineCase(tx,a,input,id,existing);
  const v=await get(tx,crmWorkflows,id);
  if(!v)return {admissionCaseId:id,revision:0,stage:'unassigned',counsellorId:null,campusId:null,assignmentId:null,openTaskCount:0,taskCount:0,completedTaskCount:0,counsellingCompleted:false};
  need(v.admissionCaseId===id&&crmScope(v,a,input)&&revision(v.revision)&&pipelineStages.includes(v.stage)&&v.stage!=='unassigned'&&uuid(v.counsellorId)&&uuid(v.assignmentId)&&(input.channel==='physical'?uuid(v.campusId):v.campusId===null)&&safeInt(v.openTaskCount,0,100)&&safeInt(v.taskCount,0,100)&&safeInt(v.completedTaskCount,0,v.taskCount)&&v.openTaskCount+v.completedTaskCount===v.taskCount&&typeof v.counsellingCompleted==='boolean');
  return v;
 }
 async function rosterRecord(tx,a,input,id){
  const v=await get(tx,crmRoster,id);
  need(v?.counsellorId===id&&crmScope(v,a,input)&&v.status==='active'&&v.syntheticOnly===true&&v.personId===null&&typeof v.name==='string'&&/^Sample Counsellor [A-Za-z][A-Za-z0-9 -]{0,39}$/.test(v.name));
  if(input.channel==='physical'){
   need(uuid(v.campusId));const c=await get(tx,'campuses',v.campusId),m=await get(tx,campusMasters,v.campusId);
   need(c?.campusId===v.campusId&&c.tenantId===a.tenantId&&c.organisationId===input.organisationId&&c.status==='inactive'&&m?.campusId===c.campusId&&sameScope(m,c)&&['draft','activation-held'].includes(m.state));
  }else need(v.campusId===null);
  return v;
 }
 async function currentAssignment(tx,a,input,w){
  const v=await rosterRecord(tx,a,input,w.counsellorId),e=await get(tx,crmAssignments,w.assignmentId);
  need(v.campusId===w.campusId&&e?.assignmentId===w.assignmentId&&crmScope(e,a,input)&&e.admissionCaseId===w.admissionCaseId&&e.counsellorId===w.counsellorId&&e.campusId===w.campusId&&e.businessAccess===false&&e.endedAt===null);
  return v;
 }
 const workflowResult=w=>({admissionCaseId:w.admissionCaseId,revision:w.revision,stage:w.stage,counsellorId:w.counsellorId,campusId:w.campusId,openTaskCount:w.openTaskCount,taskCount:w.taskCount,completedTaskCount:w.completedTaskCount,counsellingCompleted:w.counsellingCompleted,businessAccess:false,actualAdmission:false,productionAuthorized:false});
 const pipelineEnvelope=(input,extra)=>exact(input,['version','requestId','organisationId','channel','expectedGrantRevision','admissionCaseId','expectedRevision',...extra])&&input.version===1&&uuid(input.requestId)&&uuid(input.organisationId)&&channelOk(input.channel)&&revision(input.expectedGrantRevision)&&uuid(input.admissionCaseId)&&safeInt(input.expectedRevision,0,Number.MAX_SAFE_INTEGER-1);
 async function assignReviewCase(token,input){
  const t=await tokenClaims(token);need(pipelineEnvelope(input,['counsellorId'])&&uuid(input.counsellorId));
  const assignmentId=randomUUID(),auditId=randomUUID();
  return db.runTransaction(async tx=>{
   const {a,p,scopeKey}=await pipelineContext(tx,t,input);need(p.revision===input.expectedGrantRevision);
   const w=await pipelineWorkflow(tx,a,input,input.admissionCaseId),key=crmKey(a,scopeKey,'assign-review',input.requestId),f=hash(JSON.stringify([input.expectedGrantRevision,input.admissionCaseId,input.expectedRevision,input.counsellorId])),old=await get(tx,crmReceipts,key);
   if(old){need(crmReceipt(old,a,scopeKey,f)&&old.result?.admissionCaseId===w.admissionCaseId);return old.result;}
   need(w.revision===input.expectedRevision&&['unassigned','assigned','counselling-review','follow-up-review'].includes(w.stage)&&w.openTaskCount===0&&w.counsellorId!==input.counsellorId);
   const target=await rosterRecord(tx,a,input,input.counsellorId);
   // A retired roster can be replaced, but its retained assignment evidence must match.
   let previous=null;if(w.assignmentId){previous=await get(tx,crmAssignments,w.assignmentId);need(previous?.assignmentId===w.assignmentId&&crmScope(previous,a,input)&&previous.admissionCaseId===w.admissionCaseId&&previous.counsellorId===w.counsellorId&&previous.campusId===w.campusId&&previous.businessAccess===false&&previous.endedAt===null);}
   const now=new Date(),next={...w,tenantId:a.tenantId,organisationId:input.organisationId,channel:input.channel,scopeKey,revision:w.revision+1,stage:'assigned',counsellorId:target.counsellorId,campusId:target.campusId,assignmentId,counsellingCompleted:false},result=workflowResult(next);
   if(previous)tx.update(ref(crmAssignments,w.assignmentId),{endedAt:now,endedBy:a.personId});
   tx.create(ref(crmAssignments,assignmentId),{assignmentId,tenantId:a.tenantId,organisationId:input.organisationId,channel:input.channel,scopeKey,admissionCaseId:w.admissionCaseId,counsellorId:target.counsellorId,campusId:target.campusId,previousAssignmentId:w.assignmentId,startedAt:now,endedAt:null,actorPersonId:a.personId,sourceRevision:w.revision,resultRevision:next.revision,businessAccess:false});
   if(w.revision===0)tx.create(ref(crmWorkflows,w.admissionCaseId),next);else tx.set(ref(crmWorkflows,w.admissionCaseId),next);
   tx.create(ref(crmReceipts,key),{actorPersonId:a.personId,tenantId:a.tenantId,scopeKey,fingerprint:f,result});audit(tx,a,w.admissionCaseId,'crm-review-case-assigned',auditId);return result;
  });
 }
 const dueInstant=s=>typeof s==='string'&&/^20[0-9]{2}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\.000Z$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString()===s;
 async function scheduleReviewTask(token,input){
  const t=await tokenClaims(token);need(pipelineEnvelope(input,['taskType','dueAt'])&&taskTypes.includes(input.taskType)&&dueInstant(input.dueAt));
  const taskId=randomUUID(),auditId=randomUUID();
  return db.runTransaction(async tx=>{
   const {a,p,scopeKey}=await pipelineContext(tx,t,input);need(p.revision===input.expectedGrantRevision);
   const w=await pipelineWorkflow(tx,a,input,input.admissionCaseId),key=crmKey(a,scopeKey,'schedule-review',input.requestId),f=hash(JSON.stringify([input.expectedGrantRevision,input.admissionCaseId,input.expectedRevision,input.taskType,input.dueAt])),old=await get(tx,crmReceipts,key);
   if(old){need(crmReceipt(old,a,scopeKey,f)&&old.result?.admissionCaseId===w.admissionCaseId);return old.result;}
   need(w.revision===input.expectedRevision&&['assigned','counselling-review','follow-up-review'].includes(w.stage)&&w.taskCount<100);
   await currentAssignment(tx,a,input,w);
   const now=new Date(),due=new Date(input.dueAt);need(due>=now&&due.getTime()-now.getTime()<=366*86400000);
   const next={...w,revision:w.revision+1,openTaskCount:w.openTaskCount+1,taskCount:w.taskCount+1},result={...workflowResult(next),taskId,taskRevision:1,taskState:'scheduled'};
   tx.create(ref(crmTasks,taskId),{taskId,tenantId:a.tenantId,organisationId:input.organisationId,channel:input.channel,scopeKey,admissionCaseId:w.admissionCaseId,assignmentId:w.assignmentId,counsellorId:w.counsellorId,taskType:input.taskType,dueAt:due,createdAt:now,actorPersonId:a.personId,state:'scheduled',revision:1,outcome:null,completedAt:null,communicationSent:false});
   tx.set(ref(crmWorkflows,w.admissionCaseId),next);tx.create(ref(crmReceipts,key),{actorPersonId:a.personId,tenantId:a.tenantId,scopeKey,fingerprint:f,result});audit(tx,a,taskId,'crm-review-task-scheduled',auditId);return result;
  });
 }
 async function rescheduleReviewTask(token,input){
  const t=await tokenClaims(token);need(pipelineEnvelope(input,['taskId','expectedTaskRevision','dueAt'])&&uuid(input.taskId)&&revision(input.expectedTaskRevision)&&dueInstant(input.dueAt));
  const evidenceId=randomUUID(),auditId=randomUUID();
  return db.runTransaction(async tx=>{
   const {a,p,scopeKey}=await pipelineContext(tx,t,input);need(p.revision===input.expectedGrantRevision);
   const w=await pipelineWorkflow(tx,a,input,input.admissionCaseId),key=crmKey(a,scopeKey,'reschedule-review',input.requestId),f=hash(JSON.stringify([input.expectedGrantRevision,input.admissionCaseId,input.expectedRevision,input.taskId,input.expectedTaskRevision,input.dueAt])),old=await get(tx,crmReceipts,key);
   if(old){need(crmReceipt(old,a,scopeKey,f)&&old.result?.admissionCaseId===w.admissionCaseId&&old.result.taskId===input.taskId);return old.result;}
   need(w.revision===input.expectedRevision&&['assigned','counselling-review','follow-up-review'].includes(w.stage)&&w.openTaskCount>0);
   await currentAssignment(tx,a,input,w);
   const v=await get(tx,crmTasks,input.taskId);need(v?.taskId===input.taskId&&crmScope(v,a,input)&&v.admissionCaseId===w.admissionCaseId&&v.assignmentId===w.assignmentId&&v.counsellorId===w.counsellorId&&v.state==='scheduled'&&v.revision===input.expectedTaskRevision&&v.communicationSent===false);
   const now=new Date(),due=new Date(input.dueAt);need(due>=now&&due.getTime()-now.getTime()<=366*86400000&&v.dueAt.toMillis()!==due.getTime());
   const next={...w,revision:w.revision+1},result={...workflowResult(next),taskId:v.taskId,taskRevision:v.revision+1,taskState:'scheduled'};
   tx.create(ref('reviewCrmTaskRevisionEvidence',evidenceId),{evidenceId,tenantId:a.tenantId,organisationId:input.organisationId,channel:input.channel,scopeKey,admissionCaseId:w.admissionCaseId,taskId:v.taskId,previousDueAt:v.dueAt,dueAt:due,sourceRevision:v.revision,resultRevision:v.revision+1,actorPersonId:a.personId,recordedAt:now});
   tx.update(ref(crmTasks,v.taskId),{dueAt:due,revision:v.revision+1});
   tx.set(ref(crmWorkflows,w.admissionCaseId),next);tx.create(ref(crmReceipts,key),{actorPersonId:a.personId,tenantId:a.tenantId,scopeKey,fingerprint:f,result});audit(tx,a,v.taskId,'crm-review-task-rescheduled',auditId);return result;
  });
 }
 async function completeReviewTask(token,input){
  const t=await tokenClaims(token);need(pipelineEnvelope(input,['taskId','expectedTaskRevision','outcome'])&&uuid(input.taskId)&&revision(input.expectedTaskRevision)&&taskOutcomes.includes(input.outcome));
  const auditId=randomUUID();
  return db.runTransaction(async tx=>{
   const {a,p,scopeKey}=await pipelineContext(tx,t,input);need(p.revision===input.expectedGrantRevision);
   const w=await pipelineWorkflow(tx,a,input,input.admissionCaseId),key=crmKey(a,scopeKey,'complete-review',input.requestId),f=hash(JSON.stringify([input.expectedGrantRevision,input.admissionCaseId,input.expectedRevision,input.taskId,input.expectedTaskRevision,input.outcome])),old=await get(tx,crmReceipts,key);
   if(old){need(crmReceipt(old,a,scopeKey,f)&&old.result?.admissionCaseId===w.admissionCaseId&&old.result.taskId===input.taskId);return old.result;}
   need(w.revision===input.expectedRevision&&['assigned','counselling-review','follow-up-review'].includes(w.stage)&&w.openTaskCount>0);
   await currentAssignment(tx,a,input,w);
   const v=await get(tx,crmTasks,input.taskId);need(v?.taskId===input.taskId&&crmScope(v,a,input)&&v.admissionCaseId===w.admissionCaseId&&v.assignmentId===w.assignmentId&&v.counsellorId===w.counsellorId&&v.state==='scheduled'&&v.revision===input.expectedTaskRevision&&taskTypes.includes(v.taskType)&&v.communicationSent===false);
   const next={...w,revision:w.revision+1,openTaskCount:w.openTaskCount-1,completedTaskCount:w.completedTaskCount+1,counsellingCompleted:w.counsellingCompleted||v.taskType==='counselling-review'&&input.outcome==='sample-completed'},result={...workflowResult(next),taskId:v.taskId,taskRevision:v.revision+1,taskState:'completed'};
   tx.update(ref(crmTasks,v.taskId),{state:'completed',revision:v.revision+1,outcome:input.outcome,completedAt:new Date(),completedBy:a.personId});
   tx.set(ref(crmWorkflows,w.admissionCaseId),next);tx.create(ref(crmReceipts,key),{actorPersonId:a.personId,tenantId:a.tenantId,scopeKey,fingerprint:f,result});audit(tx,a,v.taskId,'crm-review-task-completed',auditId);return result;
  });
 }
 async function transitionReviewCase(token,input){
  const t=await tokenClaims(token);need(pipelineEnvelope(input,['destination','reason'])&&['counselling-review','follow-up-review','recommendation-review','closed-review'].includes(input.destination)&&['begin-review','follow-up-needed','counselling-reviewed','sample-withdrawn','sample-not-proceeding'].includes(input.reason));
  const evidenceId=randomUUID(),auditId=randomUUID();
  return db.runTransaction(async tx=>{
   const {a,p,scopeKey}=await pipelineContext(tx,t,input);need(p.revision===input.expectedGrantRevision);
   const w=await pipelineWorkflow(tx,a,input,input.admissionCaseId),key=crmKey(a,scopeKey,'transition-review',input.requestId),f=hash(JSON.stringify([input.expectedGrantRevision,input.admissionCaseId,input.expectedRevision,input.destination,input.reason])),old=await get(tx,crmReceipts,key);
   if(old){need(crmReceipt(old,a,scopeKey,f)&&old.result?.admissionCaseId===w.admissionCaseId);return old.result;}
   need(w.revision===input.expectedRevision&&w.stage!=='unassigned'&&w.stage!=='closed-review');await currentAssignment(tx,a,input,w);
   const dest=input.destination,reason=input.reason;
   need(dest==='counselling-review'&&['assigned','follow-up-review'].includes(w.stage)&&reason==='begin-review'||dest==='follow-up-review'&&w.stage==='counselling-review'&&reason==='follow-up-needed'||dest==='recommendation-review'&&['counselling-review','follow-up-review'].includes(w.stage)&&reason==='counselling-reviewed'&&w.openTaskCount===0&&w.counsellingCompleted||dest==='closed-review'&&w.openTaskCount===0&&!w.openVisitId&&['sample-withdrawn','sample-not-proceeding'].includes(reason));
   const next={...w,revision:w.revision+1,stage:dest,...(dest==='closed-review'?{readinessId:null}: {})},result=workflowResult(next);
   if(dest==='closed-review')tx.update(ref(crmAssignments,w.assignmentId),{endedAt:new Date(),endedBy:a.personId});
   tx.create(ref(crmTransitions,evidenceId),{evidenceId,tenantId:a.tenantId,organisationId:input.organisationId,channel:input.channel,scopeKey,admissionCaseId:w.admissionCaseId,assignmentId:w.assignmentId,fromStage:w.stage,toStage:dest,reason,sourceRevision:w.revision,resultRevision:next.revision,actorPersonId:a.personId,occurredAt:new Date(),actualAdmission:false});
   tx.set(ref(crmWorkflows,w.admissionCaseId),next);tx.create(ref(crmReceipts,key),{actorPersonId:a.personId,tenantId:a.tenantId,scopeKey,fingerprint:f,result});audit(tx,a,w.admissionCaseId,'crm-review-case-transition',auditId);return result;
  });
 }
 // Scoped follow-up queue. Reuses the existing task records and pipeline grant.
 async function reviewTaskQueue(token,input){
  const t=await tokenClaims(token);
  need(exact(input,['organisationId','channel','admissionCaseId','kind','limit','after','taskState'])&&input.kind==='task-queue'&&input.admissionCaseId===null&&uuid(input.organisationId)&&channelOk(input.channel)&&['scheduled','completed'].includes(input.taskState)&&safeInt(input.limit,1,10)&&(input.after===null||exact(input.after,['taskId','dueAt','revision'])&&uuid(input.after.taskId)&&typeof input.after.dueAt==='string'&&Number.isFinite(Date.parse(input.after.dueAt))&&new Date(input.after.dueAt).toISOString()===input.after.dueAt&&revision(input.after.revision)));
  return db.runTransaction(async tx=>{
   const {a,p,scopeKey}=await pipelineContext(tx,t,input);
   const validTask=(v,id)=>v?.taskId===id&&crmScope(v,a,input)&&v.state===input.taskState&&uuid(v.admissionCaseId)&&uuid(v.assignmentId)&&uuid(v.counsellorId)&&revision(v.revision)&&v.communicationSent===false&&taskTypes.includes(v.taskType)&&Number.isFinite(v.dueAt?.toMillis?.())&&(v.state==='scheduled'?v.outcome===null&&v.completedAt===null:taskOutcomes.includes(v.outcome)&&Number.isFinite(v.completedAt?.toMillis?.()));
   let q=db.collection(crmTasks).where('scopeKey','==',scopeKey).where('state','==',input.taskState).orderBy('dueAt').orderBy('__name__');
   if(input.after){const c=input.after,v=await get(tx,crmTasks,c.taskId);need(validTask(v,c.taskId)&&v.revision===c.revision&&v.dueAt.toDate().toISOString()===c.dueAt);await pipelineCase(tx,a,input,v.admissionCaseId);q=q.startAfter(v.dueAt,ref(crmTasks,c.taskId));}
   const page=await tx.get(q.limit(input.limit+1)),records=[];
   for(const row of page.docs.slice(0,input.limit)){
    const v=row.data();need(validTask(v,row.id));
    const w=await pipelineWorkflow(tx,a,input,v.admissionCaseId);
    if(v.state==='scheduled')need(w.assignmentId===v.assignmentId&&w.counsellorId===v.counsellorId&&w.openTaskCount>0&&['assigned','counselling-review','follow-up-review'].includes(w.stage));
    records.push({taskId:v.taskId,admissionCaseId:v.admissionCaseId,counsellorId:v.counsellorId,taskType:v.taskType,state:v.state,revision:v.revision,dueAt:v.dueAt.toDate().toISOString(),completedAt:v.completedAt?.toDate().toISOString()??null,outcome:v.outcome,communicationSent:false});
   }
   return {records,grantRevision:p.revision,nextCursor:page.size>input.limit?{taskId:records.at(-1).taskId,dueAt:records.at(-1).dueAt,revision:records.at(-1).revision}:null,countsArePageOnly:true,productionAuthorized:false};
  },{readOnly:true});
 }
 async function pipelineOverview(token,input){
  if(Object.getOwnPropertyDescriptor(input??{},'kind')?.value==='task-queue')return reviewTaskQueue(token,input);
  const t=await tokenClaims(token);need(exact(input,['organisationId','channel','admissionCaseId','kind','limit','after'])&&uuid(input.organisationId)&&channelOk(input.channel)&&['roster','tasks','assignments','transitions'].includes(input.kind)&&(input.kind==='roster'?input.admissionCaseId===null:uuid(input.admissionCaseId))&&safeInt(input.limit,1,10)&&(input.after===null||uuid(input.after)));
  return db.runTransaction(async tx=>{
   const {a,p,scopeKey}=await pipelineContext(tx,t,input),w=input.kind==='roster'?null:await pipelineWorkflow(tx,a,input,input.admissionCaseId);
   const [collection,idKey]={roster:[crmRoster,'counsellorId'],tasks:[crmTasks,'taskId'],assignments:[crmAssignments,'assignmentId'],transitions:[crmTransitions,'evidenceId']}[input.kind];
   let q=db.collection(collection).where('scopeKey','==',scopeKey);if(w)q=q.where('admissionCaseId','==',w.admissionCaseId);q=q.orderBy('__name__');
   if(input.after){const v=await get(tx,collection,input.after);need(v?.[idKey]===input.after&&crmScope(v,a,input)&&(!w||v.admissionCaseId===w.admissionCaseId));q=q.startAfter(ref(collection,input.after));}
   const rows=await tx.get(q.limit(input.limit+1)),records=rows.docs.slice(0,input.limit).map(row=>{
    const v=row.data();need(v[idKey]===row.id&&crmScope(v,a,input)&&(!w||v.admissionCaseId===w.admissionCaseId));
    if(input.kind==='roster'){need(v.syntheticOnly===true&&v.personId===null&&['active','inactive'].includes(v.status)&&/^Sample Counsellor [A-Za-z][A-Za-z0-9 -]{0,39}$/.test(v.name));return {counsellorId:v.counsellorId,name:v.name,campusId:v.campusId,status:v.status,businessAccess:false};}
    if(input.kind==='tasks'){need(v.communicationSent===false&&taskTypes.includes(v.taskType)&&['scheduled','completed'].includes(v.state));return {taskId:v.taskId,assignmentId:v.assignmentId,counsellorId:v.counsellorId,taskType:v.taskType,state:v.state,revision:v.revision,dueAt:v.dueAt.toDate().toISOString(),outcome:v.outcome,completedAt:v.completedAt?.toDate().toISOString()??null,communicationSent:false};}
    if(input.kind==='assignments'){need(v.businessAccess===false);return {assignmentId:v.assignmentId,counsellorId:v.counsellorId,campusId:v.campusId,startedAt:v.startedAt.toDate().toISOString(),endedAt:v.endedAt?.toDate().toISOString()??null,businessAccess:false};}
    need(v.actualAdmission===false&&pipelineStages.includes(v.fromStage)&&pipelineStages.includes(v.toStage));return {evidenceId:v.evidenceId,fromStage:v.fromStage,toStage:v.toStage,reason:v.reason,occurredAt:v.occurredAt.toDate().toISOString(),resultRevision:v.resultRevision};
   });
   return {records,workflow:w?workflowResult(w):null,grantRevision:p.revision,nextCursor:rows.size>input.limit?rows.docs[input.limit-1].id:null,productionAuthorized:false};
  },{readOnly:true});
 }
 // P08D: recommendation and application-review evidence, never a real booking or admission.
 const crmRecommendations='reviewCrmRecommendations',crmVisits='reviewCrmVisits',crmReadiness='reviewCrmApplicationReadiness';
 async function guidanceContext(tx,t,input){
  const {a,p,scopeKey}=await pipelineContext(tx,t,input),permission='crm-guidance-'+input.channel+'-review';
  const g=await get(tx,'reviewCrmGrants',hash(JSON.stringify([a.personId,a.tenantId,input.organisationId,permission])));
  need(g?.kind==='crm-guidance-review'&&g.permission===permission&&g.status==='active'&&g.actorPersonId===a.personId&&g.tenantId===a.tenantId&&g.organisationId===input.organisationId&&g.staffGrantRevision===a.revision&&g.pipelineGrantRevision===p.revision&&revision(g.revision));
  const cm=await commercialContext(tx,t,input);need(cm.a.personId===a.personId&&cm.scopeKey===scopeKey&&g.commercialGrantRevision===cm.g.revision);
  return {a,g,scopeKey};
 }
 const guidanceResult=w=>({...workflowResult(w),recommendationId:w.recommendationId??null,openVisitId:w.openVisitId??null,latestVisitId:w.latestVisitId??null,readinessId:w.readinessId??null,readinessCurrentVerified:false,applicationSubmitted:false,seatsReserved:false});
 // Firestore map key ordering is not a semantic change.
 const stableGuidance=x=>Array.isArray(x)?x.map(stableGuidance):x!==null&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,stableGuidance(x[k])])):x;
 const sameGuidance=(a,b)=>JSON.stringify(stableGuidance(a))===JSON.stringify(stableGuidance(b));
 const guidanceScope=(a,input,scopeKey)=>({tenantId:a.tenantId,organisationId:input.organisationId,channel:input.channel,scopeKey});
 async function guidanceRecords(tx,a,input,w,d){
  const o=await planningRecord(tx,a,input,d.offeringDraftId,'offering'),i=await planningRecord(tx,a,input,d.intakeDraftId,'intake'),f=await commercialRecord(tx,a,input,d.feeDraftId,'offer');
  need(o.state!=='archived'&&i.state!=='archived'&&f.state!=='archived'&&i.offeringDraftId===o.draftId&&f.offeringDraftId===o.draftId&&o.campusId===w.campusId&&o.revision===d.offeringRevision&&i.revision===d.intakeRevision&&f.revision===d.feeRevision);
  const {year,course,programme}=await offeringDependencies(tx,a,input,o),product=await commercialRecord(tx,a,input,f.productDraftId,'product');
  need(product.state!=='archived'&&product.offeringDraftId===o.draftId&&validDay(d.referenceDay)&&d.referenceDay>=f.startDay&&d.referenceDay<=f.endDay&&d.referenceDay>=i.admissionStartDay&&d.referenceDay<=i.admissionEndDay);
  need(validDay(i.admissionStartDay)&&validDay(i.admissionEndDay)&&i.admissionStartDay<=i.admissionEndDay&&i.admissionStartDay>=String(year.startYear-1)+'-01-01'&&i.admissionEndDay<=year.endDay);
  const terms=Object.fromEntries(['productDraftId','startDay','endDay','currency','tuitionMinor','accommodationMinor','additionalMinor','concessionMinor','concessionReason','installments'].map(k=>[k,f[k]])),totals=validateTerms(terms,input.channel);
  need(f.grossMinor===totals.grossMinor&&f.netMinor===totals.netMinor&&f.billingBasis===(input.channel==='physical'?'annual-obligation':'programme-obligation')&&(o.studyFormat!=='day'||f.accommodationMinor===0)&&f.installments.every(x=>x.dueDay>=f.startDay&&x.dueDay<=year.endDay));
  need(programme?.draftId===course.programmeDraftId&&draftScope(programme,a,input)&&revision(programme.revision)&&revision(course.revision)&&revision(product.revision));
  return {offeringDraftId:o.draftId,offeringRevision:o.revision,intakeDraftId:i.draftId,intakeRevision:i.revision,feeDraftId:f.draftId,feeRevision:f.revision,yearDraftId:year.draftId,yearRevision:year.revision,courseDraftId:course.draftId,courseRevision:course.revision,programmeDraftId:programme.draftId,programmeRevision:programme.revision,productDraftId:product.draftId,productRevision:product.revision,campusId:o.campusId,studyFormat:o.studyFormat,referenceDay:d.referenceDay,proposedCapacity:i.proposedCapacity,programmeName:programme.name,courseName:course.name,productName:product.name,fee:{...terms,...totals,billingBasis:f.billingBasis},approved:false,availableSeats:null};
 }
 async function currentRecommendation(tx,a,input,w){
  need(uuid(w.recommendationId));const v=await get(tx,crmRecommendations,w.recommendationId);
  need(v?.recommendationId===w.recommendationId&&crmScope(v,a,input)&&v.admissionCaseId===w.admissionCaseId&&v.assignmentId===w.assignmentId&&v.approved===false&&v.snapshot?.approved===false);
  return v;
 }
 async function recordReviewRecommendation(token,input){
  const t=await tokenClaims(token);need(pipelineEnvelope(input,['offeringDraftId','offeringRevision','intakeDraftId','intakeRevision','feeDraftId','feeRevision','referenceDay','reason'])&&['offeringDraftId','intakeDraftId','feeDraftId'].every(k=>uuid(input[k]))&&['offeringRevision','intakeRevision','feeRevision'].every(k=>revision(input[k]))&&validDay(input.referenceDay)&&['sample-interest-aligned','sample-alternative-reviewed'].includes(input.reason));
  const recommendationId=randomUUID(),auditId=randomUUID();
  return db.runTransaction(async tx=>{
   const {a,g,scopeKey}=await guidanceContext(tx,t,input);need(g.revision===input.expectedGrantRevision);
   const w=await pipelineWorkflow(tx,a,input,input.admissionCaseId),key=crmKey(a,scopeKey,'recommend-review',input.requestId),f=hash(JSON.stringify([input.expectedGrantRevision,input.admissionCaseId,input.expectedRevision,input.offeringDraftId,input.offeringRevision,input.intakeDraftId,input.intakeRevision,input.feeDraftId,input.feeRevision,input.referenceDay,input.reason])),old=await get(tx,crmReceipts,key);
   if(old){need(crmReceipt(old,a,scopeKey,f)&&old.result?.admissionCaseId===w.admissionCaseId);return old.result;}
   need(w.revision===input.expectedRevision&&w.stage==='recommendation-review'&&w.counsellingCompleted&&w.openTaskCount===0&&!w.openVisitId);
   await currentAssignment(tx,a,input,w);
   const snapshot=await guidanceRecords(tx,a,input,w,input),caseRecord=await pipelineCase(tx,a,input,w.admissionCaseId),lead=await crmLead(tx,a,input,caseRecord.leadId);
   if(w.recommendationId)await currentRecommendation(tx,a,input,w);
   const next={...w,revision:w.revision+1,recommendationId,openVisitId:null,latestVisitId:null,readinessId:null},result=guidanceResult(next);
   tx.create(ref(crmRecommendations,recommendationId),{...guidanceScope(a,input,scopeKey),recommendationId,admissionCaseId:w.admissionCaseId,assignmentId:w.assignmentId,previousRecommendationId:w.recommendationId??null,interestTrack:lead.interestTrack,reason:input.reason,snapshot,approved:false,actorPersonId:a.personId,recordedAt:new Date()});
   tx.set(ref(crmWorkflows,w.admissionCaseId),next);tx.create(ref(crmReceipts,key),{actorPersonId:a.personId,tenantId:a.tenantId,scopeKey,fingerprint:f,result});audit(tx,a,recommendationId,'crm-review-recommendation-recorded',auditId);return result;
  });
 }
 async function requestReviewVisit(token,input){
  const t=await tokenClaims(token);need(pipelineEnvelope(input,['recommendationId','dueAt'])&&input.channel==='physical'&&uuid(input.recommendationId)&&dueInstant(input.dueAt));
  const visitId=randomUUID(),auditId=randomUUID();
  return db.runTransaction(async tx=>{
   const {a,g,scopeKey}=await guidanceContext(tx,t,input);need(g.revision===input.expectedGrantRevision);
   const w=await pipelineWorkflow(tx,a,input,input.admissionCaseId),key=crmKey(a,scopeKey,'visit-review',input.requestId),f=hash(JSON.stringify([input.expectedGrantRevision,input.admissionCaseId,input.expectedRevision,input.recommendationId,input.dueAt])),old=await get(tx,crmReceipts,key);
   if(old){need(crmReceipt(old,a,scopeKey,f)&&old.result?.admissionCaseId===w.admissionCaseId);return old.result;}
   need(w.revision===input.expectedRevision&&w.stage==='recommendation-review'&&!w.openVisitId&&!w.readinessId&&w.recommendationId===input.recommendationId);
   await currentAssignment(tx,a,input,w);const rec=await currentRecommendation(tx,a,input,w);need(sameGuidance(await guidanceRecords(tx,a,input,w,rec.snapshot),rec.snapshot));
   const now=new Date(),due=new Date(input.dueAt);need(due>=now&&due.getTime()-now.getTime()<=366*86400000);
   const next={...w,revision:w.revision+1,openVisitId:visitId,latestVisitId:visitId},result={...guidanceResult(next),visitId,visitRevision:1,visitState:'requested-review'};
   tx.create(ref(crmVisits,visitId),{...guidanceScope(a,input,scopeKey),visitId,admissionCaseId:w.admissionCaseId,recommendationId:rec.recommendationId,assignmentId:w.assignmentId,campusId:w.campusId,dueAt:due,state:'requested-review',revision:1,outcome:null,bookingConfirmed:false,actorPersonId:a.personId,recordedAt:now});
   tx.set(ref(crmWorkflows,w.admissionCaseId),next);tx.create(ref(crmReceipts,key),{actorPersonId:a.personId,tenantId:a.tenantId,scopeKey,fingerprint:f,result});audit(tx,a,visitId,'crm-review-visit-requested',auditId);return result;
  });
 }
 async function resolveReviewVisit(token,input){
  const t=await tokenClaims(token);need(pipelineEnvelope(input,['visitId','expectedVisitRevision','outcome'])&&input.channel==='physical'&&uuid(input.visitId)&&revision(input.expectedVisitRevision)&&['sample-completed','sample-no-show','sample-cancelled'].includes(input.outcome));
  const auditId=randomUUID();
  return db.runTransaction(async tx=>{
   const {a,g,scopeKey}=await guidanceContext(tx,t,input);need(g.revision===input.expectedGrantRevision);
   const w=await pipelineWorkflow(tx,a,input,input.admissionCaseId),key=crmKey(a,scopeKey,'resolve-visit-review',input.requestId),f=hash(JSON.stringify([input.expectedGrantRevision,input.admissionCaseId,input.expectedRevision,input.visitId,input.expectedVisitRevision,input.outcome])),old=await get(tx,crmReceipts,key);
   if(old){need(crmReceipt(old,a,scopeKey,f)&&old.result?.admissionCaseId===w.admissionCaseId&&old.result.visitId===input.visitId);return old.result;}
   need(w.revision===input.expectedRevision&&w.stage==='recommendation-review'&&w.openVisitId===input.visitId&&w.latestVisitId===input.visitId);
   await currentAssignment(tx,a,input,w);
   const v=await get(tx,crmVisits,input.visitId);need(v?.visitId===input.visitId&&crmScope(v,a,input)&&v.admissionCaseId===w.admissionCaseId&&v.recommendationId===w.recommendationId&&v.assignmentId===w.assignmentId&&v.campusId===w.campusId&&v.state==='requested-review'&&v.revision===input.expectedVisitRevision&&v.bookingConfirmed===false);
   const next={...w,revision:w.revision+1,openVisitId:null},result={...guidanceResult(next),visitId:v.visitId,visitRevision:v.revision+1,visitState:'resolved-review'};
   tx.update(ref(crmVisits,v.visitId),{state:'resolved-review',revision:v.revision+1,outcome:input.outcome,resolvedAt:new Date(),resolvedBy:a.personId});
   tx.set(ref(crmWorkflows,w.admissionCaseId),next);tx.create(ref(crmReceipts,key),{actorPersonId:a.personId,tenantId:a.tenantId,scopeKey,fingerprint:f,result});audit(tx,a,v.visitId,'crm-review-visit-resolved',auditId);return result;
  });
 }
 async function markReviewApplicationReadiness(token,input){
  const t=await tokenClaims(token);need(pipelineEnvelope(input,['recommendationId','visitDisposition','checklist'])&&uuid(input.recommendationId)&&['sample-visit-completed','sample-visit-not-required','online-not-applicable'].includes(input.visitDisposition)&&exact(input.checklist,['academicPathReviewed','feeTermsReviewed','informationRequirementsReviewed'])&&Object.values(input.checklist).every(x=>x===true));
  const readinessId=randomUUID(),auditId=randomUUID();
  return db.runTransaction(async tx=>{
   const {a,g,scopeKey}=await guidanceContext(tx,t,input);need(g.revision===input.expectedGrantRevision);
   const w=await pipelineWorkflow(tx,a,input,input.admissionCaseId),key=crmKey(a,scopeKey,'readiness-review',input.requestId),f=hash(JSON.stringify([input.expectedGrantRevision,input.admissionCaseId,input.expectedRevision,input.recommendationId,input.visitDisposition,true,true,true])),old=await get(tx,crmReceipts,key);
   if(old){need(crmReceipt(old,a,scopeKey,f)&&old.result?.admissionCaseId===w.admissionCaseId);return old.result;}
   need(w.revision===input.expectedRevision&&w.stage==='recommendation-review'&&w.counsellingCompleted&&w.openTaskCount===0&&!w.openVisitId&&!w.readinessId&&w.recommendationId===input.recommendationId);
   await currentAssignment(tx,a,input,w);const rec=await currentRecommendation(tx,a,input,w),fresh=await guidanceRecords(tx,a,input,w,rec.snapshot);
   need(sameGuidance(fresh,rec.snapshot));
   if(input.channel==='online')need(input.visitDisposition==='online-not-applicable'&&!w.latestVisitId);
   else if(input.visitDisposition==='sample-visit-completed'){
    need(uuid(w.latestVisitId));const v=await get(tx,crmVisits,w.latestVisitId);need(v?.visitId===w.latestVisitId&&crmScope(v,a,input)&&v.admissionCaseId===w.admissionCaseId&&v.recommendationId===rec.recommendationId&&v.assignmentId===w.assignmentId&&v.campusId===w.campusId&&v.state==='resolved-review'&&v.outcome==='sample-completed'&&v.bookingConfirmed===false);
   }else need(input.visitDisposition==='sample-visit-not-required'&&!w.latestVisitId);
   const next={...w,revision:w.revision+1,readinessId},result={...guidanceResult(next),readinessState:'review-held'};
   tx.create(ref(crmReadiness,readinessId),{...guidanceScope(a,input,scopeKey),readinessId,admissionCaseId:w.admissionCaseId,recommendationId:rec.recommendationId,assignmentId:w.assignmentId,visitId:w.latestVisitId??null,visitDisposition:input.visitDisposition,checklist:input.checklist,state:'review-held',actualApplication:false,actualAdmission:false,actorPersonId:a.personId,recordedAt:new Date()});
   tx.set(ref(crmWorkflows,w.admissionCaseId),next);tx.create(ref(crmReceipts,key),{actorPersonId:a.personId,tenantId:a.tenantId,scopeKey,fingerprint:f,result});audit(tx,a,readinessId,'crm-review-application-readiness',auditId);return result;
  });
 }
 async function guidanceOverview(token,input){
  const t=await tokenClaims(token);need(exact(input,['organisationId','channel','admissionCaseId','kind','limit','after'])&&uuid(input.organisationId)&&channelOk(input.channel)&&uuid(input.admissionCaseId)&&['recommendations','visits','readiness'].includes(input.kind)&&safeInt(input.limit,1,10)&&(input.after===null||uuid(input.after)));
  return db.runTransaction(async tx=>{
   const {a,g,scopeKey}=await guidanceContext(tx,t,input),w=await pipelineWorkflow(tx,a,input,input.admissionCaseId);
   const [collection,idKey]={recommendations:[crmRecommendations,'recommendationId'],visits:[crmVisits,'visitId'],readiness:[crmReadiness,'readinessId']}[input.kind];
   let q=db.collection(collection).where('scopeKey','==',scopeKey).where('admissionCaseId','==',w.admissionCaseId).orderBy('__name__');
   if(input.after){const v=await get(tx,collection,input.after);need(v?.[idKey]===input.after&&crmScope(v,a,input)&&v.admissionCaseId===w.admissionCaseId);q=q.startAfter(ref(collection,input.after));}
   const rows=await tx.get(q.limit(input.limit+1)),records=rows.docs.slice(0,input.limit).map(row=>{
    const v=row.data();need(v[idKey]===row.id&&crmScope(v,a,input)&&v.admissionCaseId===w.admissionCaseId);
    if(input.kind==='recommendations'){need(v.approved===false&&v.snapshot?.approved===false);return {recommendationId:v.recommendationId,interestTrack:v.interestTrack,reason:v.reason,snapshot:v.snapshot,recordedAt:v.recordedAt.toDate().toISOString(),approved:false};}
    if(input.kind==='visits'){need(v.bookingConfirmed===false);return {visitId:v.visitId,recommendationId:v.recommendationId,campusId:v.campusId,dueAt:v.dueAt.toDate().toISOString(),state:v.state,revision:v.revision,outcome:v.outcome,bookingConfirmed:false};}
    need(v.actualApplication===false&&v.actualAdmission===false);return {readinessId:v.readinessId,recommendationId:v.recommendationId,visitDisposition:v.visitDisposition,checklist:v.checklist,state:'review-held',recordedAt:v.recordedAt.toDate().toISOString(),actualApplication:false};
   });
   return {records,workflow:guidanceResult(w),grantRevision:g.revision,nextCursor:rows.size>input.limit?rows.docs[input.limit-1].id:null,productionAuthorized:false};
  },{readOnly:true});
 }
 // P08E: bounded independent CRM capabilities and case board (page counts only).
 async function crmWorkspaceContext(token,input){
  const t=await tokenClaims(token);need(exact(input,[]));
  return db.runTransaction(async tx=>{
   const a=await actor(tx,t),rows=await tx.get(db.collection('reviewCrmGrants').where('actorPersonId','==',a.personId).orderBy('__name__').limit(41)),groups=new Map();
   for(const row of rows.docs.slice(0,40)){
    const g=row.data(),m=typeof g.permission==='string'?g.permission.match(/^crm-(acquisition|case|pipeline|guidance)-(physical|online)-review$/):null;
    if(!m||g.kind!=='crm-'+m[1]+'-review'||g.status!=='active'||g.actorPersonId!==a.personId||g.tenantId!==a.tenantId||g.staffGrantRevision!==a.revision||!uuid(g.organisationId)||!revision(g.revision)||row.id!==hash(JSON.stringify([a.personId,a.tenantId,g.organisationId,g.permission])))continue;
    const key=g.organisationId+':'+m[2],v=groups.get(key)??{organisationId:g.organisationId,channel:m[2]};v[m[1]]=g;groups.set(key,v);
   }
   const scopes=[];
   for(const v of [...groups.values()].slice(0,10)){
    const org=await get(tx,'organisations',v.organisationId);
    if(org?.organisationId!==v.organisationId||org.tenantId!==a.tenantId||org.status!=='active'||typeof org.name!=='string'||!(v.channel==='physical'?org.type==='school':org.type==='company'&&org.organisationId===a.organisationId))continue;
    const caseRevision=v.case?.revision??null,pipelineRevision=caseRevision!==null&&v.pipeline?.caseGrantRevision===caseRevision?v.pipeline.revision:null;
    let guidanceRevision=null;
    if(pipelineRevision!==null&&v.guidance?.pipelineGrantRevision===pipelineRevision){
     const readGrant=async(collection,prefix,kind)=>{const permission=prefix+'-'+v.channel+'-review',g=await get(tx,collection,hash(JSON.stringify([a.personId,a.tenantId,v.organisationId,permission])));return g?.kind===kind&&g.permission===permission&&g.status==='active'&&g.actorPersonId===a.personId&&g.tenantId===a.tenantId&&g.organisationId===v.organisationId&&g.staffGrantRevision===a.revision&&revision(g.revision)?g:null;};
     const cat=await readGrant('reviewAcademicCatalogueGrants','academic-catalogue','academic-catalogue-review'),plan=await readGrant('reviewAcademicPlanningGrants','academic-planning','academic-planning-review'),fee=await readGrant('reviewCommercialConfigurationGrants','commercial-configuration','commercial-configuration-review');
     if(cat&&plan&&fee&&plan.catalogueGrantRevision===cat.revision&&fee.planningGrantRevision===plan.revision&&v.guidance.commercialGrantRevision===fee.revision)guidanceRevision=v.guidance.revision;
    }
    let applicationRevision=null;
    if(guidanceRevision!==null){
     const permission='application-'+v.channel+'-review',p=await get(tx,'reviewApplicationGrants',hash(JSON.stringify([a.personId,a.tenantId,v.organisationId,permission])));
     if(p?.kind==='application-review'&&p.permission===permission&&p.status==='active'&&p.actorPersonId===a.personId&&p.tenantId===a.tenantId&&p.organisationId===v.organisationId&&p.staffGrantRevision===a.revision&&p.guidanceGrantRevision===guidanceRevision&&revision(p.revision))applicationRevision=p.revision;
    }
    let eligibilityRevision=null;
    if(applicationRevision!==null){
     const permission='eligibility-'+v.channel+'-review',g=await get(tx,'reviewApplicationGrants',hash(JSON.stringify([a.personId,a.tenantId,v.organisationId,permission])));
     if(g?.kind==='eligibility-review'&&g.permission===permission&&g.status==='active'&&g.actorPersonId===a.personId&&g.tenantId===a.tenantId&&g.organisationId===v.organisationId&&g.staffGrantRevision===a.revision&&g.applicationGrantRevision===applicationRevision&&revision(g.revision))eligibilityRevision=g.revision;
    }
    scopes.push({organisationId:v.organisationId,channel:v.channel,name:org.name,acquisitionRevision:v.acquisition?.revision??null,caseRevision,pipelineRevision,guidanceRevision,applicationRevision,eligibilityRevision});
   }
   return {scopes,truncated:rows.size>40||groups.size>10,productionAuthorized:false};
  },{readOnly:true});
 }
 async function crmBoardPage(token,input){
  const t=await tokenClaims(token),fields=['organisationId','channel','limit','after'],filtered=exact(input,[...fields,'counsellorId']);
  need((exact(input,fields)||filtered&&uuid(input.counsellorId))&&uuid(input.organisationId)&&channelOk(input.channel)&&safeInt(input.limit,1,10)&&(input.after===null||uuid(input.after)));
  return db.runTransaction(async tx=>{
   const {a,p,scopeKey}=await pipelineContext(tx,t,input),collection=filtered?crmWorkflows:crmCases;
   let q=db.collection(collection).where('scopeKey','==',scopeKey);
   if(filtered){
    const r=await get(tx,crmRoster,input.counsellorId);
    need(r?.counsellorId===input.counsellorId&&crmScope(r,a,input)&&r.syntheticOnly===true&&r.personId===null&&['active','inactive'].includes(r.status));
    q=q.where('counsellorId','==',input.counsellorId);
   }
   q=q.orderBy('__name__');
   if(input.after){
    if(filtered){const w=await pipelineWorkflow(tx,a,input,input.after);need(w.counsellorId===input.counsellorId);}
    else await pipelineCase(tx,a,input,input.after);
    q=q.startAfter(ref(collection,input.after));
   }
   const page=await tx.get(q.limit(input.limit+1)),records=[];
   for(const row of page.docs.slice(0,input.limit)){
    const v=filtered?await get(tx,crmCases,row.id):row.data();
    need(v?.admissionCaseId===row.id&&crmScope(v,a,input));
    const w=await pipelineWorkflow(tx,a,input,row.id,v);
    if(filtered)need(w.counsellorId===input.counsellorId&&w.stage!=='unassigned');
    records.push({...workflowResult(w),leadId:v.leadId,openVisitPending:!!w.openVisitId});
   }
   return {records,grantRevision:p.revision,nextCursor:page.size>input.limit?page.docs[input.limit-1].id:null,countsArePageOnly:true,productionAuthorized:false};
  },{readOnly:true});
 }
 // Acquisition-only read reference; not campus administration or assignment permission.
 async function crmCampusPreferences(token,input){
  const t=await tokenClaims(token);need(exact(input,['organisationId','channel','limit','after'])&&uuid(input.organisationId)&&input.channel==='physical'&&safeInt(input.limit,1,10)&&(input.after===null||uuid(input.after)));
  return db.runTransaction(async tx=>{
   const {a}=await crmContext(tx,t,input,'acquisition');
   let q=db.collection('campuses').where('organisationId','==',input.organisationId).orderBy('__name__');
   if(input.after){const v=await get(tx,'campuses',input.after);need(v?.campusId===input.after&&v.tenantId===a.tenantId&&v.organisationId===input.organisationId);q=q.startAfter(ref('campuses',input.after));}
   const page=await tx.get(q.limit(input.limit+1)),records=[];
   for(const row of page.docs.slice(0,input.limit)){
    const v=row.data();need(v.campusId===row.id&&v.tenantId===a.tenantId&&v.organisationId===input.organisationId);
    const m=await get(tx,campusMasters,row.id);
    if(v.status==='inactive'&&m?.campusId===row.id&&sameScope(m,v)&&['draft','activation-held'].includes(m.state)&&typeof v.name==='string')records.push({campusId:row.id,name:v.name});
   }
   return {records,nextCursor:page.size>input.limit?page.docs[input.limit-1].id:null,productionAuthorized:false};
  },{readOnly:true});
 }
 // P09A: application draft is separate from admission, enrolment, identity and financial obligations.
 const applicationDrafts='reviewAdmissionApplicationDrafts',applicationKeys='reviewAdmissionApplicationKeys';
 async function applicationContext(tx,t,input){
  const {a,g,scopeKey}=await guidanceContext(tx,t,input),permission='application-'+input.channel+'-review';
  const p=await get(tx,'reviewApplicationGrants',hash(JSON.stringify([a.personId,a.tenantId,input.organisationId,permission])));
  need(p?.kind==='application-review'&&p.permission===permission&&p.status==='active'&&p.actorPersonId===a.personId&&p.tenantId===a.tenantId&&p.organisationId===input.organisationId&&p.staffGrantRevision===a.revision&&p.guidanceGrantRevision===g.revision&&revision(p.revision));
  return {a,p,scopeKey};
 }
 async function applicationHandover(tx,a,input,w){
  need(w.stage==='recommendation-review'&&w.counsellingCompleted&&w.openTaskCount===0&&!w.openVisitId&&uuid(w.readinessId)&&uuid(w.recommendationId));
  await currentAssignment(tx,a,input,w);
  const rec=await currentRecommendation(tx,a,input,w),e=await get(tx,crmReadiness,w.readinessId);
  need(e?.readinessId===w.readinessId&&crmScope(e,a,input)&&e.admissionCaseId===w.admissionCaseId&&e.recommendationId===rec.recommendationId&&e.assignmentId===w.assignmentId&&e.state==='review-held'&&e.actualApplication===false&&e.actualAdmission===false&&exact(e.checklist,['academicPathReviewed','feeTermsReviewed','informationRequirementsReviewed'])&&Object.values(e.checklist).every(x=>x===true));
  need(e.visitId===(w.latestVisitId??null));
  if(input.channel==='online')need(e.visitDisposition==='online-not-applicable'&&e.visitId===null);
  else if(e.visitDisposition==='sample-visit-completed'){
   need(uuid(e.visitId));const v=await get(tx,crmVisits,e.visitId);
   need(v?.visitId===e.visitId&&crmScope(v,a,input)&&v.admissionCaseId===w.admissionCaseId&&v.recommendationId===rec.recommendationId&&v.assignmentId===w.assignmentId&&v.campusId===w.campusId&&v.state==='resolved-review'&&v.outcome==='sample-completed'&&v.bookingConfirmed===false);
  }else need(e.visitDisposition==='sample-visit-not-required'&&e.visitId===null);
  const fresh=await guidanceRecords(tx,a,input,w,rec.snapshot);need(sameGuidance(fresh,rec.snapshot));
  return {recommendationId:rec.recommendationId,readinessId:e.readinessId,assignmentId:w.assignmentId,workflowRevision:w.revision,visitDisposition:e.visitDisposition,visitId:e.visitId,snapshot:fresh};
 }
 const applicationResult=v=>({applicationDraftId:v.applicationDraftId,admissionCaseId:v.admissionCaseId,readinessId:v.readinessId,recommendationId:v.recommendationId,workflowRevision:v.workflowRevision,revision:v.revision,state:v.state,actualApplication:false,actualAdmission:false,seatReserved:false,identityCreated:false,enrollmentCreated:false,financialObligation:false,productionAuthorized:false});
 async function createReviewApplicationDraft(token,input){
  const t=await tokenClaims(token);need(pipelineEnvelope(input,['readinessId','recommendationId'])&&uuid(input.readinessId)&&uuid(input.recommendationId));
  const applicationDraftId=randomUUID(),auditId=randomUUID();
  return db.runTransaction(async tx=>{
   const {a,p,scopeKey}=await applicationContext(tx,t,input);need(p.revision===input.expectedGrantRevision);
   const w=await pipelineWorkflow(tx,a,input,input.admissionCaseId),key=crmKey(a,scopeKey,'application-draft',input.requestId),f=hash(JSON.stringify([input.version,input.expectedGrantRevision,input.admissionCaseId,input.expectedRevision,input.readinessId,input.recommendationId])),old=await get(tx,crmReceipts,key);
   if(old){need(crmReceipt(old,a,scopeKey,f)&&old.result?.admissionCaseId===w.admissionCaseId&&uuid(old.result.applicationDraftId));return old.result;}
   need(w.revision===input.expectedRevision&&w.readinessId===input.readinessId&&w.recommendationId===input.recommendationId);
   const handover=await applicationHandover(tx,a,input,w),caseKey=hash(JSON.stringify([scopeKey,w.admissionCaseId]));
   need(!await get(tx,applicationKeys,caseKey));
   const v={...guidanceScope(a,input,scopeKey),...handover,applicationDraftId,admissionCaseId:w.admissionCaseId,revision:1,state:'draft-held',actualApplication:false,actualAdmission:false,actorPersonId:a.personId,createdAt:new Date()},result=applicationResult(v);
   tx.create(ref(applicationDrafts,applicationDraftId),v);tx.create(ref(applicationKeys,caseKey),{scopeKey,admissionCaseId:w.admissionCaseId,applicationDraftId});
   tx.create(ref(crmReceipts,key),{actorPersonId:a.personId,tenantId:a.tenantId,scopeKey,fingerprint:f,result});
   audit(tx,a,applicationDraftId,'admissions-review-application-draft-created',auditId);return result;
  });
 }
 async function applicationDraftOverview(token,input){
  const t=await tokenClaims(token);need(exact(input,['organisationId','channel','admissionCaseId'])&&uuid(input.organisationId)&&channelOk(input.channel)&&uuid(input.admissionCaseId));
  return db.runTransaction(async tx=>{
   const {a,p,scopeKey}=await applicationContext(tx,t,input),w=await pipelineWorkflow(tx,a,input,input.admissionCaseId);
   const key=await get(tx,applicationKeys,hash(JSON.stringify([scopeKey,w.admissionCaseId])));
   if(!key)return {draft:null,grantRevision:p.revision,productionAuthorized:false};
   need(key.scopeKey===scopeKey&&key.admissionCaseId===w.admissionCaseId&&uuid(key.applicationDraftId));
   const v=await get(tx,applicationDrafts,key.applicationDraftId);
   need(v?.applicationDraftId===key.applicationDraftId&&crmScope(v,a,input)&&v.admissionCaseId===w.admissionCaseId&&applicationStates.includes(v.state)&&v.actualApplication===false&&v.actualAdmission===false&&revision(v.revision)&&v.snapshot?.approved===false);
   return {draft:{...applicationResult(v),snapshot:v.snapshot,visitDisposition:v.visitDisposition,createdAt:v.createdAt.toDate().toISOString(),sourceWorkflowChanged:w.revision!==v.workflowRevision||w.readinessId!==v.readinessId||w.recommendationId!==v.recommendationId,information:v.information??null,eligibilityDecision:v.eligibilityDecision??null,currentEligibilityVerified:false},grantRevision:p.revision,productionAuthorized:false};
  },{readOnly:true});
 }
 // P09B: synthetic information and document evidence; no uploads or actual eligibility.
 const applicationHistory='reviewAdmissionApplicationHistory';
 const applicationStates=['draft-held','information-reviewed','eligibility-held','correction-required','withdrawn-review'];
 const documentKinds=['academic-record','identity-evidence','guardian-evidence'];
 async function applicationRecord(tx,a,input,w,id){
  const k=await get(tx,applicationKeys,hash(JSON.stringify([w.scopeKey??planScope(a,input),w.admissionCaseId])));
  need(k?.applicationDraftId===id&&k.admissionCaseId===w.admissionCaseId&&k.scopeKey===planScope(a,input));
  const v=await get(tx,applicationDrafts,id);
  need(v?.applicationDraftId===id&&crmScope(v,a,input)&&v.admissionCaseId===w.admissionCaseId&&applicationStates.includes(v.state)&&revision(v.revision)&&v.actualApplication===false&&v.actualAdmission===false&&v.snapshot?.approved===false);
  return v;
 }
 function validApplicationInformation(d){
  return exact(d,['entryLevel','previousBoard','completionYear','documents'])&&['grade-6-to-10','inter-first-year','inter-second-year','completed-intermediate'].includes(d.entryLevel)&&['sample-state-board','sample-cbse','sample-other','not-applicable'].includes(d.previousBoard)&&safeInt(d.completionYear,2000,2099)&&Array.isArray(d.documents)&&d.documents.length===3&&new Set(d.documents.map(x=>x?.kind)).size===3&&d.documents.every(x=>exact(x,['kind','scenario','reference'])&&documentKinds.includes(x.kind)&&['sample-present','sample-missing','sample-not-applicable'].includes(x.scenario)&&(x.scenario==='sample-present'?uuid(x.reference):x.reference===null))&&new Set(d.documents.filter(x=>x.scenario==='sample-present').map(x=>x.reference)).size===d.documents.filter(x=>x.scenario==='sample-present').length;
 }
 async function reviseReviewApplication(token,input){
  const t=await tokenClaims(token);need(pipelineEnvelope(input,['applicationDraftId','expectedDraftRevision','action','data',...(input?.action==='review-eligibility'?['expectedEligibilityRevision']:[])])&&uuid(input.applicationDraftId)&&revision(input.expectedDraftRevision)&&['record-information','review-eligibility','refresh-handover','withdraw'].includes(input.action));
  const act=input.action,d=input.data;
  need(act==='record-information'?validApplicationInformation(d):act==='review-eligibility'?revision(input.expectedEligibilityRevision)&&exact(d,['decision'])&&['sample-ready-for-decision','sample-correction-required'].includes(d.decision):act==='refresh-handover'?exact(d,['recommendationId','readinessId'])&&uuid(d.recommendationId)&&uuid(d.readinessId):exact(d,['reason'])&&['sample-withdrawn','sample-not-proceeding'].includes(d.reason));
  const evidenceId=randomUUID(),auditId=randomUUID();
  return db.runTransaction(async tx=>{
   const {a,p,scopeKey}=await applicationContext(tx,t,input);need(p.revision===input.expectedGrantRevision);
   if(act==='review-eligibility'){
    const permission='eligibility-'+input.channel+'-review',g=await get(tx,'reviewApplicationGrants',hash(JSON.stringify([a.personId,a.tenantId,input.organisationId,permission])));
    need(g?.kind==='eligibility-review'&&g.permission===permission&&g.status==='active'&&g.actorPersonId===a.personId&&g.tenantId===a.tenantId&&g.organisationId===input.organisationId&&g.staffGrantRevision===a.revision&&g.applicationGrantRevision===p.revision&&g.revision===input.expectedEligibilityRevision);
   }
   const w=await pipelineWorkflow(tx,a,input,input.admissionCaseId),v=await applicationRecord(tx,a,input,w,input.applicationDraftId),key=crmKey(a,scopeKey,'application-revise',input.requestId),f=hash(JSON.stringify(stableGuidance([input.version,input.expectedGrantRevision,input.admissionCaseId,input.expectedRevision,input.applicationDraftId,input.expectedDraftRevision,act,d,...(act==='review-eligibility'?[input.expectedEligibilityRevision]:[])]))),old=await get(tx,crmReceipts,key);
   if(old){need(crmReceipt(old,a,scopeKey,f)&&old.result?.applicationDraftId===v.applicationDraftId);return old.result;}
   need(w.revision===input.expectedRevision&&v.revision===input.expectedDraftRevision&&v.state!=='withdrawn-review');
   let next={...v,revision:v.revision+1};
   if(act==='withdraw')next={...next,state:'withdrawn-review'};
   else{
    const handover=await applicationHandover(tx,a,input,w);
    if(act==='refresh-handover'){
     need(d.recommendationId===handover.recommendationId&&d.readinessId===handover.readinessId&&!sameGuidance(handover,{recommendationId:v.recommendationId,readinessId:v.readinessId,assignmentId:v.assignmentId,workflowRevision:v.workflowRevision,visitDisposition:v.visitDisposition,visitId:v.visitId,snapshot:v.snapshot}));
     next={...next,...handover,state:'draft-held',information:null,eligibilityDecision:null};
    }else{
     need(v.workflowRevision===w.revision&&v.readinessId===handover.readinessId&&v.recommendationId===handover.recommendationId&&sameGuidance(v.snapshot,handover.snapshot));
     if(act==='record-information'){
      need(['draft-held','information-reviewed','correction-required'].includes(v.state));
      next={...next,state:'information-reviewed',information:d,eligibilityDecision:null};
     }else{
      need(v.state==='information-reviewed'&&validApplicationInformation(v.information));
      if(d.decision==='sample-ready-for-decision')need(v.information.documents.every(x=>x.scenario==='sample-present'));
      next={...next,state:d.decision==='sample-ready-for-decision'?'eligibility-held':'correction-required',eligibilityDecision:d.decision};
     }
    }
   }
   const result=applicationResult(next);
   tx.create(ref(applicationHistory,evidenceId),{...guidanceScope(a,input,scopeKey),evidenceId,applicationDraftId:v.applicationDraftId,admissionCaseId:w.admissionCaseId,action:act,...(act==='review-eligibility'?{eligibilityGrantRevision:input.expectedEligibilityRevision}:{}),previous:{state:v.state,revision:v.revision,recommendationId:v.recommendationId,readinessId:v.readinessId,snapshot:v.snapshot,information:v.information??null,eligibilityDecision:v.eligibilityDecision??null},actionData:d,resultState:next.state,resultRevision:next.revision,actorPersonId:a.personId,recordedAt:new Date(),actualEligibility:false});
   tx.set(ref(applicationDrafts,v.applicationDraftId),next);tx.create(ref(crmReceipts,key),{actorPersonId:a.personId,tenantId:a.tenantId,scopeKey,fingerprint:f,result});audit(tx,a,v.applicationDraftId,'admissions-review-application-'+act,auditId);return result;
  });
 }
 async function applicationHistoryOverview(token,input){
  const t=await tokenClaims(token);need(exact(input,['organisationId','channel','admissionCaseId','applicationDraftId','limit','after'])&&uuid(input.organisationId)&&channelOk(input.channel)&&uuid(input.admissionCaseId)&&uuid(input.applicationDraftId)&&safeInt(input.limit,1,10)&&(input.after===null||uuid(input.after)));
  return db.runTransaction(async tx=>{
   const {a,p,scopeKey}=await applicationContext(tx,t,input),w=await pipelineWorkflow(tx,a,input,input.admissionCaseId);
   await applicationRecord(tx,a,input,w,input.applicationDraftId);
   let q=db.collection(applicationHistory).where('scopeKey','==',scopeKey).where('applicationDraftId','==',input.applicationDraftId).orderBy('__name__');
   if(input.after){const e=await get(tx,applicationHistory,input.after);need(e?.evidenceId===input.after&&crmScope(e,a,input)&&e.applicationDraftId===input.applicationDraftId&&e.admissionCaseId===w.admissionCaseId);q=q.startAfter(ref(applicationHistory,input.after));}
   const page=await tx.get(q.limit(input.limit+1)),records=page.docs.slice(0,input.limit).map(row=>{const e=row.data();need(e.evidenceId===row.id&&crmScope(e,a,input)&&e.applicationDraftId===input.applicationDraftId&&e.admissionCaseId===w.admissionCaseId&&e.actualEligibility===false);return {evidenceId:e.evidenceId,action:e.action,previousState:e.previous.state,previousRevision:e.previous.revision,resultState:e.resultState,resultRevision:e.resultRevision,decision:e.action==='review-eligibility'?e.actionData.decision:null,withdrawalReason:e.action==='withdraw'?e.actionData.reason:null,recordedAt:e.recordedAt.toDate().toISOString(),actualEligibility:false};});
   return {records,grantRevision:p.revision,nextCursor:page.size>input.limit?page.docs[input.limit-1].id:null,productionAuthorized:false};
  },{readOnly:true});
 }
 return Object.freeze({detail,rename,reserveStaff,recoverStaff,lifecycleStatus,issueCanonicalInvitation,proveCanonicalInvitation,reviewLifecycle,startActivation,recoverActivation,providerLifecycleStatus,revokeCanonicalAccess,recoverRevocation,reconcileStaff,retainStaff,cancelUnclaimedProvisioning,responsibilityPreview,workspaceSession,workspaceList,workspaceProfile,workspaceAudit,institutionOverview,createReviewCampus,onboardReviewInstitution,onboardingOverview,reviewInstitutionLifecycle,campusLifecycle,proposePartnership,partnershipOverview,institutionWorkspaceContext,academicCatalogueOverview,createAcademicDraft,reviewAcademicDraft,createPlanningDraft,planningOverview,reviewPlanningDraft,createCommercialDraft,commercialOverview,reviewCommercialDraft,academicWorkspaceContext,planningCampusReferences,receiveReviewInquiry,reviewLeadQualification,openReviewAdmissionCase,crmOverview,crmRecordDetail,findReviewDuplicateCandidates,receiveChannelReviewInquiry,reopenReviewLead,prospectReviewProfile,assignReviewCase,scheduleReviewTask,rescheduleReviewTask,completeReviewTask,transitionReviewCase,pipelineOverview,recordReviewRecommendation,requestReviewVisit,resolveReviewVisit,markReviewApplicationReadiness,guidanceOverview,crmWorkspaceContext,crmBoardPage,crmCampusPreferences,createReviewApplicationDraft,applicationDraftOverview,reviseReviewApplication,applicationHistoryOverview});
}
