// W06d.4: actual Firebase SDK, emulator-only. No production route, bootstrap, deployed schema or authority.
import {randomUUID,createHash,randomBytes,timingSafeEqual} from 'node:crypto';
import {initializeApp,deleteApp} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import {getFirestore,FieldPath} from 'firebase-admin/firestore';
import {isBranchRole,validRoleFunnel} from '../../../scripts/admissions-review/staff-role-policy.mjs';

export const projectId='demo-tiny-steps-admissions';
export const collections=Object.freeze({admins:'reviewStaffAdminGrants',bootstrap:'reviewStaffBootstrap',people:'reviewStaffPeople',identities:'reviewStaffAuthIdentities',members:'reviewStaffMemberships',assignments:'reviewStaffRoleAssignments',campuses:'reviewStaffCampuses',intents:'reviewStaffProvisioningIntents',receipts:'reviewStaffReceipts',audit:'reviewStaffAudit',invitations:'reviewStaffInvitations'});
const fail=(condition,message)=>{if(!condition)throw Error(message);};
const sha=x=>createHash('sha256').update(x).digest('hex');
const ref=(x,k)=>typeof x==='string'&&new RegExp('^'+k+'-[a-z0-9-]{1,80}$').test(x);
const rev=x=>Number.isSafeInteger(x)&&x>=1;
const scopeOf=x=>({tenant:x.tenant,organisation:x.organisation});
const same=(a,b)=>a?.tenant===b?.tenant&&a?.organisation===b?.organisation;
const exact=(x,keys)=>x&&Object.getPrototypeOf(x)===Object.prototype&&Reflect.ownKeys(x).length===keys.length&&keys.every(k=>{const d=Object.getOwnPropertyDescriptor(x,k);return d?.enumerable&&'value'in d;});
const data=s=>s.exists?s.data():null;
// Serialize emulator commands in this single process, including across service instances.
// This is not a distributed worker lease or a production concurrency guarantee.
let commandTail=Promise.resolve();
function serial(fn){const p=commandTail.then(fn);commandTail=p.then(()=>{},()=>{});return p;}
const shape={create:['displayName','email'],rename:['personId','expectedRevision','displayName'],map:['personId','expectedRevision','role','funnel','campus'],unmap:['personId','expectedRevision','assignmentId'],activate:['personId','expectedRevision'],suspend:['personId','expectedRevision'],restore:['personId','expectedRevision'],archive:['personId','expectedRevision']};
function command(input){
 const action=Object.getOwnPropertyDescriptor(input??{},'action')?.value;
 fail(Object.hasOwn(shape,action)&&exact(input,['version','key','action',...shape[action]])&&input.version===1&&ref(input.key,'request'),'Invalid command');
 if(action==='create'||action==='rename')fail(typeof input.displayName==='string'&&/^Sample Staff [A-Za-z][A-Za-z0-9 -]{0,39}$/.test(input.displayName),'Fictional staff name required');
 if(action==='create')fail(typeof input.email==='string'&&/^sample-[a-z0-9-]{1,48}@example\.invalid$/.test(input.email),'Fictional email required');
 else fail(ref(input.personId,'person')&&rev(input.expectedRevision),'Invalid target');
 if(action==='map')fail(validRoleFunnel(input.role,input.funnel)&&(isBranchRole(input.role)?ref(input.campus,'campus'):input.campus===null),'Invalid role or campus');
 if(action==='unmap')fail(ref(input.assignmentId,'assignment'),'Invalid mapping');
 return Object.fromEntries(['version','key','action',...shape[action]].map(k=>[k,input[k]]));
}
export function assertEmulatorEnvironment(env=process.env){
 fail(env.FIREBASE_AUTH_EMULATOR_HOST==='127.0.0.1:9099'&&env.FIRESTORE_EMULATOR_HOST==='127.0.0.1:8080','Both local emulators required');
 for(const key of ['GCLOUD_PROJECT','GOOGLE_CLOUD_PROJECT','GCP_PROJECT'])fail(!env[key]||env[key]===projectId,'Non-demo project denied');
 fail(!env.GOOGLE_APPLICATION_CREDENTIALS,'External credentials denied');
}
export function openStaffEmulator(){
 assertEmulatorEnvironment();
 const app=initializeApp({projectId},'admissions-review-'+randomUUID());
 const auth=getAuth(app),db=getFirestore(app);
 return {auth,db,close:()=>deleteApp(app)};
}
export function createStaffService({auth,db,afterProviderCreated=async()=>{},afterLifecycleProvider=async()=>{},bootstrapPolicy=null,deliverInvitation=null,afterInvitationProvider=async()=>{},afterInvitationReset=async()=>{}}){
 assertEmulatorEnvironment();
 fail(auth.app.options.projectId===projectId&&db.projectId===projectId,'Non-demo SDK binding denied');
 const bootstrap=bootstrapPolicy===null?null:structuredClone(bootstrapPolicy);
 fail(bootstrap===null||exact(bootstrap,['uid','tenant','organisation'])&&typeof bootstrap.uid==='string'&&bootstrap.uid.length>0&&bootstrap.uid.length<=128&&ref(bootstrap.tenant,'tenant')&&ref(bootstrap.organisation,'org'),'Invalid trusted bootstrap policy');
 fail(deliverInvitation===null||typeof deliverInvitation==='function','Invalid invitation delivery adapter');
 const col=k=>db.collection(collections[k]);
 const doc=(k,id)=>col(k).doc(id);
 async function verified(token){
  assertEmulatorEnvironment();
  fail(typeof token==='string'&&token.length>0&&token.length<=8192,'Authentication required');
  const t=await auth.verifyIdToken(token,true);
  fail(t.aud===projectId&&t.email_verified===true&&typeof t.uid==='string','Verified demo login required');
  return t;
 }
 async function principal(token){return (await verified(token)).uid;}
 async function grant(tx,uid,authTime){
  const a=data(await tx.get(doc('admins',uid)));
  fail(a?.active===true&&rev(a.revision)&&a.permission==='staff-administration'&&ref(a.tenant,'tenant')&&ref(a.organisation,'org'),'Administration unavailable');
  if(a.kind==='delegated'){
   const i=data(await tx.get(doc('identities',a.personId))),p=data(await tx.get(doc('people',a.personId))),m=data(await tx.get(doc('members',a.personId)));
   fail(i&&p&&m&&same(i,a)&&same(p,a)&&same(m,a)&&i.providerSubject===uid&&i.status==='active'&&p.status==='active'&&m.status==='active'&&Number.isSafeInteger(a.activationEpoch)&&i.minAuthTime===a.activationEpoch&&Number.isSafeInteger(authTime)&&authTime>a.activationEpoch,'Delegated administration unavailable');
  }else if(a.kind==='owner'){
   const marker=data(await tx.get(doc('bootstrap','owner')));
   fail(marker?.uid===uid&&same(marker,a)&&marker.personId===a.personId&&ref(a.personId,'person'),'Owner bootstrap unavailable');
   const p=data(await tx.get(doc('people',a.personId))),i=data(await tx.get(doc('identities',a.personId))),m=data(await tx.get(doc('members',a.personId)));
   fail(p&&i&&m&&same(p,a)&&same(i,a)&&same(m,a)&&p.status==='active'&&i.status==='active'&&i.provider==='firebase'&&i.providerSubject===uid&&m.status==='active','Owner identity unavailable');
  }else fail(a.kind===undefined,'Unknown administrator grant');
  // Untyped legacy fixture grants are retained solely for earlier emulator tests; no grant creation API emits them.
  return a;
 }
 const safeReceipt=r=>({personId:r.personId,revision:r.revision,provisioning:r.provisioning,productionAuthorized:false});
 async function provision(uid,authTime,receiptId,fingerprint){
  // Read trusted intent under current admin grant. No Auth operation in a Firestore transaction.
  const item=await db.runTransaction(async tx=>{
   const a=await grant(tx,uid,authTime),r=data(await tx.get(doc('receipts',receiptId)));
   fail(r&&same(a,r)&&r.fingerprint===fingerprint&&r.actor===uid,'Receipt unavailable');
   if(r.provisioning==='disabled')return {done:true,receipt:r};
   const p=data(await tx.get(doc('intents',r.personId)));
   fail(p&&same(p,a)&&p.state==='pending'&&p.actor===uid,'Intent unavailable');
   return {done:false,intent:p,receipt:r};
  });
  if(item.done)return safeReceipt(item.receipt);
  const p=item.intent;
  let u;
  try{u=await auth.getUser(p.uid);}
  catch(e){
   if(e.code!=='auth/user-not-found')throw e;
   try{u=await auth.createUser({uid:p.uid,email:p.email,disabled:true,emailVerified:false});}
   catch(err){
    if(err.code!=='auth/uid-already-exists')throw err;
    u=await auth.getUser(p.uid);
   }
  }
  // Never attach to a different or enabled provider account.
  fail(u.uid===p.uid&&u.email===p.email&&u.disabled===true,'Provider identity conflict');
  await afterProviderCreated(); // fault injection only; service is never exposed as a cloud function.
  return db.runTransaction(async tx=>{
   const a=await grant(tx,uid,authTime);
   const r=data(await tx.get(doc('receipts',receiptId)));
   const intent=data(await tx.get(doc('intents',p.personId)));
   const person=data(await tx.get(doc('people',p.personId)));
   const identity=data(await tx.get(doc('identities',p.personId)));
   fail(r&&same(r,a)&&r.actor===uid&&r.fingerprint===fingerprint&&intent&&same(intent,a)&&intent.uid===u.uid&&person&&same(person,a),'Provisioning state unavailable');
   if(r.provisioning==='disabled'){fail(identity?.providerSubject===u.uid,'Identity mismatch');return safeReceipt(r);}
   fail(intent.state==='pending'&&!identity,'Unexpected identity state');
   const at=new Date().toISOString();
   tx.create(doc('identities',p.personId),{authIdentityId:'auth-'+p.personId,personId:p.personId,provider:'firebase',providerSubject:u.uid,status:person.status==='archived'?'archived':'disabled',...scopeOf(a),createdAt:at});
   // Email stays restricted in Auth and pending intent, removed from completed intent.
   tx.set(doc('intents',p.personId),{personId:p.personId,uid:u.uid,state:'completed',actor:uid,...scopeOf(a),completedAt:at});
   tx.update(doc('receipts',receiptId),{provisioning:'disabled'});
   tx.create(doc('audit',receiptId+'-provider'),{actor:uid,...scopeOf(a),action:'provider-disabled-created',entityReference:p.personId,occurredAt:at});
   return safeReceipt({...r,provisioning:'disabled'});
  });
 }
 const pendingStates=['activation-pending','disable-pending','archive-pending'];
 const lifecycleActions=['activate','suspend','archive'];
 function resultState(action){return action==='activate'?'enabled':action==='archive'?'archived':'disabled';}
 async function activationPreflight(uid,authTime,c,receiptId,fingerprint){
  // Fail before reserving a new transition if the reserved login is not verified.
  // Exact replay of an existing receipt is checked by execute's transaction.
  const identity=await db.runTransaction(async tx=>{
   const a=await grant(tx,uid,authTime),previous=data(await tx.get(doc('receipts',receiptId)));
   if(previous){fail(same(a,previous)&&previous.actor===uid&&previous.fingerprint===fingerprint,'Conflicting replay');return null;}
   const p=data(await tx.get(doc('people',c.personId))),i=data(await tx.get(doc('identities',c.personId)));
   fail(p&&same(p,a)&&p.status==='active'&&p.revision===c.expectedRevision&&i&&same(i,a)&&i.status==='disabled'&&(!i.invitationState||i.invitationState==='completed'),'Activation unavailable');
   return i;
  });
  if(identity){const u=await auth.getUser(identity.providerSubject);fail(u.uid===identity.providerSubject&&u.emailVerified===true&&u.disabled===true,'Verified disabled provider login required');}
 }
 async function completeLifecycle(token,uid,authTime,receiptId,fingerprint){
  const item=await db.runTransaction(async tx=>{
   const a=await grant(tx,uid,authTime),r=data(await tx.get(doc('receipts',receiptId)));
   fail(r&&same(r,a)&&r.actor===uid&&r.fingerprint===fingerprint&&lifecycleActions.includes(r.action),'Lifecycle receipt unavailable');
   if(!pendingStates.includes(r.provisioning))return {done:true,receipt:r};
   const i=data(await tx.get(doc('identities',r.personId))),p=data(await tx.get(doc('people',r.personId)));
   fail(i&&p&&same(i,a)&&same(p,a)&&p.revision===r.revision&&i.status===r.provisioning&&i.lifecycleReceipt===receiptId,'Lifecycle state unavailable');
   return {done:false,receipt:r,identity:i};
  });
  if(item.done)return safeReceipt(item.receipt);
  const {receipt:r,identity:i}=item,enable=r.action==='activate';
  // Canonical identity is already pending/denied before touching Firebase Auth.
  // Recheck the administrator token; grant is rechecked in the final transaction.
  fail(await principal(token)===uid,'Administrator session unavailable');
  const current=await auth.getUser(i.providerSubject);
  fail(current.uid===i.providerSubject&&(!enable||current.emailVerified===true),'Provider identity unavailable');
  if(enable){
   if(current.disabled)await auth.updateUser(current.uid,{disabled:false});
  }else{
   if(!current.disabled)await auth.updateUser(current.uid,{disabled:true});
   await auth.revokeRefreshTokens(current.uid);
  }
  await afterLifecycleProvider(r.action); // test fault injection only
  const observed=await auth.getUser(current.uid);
  fail(observed.disabled===!enable&&(!enable||observed.emailVerified===true),'Provider state mismatch');
  fail(await principal(token)===uid,'Administrator session unavailable');
  return db.runTransaction(async tx=>{
   const a=await grant(tx,uid,authTime),latest=data(await tx.get(doc('receipts',receiptId))),identity=data(await tx.get(doc('identities',r.personId))),person=data(await tx.get(doc('people',r.personId)));
   fail(latest&&same(latest,a)&&latest.actor===uid&&latest.fingerprint===fingerprint&&identity&&same(identity,a)&&identity.providerSubject===observed.uid&&person&&same(person,a)&&person.revision===r.revision,'Lifecycle completion unavailable');
   if(!pendingStates.includes(latest.provisioning))return safeReceipt(latest);
   fail(identity.lifecycleReceipt===receiptId&&identity.status===latest.provisioning,'Lifecycle revision mismatch');
   const final=resultState(r.action),at=new Date().toISOString();
   // Require a new authentication strictly after activation's second. Do not accept a
   // token issued before a disable/restore cycle; same-second sign-in may need retry.
   tx.update(doc('identities',r.personId),{status:enable?'active':final,lifecycleReceipt:null,minAuthTime:enable?Math.floor(Date.now()/1000):null,updatedAt:at});
   tx.update(doc('receipts',receiptId),{provisioning:final});
   tx.create(doc('audit',receiptId+'-provider'),{actor:uid,...scopeOf(a),action:'provider-'+final,entityReference:r.personId,occurredAt:at});
   return safeReceipt({...latest,provisioning:final});
  });
 }
 async function execute(token,input){return serial(()=>executeUnlocked(token,input));}
 async function executeUnlocked(token,input){
  const authenticated=await verified(token),uid=authenticated.uid,authTime=authenticated.auth_time,c=command(input),fingerprint=sha(JSON.stringify(c)),receiptId=sha(uid+'\0'+c.key);
  if(c.action==='activate')await activationPreflight(uid,authTime,c,receiptId,fingerprint);
  const newId='person-'+randomUUID(),providerUid='staff-'+randomUUID(),assignmentId='assignment-'+randomUUID();
  const r=await db.runTransaction(async tx=>{
   const a=await grant(tx,uid,authTime),previous=data(await tx.get(doc('receipts',receiptId)));
   if(previous){fail(same(a,previous)&&previous.actor===uid&&previous.fingerprint===fingerprint,'Conflicting replay');return previous;}
   const at=new Date().toISOString(),s=scopeOf(a);
   let personId,revision,provisioning='not-applicable';
   if(c.action==='create'){
    personId=newId;revision=1;provisioning='pending';
    // No permanent identity alias until the provider confirms creation.
    tx.create(doc('people',personId),{personId,kind:'adult',displayName:c.displayName,status:'active',revision,...s,createdAt:at,updatedAt:at});
    tx.create(doc('members',personId),{organisationMembershipId:'membership-'+personId,personId,...s,status:'active',effectiveStartAt:at,effectiveEndAt:null});
    tx.create(doc('intents',personId),{personId,uid:providerUid,email:c.email,actor:uid,state:'pending',...s,createdAt:at});
   }else{
    personId=c.personId;
    const person=data(await tx.get(doc('people',personId)));
    const membership=data(await tx.get(doc('members',personId)));
    const identity=data(await tx.get(doc('identities',personId)));
    const intent=data(await tx.get(doc('intents',personId)));
    if(identity){const protectedGrant=data(await tx.get(doc('admins',identity.providerSubject)));fail(protectedGrant?.kind!=='owner','Owner identity is protected');if(a.kind==='delegated')fail(!protectedGrant,'Delegated administrator cannot modify privileged staff');}
    fail(person&&same(person,a)&&membership&&same(membership,a)&&membership.status==='active'&&person.revision===c.expectedRevision&&person.status!=='archived','Target unavailable or stale');
    fail(identity&&same(identity,a)&&['disabled','active'].includes(identity.status)&&intent?.state==='completed','Provider account must be confirmed and not pending');
    const mappings=(await tx.get(col('assignments').where('personId','==',personId).limit(51))).docs;
    fail(mappings.length<=50&&mappings.every(d=>same(d.data(),a)),'Mapping capacity or scope conflict');
    const active=mappings.filter(d=>d.data().effectiveEndAt===null);
    if(c.action==='map'&&isBranchRole(c.role)){
     const campus=data(await tx.get(doc('campuses',c.campus)));
     fail(campus&&same(campus,a)&&campus.active===true,'Campus unavailable');
    }
    revision=person.revision+1;
    const patch={revision,updatedAt:at};
    if(c.action==='activate'){
     fail(person.status==='active'&&identity.status==='disabled'&&(!identity.invitationState||identity.invitationState==='completed')&&active.length>0,'Active profile and mapping required');
     for(const m of active){const x=m.data();fail(validRoleFunnel(x.role,x.funnel),'Invalid existing role');if(isBranchRole(x.role)){const campus=data(await tx.get(doc('campuses',x.campus)));fail(campus&&same(campus,a)&&campus.active===true,'Campus unavailable');}else fail(x.campus===null,'Invalid existing campus scope');}
     provisioning='activation-pending';tx.update(doc('identities',personId),{status:provisioning,lifecycleReceipt:receiptId,minAuthTime:null});
    }
    if(c.action==='rename')patch.displayName=c.displayName;
    if(c.action==='map'){
     fail(person.status==='active'&&mappings.length<50&&!active.some(d=>{const m=d.data();return m.role===c.role&&m.campus===c.campus&&m.funnel===c.funnel;}),'Mapping unavailable or duplicate');
     tx.create(doc('assignments',assignmentId),{assignmentId,personId,...s,role:c.role,funnel:c.funnel,campus:c.campus,effectiveStartAt:at,effectiveEndAt:null});
    }
    if(c.action==='unmap'){const m=active.find(d=>d.id===c.assignmentId);fail(m,'Mapping unavailable');tx.update(m.ref,{effectiveEndAt:at});}
    if(c.action==='suspend'){fail(person.status==='active','Staff not active');patch.status='suspended';provisioning='disable-pending';tx.update(doc('identities',personId),{status:provisioning,lifecycleReceipt:receiptId,minAuthTime:null});}
    if(c.action==='restore'){fail(person.status==='suspended'&&identity.status==='disabled','Staff not fully suspended');patch.status='active';}
    if(c.action==='archive'){
     patch.status='archived';provisioning='archive-pending';tx.update(doc('members',personId),{status:'inactive',effectiveEndAt:at});tx.update(doc('identities',personId),{status:provisioning,lifecycleReceipt:receiptId,minAuthTime:null});for(const m of active)tx.update(m.ref,{effectiveEndAt:at});
    }
    tx.update(doc('people',personId),patch);
   }
   const receipt={personId,revision,provisioning,fingerprint,actor:uid,...s,action:c.action,occurredAt:at};
   tx.create(doc('receipts',receiptId),receipt);
   tx.create(doc('audit',receiptId),{actor:uid,...s,action:c.action,entityReference:personId,revision,occurredAt:at});
   return receipt;
  });
  return c.action==='create'?provision(uid,authTime,receiptId,fingerprint):lifecycleActions.includes(c.action)?completeLifecycle(token,uid,authTime,receiptId,fingerprint):safeReceipt(r);
 }
 // A scoped bounded directory. Cursor is validated against the same institution.
 async function list(token,options={limit:25,after:null}){
  const t=await verified(token),uid=t.uid,authTime=t.auth_time;
  fail(exact(options,['limit','after'])&&Number.isInteger(options.limit)&&options.limit>=1&&options.limit<=25&&(options.after===null||ref(options.after,'person')),'Invalid page');
  return db.runTransaction(async tx=>{
   const a=await grant(tx,uid,authTime);
   let query=col('people').where('organisation','==',a.organisation).orderBy(FieldPath.documentId());
   if(options.after!==null){const cursor=data(await tx.get(doc('people',options.after)));fail(cursor&&same(cursor,a),'Cursor unavailable');query=query.startAfter(options.after);}
   const rows=(await tx.get(query.limit(options.limit+1))).docs;
   fail(rows.every(r=>same(r.data(),a)),'Directory scope conflict');
   const visible=rows.slice(0,options.limit);
   return {people:visible.map(r=>{const p=r.data();return {personId:p.personId,displayName:p.displayName,status:p.status,revision:p.revision};}),nextCursor:rows.length>options.limit?visible.at(-1).id:null,productionAuthorized:false};
  });
 }
 async function detail(token,personId){
  const t=await verified(token),uid=t.uid,authTime=t.auth_time;fail(ref(personId,'person'),'Invalid target');
  return db.runTransaction(async tx=>{
   const a=await grant(tx,uid,authTime),p=data(await tx.get(doc('people',personId)));
   fail(p&&same(p,a),'Target unavailable');
   const i=data(await tx.get(doc('identities',personId))),m=data(await tx.get(doc('members',personId)));
   const rows=(await tx.get(col('assignments').where('personId','==',personId).limit(51))).docs;
   fail(m&&same(m,a)&&(!i||same(i,a))&&rows.length<=50&&rows.every(r=>same(r.data(),a)),'Detail scope or capacity conflict');
   return {personId,displayName:p.displayName,status:p.status,revision:p.revision,loginStatus:i?.status??'pending',membershipStatus:m.status,mappings:rows.map(r=>{const x=r.data();return {assignmentId:r.id,role:x.role,campus:x.campus,funnel:x.funnel,effectiveStartAt:x.effectiveStartAt,effectiveEndAt:x.effectiveEndAt};}),productionAuthorized:false};
  });
 }
 // Read-only self-service authorization probe; not CRM command permission or a role grant.
 async function myAccess(token){
  const t=await verified(token);
  return db.runTransaction(async tx=>{
   const rows=(await tx.get(col('identities').where('providerSubject','==',t.uid).limit(2))).docs;
   fail(rows.length===1,'Staff access unavailable');
   const i=rows[0].data(),p=data(await tx.get(doc('people',i.personId))),m=data(await tx.get(doc('members',i.personId)));
   fail(i.provider==='firebase'&&i.status==='active'&&Number.isSafeInteger(i.minAuthTime)&&Number.isSafeInteger(t.auth_time)&&t.auth_time>i.minAuthTime&&p&&same(p,i)&&p.status==='active'&&m&&same(m,i)&&m.status==='active','Staff access unavailable');
   const assignments=(await tx.get(col('assignments').where('personId','==',i.personId).limit(51))).docs;
   fail(assignments.length<=50&&assignments.every(d=>same(d.data(),i)),'Staff mapping unavailable');
   const allowed=[];
   for(const d of assignments){const x=d.data();if(x.effectiveEndAt!==null)continue;
    fail(validRoleFunnel(x.role,x.funnel),'Staff mapping unavailable');
    if(isBranchRole(x.role)){const c=data(await tx.get(doc('campuses',x.campus)));if(!c||!same(c,i)||c.active!==true)continue;}
    else fail(x.campus===null,'Staff mapping unavailable');
    allowed.push({role:x.role,funnel:x.funnel,campus:x.campus});
   }
   fail(allowed.length>0,'Staff access unavailable');
   return {mappings:allowed,productionAuthorized:false};
  });
 }
 // Bootstrap is a trusted operator-only lab operation, not public signup or a route.
 // Its UID and organisation are server configuration, not caller-selected inputs.
 async function bootstrapOwner(token){
  const t=await verified(token);
  fail(bootstrap&&t.uid===bootstrap.uid,'Trusted bootstrap identity required');
  const u=await auth.getUser(t.uid);
  fail(!u.disabled&&u.emailVerified===true,'Verified owner required');
  const personId='person-'+randomUUID(),identityId='auth-'+randomUUID(),membershipId='membership-'+randomUUID();
  return db.runTransaction(async tx=>{
   const marker=data(await tx.get(doc('bootstrap','owner'))),existing=data(await tx.get(doc('admins',t.uid)));
   if(marker){
    fail(marker.uid===t.uid&&same(marker,bootstrap)&&existing?.kind==='owner'&&existing.active===true&&same(existing,bootstrap)&&marker.personId===existing.personId,'Bootstrap already consumed');
    await grant(tx,t.uid,t.auth_time);
    return {state:'owner-established',productionAuthorized:false};
   }
   fail(!existing,'Existing grant conflicts with bootstrap');
   const aliases=(await tx.get(col('identities').where('providerSubject','==',t.uid).limit(1))).docs;
   fail(aliases.length===0,'Existing identity requires reviewed reconciliation');
   const at=new Date().toISOString(),scope=scopeOf(bootstrap);
   // Same review authority collections, not a second owner-specific directory.
   // Candidate scope and review documents must not be copied into production.
   tx.create(doc('people',personId),{personId,kind:'adult',displayName:'Sample Staff Owner',status:'active',revision:1,...scope,createdAt:at,updatedAt:at});
   tx.create(doc('identities',personId),{authIdentityId:identityId,personId,provider:'firebase',providerSubject:t.uid,status:'active',...scope,createdAt:at});
   tx.create(doc('members',personId),{organisationMembershipId:membershipId,personId,...scope,status:'active',effectiveStartAt:at,effectiveEndAt:null});
   tx.create(doc('bootstrap','owner'),{uid:t.uid,personId,...scope,createdAt:at});
   tx.create(doc('admins',t.uid),{kind:'owner',personId,permission:'staff-administration',active:true,revision:1,...scope});
   tx.create(doc('audit','owner-bootstrap'),{actor:t.uid,...scope,action:'owner-bootstrap',entityReference:personId,occurredAt:at});
   return {state:'owner-established',productionAuthorized:false};
  });
 }
 // Explicit owner-only grant or revoke; separate from staff business-role mappings.
 async function delegate(token,input){return serial(async()=>{
  const t=await verified(token),uid=t.uid,authTime=t.auth_time;
  fail(exact(input,['version','key','action','personId','expectedRevision'])&&input.version===1&&ref(input.key,'request')&&['grant','revoke'].includes(input.action)&&ref(input.personId,'person')&&Number.isSafeInteger(input.expectedRevision)&&input.expectedRevision>=0,'Invalid delegation');
  const fingerprint=sha(JSON.stringify([input.version,input.key,input.action,input.personId,input.expectedRevision])),receiptId=sha(uid+'\\0delegation\\0'+input.key);
  return db.runTransaction(async tx=>{
   const a=await grant(tx,uid,authTime);fail(a.kind==='owner','Owner authority required');
   const previous=data(await tx.get(doc('receipts',receiptId)));
   if(previous){fail(previous.actor===uid&&same(previous,a)&&previous.fingerprint===fingerprint,'Conflicting replay');return previous.result;}
   const p=data(await tx.get(doc('people',input.personId))),i=data(await tx.get(doc('identities',input.personId))),m=data(await tx.get(doc('members',input.personId)));
   fail(p&&i&&m&&same(p,a)&&same(i,a)&&same(m,a)&&typeof i.providerSubject==='string'&&i.providerSubject!==uid,'Delegation target unavailable');
   const g=data(await tx.get(doc('admins',i.providerSubject)));
   fail(!g||g.kind==='delegated'&&g.personId===input.personId&&same(g,a),'Protected grant');
   fail((g?.revision??0)===input.expectedRevision,'Stale grant revision');
   if(input.action==='grant'){
    fail(!g?.active&&p.status==='active'&&i.status==='active'&&m.status==='active'&&Number.isSafeInteger(i.minAuthTime),'Active verified staff required');
   }else fail(g?.active===true,'Grant unavailable');
   const revision=input.expectedRevision+1,active=input.action==='grant',at=new Date().toISOString(),scope=scopeOf(a);
   tx.set(doc('admins',i.providerSubject),{kind:'delegated',permission:'staff-administration',personId:input.personId,active,revision,activationEpoch:i.minAuthTime,...scope});
   const result={personId:input.personId,revision,active,productionAuthorized:false};
   tx.create(doc('receipts',receiptId),{actor:uid,...scope,fingerprint,result});
   tx.create(doc('audit',receiptId),{actor:uid,...scope,action:'admin-'+input.action,entityReference:input.personId,revision,occurredAt:at});
   return result;
  });
 });}
 // P05: owner-only inspection of delegated administration, with no provider identifiers.
 async function delegationState(token,personId){
  const t=await verified(token);fail(ref(personId,'person'),'Invalid target');
  return db.runTransaction(async tx=>{
   const a=await grant(tx,t.uid,t.auth_time);
   if(a.kind!=='owner')return {available:false,productionAuthorized:false};
   const p=data(await tx.get(doc('people',personId))),i=data(await tx.get(doc('identities',personId))),m=data(await tx.get(doc('members',personId)));
   fail(p&&same(p,a)&&m&&same(m,a)&&(!i||same(i,a)),'Target unavailable');
   if(!i||i.providerSubject===t.uid)return {available:false,productionAuthorized:false};
   const g=data(await tx.get(doc('admins',i.providerSubject)));
   fail(!g||g.kind==='delegated'&&g.personId===personId&&same(g,a)&&rev(g.revision),'Protected grant');
   const active=g?.active===true;
   const current=active&&p.status==='active'&&i.status==='active'&&m.status==='active'&&Number.isSafeInteger(i.minAuthTime)&&g.activationEpoch===i.minAuthTime;
   const eligible=!active&&p.status==='active'&&i.status==='active'&&m.status==='active'&&Number.isSafeInteger(i.minAuthTime);
   return {available:true,revision:g?.revision??0,active,current,canGrant:eligible,canRevoke:active,productionAuthorized:false};
  });
 }
 // Scoped audit page; lexical receipt order, not a chronological or snapshot query.
 async function auditHistory(token,options){
  const t=await verified(token);
  fail(exact(options,['personId','limit','after'])&&ref(options.personId,'person')&&Number.isInteger(options.limit)&&options.limit>=1&&options.limit<=25&&(options.after===null||typeof options.after==='string'&&/^(?:[a-f0-9]{64}(?:-provider)?|owner-bootstrap)$/.test(options.after)),'Invalid audit page');
  return db.runTransaction(async tx=>{
   const a=await grant(tx,t.uid,t.auth_time);fail(a.kind==='owner','Owner authority required');
   const p=data(await tx.get(doc('people',options.personId)));fail(p&&same(p,a),'Target unavailable');
   let q=col('audit').where('entityReference','==',options.personId).orderBy(FieldPath.documentId());
   if(options.after!==null){const cursor=data(await tx.get(doc('audit',options.after)));fail(cursor&&same(cursor,a)&&cursor.entityReference===options.personId,'Audit cursor unavailable');q=q.startAfter(options.after);}
   const rows=(await tx.get(q.limit(options.limit+1))).docs;
   fail(rows.every(d=>same(d.data(),a)&&d.data().entityReference===options.personId),'Audit scope conflict');
   const page=rows.slice(0,options.limit);
   return {events:page.map(d=>{const x=d.data();return {action:x.action,occurredAt:x.occurredAt,revision:x.revision??null};}),nextCursor:rows.length>options.limit?page.at(-1).id:null,productionAuthorized:false};
  });
 }
 // P05.2 isolated invitation experiment. A trusted synthetic delivery adapter is mandatory.
 // No public endpoint, real mail, password storage, or automatic account activation.
 const invitationTtlMs=15*60*1000;
 const tokenMatches=(secret,digest)=>typeof secret==='string'&&/^[a-f0-9]{64}$/.test(secret)&&typeof digest==='string'&&/^[a-f0-9]{64}$/.test(digest)&&timingSafeEqual(Buffer.from(sha(secret),'hex'),Buffer.from(digest,'hex'));
 async function issueInvitation(token,input){return serial(async()=>{
  fail(typeof deliverInvitation==='function','Invitation delivery unavailable');
  const t=await verified(token);
  fail(exact(input,['personId','expectedRevision'])&&ref(input.personId,'person')&&rev(input.expectedRevision),'Invalid invitation request');
  const target=async tx=>{
   const a=await grant(tx,t.uid,t.auth_time);fail(a.kind==='owner','Owner authority required');
   const p=data(await tx.get(doc('people',input.personId))),i=data(await tx.get(doc('identities',input.personId))),m=data(await tx.get(doc('members',input.personId))),old=data(await tx.get(doc('invitations',input.personId)));
   fail(p&&i&&m&&same(p,a)&&same(i,a)&&same(m,a)&&p.status==='active'&&m.status==='active'&&p.revision===input.expectedRevision&&i.provider==='firebase'&&i.status==='disabled'&&i.providerSubject!==t.uid,'Invitation target unavailable');
   fail(!old||same(old,a)&&old.personId===input.personId&&['issued','revoked'].includes(old.state),'Invitation cannot be replaced');
   fail(!i.invitationState||['issued','revoked'].includes(i.invitationState),'Invitation state unavailable');
   const protectedGrant=data(await tx.get(doc('admins',i.providerSubject)));fail(!protectedGrant,'Privileged account cannot be invited');
   return {a,i};
  };
  const {i}=await db.runTransaction(target,{readOnly:true});
  const u=await auth.getUser(i.providerSubject);
  fail(u.uid===i.providerSubject&&u.disabled===true&&u.emailVerified===false&&typeof u.email==='string'&&/^sample-[a-z0-9-]{1,48}@example\.invalid$/.test(u.email),'Unverified fictional disabled account required');
  const secret=randomBytes(32).toString('hex'),inviteId='invite-'+randomUUID(),at=new Date(),expiresAt=at.getTime()+invitationTtlMs;
  await db.runTransaction(async tx=>{
   const {a,i:current}=await target(tx);fail(current.providerSubject===u.uid,'Identity changed');
   tx.set(doc('invitations',input.personId),{inviteId,personId:input.personId,providerSubject:u.uid,issuer:t.uid,secretDigest:sha(secret),emailDigest:sha(u.email),expiresAt,state:'issued',deliveryState:'pending',...scopeOf(a)});
   tx.update(doc('identities',input.personId),{invitationState:'issued'});
   tx.create(doc('audit',sha(inviteId)),{actor:t.uid,...scopeOf(a),action:'invitation-issued',entityReference:input.personId,occurredAt:at.toISOString()});
  });
  // Only the trusted adapter receives the secret; never include it in an admin receipt.
  // An uncertain delivery may be replaced explicitly; replacement invalidates the previous secret.
  let deliveryState='adapter-accepted';
  try{await deliverInvitation({email:u.email,personId:input.personId,secret,expiresAt});}
  catch{deliveryState='uncertain';}
  // Adapter acknowledgement is not proof of mailbox delivery. Never persist an adapter error or secret.
  await db.runTransaction(async tx=>{
   const a=await grant(tx,t.uid,t.auth_time);
   const v=data(await tx.get(doc('invitations',input.personId)));
   fail(v&&same(v,a)&&v.inviteId===inviteId&&v.state==='issued'&&v.deliveryState==='pending','Delivery state unavailable');
   tx.update(doc('invitations',input.personId),{deliveryState});
   tx.create(doc('audit',sha(inviteId+'-delivery')),{actor:t.uid,...scopeOf(a),action:'invitation-delivery-'+deliveryState,entityReference:input.personId,occurredAt:new Date().toISOString()});
  });
  return {personId:input.personId,state:'issued',expiresAt,deliveryState,productionAuthorized:false};
 });}
 async function redeemInvitation(input){return serial(async()=>{
  assertEmulatorEnvironment();fail(typeof deliverInvitation==='function','Invitation delivery unavailable');
  fail(exact(input,['personId','secret','password'])&&ref(input.personId,'person')&&typeof input.password==='string'&&input.password.length>=12&&input.password.length<=128,'Invitation unavailable');
  const validate=async tx=>{
   const v=data(await tx.get(doc('invitations',input.personId)));
   fail(v&&v.personId===input.personId&&['issued','redeeming'].includes(v.state)&&Number.isSafeInteger(v.expiresAt)&&Date.now()<v.expiresAt&&tokenMatches(input.secret,v.secretDigest),'Invitation unavailable');
   const a=await grant(tx,v.issuer,null);fail(a.kind==='owner'&&same(a,v),'Invitation unavailable');
   const p=data(await tx.get(doc('people',input.personId))),i=data(await tx.get(doc('identities',input.personId))),m=data(await tx.get(doc('members',input.personId)));
   fail(p&&i&&m&&same(p,v)&&same(i,v)&&same(m,v)&&p.status==='active'&&m.status==='active'&&i.status==='disabled'&&i.provider==='firebase'&&i.providerSubject===v.providerSubject&&i.invitationState===v.state,'Invitation unavailable');
   const g=data(await tx.get(doc('admins',i.providerSubject)));fail(!g,'Invitation unavailable');
   return v;
  };
  const v=await db.runTransaction(async tx=>{
   const x=await validate(tx);
   if(x.state==='issued'){
    tx.update(doc('invitations',input.personId),{state:'redeeming'});
    tx.update(doc('identities',input.personId),{invitationState:'redeeming'});
   }
   return x;
  });
  const u=await auth.getUser(v.providerSubject);
  fail(u.uid===v.providerSubject&&u.disabled===true&&typeof u.email==='string'&&sha(u.email)===v.emailDigest,'Invitation unavailable');
  // Replaying an interrupted redemption can set a replacement password while disabled.
  // No password or password-derived fingerprint is persisted. Completed secrets cannot be reused.
  await auth.updateUser(u.uid,{password:input.password,emailVerified:true});
  await afterInvitationProvider();
  const observed=await auth.getUser(u.uid);
  fail(observed.disabled===true&&observed.emailVerified===true&&sha(observed.email)===v.emailDigest,'Invitation unavailable');
  return db.runTransaction(async tx=>{
   const x=await validate(tx);fail(x.inviteId===v.inviteId&&x.state==='redeeming','Invitation unavailable');
   const at=new Date().toISOString();
   tx.set(doc('invitations',input.personId),{inviteId:x.inviteId,personId:input.personId,state:'completed',...scopeOf(x),completedAt:at});
   tx.update(doc('identities',input.personId),{invitationState:'completed'});
   tx.create(doc('audit',sha(x.inviteId+'-completed')),{actor:x.issuer,...scopeOf(x),action:'invitation-completed',entityReference:input.personId,occurredAt:at});
   return {personId:input.personId,state:'completed',loginStatus:'disabled',productionAuthorized:false};
  });
 });}
 // P05.3: explicit owner reconciliation of issued or interrupted invitation. No automatic activation.
 async function invitationStatus(token,personId){
  const t=await verified(token);fail(ref(personId,'person'),'Invalid target');
  return db.runTransaction(async tx=>{
   const a=await grant(tx,t.uid,t.auth_time);fail(a.kind==='owner','Owner authority required');
   const p=data(await tx.get(doc('people',personId))),i=data(await tx.get(doc('identities',personId))),v=data(await tx.get(doc('invitations',personId)));
   fail(p&&same(p,a)&&(!i||same(i,a))&&(!v||same(v,a)&&v.personId===personId),'Invitation unavailable');
   if(!v)return {personId,state:'not-issued',productionAuthorized:false};
   return {personId,inviteId:v.inviteId,state:v.state,deliveryState:v.deliveryState??null,expired:Number.isSafeInteger(v.expiresAt)&&Date.now()>=v.expiresAt,productionAuthorized:false};
  },{readOnly:true});
 }
 async function revokeInvitation(token,input){return serial(async()=>{
  const t=await verified(token);
  fail(exact(input,['personId','inviteId','expectedRevision'])&&ref(input.personId,'person')&&ref(input.inviteId,'invite')&&rev(input.expectedRevision),'Invalid revocation request');
  const target=async tx=>{
   const a=await grant(tx,t.uid,t.auth_time);fail(a.kind==='owner','Owner authority required');
   const p=data(await tx.get(doc('people',input.personId))),i=data(await tx.get(doc('identities',input.personId))),m=data(await tx.get(doc('members',input.personId))),v=data(await tx.get(doc('invitations',input.personId)));
   fail(p&&i&&m&&v&&same(p,a)&&same(i,a)&&same(m,a)&&same(v,a)&&p.revision===input.expectedRevision&&v.inviteId===input.inviteId&&v.personId===input.personId&&i.provider==='firebase'&&i.status==='disabled'&&i.providerSubject!==t.uid&&p.status==='active'&&m.status==='active'&&i.invitationState===v.state,'Revocation unavailable');
   const g=data(await tx.get(doc('admins',i.providerSubject)));fail(!g,'Protected identity');
   fail(['issued','redeeming','revocation-pending','revoked'].includes(v.state),'Revocation unavailable');
   if(v.state!=='revoked')fail(v.providerSubject===i.providerSubject&&typeof v.emailDigest==='string','Identity mismatch');
   return {a,i,v};
  };
  const reserved=await db.runTransaction(async tx=>{
   const x=await target(tx);
   if(x.v.state==='revoked')return x;
   if(x.v.state!=='revocation-pending'){
    tx.update(doc('invitations',input.personId),{state:'revocation-pending',secretDigest:null});
    tx.update(doc('identities',input.personId),{invitationState:'revocation-pending'});
    tx.create(doc('audit',sha(x.v.inviteId+'-revocation-pending')),{actor:t.uid,...scopeOf(x.a),action:'invitation-revocation-pending',entityReference:input.personId,occurredAt:new Date().toISOString()});
   }
   return x;
  });
  const result={personId:input.personId,inviteId:input.inviteId,state:'revoked',productionAuthorized:false};
  if(reserved.v.state==='revoked')return result;
  const u=await auth.getUser(reserved.i.providerSubject);
  fail(u.uid===reserved.i.providerSubject&&u.disabled===true&&typeof u.email==='string'&&sha(u.email)===reserved.v.emailDigest,'Provider identity unavailable');
  // Reset even if a prior redemption set credentials before failing. Never disclose the random replacement.
  await auth.updateUser(u.uid,{password:randomBytes(32).toString('hex'),emailVerified:false});
  await auth.revokeRefreshTokens(u.uid);
  await afterInvitationReset();
  const observed=await auth.getUser(u.uid);
  fail(observed.disabled===true&&observed.emailVerified===false&&sha(observed.email)===reserved.v.emailDigest,'Provider reset unavailable');
  await db.runTransaction(async tx=>{
   const x=await target(tx);fail(x.v.state==='revocation-pending'&&x.i.providerSubject===observed.uid,'Revocation unavailable');
   const at=new Date().toISOString();
   tx.set(doc('invitations',input.personId),{inviteId:x.v.inviteId,personId:input.personId,state:'revoked',...scopeOf(x.a),revokedAt:at});
   tx.update(doc('identities',input.personId),{invitationState:'revoked'});
   tx.create(doc('audit',sha(x.v.inviteId+'-revoked')),{actor:t.uid,...scopeOf(x.a),action:'invitation-revoked',entityReference:input.personId,occurredAt:at});
  });
  return result;
 });}
 return {execute,list,detail,myAccess,bootstrapOwner,delegate,delegationState,auditHistory,issueInvitation,redeemInvitation,invitationStatus,revokeInvitation};
}
