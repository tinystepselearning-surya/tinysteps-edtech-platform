import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {operationsCatalogue as c,buildOperationsCatalogue,commandMetadata,queryMetadata,screenMetadata} from '../scripts/admissions-review/enterprise-operations.mjs';
import {rules} from '../scripts/admissions-review/typed-contracts.ts';
const manifest=()=>JSON.parse(readFileSync(new URL('../docs/architecture/EDX_ADMISSIONS_A05_G1C_CONTRACT_MANIFEST.json',import.meta.url),'utf8'));
test('all source contracts map once without enabling execution',()=>{
 assert.equal(c.commands.length,11);assert.equal(c.queries.length,6);assert.equal(c.screens.length,15);assert.equal(c.gaps.length,10);assert.equal(c.metrics.length,4);
 assert.equal(c.productionAuthorized,false);
 assert.ok(c.commands.every(x=>!x.executionEnabled&&x.availability==='held'&&screenMetadata(x.screenRef).commandRefs.includes(x.name)));
 assert.ok(c.queries.every(x=>!x.executionEnabled&&x.availability==='held'&&screenMetadata(x.screenRef).queryRefs.includes(x.id)));
 assert.ok(c.screens.every(x=>x.availability==='held'&&!x.grantsAuthority));
 assert.ok(c.gaps.every(x=>x.recordCode===null&&x.storageBinding===null&&!x.productionAuthorized));
});
test('metadata agrees with typed draft contract inputs, roles and revision mode',()=>{
 assert.deepEqual(c.commands.map(x=>x.name).sort(),Object.keys(rules).sort());
 for(const x of c.commands){
  assert.deepEqual(x.inputs,Object.keys(rules[x.name].fields));
  assert.deepEqual(x.roleIds,[...rules[x.name].roles]);
  assert.equal(x.revisionMode,rules[x.name].revision);
 }
});
test('case, application and finance boundaries are preserved',()=>{
 assert.deepEqual(commandMetadata('recordRecommendation').records,['ARQ']);
 assert.deepEqual(commandMetadata('submitApplication').gapRefs,['application']);
 assert.deepEqual(commandMetadata('submitApplication').records,[]);
 assert.equal(commandMetadata('requestVisit').roleIds.includes('academy-counsellor'),false);
 assert.deepEqual(screenMetadata('finance').commandRefs,[]);
 assert.equal(commandMetadata('createCampus'),null);
 assert.equal(commandMetadata('toString'),null);
 assert.equal(screenMetadata('unknown'),null);
});
test('operational versus historical queries remain bounded and scoped',()=>{
 assert.equal(queryMetadata('current-queue').watermark,'current');
 assert.equal(queryMetadata('institution-performance').watermark,'prior-local-day');
 assert.ok(c.queries.every(x=>x.maxPageSize<=25&&!x.rawFallback&&x.authorization==='current-context-and-resource'));
 assert.equal(c.metrics.find(x=>x.id==='confirmed-conversions').referralReadyCounts,false);
});
test('rejects role drift and incompatible query/gap metadata',()=>{
 const m=manifest();m.commands[0].roleIds=['central-admissions'];assert.throws(()=>buildOperationsCatalogue(m),/Command role drift/);
 const q=manifest();q.queries[0].maxPageSize=24;assert.throws(()=>buildOperationsCatalogue(q),/Query drift/);
 const g=manifest();g.gaps[0].hold='waived';assert.throws(()=>buildOperationsCatalogue(g),/Gap drift/);
});
test('rejects unauthorized, duplicated or dangling screen mappings',()=>{
 const s=structuredClone(c.screens);s[0].grantsAuthority=true;assert.throws(()=>buildOperationsCatalogue(manifest(),s),/Screen authority/);
 const d=structuredClone(c.screens);d[0].commandRefs=['intakeInquiry'];d[0].reviewRoleRefs=['acquisition'];assert.throws(()=>buildOperationsCatalogue(manifest(),d),/coverage mismatch/);
 const r=structuredClone(c.screens);r[0].queryRefs=['missing'];assert.throws(()=>buildOperationsCatalogue(manifest(),r),/Unknown screen query/);
 assert.throws(()=>{c.screens[0].grantsAuthority=true;},TypeError);
});
