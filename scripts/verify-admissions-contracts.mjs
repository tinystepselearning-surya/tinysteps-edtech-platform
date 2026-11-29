// Offline architecture metadata fitness check only. Not a command parser, auth resolver or runtime schema.
import assert from 'node:assert/strict';
export function verifyContracts(m,crosswalk){
 assert.equal(m.status,'review-only-unallocated');
 assert.equal(m.productionEnabled,false);assert.equal(m.roleSelectionGrantsAuthority,false);
 assert.equal(m.physicalProject,'tiny-steps-admissions');
 assert.deepEqual(m.registrySource,crosswalk.source);
 assert.equal(m.commandEnvelope.binding,'unapproved');
 assert.deepEqual(m.commandEnvelope.clientFields,['idempotencyKey','expectedRevision','contractVersion','payload']);
 assert.deepEqual(m.commandEnvelope.trustedContext,['actor','tenant','organisation','campus','membershipRevision','purpose','serverTime']);
 assert.equal(m.commandEnvelope.payloadPolicy,'closed-and-versioned');
 function unique(rows,key){assert.ok(Array.isArray(rows)&&rows.length>0);const s=new Set(rows.map(r=>r[key]));assert.equal(s.size,rows.length);assert.ok([...s].every(x=>typeof x==='string'&&x.length>0));return s;}
 const records=unique(crosswalk.records,'code'),gaps=unique(m.gaps,'id'),roles=unique(m.roles,'id');
 unique(m.commands,'name');unique(m.queries,'id');unique(m.metrics,'id');
 assert.equal(crosswalk.records.length,crosswalk.counts.records);assert.equal(crosswalk.records.flatMap(r=>r.items).length,crosswalk.counts.items);
 assert.equal(new Set(crosswalk.records.flatMap(r=>r.items.map(i=>i.itemId))).size,crosswalk.counts.items);
 const allowedWrites=new Set(['LED','INQ','ADC','ARQ']);
 const owners=new Map(crosswalk.records.map(r=>[r.code,r.ownerDomain]));
 const gapOwners=new Map(m.gaps.map(g=>[g.id,g.owner]));
 for(const g of m.gaps){assert.deepEqual(Object.keys(g).sort(),['hold','id','owner','reason']);assert.ok(g.hold&&g.reason);}
 const forbidden=new Set(['actor','actorId','tenant','tenantId','organisation','organisationId','campusId','role','queue','membershipRevision','serverTime','purpose','paymentStatus','enrollmentStatus','price','amountMinor']);
 for(const c of m.commands){
  assert.equal(c.availability,'held');assert.equal(c.freshness,'current');assert.equal(c.authority,'current-context-and-resource');assert.equal(c.audit,'transaction-bound');assert.equal(c.idempotency,'actor-scope-key-and-exact-payload');assert.equal(c.expectedRevision,'required-for-existing-record');
  assert.ok(c.records.length+c.gapRefs.length>0);
  assert.ok(c.records.every(x=>records.has(x)&&allowedWrites.has(x)&&owners.get(x)===c.owner));
  assert.ok(c.gapRefs.every(x=>gaps.has(x)&&(gapOwners.get(x)===c.owner||(c.name==='intakeInquiry'&&x==='prospect-consent'))));
  assert.ok(c.roleIds.length&&c.roleIds.every(x=>roles.has(x)));assert.ok(c.inputs.length&&new Set(c.inputs).size===c.inputs.length&&c.inputs.every(x=>!forbidden.has(x)));
  assert.ok(c.events.length);
  if(c.name==='requestVisit')assert.ok(!c.roleIds.includes('academy-counsellor'));
 }
 for(const q of m.queries){
  assert.ok(q.tier===1||q.tier===2);assert.equal(q.authorization,'current-context-and-resource');assert.equal(q.rawFallback,false);assert.equal(q.availability,'held');assert.equal(q.readBudget,'unmeasured');
  assert.ok(Number.isInteger(q.maxPageSize)&&q.maxPageSize>=1&&q.maxPageSize<=25);
  if(q.tier===2){assert.equal(q.watermark,'prior-local-day');assert.equal(q.source,'verified-t1-snapshot');assert.equal(q.missing,'last-verified-or-unavailable');}
  else{assert.equal(q.watermark,'current');assert.equal(q.missing,'unavailable');}
 }
 for(const x of m.metrics){assert.ok(records.has(x.source));assert.equal(x.tier,2);}
 const conversion=m.metrics.find(x=>x.id==='confirmed-conversions');assert.equal(conversion.source,'ENR');assert.equal(conversion.referralReadyCounts,false);assert.equal(conversion.definition,'held-cohort-window-and-receipt-contract');
 for(const h of ['institution-and-delegation','central-registry-approval','trusted-authority-and-schema-compatibility','privacy-and-retention','physical-binding-and-measured-budgets','independent-acceptance'])assert.ok(m.holds.includes(h));
 return {commands:m.commands.length,queries:m.queries.length,gaps:m.gaps.length,productionEnabled:false};
}
