import test from 'node:test';import assert from 'node:assert/strict';
import {followUpBucket,pageMetrics,istToUtc,recoveryReference,callbackContactActions,tomorrowFollowUpIst} from '../infrastructure/admissions/owner-portal/crm/crm.js';
test('IST day classification does not use browser timezone',()=>{const now=Date.parse('2026-12-03T18:00:00.000Z');assert.equal(followUpBucket('2026-12-03T17:59:00.000Z',now),'overdue');assert.equal(followUpBucket('2026-12-03T18:29:00.000Z',now),'today');assert.equal(followUpBucket('2026-12-03T18:30:00.000Z',now),'upcoming');assert.equal(istToUtc('2026-12-04T00:00'),'2026-12-03T18:30:00.000Z');assert.throws(()=>istToUtc('2026-02-30T10:00'));});
test('dashboard counts only loaded rows',()=>{const now=Date.parse('2026-12-03T18:00:00.000Z');assert.deepEqual(pageMetrics([{workflow:{bucket:'new'}},{workflow:{bucket:'follow-up',nextFollowUpAt:'2026-12-03T18:29:00.000Z'}},{workflow:{bucket:'closed'}}],now),{new:1,contacted:0,'follow-up':1,interested:0,closed:1,overdue:0,today:1,upcoming:0});});


test('physical recovery journal stores only the request reference, never raw family data',()=>{
 const requestId='11111111-1111-4111-8111-111111111111';
 assert.deepEqual(recoveryReference({channel:'physical',op:'create-physical-lead',data:{requestId,expectedBindingRevision:1,adultName:'Fictional',mobile:'+919999999998',studentName:'Fictional'}}),{channel:'physical',op:'create-physical-lead',data:{requestId,expectedBindingRevision:1}});
 assert.throws(()=>recoveryReference({channel:'online',op:'create-physical-lead',data:{requestId,expectedBindingRevision:1}}));
});

test('manual contact actions require matching callback consent and valid E.164; drafts contain no names or record references',()=>{
 const leadId='11111111-1111-4111-8111-111111111111',c={leadId,adultName:'Fictional Parent',studentName:'Fictional Student',mobile:'+919999999998',callbackRequested:true,contactVerified:false,marketingAuthorized:false};
 for(const channel of ['online','physical']){
  const a=callbackContactActions(c,leadId,channel),u=new URL(a.whatsapp);
  assert.equal(a.tel,'tel:+919999999998');assert.equal(u.origin,'https://wa.me');assert.equal(u.pathname,'/919999999998');assert.ok(u.searchParams.get('text').includes('Tiny Steps'));assert.ok(!u.searchParams.get('text').includes(c.adultName)&&!u.searchParams.get('text').includes(c.studentName)&&!u.searchParams.get('text').includes(leadId));assert.equal([...u.searchParams.keys()].join(','),'text');
 }
 for(const extra of [{callbackRequested:false},{marketingAuthorized:true},{contactVerified:true},{leadId:'different'},{mobile:'javascript:alert(1)'},{mobile:'+911234567890'},{mobile:'+919999999998?text=x'}])assert.throws(()=>callbackContactActions({...c,...extra},leadId,'online'));
 assert.throws(()=>callbackContactActions(c,leadId,'unknown'));
 assert.equal(tomorrowFollowUpIst(Date.parse('2026-12-03T18:00:00Z')),'2026-12-04T23:30');
});
