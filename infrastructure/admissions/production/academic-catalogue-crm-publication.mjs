// Enquiry-only publication. Catalogue bootstrap and CRM binding approval are separate.
 // No deployment or public route. This candidate is intentionally release-held.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {withVerifiedOwnerRead,project} from '../owner-portal/functions/owner-session.mjs';
import {catalogueDraftCandidate} from './academic-catalogue-initial-rehearsal.mjs';
const spec=JSON.parse(readFileSync(new URL('./academic-catalogue-foundation-v1.proposed.json',import.meta.url),'utf8'));
const release=JSON.parse(readFileSync(new URL('./academic-catalogue-provisioning-release.json',import.meta.url),'utf8'));
const companyId=spec.identity.academyOrganisationCandidate,partnerId=spec.identity.partner.candidateId;
const initialAuditId='6c340ca7-475e-4b52-bff8-39fd080076c8';
const publicationAuditId='d77d3cbc-dc9a-4d4f-a688-1d989f088abf';
const initialAuditPath='auditLogs/'+initialAuditId,publicationAuditPath='auditLogs/'+publicationAuditId;
const families=['programmes','courses','programmeCourseLinks','deliveryOfferings'];
const need=(ok,code)=>{if(!ok)throw Error('CATALOGUE_PUBLICATION_'+code);};
const plain=x=>x!==null&&typeof x==='object'&&Object.getPrototypeOf(x)===Object.prototype;
const uuid=x=>typeof x==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(x);
const canon=x=>Array.isArray(x)?x.map(canon):plain(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canon(x[k])])):x;
const eq=(a,b)=>JSON.stringify(canon(a))===JSON.stringify(canon(b));
const hash=x=>createHash('sha256').update(JSON.stringify(canon(x))).digest('hex');
const ms=x=>x instanceof Date?x.getTime():typeof x?.toMillis==='function'?x.toMillis():NaN;
const principalFields=['personId','authIdentityId','tenantId','organisationId','grantId','grantRevision'];
// A caller cannot supply approval claims to apply. This pure builder only produces
// proposed bindings, with status review and no approved flags unless the committed
// release manifest is adopted in a separately reviewed change.
export function buildCrmPublicationCandidate(principal,{registryCommit=null,approved=false}={}){
 need(principalFields.every(k=>k==='grantRevision'?Number.isSafeInteger(principal[k])&&principal[k]>0:uuid(principal[k]))&&principal.organisationId===companyId,'PRINCIPAL');
 need(registryCommit===null||/^[a-f0-9]{40}$/.test(registryCommit),'REGISTRY');
 need(!approved||registryCommit!==null,'REGISTRY');
 const candidate=catalogueDraftCandidate(principal.tenantId);
 const identity=Object.fromEntries(principalFields.map(k=>[k,principal[k]]));
 const bindings=['online','physical'].map(channel=>{
  const id='admissions-crm-'+channel+'-acquisition-v1';
  const value={status:approved?'approved':'review',registryCommit,storageApproved:approved,privacyApproved:approved,retentionVerified:approved,principal:identity,scope:{tenantId:principal.tenantId,organisationId:channel==='online'?companyId:partnerId,channel,campusId:null},programmeBindings:candidate.acquisition[channel].direct,contactAccessApproved:approved,qualificationApproved:false};
  if(channel==='physical'){value.preferenceBindings=spec.acquisition.physical.preferences;value.campusWebApproved=approved;}
  return {path:'config/'+id,data:{configurationEntryId:id,configurationKey:id,scopeType:'platform',tenantId:null,revision:1,value}};
 });
 const programmes=candidate.records.filter(x=>x.path.startsWith('programmes/')).map(x=>({path:x.path,before:x.record,after:{...x.record,status:'active'}}));
 need(programmes.length===11&&Object.keys(bindings[0].data.value.programmeBindings).length===6&&Object.keys(bindings[1].data.value.programmeBindings).length===8,'COUNTS');
 return {candidate,bindings,programmes,sha256:hash({version:1,target:spec.target,academicSha256:candidate.sha256,bindings,programmes,publicationAuditId})};
}
function validateInitialIdentity(principal,company,partner,initialAudit){
 need(company?.organisationId===companyId&&company.tenantId===principal.tenantId&&company.status==='active'&&company.type==='company','COMPANY');
 need(partner?.organisationId===partnerId&&partner.tenantId===principal.tenantId&&partner.type==='partner'&&partner.name==='Sri Raama'&&partner.status==='active'&&partner.schemaVersion===1&&uuid(partner.createdBy)&&partner.updatedBy===partner.createdBy&&Number.isFinite(ms(partner.createdAt))&&ms(partner.createdAt)===ms(partner.updatedAt),'PARTNER');
 need(initialAudit?.auditEventId===initialAuditId&&initialAudit.scopeType==='tenant'&&initialAudit.tenantId===principal.tenantId&&initialAudit.actorPersonId===partner.createdBy&&initialAudit.action==='admissions-academic-catalogue-initial-create'&&initialAudit.entityReference===partnerId&&ms(initialAudit.occurredAt)===ms(partner.createdAt),'INITIAL_AUDIT');
}
export function reviewCrmPublication({principal,records,alternativePoints,company,partner,initialAudit,bindingPoints,publicationAudit,at,registryCommit=null,approved=false}){
 const plan=buildCrmPublicationCandidate(principal,{registryCommit,approved});
 validateInitialIdentity(principal,company,partner,initialAudit);
 need(plain(records)&&families.every(f=>Array.isArray(records[f]))&&plain(alternativePoints)&&plan.candidate.alternativePaths.every(p=>Object.hasOwn(alternativePoints,p)&&alternativePoints[p]===null),'INVENTORY');
 const observed=new Map();
 for(const family of families)for(const row of records[family]){
  need(uuid(row.documentId)&&plain(row.record),'RECORD');
  const path=family+'/'+row.documentId;need(!observed.has(path),'DUPLICATE');observed.set(path,row.record);
 }
 need(observed.size===41,'EXACT_CATALOGUE_REQUIRED');
 const active=new Map(plan.programmes.map(p=>[p.path,p.after]));
 const isDraft=plan.candidate.records.every(r=>eq(observed.get(r.path),r.record));
 const isPublished=plan.candidate.records.every(r=>eq(observed.get(r.path),active.get(r.path)??r.record));
 need(isDraft||isPublished,'CATALOGUE_CHANGED');
 need(plain(bindingPoints)&&plan.bindings.every(b=>Object.hasOwn(bindingPoints,b.path)),'BINDING_EVIDENCE');
 need(at instanceof Date&&Number.isFinite(at.getTime()),'TIME');
 const audit={auditEventId:publicationAuditId,scopeType:'tenant',tenantId:principal.tenantId,actorPersonId:principal.personId,action:'admissions-crm-catalogue-published',entityReference:partnerId,occurredAt:at};
 if(isDraft){
  need(plan.bindings.every(b=>bindingPoints[b.path]===null)&&publicationAudit===null,'BINDING_OR_AUDIT_EXISTS');
  return {state:'PUBLICATION_CANDIDATE',sha256:plan.sha256,programmeUpdates:plan.programmes,bindingCreates:plan.bindings,auditCreate:{path:publicationAuditPath,data:audit}};
 }
 need(approved&&plan.bindings.every(b=>eq(bindingPoints[b.path],b.data))&&publicationAudit?.auditEventId===audit.auditEventId&&publicationAudit.scopeType===audit.scopeType&&publicationAudit.tenantId===audit.tenantId&&publicationAudit.actorPersonId===audit.actorPersonId&&publicationAudit.action===audit.action&&publicationAudit.entityReference===audit.entityReference&&Number.isFinite(ms(publicationAudit.occurredAt))&&ms(publicationAudit.occurredAt)>=ms(initialAudit.occurredAt),'PUBLISHED_REPLAY_CONFLICT');
 return {state:'EXACT_REPLAY',sha256:plan.sha256,programmeUpdates:[],bindingCreates:[],auditCreate:null};
}
async function inspectWithin({db,auth,token,tx,approved,registryCommit},use){
 need(db?.projectId===project&&db?.databaseId==='(default)'&&auth?.app?.options?.projectId===project,'TARGET');
 const read=async path=>(await tx.get(db.doc(path))).data()??null;
 return withVerifiedOwnerRead({token,verify:t=>auth.verifyIdToken(t,true),readTransaction:fn=>fn(read)},async principal=>{
  const candidate=buildCrmPublicationCandidate(principal,{registryCommit,approved});
  const records=Object.fromEntries(await Promise.all(families.map(async f=>{
   const page=await tx.get(db.collection(f).limit(501));need(Array.isArray(page.docs)&&page.docs.length<501,'INVENTORY_BOUND');
   return [f,page.docs.map(d=>({documentId:d.id,record:d.data()}))];
  })));
  const alternativePoints=Object.fromEntries(await Promise.all(candidate.candidate.alternativePaths.map(async path=>[path,await read(path)])));
  const bindingPoints=Object.fromEntries(await Promise.all(candidate.bindings.map(async b=>[b.path,await read(b.path)])));
  const [company,partner,initialAudit,publicationAudit]=await Promise.all(['organisations/'+companyId,'organisations/'+partnerId,initialAuditPath,publicationAuditPath].map(read));
  const plan=reviewCrmPublication({principal,records,alternativePoints,company,partner,initialAudit,bindingPoints,publicationAudit,at:new Date(),registryCommit,approved});
  return use(plan,principal);
 });
}
function publicationReleaseApproved(){
 const a=release.crmPublicationApproval;
 return spec.registryAdopted===true&&spec.productionAuthorized===true&&release.registryAdopted===true&&release.status==='APPROVED_INITIAL_CATALOGUE_ONLY'&&release.productionAuthorized===true&&/^[a-f0-9]{40}$/.test(release.approvedRegistryCommit??'')&&a?.productionWrite===true&&a.privacyApproved===true&&a.retentionVerified===true&&a.storageApproved===true&&a.contactAccessApproved===true&&a.campusWebApproved===true&&a.runtimeIamVerified===true&&a.exactHeadAccepted===true&&a.exclusiveWriter===true&&/^[a-f0-9]{64}$/.test(a.approvedPlanSha256??'')&&Number.isSafeInteger(a.ownerGrantRevision);
}
export async function previewCrmPublication({db,auth,token}){
 return db.runTransaction(tx=>inspectWithin({db,auth,token,tx,registryCommit:release.approvedRegistryCommit,approved:publicationReleaseApproved()},(plan,principal)=>({state:plan.state,sha256:plan.sha256,approvalCandidateSha256:release.approvedRegistryCommit?buildCrmPublicationCandidate(principal,{registryCommit:release.approvedRegistryCommit,approved:true}).sha256:null,programmesToActivate:plan.programmeUpdates.length,bindingsToCreate:plan.bindingCreates.length,auditEventsToCreate:plan.auditCreate?1:0,mappings:plan.bindingCreates.map(b=>({channel:b.data.value.scope.channel,organisationId:b.data.value.scope.organisationId,programmeBindings:b.data.value.programmeBindings,preferenceBindings:b.data.value.preferenceBindings??{}})),productionAuthorized:false,publicIntakeActivated:false})),{readOnly:true});
}
export async function applyCrmPublication({db,auth,token,confirmation}){
 // Separate approval; the initial 43-record create authorization cannot approve this.
 const a=release.crmPublicationApproval;
 need(publicationReleaseApproved(),'RELEASE_HOLD');
 need(confirmation==='PUBLISH CRM PROGRAMME MAPPINGS ONLY IN tiny-steps-admissions','CONFIRMATION');
 return db.runTransaction(tx=>inspectWithin({db,auth,token,tx,registryCommit:release.approvedRegistryCommit,approved:true},(plan,principal)=>{
  need(plan.sha256===a.approvedPlanSha256&&principal.grantRevision===a.ownerGrantRevision,'APPROVED_PLAN_CHANGED');
  for(const row of plan.programmeUpdates)tx.update(db.doc(row.path),{status:'active'});
  for(const row of plan.bindingCreates)tx.create(db.doc(row.path),row.data);
  if(plan.auditCreate)tx.create(db.doc(plan.auditCreate.path),plan.auditCreate.data);
  return {state:plan.state,writeCount:plan.programmeUpdates.length+plan.bindingCreates.length+(plan.auditCreate?1:0),publicIntakeActivated:false};
 }));
}
