// Explicit trusted emulator fixture, not a production grant issuer.
import {createHash,randomUUID} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {openStaffEmulator,assertEmulatorEnvironment,projectId} from './staff-service.mjs';
import {seedCanonicalPilot} from './seed-canonical-pilot.mjs';
import {createCanonicalStaffService,reviewCollections,reviewGrantKey} from './canonical-staff-service.mjs';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
export async function seedInstitutionPilot(env,{password}){
 assertEmulatorEnvironment();
 if(env.auth.app.options.projectId!==projectId||env.db.projectId!==projectId)throw Error('Demo only');
 const email='sample-canonical-owner@example.invalid',{scope,idToken}=await seedCanonicalPilot(env,{email,password}),{auth,db}=env;
 const user=await auth.getUserByEmail(email),ref=(c,id)=>db.collection(c).doc(id),organisationId=randomUUID();
 const result=await db.runTransaction(async tx=>{
  const a=(await tx.get(ref(reviewCollections.grant,reviewGrantKey(user.uid)))).data();
  if(a?.status!=='active'||a.tenantId!==scope.tenantId||a.organisationId!==scope.organisationId)throw Error('Pilot unavailable');
  const marker=ref('reviewInstitutionFixture',a.personId),old=await tx.get(marker);
  if(old.exists){const v=old.data();if(v.tenantId!==a.tenantId||v.staffGrantRevision!==a.revision)throw Error('Existing fixture unavailable');return {organisationId:v.organisationId,actorPersonId:a.personId};}
  const permissions=['institution-onboarding-review','partnership-review'];
  for(const permission of permissions){const g=await tx.get(ref('reviewInstitutionDomainGrants',hash([a.personId,a.tenantId,permission])));if(g.exists)throw Error('Existing grant conflict');}
  tx.create(ref('organisations',organisationId),{organisationId,tenantId:a.tenantId,type:'school',name:'Sample School Campus Review',status:'active'});
  tx.create(ref('reviewInstitutionAdministrationGrants',hash([a.personId,a.tenantId,organisationId])),{kind:'institution-review-pilot',permission:'campus-master-review',status:'active',actorPersonId:a.personId,staffGrantRevision:a.revision,tenantId:a.tenantId,organisationId,revision:1});
  for(const permission of permissions)tx.create(ref('reviewInstitutionDomainGrants',hash([a.personId,a.tenantId,permission])),{kind:'institution-domain-review',permission,status:'active',actorPersonId:a.personId,tenantId:a.tenantId,staffGrantRevision:a.revision,revision:1});
  tx.create(marker,{tenantId:a.tenantId,organisationId,staffGrantRevision:a.revision});
  return {organisationId,actorPersonId:a.personId};
 });
 const svc=createCanonicalStaffService(env);
 const ctx=await svc.institutionWorkspaceContext(idToken,{});
 if(!ctx.campusScopes.some(s=>s.organisationId===result.organisationId&&s.grantRevision===1)||Object.values(ctx.permissions).some(x=>x!==1))throw Error('Fixture grant unavailable; no automatic regrant');
 // Nine fictional labels, not imported Sri Raama legal or campus master identities.
 for(const label of ['Kukatpally','Nizampet','Mehdipatnam','Miyapur AC','Gokul Non AC','Gokul AC','Gokul Semi AC','Miyapur Girls','Gudimalkapur']){
  const h=hash([result.organisationId,label]),requestId=[h.slice(0,8),h.slice(8,12),h.slice(12,16),h.slice(16,20),h.slice(20,32)].join('-');
  await svc.createReviewCampus(idToken,{version:1,requestId,organisationId:result.organisationId,expectedGrantRevision:1,name:'Sample Campus '+label});
 }
 return {...result,idToken};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const env=openStaffEmulator();try{await seedInstitutionPilot(env,{password:process.env.ADMISSIONS_DEMO_PASSWORD});console.log('Fictional institution review fixture seeded.');}finally{await env.close();}
}
