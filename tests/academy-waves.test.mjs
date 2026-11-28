import test from 'node:test';import assert from 'node:assert/strict';
import {travellingWave,standingWave,modelsFor} from '../packages/academy/content/science-models.ts';
const base={amplitude:.1,wavelength:1,frequency:1,phaseDegrees:0,time:0,position:.25};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,a+' vs '+b);
test('travelling wave, phase and superposition identities',()=>{
 let w=travellingWave(base);near(w.first,.1);near(w.second,.1);near(w.resultant,.2);near(w.resultantAmplitude,.2);near(w.speed,1);
 w=travellingWave({...base,phaseDegrees:180});near(w.resultant,0);near(w.resultantAmplitude,0);
 near(travellingWave({...base,position:.5,time:.25}).first,travellingWave(base).first);
 near(travellingWave({...base,time:1}).first,travellingWave(base).first);
 near(travellingWave({...base,wavelength:2,frequency:2}).speed,4);
});
test('standing wave boundaries, nodes, antinodes, period and harmonic frequency',()=>{
 for(const n of [1,2,3,4])for(const t of [0,.125,.25,.5,1,2]){
 const s=standingWave(.2,n,t,0);near(s.frequency,n/2);near(s.wavelength,4/n);near(s.frequency*s.wavelength,2);
 assert.equal(s.nodes.length,n+1);assert.equal(s.antinodes.length,n);
 for(const x of s.nodes)near(standingWave(.2,n,t,x).displacement,0);
 for(const x of s.antinodes)near(Math.abs(standingWave(.2,n,0,x).displacement),.2);
 }
});
test('travelling model bounds, linear sum and resultant amplitude across 405 samples',()=>{
 for(const amplitude of [.05,.1,.2])for(const wavelength of [.5,1,2])for(const frequency of [.5,1,2])for(const phaseDegrees of [0,90,180,270,360])for(const time of [0,.37,2]){
 const w=travellingWave({amplitude,wavelength,frequency,phaseDegrees,time,position:1.23});near(w.resultant,w.first+w.second);assert.ok(Math.abs(w.resultant)<=w.resultantAmplitude+1e-10);near(w.speed,frequency*wavelength);
 }
 for(const patch of [{amplitude:0},{wavelength:0},{frequency:Infinity},{phaseDegrees:361},{time:-1},{position:4.01}])assert.throws(()=>travellingWave({...base,...patch}));
 for(const n of [0,1.5,5,NaN])assert.throws(()=>standingWave(.1,n,0,0));assert.throws(()=>standingWave(.1,1,0,2.1));
 assert.deepEqual(modelsFor('jm26-physics-10').map(v=>v.id),['shm','waves']);assert.deepEqual(modelsFor(undefined,'lesson-waves-boundaries').map(v=>v.id),['waves']);
});
