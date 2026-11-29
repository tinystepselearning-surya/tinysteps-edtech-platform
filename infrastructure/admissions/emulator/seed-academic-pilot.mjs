// Explicit trusted emulator fixture; never grant real academic or commercial authority.
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {openStaffEmulator,assertEmulatorEnvironment,projectId} from './staff-service.mjs';
import {seedInstitutionPilot} from './seed-institution-pilot.mjs';
import {createCanonicalStaffService,reviewCollections,reviewGrantKey} from './canonical-staff-service.mjs';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
export async function seedAcademicPilot(env,{password}){
 assertEmulatorEnvironment();
 if(env.auth.app.options.projectId!==projectId||env.db.projectId!==projectId)throw Error('Demo only');
 const fixture=await seedInstitutionPilot(env,{password}),{db,auth}=env;
 const user=await auth.getUserByEmail('sample-canonical-owner@example.invalid');
 const ref=(c,id)=>db.collection(c).doc(id);
 await db.runTransaction(async tx=>{
  const a=(await tx.get(ref(reviewCollections.grant,reviewGrantKey(user.uid)))).data();
  if(a?.status!=='active'||a.personId!==fixture.actorPersonId)throw Error('Pilot unavailable');
  const marker=ref('reviewAcademicFixture',a.personId),old=await tx.get(marker);
  if(old.exists){const m=old.data();if(m.tenantId!==a.tenantId||m.staffGrantRevision!==a.revision||m.schoolId!==fixture.organisationId||m.companyId!==a.organisationId)throw Error('Fixture conflict');return;}
  const entries=[];
  for(const [organisationId,channel] of [[fixture.organisationId,'physical'],[a.organisationId,'online']]){
   for(const [collection,prefix,link] of [['reviewAcademicCatalogueGrants','academic-catalogue',{}],['reviewAcademicPlanningGrants','academic-planning',{catalogueGrantRevision:1}],['reviewCommercialConfigurationGrants','commercial-configuration',{planningGrantRevision:1}]]){
    const permission=prefix+'-'+channel+'-review',r=ref(collection,hash([a.personId,a.tenantId,organisationId,permission]));
    if((await tx.get(r)).exists)throw Error('Existing grant conflict');
    entries.push([r,{kind:prefix+'-review',permission,status:'active',actorPersonId:a.personId,tenantId:a.tenantId,organisationId,staffGrantRevision:a.revision,revision:1,...link}]);
   }
  }
  for(const [r,v] of entries)tx.create(r,v);
  tx.create(marker,{tenantId:a.tenantId,staffGrantRevision:a.revision,schoolId:fixture.organisationId,companyId:a.organisationId});
 });
 const context=await createCanonicalStaffService(env).academicWorkspaceContext(fixture.idToken,{});
 if(context.scopes.length!==2||context.scopes.some(s=>s.catalogueRevision!==1||s.planningRevision!==1||s.commercialRevision!==1))throw Error('Fixture unavailable; no automatic regrant');
 return {...fixture,scopes:context.scopes};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const env=openStaffEmulator();try{await seedAcademicPilot(env,{password:process.env.ADMISSIONS_DEMO_PASSWORD});console.log('Fictional academic and commercial review fixture seeded.');}finally{await env.close();}
}
