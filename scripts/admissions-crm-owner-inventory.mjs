// Owner-local, read-only production inventory. No customer reads, secrets, IAM
// mutations, document writes, activation, index creation, TTL changes or deployment.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {programmes as onlineProgrammes} from '../infrastructure/admissions/public-enquiry/functions/contract.mjs';
import {physicalProgrammes} from '../infrastructure/admissions/public-enquiry/functions/crm-physical-source.mjs';
import {programmeChoices as publicPhysicalProgrammes} from '../infrastructure/admissions/public-enquiry/functions/physical-public-source.mjs';
export const project='tiny-steps-admissions',region='asia-south1',database='(default)';
export const runtimeIdentity='admissions-crm@'+project+'.iam.gserviceaccount.com';
const markerId='admissions-owner-bootstrap-v1',bindingId='admissions-crm-online-acquisition-v1';
const secret='ADMISSIONS_PUBLIC_ENQUIRY_RATE_SECRET';
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v);
const base='projects/'+project+'/databases/'+database;
const json=p=>JSON.parse(readFileSync(p,'utf8'));
const roleMember='serviceAccount:'+runtimeIdentity;
export function indexStatus(spec,rows){
 const desired=spec.fields,implicit={fieldPath:'__name__',order:desired.at(-1).order};
 const match=rows.filter(r=>r.name?.startsWith(base+'/collectionGroups/'+spec.collectionGroup+'/indexes/')&&r.queryScope===spec.queryScope&&JSON.stringify(r.fields?.map(({fieldPath,order,arrayConfig})=>({fieldPath,...(order?{order}:{arrayConfig})})))===JSON.stringify([...desired,implicit]));
 return match.some(r=>r.state==='READY')?'READY':match.length?'NOT_READY':'NOT_FOUND';
}
export function ttlStatus(spec,rows){
 const key=base+'/collectionGroups/'+spec.collectionGroup+'/fields/'+spec.field;
 const matches=rows.filter(r=>r.name===key);
 return matches.length===1&&matches[0].ttlConfig?.state==='ACTIVE'&&(!matches[0].ttlConfig.expirationOffset||matches[0].ttlConfig.expirationOffset==='0s')?'ACTIVE':matches.length?'NOT_ACTIVE':'NOT_FOUND';
}
export function roleSummary(policy){
 const bindings=(policy?.bindings??[]).filter(b=>b.members?.includes(roleMember));
 return {unconditionalRoles:[...new Set(bindings.filter(b=>!b.condition).map(b=>b.role))].sort(),conditionalRoles:[...new Set(bindings.filter(b=>b.condition).map(b=>b.role))].sort(),effectivePermissionsVerified:false};
}
function unpack(v){
 if(!v)return undefined;
 if(Object.hasOwn(v,'stringValue'))return v.stringValue;
 if(Object.hasOwn(v,'booleanValue'))return v.booleanValue;
 if(Object.hasOwn(v,'integerValue'))return Number(v.integerValue);
 if(Object.hasOwn(v,'nullValue'))return null;
 if(v.mapValue)return Object.fromEntries(Object.entries(v.mapValue.fields??{}).map(([k,x])=>[k,unpack(x)]));
 return undefined;
}
const fields=d=>Object.fromEntries(Object.entries(d?.fields??{}).map(([k,v])=>[k,unpack(v)]));
export function bindingStatus({marker,grant,binding,organisations,programmes,channel='online'}){
 const expectedBindingId='admissions-crm-'+channel+'-acquisition-v1';
 const v=marker?.value,g=grant,b=binding?.value;
 const ownerLinked=marker?.configurationEntryId===markerId&&marker.configurationKey===markerId&&marker.scopeType==='platform'&&marker.tenantId===null&&marker.revision===1&&v&&['tenantId','organisationId','personId','authIdentityId','grantId'].every(k=>uuid(v[k]))&&g?.grantId===v.grantId&&g.kind==='owner'&&g.permission==='staff-administration'&&g.status==='active'&&['tenantId','organisationId','personId','authIdentityId'].every(k=>g[k]===v[k])&&Number.isSafeInteger(g.revision)&&g.revision>=1;
 const exactPrincipal=ownerLinked&&b?.principal&&['tenantId','organisationId','personId','authIdentityId','grantId'].every(k=>b.principal[k]===v[k])&&b.principal.grantRevision===g.revision;
 const scope=b?.scope,org=organisations.find(x=>x.organisationId===scope?.organisationId);
 const scopeCurrent=!!(exactPrincipal&&scope?.tenantId===v.tenantId&&scope.channel===channel&&scope.campusId===null&&org?.tenantId===v.tenantId&&org.status==='active');
 const mappings=Object.entries(b?.programmeBindings??{}).map(([key,id])=>({key,programmeId:id,current:uuid(id)&&programmes.some(p=>p.programmeId===id&&p.ownerTenantId===v?.tenantId&&p.status==='active')}));
 return {ownerGrantLinked:!!ownerLinked,ownerAuthenticationVerified:false,bindingPresent:!!binding,scopeCurrent,mappings,allMappingsCurrent:!!(scopeCurrent&&mappings.length&&mappings.every(x=>x.current)),bindingClaimsApproved:!!(binding?.configurationEntryId===expectedBindingId&&binding.configurationKey===expectedBindingId&&binding.scopeType==='platform'&&binding.tenantId===null&&Number.isSafeInteger(binding.revision)&&binding.revision>=1&&b?.status==='approved'&&b.storageApproved===true&&b.privacyApproved===true&&b.retentionVerified===true&&/^[a-f0-9]{40}$/.test(b.registryCommit??'')),registryCommit:b?.registryCommit??null,contactAccessClaimedApproved:b?.contactAccessApproved===true,independentApprovalVerified:false};
}
// Bounded aggregate-only observations. No document contents or identifiers are returned.
export const countLimit=1001;
export function countQuery(collectionGroup){
 if(!['publicEnquiries','leads','inquiries','admissionCases','auditLogs'].includes(collectionGroup))throw Error('Unsupported collection');
 return {structuredAggregationQuery:{structuredQuery:{from:[{collectionId:collectionGroup,allDescendants:true}],limit:countLimit},aggregations:[{alias:'n',count:{}}]}};
}
export function parseCount(rows){
 const results=Array.isArray(rows)?rows.filter(r=>r.result):[];
 const value=results[0]?.result?.aggregateFields?.n?.integerValue;
 if(results.length!==1||typeof value!=='string'||!/^\d+$/.test(value)||!Number.isSafeInteger(Number(value))||Number(value)>countLimit)throw Error('Invalid aggregate result');
 const n=Number(value);
 return {count:n===countLimit?null:n,lowerBound:n,atLeast:n===countLimit};
}
// Candidate suggestions are deliberately not bindings. No generated or assumed IDs.
const displayNames={
 'jee-main':'JEE Main','jee-advanced':'JEE Advanced','neet-ug':'NEET UG','tg-eapcet':'TG EAPCET','ap-eapcet':'AP EAPCET','school-stem':'School STEM',
 mpc:'MPC',bipc:'BiPC',jee:'IIT-JEE',neet:'NEET UG',eapcet:'EAPCET',mec:'MEC',cec:'CEC',undecided:'Undecided'
};
const normal=s=>typeof s==='string'?s.normalize('NFC').trim().toLowerCase().replace(/[\s\-]+/g,' '):'';
export function mappingWorklist({catalogue,online,physical}){
 const complete=!!(catalogue?.bounded===true&&catalogue.truncated===false&&catalogue.organisationsVerified===true&&catalogue.programmesVerified===true);
 const orgs=(catalogue?.organisations??[]).filter(x=>uuid(x.organisationId)&&x.status==='active');
 const programmes=(catalogue?.programmes??[]).filter(x=>uuid(x.programmeId)&&x.status==='active');
 const scope=(channel,keys,binding)=>{
  const rows=keys.map(key=>{
   const current=binding?.mappings?.find(x=>x.key===key&&x.current===true&&programmes.some(p=>p.programmeId===x.programmeId));
   const candidates=programmes.filter(p=>normal(p.name)===normal(displayNames[key])).map(p=>({programmeId:p.programmeId,name:p.name}));
   return {key,label:displayNames[key],currentProgrammeId:complete&&binding?.scopeCurrent===true?current?.programmeId??null:null,exactNameCandidates:complete?candidates:[],state:!complete?'INVENTORY_UNVERIFIED':current&&binding?.scopeCurrent===true?'CURRENT_MAPPING':candidates.length===1?'REVIEW_EXACT_NAME_CANDIDATE':candidates.length>1?'AMBIGUOUS_CANDIDATES':'CATALOGUE_OR_MAPPING_REQUIRED'};
  });
  return {channel,organisationCandidates:complete?orgs.map(({organisationId,name,type})=>({organisationId,name,type})):[],scopeCurrent:binding?.scopeCurrent===true,rows,completeCoverage:complete&&rows.every(x=>x.state==='CURRENT_MAPPING'),bindingClaimsApproved:binding?.bindingClaimsApproved===true,requiresExplicitScopeSelection:true};
 };
 const onlineScope=scope('online',onlineProgrammes.filter(k=>k!=='bitsat-preparation'),online);
 const physicalScope=scope('physical',physicalProgrammes,physical);
 // Public forms use a strict subset of the administrator-recorded physical contract.
 // Report the two sets separately; an omitted public key must never appear ready.
 const publicRows=publicPhysicalProgrammes.map(key=>{
  const row=physicalScope.rows.find(x=>x.key===key);
  assert.ok(row,'Public physical programme missing from CRM contract: '+key);
  return {key,state:row.state};
 });
 const publicPhysicalCoverage=complete&&publicRows.every(x=>x.state==='CURRENT_MAPPING');
 return {mode:'MAPPING_REVIEW_ONLY',catalogueComplete:complete,online:onlineScope,physical:physicalScope,publicPhysical:{rows:publicRows,completeCoverage:publicPhysicalCoverage},independentApprovalVerified:false,productionAuthorized:false};
}
function cloud(args){
 return JSON.parse(execFileSync('gcloud',[...args,'--project='+project,'--billing-project='+project,'--format=json'],{encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:45000}));
}
async function inventory(){
 assert.ok(!process.env.CI&&!process.env.GITHUB_ACTIONS&&!process.env.FIRESTORE_EMULATOR_HOST&&!process.env.FIREBASE_AUTH_EMULATOR_HOST&&!process.env.FUNCTIONS_EMULATOR,'Run only on the owner workstation');
 const head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();assert.match(head,/^[a-f0-9]{40}$/);
 const out=resolve('release-evidence/admissions-crm-owner-inventory');mkdirSync(out,{recursive:true,mode:0o700});
 const checks={},errors=[];
 const attempt=async(name,fn)=>{try{return await fn();}catch{errors.push(name);return null;}};
 const p=await attempt('project',()=>cloud(['projects','describe',project]));
 checks.project={verified:p?.projectId===project&&String(p.projectNumber)==='528333125571'&&p.lifecycleState==='ACTIVE'};
 assert.ok(checks.project.verified,'Exact project identity unavailable');
 const db=await attempt('database',()=>cloud(['firestore','databases','describe','--database='+database]));
 checks.database={verified:db?.name===base&&db.locationId===region&&db.type==='FIRESTORE_NATIVE',deleteProtection:db?.deleteProtectionState==='DELETE_PROTECTION_ENABLED'};
 const idxProposal=json('release-evidence/admissions-crm-production/index-proposal.json'),retention=json('release-evidence/admissions-crm-production/retention-proposal.json'),release=json('release-evidence/admissions-crm-production/release-review.json');
 assert.equal(release.sourceHead,head);assert.equal(release.productionAuthorized,false);
 const indexes=await attempt('indexes',()=>cloud(['firestore','indexes','composite','list','--database='+database]));
 checks.indexes=idxProposal.indexes.map(s=>({collectionGroup:s.collectionGroup,fields:s.fields,state:indexes?indexStatus(s,indexes):'UNVERIFIED'}));
 checks.ttl=[];
 for(const s of retention.policies){
  const rows=await attempt('ttl:'+s.collectionGroup,()=>cloud(['firestore','fields','ttls','list','--database='+database,'--collection-group='+s.collectionGroup]));
  checks.ttl.push({...s,state:rows?ttlStatus(s,rows):'UNVERIFIED'});
 }
 const sa=await attempt('runtime-service-account',()=>cloud(['iam','service-accounts','describe',runtimeIdentity]));
 checks.runtimeIdentity={existsAndEnabled:sa?.email===runtimeIdentity&&sa.disabled!==true};
 const policy=await attempt('project-iam',()=>cloud(['projects','get-iam-policy',project]));
 const secrets=await attempt('secret-iam',()=>cloud(['secrets','get-iam-policy',secret]));
 checks.projectIam=policy?roleSummary(policy):null;checks.secretIam=secrets?roleSummary(secrets):null;
 checks.functions={};
 for(const name of ['admissionsOwnerSession','admissionsPublicEnquiry','admissionsCrm']){
  const f=await attempt('function:'+name,()=>cloud(['functions','describe',name,'--gen2','--region='+region]));
  const e=f?.serviceConfig?.environmentVariables??{};
  checks.functions[name]=f?{state:f.state,serviceAccount:f.serviceConfig?.serviceAccountEmail,revision:f.serviceConfig?.revision,maxInstances:f.serviceConfig?.maxInstanceCount,gen2:f.environment==='GEN_2',intakeEnabled:e.ADMISSIONS_PUBLIC_ENQUIRY_ENABLED==='true',crmEnabled:e.ADMISSIONS_CRM_ENABLED==='true',rateSecretBound:!!f.serviceConfig?.secretEnvironmentVariables?.some(s=>s.key===secret&&s.secret===secret)}:{state:'UNVERIFIED_OR_NOT_FOUND'};
 }
 // No token or raw response is written or printed; only minimal canonical metadata.
 const token=execFileSync('gcloud',['auth','print-access-token'],{encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:45000}).trim();assert.ok(token);
 const root='https://firestore.googleapis.com/v1/'+base+'/documents';
 const fetchJson=async(url,options={})=>{const r=await fetch(url,{...options,redirect:'error',signal:AbortSignal.timeout(20000),headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'}});if(r.status===404)return null;if(!r.ok)throw Error('Read unavailable');return r.json();};
 const point=async(path,mask)=>{const u=new URL(root+'/'+path);for(const k of mask)u.searchParams.append('mask.fieldPaths',k);return fields(await fetchJson(u));};
 const query=async(collection,field,value,mask)=>{
  if(!uuid(value))return [];
  const rows=await fetchJson(root+':runQuery',{method:'POST',body:JSON.stringify({structuredQuery:{from:[{collectionId:collection}],select:{fields:mask.map(fieldPath=>({fieldPath}))},where:{fieldFilter:{field:{fieldPath:field},op:'EQUAL',value:{stringValue:value}}},limit:51}})});
  const list=rows.filter(x=>x.document).map(x=>fields(x.document));return list;
 };
 const marker=await attempt('owner-marker',()=>point('config/'+markerId,['configurationEntryId','configurationKey','scopeType','tenantId','revision','value.tenantId','value.organisationId','value.personId','value.authIdentityId','value.grantId']));
 const grant=uuid(marker?.value?.grantId)?await attempt('owner-grant',()=>point('admissionsAdministrationGrants/'+marker.value.grantId,['grantId','kind','permission','status','revision','tenantId','organisationId','personId','authIdentityId'])):null;
 const binding=await attempt('crm-binding',()=>point('config/'+bindingId,['configurationEntryId','configurationKey','scopeType','tenantId','revision','value.status','value.registryCommit','value.storageApproved','value.privacyApproved','value.retentionVerified','value.principal','value.scope','value.programmeBindings','value.contactAccessApproved']));
 const physicalBinding=await attempt('physical-crm-binding',()=>point('config/admissions-crm-physical-acquisition-v1',['configurationEntryId','configurationKey','scopeType','tenantId','revision','value.status','value.registryCommit','value.storageApproved','value.privacyApproved','value.retentionVerified','value.principal','value.scope','value.programmeBindings','value.contactAccessApproved']));
 const tenant=marker?.value?.tenantId;
 const organisations=await attempt('organisation-catalogue',()=>query('organisations','tenantId',tenant,['organisationId','name','type','tenantId','status']));
 const programmes=await attempt('programme-catalogue',()=>query('programmes','ownerTenantId',tenant,['programmeId','name','ownerTenantId','status','catalogueScope']));
 checks.binding=bindingStatus({marker,grant,binding:binding?.configurationEntryId?binding:null,organisations:organisations??[],programmes:programmes??[]});
 checks.physicalBinding=bindingStatus({marker,grant,binding:physicalBinding?.configurationEntryId?physicalBinding:null,organisations:organisations??[],programmes:programmes??[],channel:'physical'});
 // Canonical institution and programme identifiers only; never customer or person IDs.
 checks.catalogue={organisationsVerified:Array.isArray(organisations),programmesVerified:Array.isArray(programmes),organisations:(organisations??[]).slice(0,50).map(({organisationId,name,type,status})=>({organisationId,name,type,status})),programmes:(programmes??[]).slice(0,50).map(({programmeId,name,status,catalogueScope})=>({programmeId,name,status,catalogueScope})),bounded:true,truncated:(organisations?.length??0)>50||(programmes?.length??0)>50};
 checks.recordCounts={};
 for(const name of ['publicEnquiries','leads','inquiries','admissionCases','auditLogs']){
  checks.recordCounts[name]=await attempt('aggregate:'+name,async()=>parseCount(await fetchJson(root+':runAggregationQuery',{method:'POST',body:JSON.stringify(countQuery(name))})))??{count:null,lowerBound:null,atLeast:false,state:'UNVERIFIED'};
 }
 const worklist=mappingWorklist({catalogue:checks.catalogue,online:checks.binding,physical:checks.physicalBinding});
 const report={mode:'READ_ONLY_OWNER_INVENTORY',sourceHead:head,project,verifiedAt:new Date().toISOString(),checks,unverifiedReads:errors,customerRecordsRead:0,customerRecordsWritten:0,secretValuesRead:0,productionAuthorized:false,deployAuthorized:false,remainingIndependentChecks:['registry allocation and approval','identity sign-in and scope authorization','effective IAM and runtime read/write budget','privacy and collection-group retention impact','explicit release approval']};
 writeFileSync(join(out,'inventory.json'),JSON.stringify(report,null,2)+'\n',{mode:0o600,flag:'w'});
 const allocation=json('infrastructure/admissions/production/crm-admin-release-allocation.proposed.json');
 const readiness={mode:'CRM_L01_L02_OWNER_REVIEW',sourceHead:head,project,verifiedAt:report.verifiedAt,registryDependency:allocation.registryDependency,recordCounts:checks.recordCounts,mapping:worklist,checks:{database:checks.database,requiredIndexes:checks.indexes.length,readyIndexes:checks.indexes.filter(x=>x.state==='READY').length,requiredTtl:checks.ttl.length,activeTtl:checks.ttl.filter(x=>x.state==='ACTIVE').length,runtimeIdentity:checks.runtimeIdentity,crmFunction:checks.functions.admissionsCrm,publicIntake:checks.functions.admissionsPublicEnquiry,projectIam:checks.projectIam,secretIam:checks.secretIam},unverifiedReads:errors,customerDocumentContentsRead:0,customerRecordsWritten:0,productionAuthorized:false,deployAuthorized:false};
 writeFileSync(join(out,'binding-worklist.json'),JSON.stringify(readiness,null,2)+'\n',{mode:0o600,flag:'w'});
 console.log(JSON.stringify({mode:report.mode,project,sourceHead:head,database:checks.database,readyIndexes:checks.indexes.filter(s=>s.state==='READY').length,requiredIndexes:checks.indexes.length,activeTtl:checks.ttl.filter(s=>s.state==='ACTIVE').length,requiredTtl:checks.ttl.length,runtimeIdentity:checks.runtimeIdentity,ownerGrantLinked:checks.binding.ownerGrantLinked,bindingPresent:checks.binding.bindingPresent,allMappingsCurrent:checks.binding.allMappingsCurrent,physicalBindingPresent:checks.physicalBinding.bindingPresent,physicalMappingsCurrent:checks.physicalBinding.allMappingsCurrent,unverifiedReads:errors,recordCounts:checks.recordCounts,mappingCoverage:{online:worklist.online.rows.map(({key,state})=>({key,state})),physical:worklist.physical.rows.map(({key,state})=>({key,state})),publicPhysical:worklist.publicPhysical},report:join(out,'inventory.json'),bindingWorklist:join(out,'binding-worklist.json'),productionAuthorized:false},null,2));
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 try{assert.equal(process.argv[2],'--read-only');assert.equal(process.argv.length,3);await inventory();}catch{console.error('CRM inventory stopped. No cloud writes or deployment performed. Verify gcloud login, exact source build and access.');process.exitCode=1;}
}
