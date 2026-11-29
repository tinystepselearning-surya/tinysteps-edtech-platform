import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {scoreAdvanced,validateItem,learnerItem} from '../packages/academy/advanced/scoring.mjs';
const load=p=>JSON.parse(readFileSync(new URL('../packages/academy/'+p,import.meta.url),'utf8'));
const registry=load('advanced/reference.json'),items=load('advanced/pilot-drafts.json'),main=load('knowledge/jee-main-2026-reference.json');
const multi={full:4,wrong:-2,blank:0,partialPerCorrect:1},numeric={full:4,wrong:0,blank:0,partialPerCorrect:0};
test('provisional registry and exact prerequisite links',()=>{
 assert.equal(registry.currentSyllabusVerified,false);assert.equal(registry.publicationReady,false);assert.equal(registry.facultyApproved,false);
 const concepts=new Map(main.concepts.map(c=>[c.id,c.subject]));
 const advanced=new Map();
 for(const ch of registry.chapters){
  for(const id of ch.mainConceptIds)assert.equal(concepts.get(id),ch.subject);
  for(const c of ch.concepts){assert.ok(!advanced.has(c.id));advanced.set(c.id,ch.subject);}
 }
 assert.equal(new Set(items.map(q=>q.id)).size,items.length);
 for(const q of items){assert.equal(q.review,'pending');assert.equal(q.provenance,'original-draft');assert.ok(q.solution.length>100);assert.ok(q.conceptIds.length);for(const id of q.conceptIds)assert.equal(advanced.get(id),q.subject);validateItem(q);}
});
test('multiple-correct exact, partial, wrong and blank',()=>{
 const q=items[0];
 assert.deepEqual(scoreAdvanced(q,['d','a','b'],multi),{outcome:'correct',points:4});
 assert.deepEqual(scoreAdvanced(q,['a','b'],multi),{outcome:'partial',points:2});
 assert.deepEqual(scoreAdvanced(q,['a','c'],multi),{outcome:'incorrect',points:-2});
 assert.deepEqual(scoreAdvanced(q,null,multi),{outcome:'blank',points:0});
 assert.throws(()=>scoreAdvanced(q,['a','a'],multi));assert.throws(()=>scoreAdvanced(q,['z'],multi));assert.throws(()=>scoreAdvanced(q,[],multi));
 assert.throws(()=>scoreAdvanced(q,['a'],{...multi,partialPerCorrect:4}));
 assert.deepEqual(scoreAdvanced(q,['a'],{...multi,partialPerCorrect:0}),{outcome:'incorrect',points:-2});
});
test('numerical exact decimal normalization and malformed responses',()=>{
 const q=items[1];assert.deepEqual(scoreAdvanced(q,'+008.000',numeric),{outcome:'correct',points:4});
 assert.deepEqual(scoreAdvanced(q,'8.001',numeric),{outcome:'incorrect',points:0});
 for(const a of ['8e0','Infinity','NaN','',8])assert.throws(()=>scoreAdvanced(q,a,numeric));
 assert.throws(()=>scoreAdvanced(q,'8',multi));
});
test('single choice supported without touching Main engine',()=>{
 const q={...items[0],format:'single-choice',correct:['a']};
 assert.equal(scoreAdvanced(q,['a'],numeric).points,4);
 assert.throws(()=>scoreAdvanced(q,['a','b'],numeric));
});
test('learner projection omits solutions and keys; pilot answers stable',()=>{
 for(const q of items){const view=learnerItem(q);assert.ok(!Object.hasOwn(view,'correct'));assert.ok(!Object.hasOwn(view,'solution'));assert.equal(scoreAdvanced(q,q.correct,q.format==='numeric'?numeric:multi).points,4);}
 assert.deepEqual(items.map(q=>q.correct),[['a','b','d'],'8',['a','b','c'],'1',['a','b','c'],'9']);
});
