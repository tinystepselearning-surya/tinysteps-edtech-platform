import test from 'node:test';import assert from 'node:assert/strict';
import {shmModel,modelsFor} from '../packages/academy/content/science-models.ts';
const input={amplitude:.2,frequency:1,phaseDegrees:0,time:0};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10, a+' vs '+b);
test('SHM turning points, equilibrium, period and phase',()=>{
 let m=shmModel(input);near(m.displacement,.2);near(m.velocity,0);near(m.acceleration,-.2*(2*Math.PI)**2);near(m.potential,m.total);near(m.kinetic,0);
 m=shmModel({...input,time:.25});near(m.displacement,0);near(m.velocity,-.4*Math.PI);near(m.acceleration,0);near(m.kinetic,m.total);
 m=shmModel({...input,time:.5});near(m.displacement,-.2);near(m.velocity,0);near(m.acceleration,.2*(2*Math.PI)**2);
 near(shmModel({...input,time:1}).displacement,.2);near(shmModel({...input,phaseDegrees:90}).velocity,-.4*Math.PI);
 near(shmModel({...input,time:.125}).kinetic,shmModel({...input,time:.125}).potential);
});
test('energy conservation, restoring acceleration and speed bound across 1,260 parameter combinations',()=>{
 for(const amplitude of [.05,.15,.25])for(const frequency of [.5,.75,1,1.5,2])for(const phaseDegrees of [0,45,90,180,270,360])for(const time of [0,.01,.125,.25,.5,1,1.5,2,3,3.75,3.99,4,0.33,0.67]){
  const m=shmModel({amplitude,frequency,phaseDegrees,time});near(m.kinetic+m.potential,m.total);near(m.acceleration,-m.omega*m.omega*m.displacement);near(m.period*frequency,1);near(m.k,m.mass*m.omega*m.omega);
  assert.ok(Math.abs(m.displacement)<=amplitude+1e-12);assert.ok(Math.abs(m.velocity)<=m.maxSpeed+1e-12);assert.ok(Math.abs(m.acceleration)<=m.maxAcceleration+1e-12);assert.ok(m.kinetic>=0&&m.potential>=0);
 }
});
test('SHM rejects unsupported inputs and maps to its historical lesson',()=>{
 for(const patch of [{amplitude:0},{frequency:0},{frequency:NaN},{phaseDegrees:-1},{time:4.01},{time:Infinity}])assert.throws(()=>shmModel({...input,...patch}));
 assert.deepEqual(modelsFor('jm26-physics-10').map(v=>v.id),['shm','waves']);assert.deepEqual(modelsFor(undefined,'lesson-shm-motion').map(v=>v.id),['shm']);
});
