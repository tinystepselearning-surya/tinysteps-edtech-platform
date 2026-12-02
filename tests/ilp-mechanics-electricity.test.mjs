import test from 'node:test';
import assert from 'node:assert/strict';
import {frictionExperiment,rampEnergy,collisionExperiment,circuitExperiment} from '../packages/interactive-learning/models/mechanics-electricity.ts';
import {frictionModel,parallelCircuit} from '../packages/academy/content/enrichment-models.ts';
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} != ${b}`);
test('friction reproduces existing static threshold and kinetic acceleration',()=>{
 for(const force of [0,16,20,21,24,40]){
  const p=frictionExperiment(force,2),old=frictionModel(force);
  close(p.acceleration,old.acceleration);close(p.friction,old.friction);close(p.distance,2*p.acceleration);
 }
 assert.equal(frictionExperiment(20,2).velocity,0);close(frictionExperiment(24,2).velocity,6);assert.throws(()=>frictionExperiment(41,2));
});
test('ramp energy and kinematics conserve mechanical energy',()=>{
 for(const m of [1,2,5])for(const h of [1,3,5])for(const f of [0,.25,.5,1]){
  const p=rampEnergy(m,h,f);close(p.kinetic+p.potential,p.total);close(.5*m*p.velocity**2,p.kinetic);close(.5*p.acceleration*p.time**2,p.length*f);
  if(f===1)close(p.velocity,Math.sqrt(20*h));
 }
});
test('collision momentum, restitution and nonnegative energy loss across bounded inputs',()=>{
 for(const m1 of [1,2,5])for(const m2 of [1,2,5])for(const u1 of [1,5])for(const u2 of [-3,0])for(const e of [0,.5,1]){
  const p=collisionExperiment(m1,m2,u1,u2,e);close(p.momentum,p.finalMomentum);close(p.v2-p.v1,e*(u1-u2));assert.ok(p.finalKE<=p.initialKE+1e-9);if(e===1)close(p.loss,0);if(e===0)close(p.v1,p.v2);
 }
 const p=collisionExperiment(2,2,4,0,1);close(p.v1,0);close(p.v2,4);
});
test('series and parallel circuits obey current, voltage and power conservation',()=>{
 for(const r of [2,6,12]){
  const parallel=circuitExperiment('parallel',r,true),series=circuitExperiment('series',r,true),old=parallelCircuit(r);
  close(parallel.total,old.total);close(parallel.equivalent,old.equivalent);close(parallel.total,parallel.i1+parallel.i2);close(parallel.v1,12);close(parallel.v2,12);
  close(series.i1,series.i2);close(series.v1+series.v2,12);assert.ok(series.total<parallel.total);
  for(const p of [parallel,series])close(p.power,p.i1*p.v1+p.i2*p.v2);
  for(const t of ['series','parallel'])assert.equal(circuitExperiment(t,r,false).total,0);
 }
 assert.throws(()=>circuitExperiment('invalid',6,true));
});
