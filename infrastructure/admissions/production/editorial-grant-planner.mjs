// Held, read-only provisioning planner. No user creation, password handling, grants applied or CLI writes.
import {productionEditorialCollections as C,proposedScopePath} from './editorial-production-contract.mjs';
import {founderGrantKey} from '../emulator/editorial-founder-service.mjs';
const need=ok=>{if(!ok)throw Error('Editorial grant preparation unavailable');};
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const uuid=x=>typeof x==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(x);
const instant=x=>typeof x==='string'&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x;
const live=(x,now)=>x?.status==='active'&&instant(x.effectiveStartAt)&&x.effectiveStartAt<=now&&x.effectiveEndAt===null;
const liveScope=(x,now)=>x?.status==='active'&&instant(x.effectiveStartAt)&&x.effectiveStartAt<=now&&(x.effectiveEndAt===null||(instant(x.effectiveEndAt)&&now<x.effectiveEndAt));
const str=(x,n)=>typeof x==='string'&&x.trim().length>0&&x.length<=n;
export async function planEditorialGrant({input,account,read,now}){
 need(exact(input,['uid','role','personId','authIdentityId','organisationMembershipId','tenantMembershipId','author','confirmExplicitGrant'])&&input.confirmExplicitGrant===true&&['platform-admin','founder'].includes(input.role)&&str(input.uid,128)&&[input.personId,input.authIdentityId,input.organisationMembershipId,input.tenantMembershipId].every(uuid)&&instant(now)&&typeof read==='function');
 need(account?.uid===input.uid&&account.disabled===false&&account.emailVerified===true&&Array.isArray(account.providerData)&&account.providerData.some(p=>p.providerId==='password'));
 const scope=await read(proposedScopePath);
 need(scope?.schemaVersion===1&&scope.permission==='academic-editorial'&&liveScope(scope,now)&&[scope.tenantId,scope.institutionOrganisationId,scope.platformOrganisationId,scope.partnershipId].every(uuid)&&scope.platformOrganisationId!==scope.institutionOrganisationId&&Number.isSafeInteger(scope.revision)&&scope.revision>=1);
 const tenantId=scope.tenantId,organisationId=scope.institutionOrganisationId,{uid,role,personId,authIdentityId,organisationMembershipId,tenantMembershipId,author}=input;
 const grantPath=C.grants+'/'+founderGrantKey(uid),profilePath=C.profiles+'/'+personId;
 const [tenant,org,platform,partner,p,i,m,tm,existing,profile]=await Promise.all([read('tenants/'+tenantId),read('organisations/'+organisationId),read('organisations/'+scope.platformOrganisationId),read('schoolPartnerships/'+scope.partnershipId),read('people/'+personId),read('authIdentities/'+authIdentityId),read('organisationMemberships/'+organisationMembershipId),read('tenantMemberships/'+tenantMembershipId),read(grantPath),read(profilePath)]);
 need(tenant?.tenantId===tenantId&&tenant.status==='active'&&org?.organisationId===organisationId&&org.tenantId===tenantId&&org.status==='active'&&platform?.organisationId===scope.platformOrganisationId&&platform.tenantId===tenantId&&platform.type==='company'&&platform.status==='active');
 need(partner?.schoolPartnershipId===scope.partnershipId&&partner.tenantId===tenantId&&partner.providerOrganisationId===scope.platformOrganisationId&&partner.customerOrganisationId===organisationId&&liveScope(partner,now));
 need(p?.personId===personId&&p.kind==='adult'&&p.status==='active'&&i?.authIdentityId===authIdentityId&&i.personId===personId&&i.provider==='firebase'&&i.providerSubject===uid&&i.status==='active');
 need(m?.organisationMembershipId===organisationMembershipId&&m.personId===personId&&m.organisationId===organisationId&&m.role==='member'&&live(m,now)&&tm?.tenantMembershipId===tenantMembershipId&&tm.personId===personId&&tm.tenantId===tenantId&&live(tm,now));
 // Never overwrite, reactivate, change role, or reuse a prior founder profile automatically.
 need(!existing&&!profile);
 const grant={tenantId,organisationId,role,personId,authIdentityId,organisationMembershipId,tenantMembershipId,status:'active',revision:1,effectiveStartAt:now,effectiveEndAt:null};
 const creates=[{path:grantPath,value:grant}];
 if(role==='founder'){
  need(exact(author,['id','name','designation','bio','slug','approved','approvedAt'])&&author.id===personId&&str(author.name,180)&&str(author.designation,180)&&str(author.bio,8000)&&typeof author.slug==='string'&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(author.slug)&&author.slug.length<=100&&author.approved===true&&/^\d{4}-\d{2}-\d{2}$/.test(author.approvedAt)&&instant(author.approvedAt+'T00:00:00.000Z')&&author.approvedAt<=now.slice(0,10));
  creates.push({path:profilePath,value:{tenantId,organisationId,personId,status:'active',organisationMembershipId,tenantMembershipId,author:structuredClone(author)}});
 }else need(author===null);
 return {mode:'HELD_GRANT_PLAN_ONLY',scopeRevision:scope.revision,creates,productionAuthorized:false,applyAuthorized:false};
}
