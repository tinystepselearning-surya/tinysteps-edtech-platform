import test from 'node:test';
import assert from 'node:assert/strict';
import {verifyConcurrentPair} from '../scripts/admissions-crm-concurrency-rehearsal.mjs';

test('concurrent rehearsal starts both requests and preserves result order',async()=>{
 const logs=[];let release;const gate=new Promise(resolve=>{release=resolve;});
 const results=await verifyConcurrentPair('synthetic',async()=>{await gate;return 'first';},async()=>{release();return 'second';},line=>logs.push(line));
 assert.deepEqual(results,['first','second']);
 assert.deepEqual(logs,['CRM concurrent synthetic start','CRM concurrent synthetic passed']);
});
test('failed request cannot trigger fixture cleanup until sibling settles',async()=>{
 const logs=[];let release;const gate=new Promise(resolve=>{release=resolve;});
 let cleanup=false;const failure=Object.assign(Error('private fixture detail'),{code:3});
 const pending=verifyConcurrentPair('qualification',async()=>{throw failure;},()=>gate,line=>logs.push(line)).finally(()=>{cleanup=true;});
 const rejection=assert.rejects(pending,error=>error instanceof AggregateError&&error.errors[0]===failure);
 await new Promise(resolve=>setImmediate(resolve));assert.equal(cleanup,false);
 release('completed');await rejection;assert.equal(cleanup,true);
 assert.deepEqual(logs,['CRM concurrent qualification start','CRM concurrent qualification request 1 failed (code=3)']);
 assert.ok(logs.every(line=>!line.includes('private fixture detail')));
});
test('both rejections remain visible including synchronous throws',async()=>{
 const logs=[],a=Error('one'),b=Error('two');
 await assert.rejects(()=>verifyConcurrentPair('opening',()=>{throw a;},async()=>{throw b;},line=>logs.push(line)),error=>error instanceof AggregateError&&error.errors[0]===a&&error.errors[1]===b);
 assert.equal(logs.length,3);
});
