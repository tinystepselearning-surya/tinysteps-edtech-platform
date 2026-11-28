// W06d.3: actual Firebase SDK, emulator-only. No production route, bootstrap, deployed schema or authority.
import {randomUUID,createHash} from 'node:crypto';
import {initializeApp,deleteApp} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import {getFirestore} from 'firebase-admin/firestore';
import {isBranchRole,validRoleFunnel} from '../../../scripts/admissions-review/staff-role-policy.mjs';

export const projectId='demo-tiny-steps-admissions';
export const collections=Object.freeze({admins:'reviewStaffAdminGrants',people:'reviewStaffPeople',identities:'reviewStaffAuthIdentities',members:'reviewStaffMemberships',assignments:'reviewStaffRoleAssignments',campuses:'reviewStaffCampuses',intents:'reviewStaffProvisioningIntents',receipts:'reviewStaffReceipts',audit:'reviewStaffAudit'});
const fail=(condition,message)=>{if(!condition)throw Error(message);};
const sha=x=>createHash('sha256').update(x).digest('hex');
const ref=(x,k)=>typeof x==='string'&&new RegExp('^'+k+'-[a-z0-9-]{1,80}$').test(x);
const rev=x=>Number.isSafeInteger(x)&&x>=1;
const scopeOf=x=>({tenant:x.tenant,organisation:x.organisation});
const same=(a,b)=>a?.tenant===b?.tenant&&a?.organisation===b?.organisation;
const exact=(x,keys)=>x&&Object.getPrototypeOf(x)===Object.prototype&&Reflect.ownKeys(x).length===keys.length&&keys.every(k=>{const d=Object.getOwnPropertyDescriptor(x,k);return d?.enumerable&&'value'in d;});
const data=s=>s.exists?s.data():null;
const shape={create:['displayName','email'],rename:['personId','expectedRevision','displayName'],map:['personId','expectedRevision','role','funnel','campus'],unmap:['personId','expectedRevision','assignmentId'],suspend:['personId','expectedRevision'],restore:['personId','expectedRevision'],archive:['personId','expectedRevision']};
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
export function createStaffService({auth,db,afterProviderCreated=async()=>{}}){
 assertEmulatorEnvironment();
 fail(auth.app.options.projectId===projectId&&db.projectId===projectId,'Non-demo SDK binding denied');
 const col=k=>db.collection(collections[k]);
 const doc=(k,id)=>col(k).doc(id);
 async function principal(token){
  assertEmulatorEnvironment();
  fail(typeof token==='string'&&token.length>0&&token.length<=8192,'Authentication required');
  const t=await auth.verifyIdToken(token,true);
  fail(t.aud===projectId&&t.email_verified===true&&typeof t.uid==='string','Verified demo login required');
  return t.uid;
 }
 async function grant(tx,uid){
  const a=data(await tx.get(doc('admins',uid)));
  fail(a?.active===true&&rev(a.revision)&&a.permission==='staff-administration'&&ref(a.tenant,'tenant')&&ref(a.organisation,'org'),'Administration unavailable');
  return a;
 }
 const safeReceipt=r=>({personId:r.personId,revision:r.revision,provisioning:r.provisioning,productionAuthorized:false});
 async function provision(uid,receiptId,fingerprint){
  // Read trusted intent under current admin grant. No Auth operation in a Firestore transaction.
  const item=await db.runTransaction(async tx=>{
   const a=await grant(tx,uid),r=data(await tx.get(doc('receipts',receiptId)));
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
   const a=await grant(tx,uid);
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
 async function execute(token,input){
  const uid=await principal(token),c=command(input),fingerprint=sha(JSON.stringify(c)),receiptId=sha(uid+'\0'+c.key);
  const newId='person-'+randomUUID(),providerUid='staff-'+randomUUID(),assignmentId='assignment-'+randomUUID();
  const r=await db.runTransaction(async tx=>{
   const a=await grant(tx,uid),previous=data(await tx.get(doc('receipts',receiptId)));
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
    fail(person&&same(person,a)&&membership&&same(membership,a)&&membership.status==='active'&&person.revision===c.expectedRevision&&person.status!=='archived','Target unavailable or stale');
    fail(identity&&same(identity,a)&&identity.status==='disabled'&&intent?.state==='completed','Disabled provider account must be confirmed first');
    const mappings=(await tx.get(col('assignments').where('personId','==',personId).limit(51))).docs;
    fail(mappings.length<=50&&mappings.every(d=>same(d.data(),a)),'Mapping capacity or scope conflict');
    const active=mappings.filter(d=>d.data().effectiveEndAt===null);
    if(c.action==='map'&&isBranchRole(c.role)){
     const campus=data(await tx.get(doc('campuses',c.campus)));
     fail(campus&&same(campus,a)&&campus.active===true,'Campus unavailable');
    }
    revision=person.revision+1;
    const patch={revision,updatedAt:at};
    if(c.action==='rename')patch.displayName=c.displayName;
    if(c.action==='map'){
     fail(person.status==='active'&&mappings.length<50&&!active.some(d=>{const m=d.data();return m.role===c.role&&m.campus===c.campus&&m.funnel===c.funnel;}),'Mapping unavailable or duplicate');
     tx.create(doc('assignments',assignmentId),{assignmentId,personId,...s,role:c.role,funnel:c.funnel,campus:c.campus,effectiveStartAt:at,effectiveEndAt:null});
    }
    if(c.action==='unmap'){const m=active.find(d=>d.id===c.assignmentId);fail(m,'Mapping unavailable');tx.update(m.ref,{effectiveEndAt:at});}
    if(c.action==='suspend'){fail(person.status==='active','Staff not active');patch.status='suspended';}
    if(c.action==='restore'){fail(person.status==='suspended','Staff not suspended');patch.status='active';}
    if(c.action==='archive'){
     patch.status='archived';tx.update(doc('members',personId),{status:'inactive',effectiveEndAt:at});tx.update(doc('identities',personId),{status:'archived'});for(const m of active)tx.update(m.ref,{effectiveEndAt:at});
    }
    tx.update(doc('people',personId),patch);
   }
   const receipt={personId,revision,provisioning,fingerprint,actor:uid,...s,action:c.action,occurredAt:at};
   tx.create(doc('receipts',receiptId),receipt);
   tx.create(doc('audit',receiptId),{actor:uid,...s,action:c.action,entityReference:personId,revision,occurredAt:at});
   return receipt;
  });
  return c.action==='create'?provision(uid,receiptId,fingerprint):safeReceipt(r);
 }
 async function list(token){
  const uid=await principal(token);
  return db.runTransaction(async tx=>{
   const a=await grant(tx,uid);
   // Org query is bounded and every row independently tenant-checked; no raw fallback.
   const rows=(await tx.get(col('people').where('organisation','==',a.organisation).limit(26))).docs;
   fail(rows.length<=25&&rows.every(r=>same(r.data(),a)),'Directory capacity or scope conflict');
   return {people:rows.map(r=>{const p=r.data();return {personId:p.personId,displayName:p.displayName,status:p.status,revision:p.revision};}),productionAuthorized:false};
  });
 }
 async function detail(token,personId){
  const uid=await principal(token);fail(ref(personId,'person'),'Invalid target');
  return db.runTransaction(async tx=>{
   const a=await grant(tx,uid),p=data(await tx.get(doc('people',personId)));
   fail(p&&same(p,a),'Target unavailable');
   const i=data(await tx.get(doc('identities',personId))),m=data(await tx.get(doc('members',personId)));
   const rows=(await tx.get(col('assignments').where('personId','==',personId).limit(51))).docs;
   fail(m&&same(m,a)&&(!i||same(i,a))&&rows.length<=50&&rows.every(r=>same(r.data(),a)),'Detail scope or capacity conflict');
   return {personId,displayName:p.displayName,status:p.status,revision:p.revision,loginStatus:i?.status??'pending',membershipStatus:m.status,mappings:rows.map(r=>{const x=r.data();return {assignmentId:r.id,role:x.role,campus:x.campus,funnel:x.funnel,effectiveStartAt:x.effectiveStartAt,effectiveEndAt:x.effectiveEndAt};}),productionAuthorized:false};
  });
 }
 return {execute,list,detail};
}
