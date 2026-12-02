import test from 'node:test';
import assert from 'node:assert/strict';
import {quadraticExperiment,dilutionExperiment} from '../packages/interactive-learning/models/exam-concepts.ts';
import {quadratic,dilution} from '../apps/academy-public/src/stem-models.ts';
import {dilutionModel} from '../packages/academy/content/enrichment-models.ts';
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-9);
test('quadratic roots satisfy the equation and discriminant cases',()=>{
 for(const a of [-3,-2,-1,1,2,3])for(let b=-6;b<=6;b++)for(let c=-8;c<=8;c++){
  const q=quadraticExperiment(a,b,c);assert.equal(q.roots.length,q.discriminant>0?2:q.discriminant===0?1:0);
  for(const r of q.roots)close(q.value(r),0);
  close(2*a*q.vertexX+b,0);
  if(b===0&&c===0)close(q.value(2),quadratic(2,a));
 }
 assert.throws(()=>quadraticExperiment(0,1,1),RangeError);
});
test('dilution conserves solute and reconciles existing overlapping models',()=>{
 for(const water of [0,25,100,200,400]){
  const d=dilutionExperiment(100,1,water);close(d.moles,.1);close(d.molarity,dilution(100,water,1));close(d.molarity*d.finalMl/1000,d.moles);
 }
 for(const water of [0,100,400]){
  const d=dilutionExperiment(200,1,water);close(d.molarity,dilutionModel(d.finalMl/1000).molarity);
 }
 close(dilutionExperiment(100,1,150).molarity,.4);
 assert.throws(()=>dilutionExperiment(100,1,-1),RangeError);
});
