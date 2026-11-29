import test from 'node:test';
import assert from 'node:assert/strict';
import {createReviewSessions,cookieHandle} from './admissions-enterprise-local-session.mjs';
test('opaque local sessions expire, rotate and are bounded',()=>{
 let time=0;const store=createReviewSessions({now:()=>time,idleMs:10,absoluteMs:25,max:2});
 const a=store.issue('fictional-provider-token');assert.equal(a.length,43);assert.notEqual(a,'fictional-provider-token');
 assert.equal(cookieHandle('ts_review_session='+a),a);assert.equal(cookieHandle('ts_review_session='+a+'; ts_review_session='+a),null);assert.equal(cookieHandle('ts_review_session=bad'),null);
 time=9;assert.equal(store.lookup(a),'fictional-provider-token');time=18;assert.equal(store.lookup(a),'fictional-provider-token');time=25;assert.equal(store.lookup(a),null);
 const b=store.issue('one'),c=store.issue('two');assert.throws(()=>store.issue('three'));const d=store.issue('new',b);assert.equal(store.lookup(b),null);assert.equal(store.lookup(d),'new');store.revoke(c);assert.equal(store.lookup(c),null);store.clear();assert.equal(store.lookup(d),null);
 const e=store.issue('idle');time+=10;assert.equal(store.lookup(e),null);
});
