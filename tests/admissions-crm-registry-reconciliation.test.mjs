import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const m=JSON.parse(read('docs/architecture/EDX_CRM_01B_RECONCILIATION.json'));
const x=JSON.parse(read('docs/architecture/EDX_ADMISSIONS_A05_G1_OS_RECORD_CROSSWALK.json'));
test('exact source fingerprint and draft registry parity',()=>{
 const successors=m.sourceSuccessors??[];
 assert.equal(new Set(successors.map(s=>s.path)).size,successors.length);
 for(const next of successors){
  const source=m.sourceBlobs.find(s=>s.path===next.path);
  assert.ok(source,'successor must reference a historical pin');
  assert.equal(next.previousBlob,source.sha);
  assert.match(next.currentBlob,/^[a-f0-9]{40}$/);
  assert.notEqual(next.currentBlob,source.sha);
  assert.match(next.commit,/^[a-f0-9]{40}$/);
  assert.ok(next.reason.length>20);
 }
 for(const s of m.sourceBlobs){const b=read(s.path);const expected=successors.find(next=>next.path===s.path)?.currentBlob??s.sha;assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),expected,s.path);}
 assert.deepEqual(m.registrySource,x.source);
 assert.equal(m.records.length,45);
 assert.equal(m.records.reduce((n,r)=>n+r.fields.length,0),316);
 assert.equal(new Set(m.records.map(r=>r.code)).size,45);
 for(const r of m.records){const a=x.records.find(v=>v.code===r.code);assert.equal(r.owner,a.ownerDomain);assert.equal(r.collectionCandidate,a.storageCandidate.collectionCandidate);assert.equal(r.storageApproved,false);assert.deepEqual(r.fields,a.items.map(i=>({id:i.itemId,name:i.semanticName,type:i.dataType,nullable:i.nullable,classification:i.classification}))); }
});
test('relationship item references are exact and remain held',()=>{
 assert.equal(m.relationships.length,19);
 for(const r of m.relationships){assert.ok(m.records.find(x=>x.code===r.from).fields.some(f=>f.id===r.itemId&&f.name===r.field));assert.ok(m.records.some(x=>x.code===r.to));assert.equal(r.availability,'held');}
 assert.equal(m.records.filter(r=>r.coreP08).length,15);
});
test('no gap allocation, canonical activation, or conflated prospect semantics',()=>{
 assert.equal(m.productionAuthorized,false);assert.equal(m.storageAllocationAuthorized,false);
 assert.equal(m.existingGaps.length,10);assert.equal(m.additionalQuestions.length,7);
 for(const g of [...m.existingGaps,...m.additionalQuestions]){assert.equal(g.recordCode,null);assert.equal(g.storageBinding,null);assert.deepEqual(g.fieldIds,[]);}
 for(const c of m.commandReferences)assert.equal(c.availability,'held');
 for(const q of m.queryReferences){assert.equal(q.availability,'held');assert.equal(q.rawFallback,false);}
 assert.equal(m.intake.canonicalDelivery,'held');
 assert.equal(m.intake.marketingAuthorized,false);
 for(const code of ['DEM','DPR'])assert.equal(m.records.find(r=>r.code===code).domain,'excluded-unrelated-semantics');
});
