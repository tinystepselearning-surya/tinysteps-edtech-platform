import test from 'node:test';import assert from 'node:assert/strict';import {randomUUID} from 'node:crypto';
import {project,indexStatus,ttlStatus,roleSummary,runtimeIdentity,bindingStatus} from '../scripts/admissions-crm-owner-inventory.mjs';
const base='projects/'+project+'/databases/(default)';
test('exact index and TTL evidence required; unrelated paths and building indexes never pass',()=>{
 const spec={collectionGroup:'leads',queryScope:'COLLECTION',fields:[{fieldPath:'scopeKey',order:'ASCENDING'},{fieldPath:'lastInquiryAt',order:'DESCENDING'}]};
 const row={name:base+'/collectionGroups/leads/indexes/abc',queryScope:'COLLECTION',fields:[...spec.fields,{fieldPath:'__name__',order:'DESCENDING'}],state:'READY'};
 assert.equal(indexStatus(spec,[row]),'READY');assert.equal(indexStatus(spec,[{...row,state:'CREATING'}]),'NOT_READY');assert.equal(indexStatus(spec,[{...row,name:row.name.replace(project,'foreign')}]),'NOT_FOUND');
 const t={collectionGroup:'auditLogs',field:'crmExpiresAt'},v={name:base+'/collectionGroups/auditLogs/fields/crmExpiresAt',ttlConfig:{state:'ACTIVE'}};
 assert.equal(ttlStatus(t,[v]),'ACTIVE');assert.equal(ttlStatus(t,[{...v,ttlConfig:{state:'CREATING'}}]),'NOT_ACTIVE');assert.equal(ttlStatus(t,[]),'NOT_FOUND');
});
test('IAM inventory only reports exact runtime member; never attests effective permissions',()=>{
 const member='serviceAccount:'+runtimeIdentity;
 assert.deepEqual(roleSummary({bindings:[{role:'roles/datastore.user',members:[member]},{role:'roles/secretmanager.secretAccessor',members:[member],condition:{expression:'condition'}},{role:'roles/owner',members:['user:other@example.invalid']}] }),{unconditionalRoles:['roles/datastore.user'],conditionalRoles:['roles/secretmanager.secretAccessor'],effectivePermissionsVerified:false});
});
test('mapping validation uses actual linked IDs and active records, never approves registry',()=>{
 const v=Object.fromEntries(['tenantId','organisationId','personId','authIdentityId','grantId'].map(k=>[k,randomUUID()])),programmeId=randomUUID(),orgId=randomUUID(),marker={configurationEntryId:'admissions-owner-bootstrap-v1',configurationKey:'admissions-owner-bootstrap-v1',scopeType:'platform',tenantId:null,revision:1,value:v};
 const grant={...v,kind:'owner',permission:'staff-administration',status:'active',revision:2};
 const binding={configurationEntryId:'admissions-crm-online-acquisition-v1',configurationKey:'admissions-crm-online-acquisition-v1',scopeType:'platform',tenantId:null,revision:1,value:{status:'approved',registryCommit:'a'.repeat(40),storageApproved:true,privacyApproved:true,retentionVerified:true,principal:{...v,grantRevision:2},scope:{tenantId:v.tenantId,organisationId:orgId,channel:'online',campusId:null},programmeBindings:{'neet-ug':programmeId}}};
 const input={marker,grant,binding,organisations:[{organisationId:orgId,tenantId:v.tenantId,status:'active'}],programmes:[{programmeId,ownerTenantId:v.tenantId,status:'active'}]};
 const result=bindingStatus(input);assert.equal(result.allMappingsCurrent,true);assert.equal(result.independentApprovalVerified,false);assert.equal(result.ownerAuthenticationVerified,false);
 assert.equal(bindingStatus({...input,grant:{...grant,status:'inactive'}}).allMappingsCurrent,false);
 assert.equal(bindingStatus({...input,programmes:[{...input.programmes[0],status:'inactive'}]}).allMappingsCurrent,false);
});
