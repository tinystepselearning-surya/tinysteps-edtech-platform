// Trusted demo-only seed. No production credentials or owner bootstrap reuse.
import {randomUUID} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {openStaffEmulator,assertEmulatorEnvironment,projectId} from './staff-service.mjs';
import {reviewCollections,reviewGrantKey} from './canonical-staff-service.mjs';
export async function seedCanonicalPilot(env,{email,password}){
 assertEmulatorEnvironment();
 if(env.auth.app.options.projectId!==projectId||env.db.projectId!==projectId||email!=='sample-canonical-owner@example.invalid'||typeof password!=='string'||password.length<12||password.length>128)throw Error('Fictional pilot only');
 const {auth,db}=env;
 let u;
 try{u=await auth.getUserByEmail(email);}catch(e){if(e.code!=='auth/user-not-found')throw e;u=await auth.createUser({email,password,emailVerified:true});}
 if(u.disabled||!u.emailVerified)throw Error('Pilot fixture conflict');
 const r=await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password,returnSecureToken:true})});
 if(!r.ok)throw Error('Pilot fixture sign-in failed');
 const {idToken}=await r.json();
 const ids=Object.fromEntries(['tenantId','organisationId','personId','authIdentityId','organisationMembershipId','tenantMembershipId'].map(k=>[k,randomUUID()]));
 const ref=(c,id)=>db.collection(c).doc(id);
 const at=new Date(),meta={schemaVersion:1,createdAt:at,updatedAt:at,createdBy:ids.personId,updatedBy:ids.personId};
 const grant=ref(reviewCollections.grant,reviewGrantKey(u.uid));
 const scope=await db.runTransaction(async tx=>{
  const old=await tx.get(grant);
  if(old.exists){const g=old.data();if(g.kind!=='review-pilot'||g.permission!=='canonical-staff-review'||g.providerSubject!==u.uid||g.status!=='active')throw Error('Pilot fixture conflict');return {tenantId:g.tenantId,organisationId:g.organisationId};}
  tx.create(ref('tenants',ids.tenantId),{tenantId:ids.tenantId,name:'Sample Admissions Tenant',status:'active'});
  tx.create(ref('organisations',ids.organisationId),{organisationId:ids.organisationId,tenantId:ids.tenantId,type:'company',name:'Sample Admissions Organisation',status:'active',...meta});
  tx.create(ref('people',ids.personId),{personId:ids.personId,kind:'adult',status:'active',displayName:'Sample Staff Owner',...meta});
  tx.create(ref('authIdentities',ids.authIdentityId),{authIdentityId:ids.authIdentityId,personId:ids.personId,provider:'firebase',providerSubject:u.uid,status:'active',...meta});
  tx.create(ref('organisationMemberships',ids.organisationMembershipId),{organisationMembershipId:ids.organisationMembershipId,organisationId:ids.organisationId,personId:ids.personId,role:'member',status:'active',isPrimary:true,effectiveStartAt:at,effectiveEndAt:null,...meta});
  tx.create(ref('tenantMemberships',ids.tenantMembershipId),{tenantMembershipId:ids.tenantMembershipId,tenantId:ids.tenantId,personId:ids.personId,status:'active',effectiveStartAt:at,effectiveEndAt:null});
  tx.create(grant,{...ids,kind:'review-pilot',permission:'canonical-staff-review',status:'active',providerSubject:u.uid,revision:1});
  return {tenantId:ids.tenantId,organisationId:ids.organisationId};
 });
 return {scope,idToken};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const env=openStaffEmulator();
 try{await seedCanonicalPilot(env,{email:'sample-canonical-owner@example.invalid',password:process.env.ADMISSIONS_DEMO_PASSWORD});console.log('Fictional canonical pilot seeded.');}finally{await env.close();}
}
