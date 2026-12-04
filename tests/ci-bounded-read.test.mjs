import test from 'node:test';
import assert from 'node:assert/strict';
import {forEachBounded} from '../scripts/ci-bounded-read.mjs';
test('bounded reads visit every entry exactly once and cap concurrency',async()=>{
 const items=Array.from({length:23},(_,i)=>i),seen=[];let active=0,peak=0;
 await forEachBounded(items,4,async(item,index)=>{
  assert.equal(item,index);active++;peak=Math.max(peak,active);
  await new Promise(resolve=>setImmediate(resolve));seen.push(item);active--;
 });
 assert.deepEqual(seen.sort((a,b)=>a-b),items);assert.equal(peak,4);assert.equal(active,0);
});
test('read failure propagates after active workers finish; no false success',async()=>{
 let active=0;
 await assert.rejects(forEachBounded([0,1,2,3,4],2,async item=>{
  active++;try{await new Promise(resolve=>setImmediate(resolve));if(item===0)throw Error('hash mismatch');}finally{active--;}
 }),/hash mismatch/);
 assert.equal(active,0);
 await assert.rejects(forEachBounded([],8,async()=>{}),/Missing/);
 await assert.rejects(forEachBounded([1],0,async()=>{}),/concurrency/);
});
