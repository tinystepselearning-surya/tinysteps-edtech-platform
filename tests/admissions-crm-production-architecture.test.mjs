import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const m=JSON.parse(readFileSync(new URL('../docs/architecture/EDX_CRM_01A_FOUNDATION.json',import.meta.url),'utf8'));
test('CRM architecture remains a held proposal with existing owner boundary',()=>{
 assert.equal(m.status,'architecture-proposal');
 assert.equal(m.productionAuthorized,false);
 assert.equal(m.registryAllocationAuthorized,false);
 assert.equal(m.directClientFirestoreAccess,false);
 assert.equal(m.project,'tiny-steps-admissions');
 assert.equal(m.ownerRoute,'/surya/');
 assert.equal(m.ownerSessionPath,'/surya/api/session');
 assert.equal(m.expectedWebAppId,'1:528333125571:web:ab049091470bbdf383ef76');
 assert.equal(m.operationalDependencyOnMac,false);
 assert.equal(m.llmRuntimeRequired,false);
});
test('module sequence is acyclic and batch intelligence remains deferred',()=>{
 const seen=new Set();
 for(const mod of m.modules){
  assert.ok(!seen.has(mod.id));
  for(const dep of mod.dependsOn)assert.ok(seen.has(dep),mod.id+' depends on '+dep);
  seen.add(mod.id);
 }
 assert.equal(m.modules.at(-1).id,'batch-intelligence');
 assert.equal(m.modules.at(-1).status,'deferred-phase-2');
 assert.ok(m.modules.find(x=>x.id==='workspace').dependsOn.includes('reporting'));
});
test('canonical family references and release gates remain explicitly held',()=>{
 assert.equal(new Set(m.existingFamilies).size,15);
 for(const x of ['INQ','LED','ADC','CNS','ENR','AUD'])assert.ok(m.existingFamilies.includes(x));
 for(const x of ['prospect-contact','prospect-consent','assignment','application'])assert.ok(m.unallocated.includes(x));
 assert.ok(m.gates.includes('rollback-and-explicit-production-approval'));
 assert.ok(m.gates.includes('approved-contact-consent-retention-and-deletion'));
 assert.ok(m.gates.includes('exact-head-ci-and-release-artifact-validation'));
});
