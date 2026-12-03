import test from 'node:test';import assert from 'node:assert/strict';
import {followUpBucket,pageMetrics,istToUtc,recoveryReference} from '../infrastructure/admissions/owner-portal/crm/crm.js';
test('IST day classification does not use browser timezone',()=>{const now=Date.parse('2026-12-03T18:00:00.000Z');assert.equal(followUpBucket('2026-12-03T17:59:00.000Z',now),'overdue');assert.equal(followUpBucket('2026-12-03T18:29:00.000Z',now),'today');assert.equal(followUpBucket('2026-12-03T18:30:00.000Z',now),'upcoming');assert.equal(istToUtc('2026-12-04T00:00'),'2026-12-03T18:30:00.000Z');assert.throws(()=>istToUtc('2026-02-30T10:00'));});
test('dashboard counts only loaded rows',()=>{const now=Date.parse('2026-12-03T18:00:00.000Z');assert.deepEqual(pageMetrics([{workflow:{bucket:'new'}},{workflow:{bucket:'follow-up',nextFollowUpAt:'2026-12-03T18:29:00.000Z'}},{workflow:{bucket:'closed'}}],now),{new:1,contacted:0,'follow-up':1,interested:0,closed:1,overdue:0,today:1,upcoming:0});});


test('physical recovery journal stores only the request reference, never raw family data',()=>{
 const requestId='11111111-1111-4111-8111-111111111111';
 assert.deepEqual(recoveryReference({channel:'physical',op:'create-physical-lead',data:{requestId,expectedBindingRevision:1,adultName:'Fictional',mobile:'+919999999998',studentName:'Fictional'}}),{channel:'physical',op:'create-physical-lead',data:{requestId,expectedBindingRevision:1}});
 assert.throws(()=>recoveryReference({channel:'online',op:'create-physical-lead',data:{requestId,expectedBindingRevision:1}}));
});
