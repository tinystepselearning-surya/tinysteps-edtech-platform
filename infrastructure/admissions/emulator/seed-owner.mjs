// Trusted operator CLI only. Never deploy. Password supplied via local environment; no log.
import {openStaffEmulator,createStaffService,projectId,collections} from './staff-service.mjs';
const email='sample-owner-portal@example.invalid',password=process.env.ADMISSIONS_DEMO_PASSWORD;
if(typeof password!=='string'||password.length<12||password.length>128)throw Error('Set ADMISSIONS_DEMO_PASSWORD to a fictional local password of 12–128 characters');
const env=openStaffEmulator(),{auth,db}=env,scope={tenant:'tenant-portal',organisation:'org-portal'};
try{
 let user;
 try{user=await auth.getUserByEmail(email);}catch(e){if(e.code!=='auth/user-not-found')throw e;user=await auth.createUser({email,password,emailVerified:true});}
 const response=await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password,returnSecureToken:true})});
 if(!response.ok)throw Error('Demo owner sign-in failed');
 const {idToken}=await response.json();
 await createStaffService({...env,bootstrapPolicy:{uid:user.uid,...scope}}).bootstrapOwner(idToken);
 for(const c of ['kukatpally','nizampet','mehdipatnam','miyapur-ac','gokul-non-ac','gokul-ac','gokul-semi-ac','miyapur-girls','gudimalkapur']){
  const ref=db.collection(collections.campuses).doc('campus-'+c);
  await db.runTransaction(async tx=>{const row=await tx.get(ref);if(row.exists){const x=row.data();if(x.tenant!==scope.tenant||x.organisation!==scope.organisation||x.active!==true)throw Error('Campus fixture conflict');}else tx.create(ref,{...scope,active:true});});
 }
 console.log('Local demo owner established: '+email+' ('+projectId+')');
}finally{await env.close();}
