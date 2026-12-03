import test from 'node:test';import assert from 'node:assert/strict';import {randomUUID} from 'node:crypto';
import {project,indexStatus,ttlStatus,roleSummary,runtimeIdentity,bindingStatus,countQuery,parseCount,mappingWorklist,countLimit} from '../scripts/admissions-crm-owner-inventory.mjs';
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

test('bounded count query returns aggregate only and cap is never misreported as an exact total',()=>{
 const q=countQuery('inquiries').structuredAggregationQuery;
 assert.deepEqual(q.structuredQuery,{from:[{collectionId:'inquiries',allDescendants:true}],limit:countLimit});
 assert.deepEqual(q.aggregations,[{alias:'n',count:{}}]);
 const response=n=>[{result:{aggregateFields:{n:{integerValue:String(n)}}},readTime:'2026-12-03T00:00:00Z'}];
 assert.deepEqual(parseCount(response(0)),{count:0,lowerBound:0,atLeast:false});
 assert.deepEqual(parseCount(response(1000)),{count:1000,lowerBound:1000,atLeast:false});
 assert.deepEqual(parseCount(response(countLimit)),{count:null,lowerBound:countLimit,atLeast:true});
 for(const v of [[],response(-1),response(1002),response('1.5'),[...response(1),...response(2)]])assert.throws(()=>parseCount(v));
 assert.throws(()=>countQuery('people'));
});
test('mapping worklist covers exact contract keys; never silently creates or approves a mapping',()=>{
 const id=randomUUID(),another=randomUUID(),org=randomUUID();
 const catalogue={bounded:true,truncated:false,organisationsVerified:true,programmesVerified:true,organisations:[{organisationId:org,name:'Sample Institution',type:'company',status:'active'}],programmes:[{programmeId:id,name:'NEET UG',status:'active'},{programmeId:another,name:'MPC',status:'inactive'}]};
 const input={catalogue,online:{scopeCurrent:true,mappings:[]},physical:{scopeCurrent:false,mappings:[]}};
 const w=mappingWorklist(input);
 assert.equal(w.online.rows.length,6);assert.equal(w.physical.rows.length,10);
 assert.ok(!w.online.rows.some(x=>x.key==='bitsat-preparation'));
 assert.equal(w.online.rows.find(x=>x.key==='neet-ug').state,'REVIEW_EXACT_NAME_CANDIDATE');
 assert.equal(w.online.rows.find(x=>x.key==='neet-ug').currentProgrammeId,null);
 assert.equal(w.physical.rows.find(x=>x.key==='mpc').state,'CATALOGUE_OR_MAPPING_REQUIRED');
 assert.equal(w.productionAuthorized,false);assert.equal(w.online.completeCoverage,false);
 const b=mappingWorklist({...input,online:{scopeCurrent:true,mappings:[{key:'neet-ug',programmeId:id,current:true}]}});
 assert.equal(b.online.rows.find(x=>x.key==='neet-ug').state,'CURRENT_MAPPING');
 const ambiguous=mappingWorklist({...input,catalogue:{...catalogue,programmes:[...catalogue.programmes,{programmeId:randomUUID(),name:'NEET-UG',status:'active'}]}});
 assert.equal(ambiguous.online.rows.find(x=>x.key==='neet-ug').state,'AMBIGUOUS_CANDIDATES');
 for(const incomplete of [{...catalogue,truncated:true},{...catalogue,programmesVerified:false},{...catalogue,organisationsVerified:false}]){
  const result=mappingWorklist({...input,catalogue:incomplete});assert.equal(result.catalogueComplete,false);assert.ok(result.online.rows.every(x=>x.state==='INVENTORY_UNVERIFIED'&&x.currentProgrammeId===null&&x.exactNameCandidates.length===0));
 }
});

test('Sri Raama web readiness requires every actual public option and is independent of manual-only keys',()=>{
 const keys=['jee','neet','eapcet','mpc','bipc','mec','cec','undecided'];
 const programmes=keys.map(key=>({programmeId:randomUUID(),name:key,status:'active'}));
 const catalogue={bounded:true,truncated:false,organisationsVerified:true,programmesVerified:true,organisations:[],programmes};
 const mappings=keys.map((key,i)=>({key,programmeId:programmes[i].programmeId,current:true}));
 const complete=mappingWorklist({catalogue,online:{},physical:{scopeCurrent:true,mappings}});
 assert.deepEqual(complete.publicPhysical.rows.map(x=>x.key),keys);
 assert.equal(complete.publicPhysical.completeCoverage,true);
 assert.equal(complete.physical.completeCoverage,false);
 const missing=mappingWorklist({catalogue,online:{},physical:{scopeCurrent:true,mappings:mappings.filter(x=>x.key!=='undecided')}});
 assert.equal(missing.publicPhysical.completeCoverage,false);
 assert.equal(missing.publicPhysical.rows.find(x=>x.key==='undecided').state,'REVIEW_EXACT_NAME_CANDIDATE');
 const unverified=mappingWorklist({catalogue:{...catalogue,truncated:true},online:{},physical:{scopeCurrent:true,mappings}});
 assert.equal(unverified.publicPhysical.completeCoverage,false);
 assert.ok(unverified.publicPhysical.rows.every(x=>x.state==='INVENTORY_UNVERIFIED'));
 assert.equal(complete.productionAuthorized,false);
});
