import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {evaluateEditorialRelease} from '../infrastructure/admissions/production/verify-editorial-release-preparation.mjs';
const load=p=>JSON.parse(readFileSync(new URL('../infrastructure/admissions/production/'+p,import.meta.url),'utf8'));
test('production preparation is exact-target, held and preserves existing owner and publishing boundaries',()=>{
 const report=evaluateEditorialRelease();
 assert.equal(report.status,'BLOCKED');assert.equal(report.productionAuthorized,false);assert.equal(report.deployAuthorized,false);assert.equal(report.liveCloudVerified,false);assert.equal(report.heldGates.length,10);
 assert.equal(report.proposedIndexCount,4);assert.equal(report.proposedFieldExclusionCount,2);
 assert.equal(report.observedSource.ownerSessionReadOnly,true);assert.equal(report.observedSource.productionEditorialRewrite,false);assert.equal(report.observedSource.publicationHold,true);
});
test('reject authority escalation, owner-session reuse, synthetic binding, scope mismatch and fabricated acceptance',()=>{
 for(const mutate of [m=>m.productionAuthorized=true,m=>m.routes.active=true,m=>m.canonicalIdentity.ownerSessionConfersEditorialAuthority=true,m=>m.proposedCollections.grants='reviewDalEditorialGrants',m=>m.target.projectId='other-project',m=>m.gates[0].status='approved',m=>m.proposedRuntime.provisioned=true,m=>m.publication.liveWrites=true,m=>m.gates.pop()]){
  const m=load('editorial-release-preparation.json');mutate(m);assert.throws(()=>evaluateEditorialRelease(m));
 }
});
test('index proposals must match scoped access patterns and exempt large serialized fields',()=>{
 const m=load('editorial-release-preparation.json');
 for(const mutate of [i=>i.indexes[0].fields.shift(),i=>i.indexes[1].collectionGroup='reviewDalEditorialArticles',i=>i.indexes[2].fields.at(-1).order='ASCENDING',i=>i.fieldOverrides.pop(),i=>i.fieldOverrides[0].indexes.push({order:'ASCENDING'})]){
  const i=load('editorial-indexes.proposed.json');mutate(i);assert.throws(()=>evaluateEditorialRelease(m,i));
 }
});
