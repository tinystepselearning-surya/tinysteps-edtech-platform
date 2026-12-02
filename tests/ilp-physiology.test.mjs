import test from 'node:test';import assert from 'node:assert/strict';
import {circulation,ventilation,digestion,nephron,impulse} from '../packages/interactive-learning/models/physiology.ts';
import {physiologyLabs,neetEntry} from '../packages/interactive-learning/activities/neet-scenarios.ts';
test('circulatory route and output',()=>{assert.equal(circulation(75,80,0).output,6);assert.equal(circulation(75,80,2).name,'Lungs');assert.equal(circulation(75,80,4).oxygen,'Higher');assert.throws(()=>circulation(75,80,6),RangeError);});
test('closed gas illustration preserves relative PV',()=>{for(let x=0;x<=100;x+=10){const m=ventilation(x);assert.ok(Math.abs(m.relativeVolume*m.relativePressure-1)<1e-12);}assert.ok(ventilation(100).relativePressure<ventilation(0).relativePressure);});
test('major digestion sites and nutrients',()=>{assert.equal(digestion(0,0).digests,true);assert.equal(digestion(2,1).digests,true);assert.equal(digestion(3,2).digests,true);assert.equal(digestion(4,2).digests,false);});
test('filtered tracer balance',()=>{for(let f=20;f<=100;f+=10)for(let r=0;r<=100;r+=5){const m=nephron(f,r);assert.ok(Math.abs(m.returned+m.excreted-f)<1e-9);assert.ok(m.excreted>=0);}assert.equal(nephron(80,75).excreted,20);});
test('threshold and all-or-none phases',()=>{assert.equal(impulse(4,1).triggered,false);assert.equal(impulse(4,1).voltage,-70);assert.equal(impulse(5,1).voltage,30);assert.equal(impulse(10,1).voltage,30);assert.equal(impulse(10,3).voltage,-80);});
test('all physiology entries have questions and hints',()=>{for(const lab of physiologyLabs){const m=neetEntry(lab.id);assert.ok(m?.question.options[m.question.answer]&&m.hint&&m.focus);}});
