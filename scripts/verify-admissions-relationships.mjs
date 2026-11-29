// G1e offline relationship/metadata checks only; never imported by production or preview.
import assert from 'node:assert/strict';
export function verifyRelationships(m,c,g){
 assert.equal(m.status,'candidate-only-no-storage-binding');assert.equal(m.productionEnabled,false);assert.equal(m.physicalBinding,null);assert.deepEqual(m.source,c.source);assert.deepEqual(m.holds,g.holds);
 const rec=new Map(c.records.map(r=>[r.code,r]));
 assert.equal(m.relationships.length,19);assert.equal(new Set(m.relationships.map(r=>r.itemId)).size,19);
 for(const r of m.relationships){const item=rec.get(r.from)?.items.find(i=>i.itemId===r.itemId);assert.ok(item);assert.ok(rec.has(r.to));assert.equal(item.reference,r.to);assert.equal(item.semanticName,r.field);assert.equal(item.cardinality,r.cardinality);assert.equal(item.nullable,r.nullable);assert.equal(r.availability,'held');assert.ok(r.policy);}
 const policy=(id)=>m.relationships.find(r=>r.itemId===id)?.policy;
 for(const id of ['CAM-1003','INQ-1003','ADC-1003','ARQ-1003'])assert.equal(policy(id),'same-tenant');
 assert.equal(policy('ADC-1004'),'verified-external-membership-if-present');assert.equal(policy('CNS-1003'),'verified-external-membership');assert.equal(policy('BPT-1003'),'approved-partnership-customer');assert.equal(policy('BPT-1004'),'approved-partnership-provider');
 assert.equal(m.gaps.length,g.gaps.length);assert.equal(new Set(m.gaps.map(x=>x.id)).size,g.gaps.length);
 for(const x of m.gaps){const old=g.gaps.find(v=>v.id===x.id);assert.ok(old);assert.equal(x.owner,old.owner);assert.equal(x.reason,old.reason);assert.equal(x.hold,old.hold);assert.equal(x.recordCode,null);assert.deepEqual(x.fieldIds,[]);assert.equal(x.storageBinding,null);assert.ok(rec.has(x.parent));assert.ok(x.grain&&x.invariant);assert.ok(x.candidateFields.length>0&&new Set(x.candidateFields).size===x.candidateFields.length);}
 assert.equal(m.gaps.find(x=>x.id==='prospect-consent').parent,'LED');assert.equal(m.gaps.find(x=>x.id==='admissions-task').parent,'ADC');
 assert.equal(m.queries.length,g.queries.length);assert.equal(new Set(m.queries.map(q=>q.id)).size,g.queries.length);
 for(const q of m.queries){const orig=g.queries.find(x=>x.id===q.id);assert.ok(orig);assert.equal(q.tier,orig.tier);assert.equal(q.pageLimit,orig.maxPageSize);assert.equal(q.partition,orig.scope);assert.equal(q.readBudget,'unmeasured');assert.equal(q.indexBinding,null);assert.equal(q.rawFallback,false);assert.equal(q.currentAuthorityRequired,true);assert.equal(q.cutoff,q.tier===2?'prior-local-day':'current');}
 assert.equal(m.retention.status,'held');assert.equal(m.retention.duration,null);assert.ok(m.retention.requires.includes('withdrawal-and-deletion-propagation'));
 return {relationships:m.relationships.length,gaps:m.gaps.length,queries:m.queries.length,productionEnabled:false};
}
