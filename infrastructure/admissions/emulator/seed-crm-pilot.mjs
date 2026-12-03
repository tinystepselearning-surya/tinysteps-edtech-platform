// Explicit trusted fictional CRM fixture, emulator only. No real counsellor identities.
import {createHash,randomUUID} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {openStaffEmulator,assertEmulatorEnvironment,projectId} from './staff-service.mjs';
import {seedAcademicPilot} from './seed-academic-pilot.mjs';
import {createCanonicalStaffService,reviewCollections,reviewGrantKey} from './canonical-staff-service.mjs';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
export async function seedCrmPilot(env,{password}){
 assertEmulatorEnvironment();if(env.auth.app.options.projectId!==projectId||env.db.projectId!==projectId)throw Error('Demo only');
 const fixture=await seedAcademicPilot(env,{password}),svc=createCanonicalStaffService(env),{db,auth}=env;
 const user=await auth.getUserByEmail('sample-canonical-owner@example.invalid');
 const campuses=(await svc.institutionOverview(fixture.idToken,{organisationId:fixture.organisationId,limit:10,after:null})).campuses;
 if(campuses.length<2)throw Error('Missing fictional campuses');
 const ref=(c,id)=>db.collection(c).doc(id);
 await db.runTransaction(async tx=>{
  const a=(await tx.get(ref(reviewCollections.grant,reviewGrantKey(user.uid)))).data();
  if(a?.status!=='active'||a.personId!==fixture.actorPersonId)throw Error('Pilot unavailable');
  const marker=ref('reviewCrmFixture',a.personId),old=await tx.get(marker);
  if(old.exists){const m=old.data();if(m.tenantId!==a.tenantId||m.staffGrantRevision!==a.revision||m.schoolId!==fixture.organisationId||m.companyId!==a.organisationId)throw Error('Fixture conflict');return;}
  const entries=[];
  for(const s of fixture.scopes){
   for(const [domain,link] of [['acquisition',{}],['case',{}],['pipeline',{caseGrantRevision:1}],['guidance',{pipelineGrantRevision:1,commercialGrantRevision:1}]]){
    const permission='crm-'+domain+'-'+s.channel+'-review',r=ref('reviewCrmGrants',hash([a.personId,a.tenantId,s.organisationId,permission]));
    if((await tx.get(r)).exists)throw Error('Existing grant conflict');
    entries.push([r,{kind:'crm-'+domain+'-review',permission,status:'active',actorPersonId:a.personId,tenantId:a.tenantId,organisationId:s.organisationId,staffGrantRevision:a.revision,revision:1,...link}]);
   }
   const permission='application-'+s.channel+'-review',application=ref('reviewApplicationGrants',hash([a.personId,a.tenantId,s.organisationId,permission]));
   if((await tx.get(application)).exists)throw Error('Existing application grant conflict');
   entries.push([application,{kind:'application-review',permission,status:'active',actorPersonId:a.personId,tenantId:a.tenantId,organisationId:s.organisationId,staffGrantRevision:a.revision,guidanceGrantRevision:1,revision:1}]);
   const eligibilityPermission='eligibility-'+s.channel+'-review',eligibility=ref('reviewApplicationGrants',hash([a.personId,a.tenantId,s.organisationId,eligibilityPermission]));
   if((await tx.get(eligibility)).exists)throw Error('Existing eligibility grant conflict');
   entries.push([eligibility,{kind:'eligibility-review',permission:eligibilityPermission,status:'active',actorPersonId:a.personId,tenantId:a.tenantId,organisationId:s.organisationId,staffGrantRevision:a.revision,applicationGrantRevision:1,revision:1}]);
   for(const [name,campusId] of s.channel==='physical'?[['Sample Counsellor Alpha',campuses[0].campusId],['Sample Counsellor Beta',campuses[1].campusId]]:[['Sample Counsellor Online',null]]){
    const counsellorId=randomUUID(),r=ref('reviewCrmCounsellorRoster',counsellorId);
    entries.push([r,{counsellorId,name,campusId,tenantId:a.tenantId,organisationId:s.organisationId,channel:s.channel,scopeKey:hash([a.tenantId,s.organisationId,s.channel]),status:'active',syntheticOnly:true,personId:null}]);
   }
  }
  for(const [r,v] of entries)tx.create(r,v);
  tx.create(marker,{tenantId:a.tenantId,staffGrantRevision:a.revision,schoolId:fixture.organisationId,companyId:a.organisationId});
 });
 const context=await svc.crmWorkspaceContext(fixture.idToken,{});
 if(context.scopes.length!==2||context.scopes.some(s=>['acquisitionRevision','caseRevision','pipelineRevision','guidanceRevision','applicationRevision','eligibilityRevision'].some(k=>s[k]!==1)))throw Error('Fixture unavailable; no automatic regrant');
 return {...fixture,scopes:context.scopes};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const env=openStaffEmulator();try{await seedCrmPilot(env,{password:process.env.ADMISSIONS_DEMO_PASSWORD});console.log('Fictional CRM grants and counsellor roster seeded.');}finally{await env.close();}
}
