import test from 'node:test';
import assert from 'node:assert/strict';
import {auditPriorityDestinations} from '../scripts/verify-edx-priority-destinations.mjs';
import {origins,pageTargets} from '../scripts/search-performance-r09-targets.mjs';
const head='a'.repeat(40),hash='b'.repeat(64);
for(const site of Object.keys(origins))test('Exact artifact destination reconciliation '+site,()=>{
 const urls=Object.fromEntries(pageTargets.filter(p=>p.site===site).map(p=>[p.url,hash]));
 const report={site,origin:origins[site],sourceHead:head,urls};
 const first=auditPriorityDestinations(site,report,head);assert.deepEqual(first.missingTracked,[]);assert.ok(first.editorial.length);assert.equal(first.publicationApproved,false);
 for(const r of first.editorial)urls[r.url]=hash;
 assert.deepEqual(auditPriorityDestinations(site,report,head).unverifiedEditorial,[]);
 const missing=first.tracked[0].url;delete urls[missing];assert.deepEqual(auditPriorityDestinations(site,report,head).missingTracked,[missing]);
 assert.throws(()=>auditPriorityDestinations(site,{...report,sourceHead:'c'.repeat(40)},head),/Stale/);
 assert.throws(()=>auditPriorityDestinations(site,{...report,origin:'https://example.com'},head));
});
