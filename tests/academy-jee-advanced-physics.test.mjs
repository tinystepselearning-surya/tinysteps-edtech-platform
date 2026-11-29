import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {auditPhysics} from '../packages/academy/advanced/physics-audit.mjs';
import {scoreAdvanced} from '../packages/academy/advanced/scoring.mjs';
const load=p=>JSON.parse(readFileSync(new URL('../packages/academy/advanced/'+p,import.meta.url),'utf8'));
const batch=load('physics-drafts.json'),registry=load('syllabus-registry-2026.json');
test('Physics drafts have chapter-wide links and independent practice formats',()=>{
 const a=auditPhysics(batch,registry);assert.equal(a.chapterCount,22);assert.equal(a.lessons,22);assert.equal(a.questions,52);assert.equal(a.numeric,30);assert.equal(a.multipleCorrect,22);assert.equal(a.publicationReady,false);
 assert.equal(a.objectiveCount+a.unaddressedObjectives.length,71);
});
test('rejects missing chapter, wrong objective, changed source and false publication',()=>{
 for(const mutate of [b=>b.lessons.pop(),b=>b.questions[0].conceptIds=['ja26-physics-fake-01'],b=>b.lessons[0].sourcePages=[16],b=>b.publicationReady=true,b=>b.questions[0].review='approved',b=>b.questions[0].correct='NaN']){
  const b=structuredClone(batch);mutate(b);assert.throws(()=>auditPhysics(b,registry));
 }
});
test('independently computed numerical anchors match the authored keys',()=>{
 const expected={measurement:2+2*1.5+1,kinematics:(18-3)*2*10/10,dynamics:6-.3*10,energy:6*3+3**2-3*3,collisions:.5*(2*3/5)*5**2,rotation:2*10*3/1.5,oscillations:24/(4*Math.sqrt(18/2)),elasticity:.5*12**2*(1/200+1/300),gravitation:6/Math.sqrt(9),fluids:.5*1000*((6/2*2)**2-2**2),waves:3*340/(4*.5),thermal:360/(450/750)-360,electrostatic:2*9e9*2e-9/.3**2,capacitors:.5*6*12**2/3,current:Math.round((10/6)**2*4*100)/100,magnetism:3*2,induction:(12-9)/4,'em-waves':600/300,'ray-optics':1/(1/10-1/20),'wave-optics':600e-9*1.5/.0003*1000,nuclear:960/2**(12/3),quantum:1240/25000*1000};
 for(const [slug,n] of Object.entries(expected)){
  const q=batch.questions.find(x=>x.id==='ja-p-'+slug+'-numeric');assert.ok(q);assert.ok(Math.abs(Number(q.correct)-n)<1e-8,q.id);
 }
});
test('multiple-correct subset and wrong-choice scoring',()=>{
 for(const q of batch.questions.filter(q=>q.format==='multiple-correct')){
  const rule={full:4,wrong:-2,blank:0,partialPerCorrect:1};
  assert.equal(scoreAdvanced(q,q.correct,rule).points,4);assert.equal(scoreAdvanced(q,[q.correct[0]],rule).points,1);
  const bad=q.options.find(o=>!q.correct.includes(o.id));assert.ok(bad);assert.equal(scoreAdvanced(q,[q.correct[0],bad.id],rule).points,-2);assert.equal(scoreAdvanced(q,null,rule).points,0);
 }
});
test('challenge calculations and multiple-correct key diversity',()=>{
 const expected={rotation:(.5*(3*4/3+4)*(24/(3*4/3+4))**2)/6,dynamics:Math.sqrt(2*(10*.8-10*.6)*4),oscillations:50/8,fluids:2**2,thermal:1-.693,capacitors:.5*4*12**2-.5*12*(48/12)**2,induction:Math.round(12*Math.sqrt(8e-6/2e-3)*1000),'ray-optics':Math.round((1/(1/8+1/6))*100)/100};
 for(const [slug,n] of Object.entries(expected)){const q=batch.questions.find(x=>x.id==='ja-p-'+slug+'-challenge');assert.ok(q);assert.ok(Math.abs(Number(q.correct)-n)<1e-8,q.id);}
 const multi=batch.questions.filter(q=>q.format==='multiple-correct');
 assert.deepEqual([...new Set(multi.map(q=>q.correct.length))].sort(),[2,3]);
 assert.ok(new Set(multi.map(q=>q.correct.join(''))).size>=6);
});
