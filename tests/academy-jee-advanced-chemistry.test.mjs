import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {auditChemistry} from '../packages/academy/advanced/chemistry-audit.mjs';
import {scoreAdvanced} from '../packages/academy/advanced/scoring.mjs';
const load=p=>JSON.parse(readFileSync(new URL('../packages/academy/advanced/'+p,import.meta.url),'utf8'));
const batch=load('chemistry-drafts.json'),registry=load('syllabus-registry-2026.json');
test('all historical Chemistry chapter divisions represented with traceable draft resources',()=>{
 const a=auditChemistry(batch,registry);assert.equal(a.chapterCount,37);assert.equal(a.lessons,37);assert.equal(a.questions,82);assert.deepEqual(a.counts,{"numeric":25,"single-choice":20,"multiple-correct":37});assert.equal(a.objectiveCount+a.unlinkedObjectives.length,111);assert.equal(a.publicationReady,false);
});
test('rejects malformed provenance, missing chapters, wrong concept links, duplicate stems and false approval',()=>{
 for(const mutate of [b=>b.lessons.pop(),b=>b.questions[0].conceptIds=['ja26-physics-rotation-01'],b=>b.lessons[0].sourcePages=[16],b=>b.publicationReady=true,b=>b.questions[0].review='approved',b=>b.questions[1].stem=b.questions[0].stem]){
  const b=structuredClone(batch);mutate(b);assert.throws(()=>auditChemistry(b,registry));
 }
});
test('recompute numerical keys from stated values',()=>{
 const expected={stoichiometry:4*.75*2*.8,'gas-liquid':Math.sqrt((400/8)/(900/18)),atomic:13.6*4*(1-1/4),bonding:2-2/2,thermo:24000/80,equilibrium:(6e-8/.01)/(2e-8/.02),electrochem:.3*.8/2*1000,kinetics:18/3,solids:8*.98,solutions:(1+2*.6)*2*.1,surfaces:Math.sqrt(9),'p-block':1+2+3,'d-block':.2+2*.1,coordination:5*(5+2),metallurgy:.9/3,alkanes:2,biomolecules:7-1};
 const challenge={stoichiometry:Math.min(.5,.8/2)*.9*3*.75*1000,thermo:(-40+10)*1000/-60,equilibrium:5+Math.log10((.01+.01)/(.03-.01)),electrochem:(.8-.0592/2*4)*1000,kinetics:(1/4-1/16)*100,solids:Math.round((7/8)/1.05**3*1000)/1000,solutions:(.1+.2*(1+.5))*2,coordination:4*(4+2)};
 const all=[...Object.entries(expected).map(([slug,n])=>['ja-c-'+slug+'-numeric',n]),...Object.entries(challenge).map(([slug,n])=>['ja-c-'+slug+'-challenge',n])];
 assert.equal(all.length,batch.questions.filter(q=>q.format==='numeric').length);
 for(const [id,n] of all){const q=batch.questions.find(q=>q.id===id);assert.ok(q,id);assert.ok(Math.abs(Number(q.correct)-n)<1e-8,id);}
});
test('choice scoring and option-position variation',()=>{
 const keys=new Set();
 for(const q of batch.questions.filter(q=>q.format!=='numeric')){
  const multi=q.format==='multiple-correct',rule={full:4,wrong:-2,blank:0,partialPerCorrect:multi?1:0};
  assert.equal(scoreAdvanced(q,q.correct,rule).points,4);assert.equal(scoreAdvanced(q,null,rule).points,0);
  const wrong=q.options.find(o=>!q.correct.includes(o.id));assert.ok(wrong);assert.equal(scoreAdvanced(q,[wrong.id],rule).points,-2);
  if(multi){assert.equal(scoreAdvanced(q,[q.correct[0]],rule).points,1);keys.add(q.correct.join(''));}
 }
 assert.ok(keys.size>=6);
 assert.deepEqual([...new Set(batch.questions.filter(q=>q.format==='multiple-correct').map(q=>q.correct.length))].sort(),[2,3]);
});
