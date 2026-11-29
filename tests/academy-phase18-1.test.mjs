import test from 'node:test';
import assert from 'node:assert/strict';
import {fourthDrafts,allDrafts} from '../packages/academy/content/draft-inventory.ts';
import {academicReference} from '../packages/academy/site/academic-pages.ts';
import {ContentLibrary} from '../packages/academy/content/library.ts';
import {validateReference} from '../packages/academy/knowledge/registry.ts';
import {auditAcademic} from '../scripts/academy-academic-inventory.mjs';
const fact=n=>n<2?1:n*fact(n-1);
const choose=(n,r)=>fact(n)/(fact(r)*fact(n-r));
const expected={
 'question-count-password':6*5*4,
 'question-count-even':Array.from({length:900},(_,i)=>i+100).filter(n=>n%2===0&&[...String(n)].every(d=>Number(d)<=4)&&new Set(String(n)).size===3).length,
 'question-perm-block':fact(6)*2,
 'question-perm-repeat':fact(5)/(fact(2)*fact(2)),
 'question-perm-circle':fact(5)-2*fact(4),
 'question-comb-committee':choose(8,3),
 'question-comb-categories':choose(5,2)**2,
 'question-comb-exclusion':choose(10,4)-choose(8,4),
 'question-work-angled':20*5/2,
 'question-work-variable':2*(3**2-1**2),
 'question-power-dot':3*2+4*(-1),
 'question-energy-friction':-30-(-80),
 'question-spring-storage':300*.2**2/2,
 'question-circle-bottom':5*10*3,
 'question-collision-loss':3*4**2/2-4*(3*4/4)**2/2,
 'question-collision-restitution':.6*10,
 'question-thermo-sign':500-200,
 'question-thermo-compression':-150+230,
 'question-hess-cycle':-(-45+20),
 'question-formation-enthalpy':-90-(-10+2*(-25)),
 'question-enthalpy-gas':-50+2*2.5,
 'question-gibbs-temperature':15-300*70/1000,
 'question-gibbs-threshold':48/(120/1000),
 'question-gibbs-negative-entropy':-40-500*(-60)/1000
};
test('Phase 18.1: fourth batch 24 worked answers match reference calculations and existing catalogue',()=>{
 const questions=fourthDrafts.filter(d=>d.body.kind==='question');
 assert.equal(questions.length,24);
 assert.deepEqual(questions.map(q=>q.id).sort(),Object.keys(expected).sort());
 const library=new ContentLibrary(academicReference,validateReference);
 const actor={id:'phase18-author',role:'author',subjects:['mathematics','physics','chemistry']};
 for(const q of questions){
  library.create(q,actor);
  assert.equal(q.body.answer.type,'numeric',q.id);
  assert.ok(Math.abs(Number(q.body.answer.value)-expected[q.id])<1e-9,q.id);
  assert.ok(q.body.solution.length>=80,q.id);
  assert.deepEqual(allDrafts.find(d=>d.id===q.id),q);
 }
 for(const subject of actor.subjects)assert.equal(questions.filter(q=>academicReference.concepts.find(c=>c.id===q.conceptIds[0]).subject===subject).length,8);
 assert.match(questions.find(q=>q.id==='question-enthalpy-gas').body.stem,/ideal gases/);
});
test('Phase 18.1: preserve academic inventory and reduce the short-solution screen without duplicates',()=>{
 const {summary,publicationReady,currentCycleVerified}=auditAcademic();
 assert.equal(summary.lessons,180);assert.equal(summary.questions,459);
 assert.equal(summary.conceptsWithQuestions,205);assert.equal(summary.shortSolutionScreen,105);
 assert.equal(summary.exactStemGroups,0);assert.equal(summary.exactSolutionGroups,0);
 assert.equal(publicationReady,false);assert.equal(currentCycleVerified,false);
});
