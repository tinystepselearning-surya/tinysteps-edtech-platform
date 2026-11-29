import test from 'node:test';
import assert from 'node:assert/strict';
import {allDrafts,initialDrafts,openingDrafts,secondDrafts,thirdDrafts} from '../packages/academy/content/draft-inventory.ts';
import {academicReference} from '../packages/academy/site/academic-pages.ts';
import {ContentLibrary} from '../packages/academy/content/library.ts';
import {validateReference} from '../packages/academy/knowledge/registry.ts';
import {auditAcademic} from '../scripts/academy-academic-inventory.mjs';
const batch=[...initialDrafts,...openingDrafts,...secondDrafts,...thirdDrafts].filter(d=>d.body.kind==='question');
// Reference calculations independent of the stored prose and answer keys.
const numeric={
 'question-mole':10/40,'question-subset-restrictions':2**3,'question-set-three-count':70-(32+28+25-10-9-8+4),
 'question-composition-value':(3*2-2)**2+1-(3*(2**2+1)-2),
 'question-density-si':1.35*1000,'question-vernier-resolution':1-19/20,'question-reference-error':Math.abs(78.4-80)/80*100,
 'question-oxygen-mass':30*(3*16)/(32+3*16),'question-limiting-product':2*Math.min(7/2,2.5),'question-yield-percentage':28/32*100,
 'question-complex-modulus':Math.hypot(-5,12),'question-complex-product-real':3*2-(-4*5),'question-complex-division-imag':(7+2)/5,
 'question-quadratic-power-sum':5**3-3*3*5,'question-quadratic-conjugate':2**2+3**2,
 'question-motion-signed-distance':18+11,'question-motion-derivative':6*2**2-6*2,
 'question-accel-piecewise':3*4**2/2+(3*4)**2/(2*6),
 'question-accel-reversal':8*2-4*2**2/2+4*3**2/2,'question-projectile-flight':9*(2*15/10),
 'question-projectile-height':6*Math.sqrt(2*20/10),'question-relative-velocity':Math.hypot(8,15),
 'question-bohr-helium-energy':-13.6*2**2,'question-bohr-ionization':13.6/2**2,
 'question-quantum-shell-count':4**2,'question-nitrogen-unpaired':7-4,'question-chromium-ion':24-3-18,
 'question-matrix-entry':3*5+4*(-2),'question-det-triangular':3*(-2)*5,'question-det-triangle':Math.abs(4*3-1*1)/2,
 'question-linear-x':(16+2*2)/(3+2),'question-connected-acceleration':24/(2+4),
 'question-connected-tension':2*20/(3+2),'question-static-friction':Math.min(25,.5*8*10),
 'question-kinetic-acceleration':(35-.3*5*10)/5,'question-collision-velocity':3*6/(3+1),
 'question-bank-angle':10**2/(50*10),'question-carbonate-electrons':4+3*6+2,'question-bond-order-count':(10-6)/2
};
const choices={
 'question-set-count':'4','question-dimensions':'L T⁻²','question-set-difference':'{1,3}',
 'question-equivalence-remainders':'An equivalence relation','question-function-codomain':'Surjective only',
 'question-power-dimensions':'M L² T⁻³','question-sigfig-product':'7.6 cm²','question-drag-scaling':'k is dimensionless but its value is not fixed',
 'question-fixed-composition':'21 g','question-empirical-ratio':'Al₂O₃','question-molecular-multiple':'C₆H₆',
 'question-complex-argument':'−3π/4','question-complex-locus':'(3,−2)','question-quadratic-positive':'k greater than 8',
 'question-circle-accel-direction':'Acceleration points inward','question-photon-transition':'4→1',
 'question-matter-wave-ratio':'Becomes one-third','question-quantum-valid':'(3,2,−2,+1/2)',
 'question-matrix-shape':'2 by 4','question-singular-consistency':'Infinitely many solutions',
 'question-ammonia-shape':'Trigonal pyramidal','question-carbon-dioxide-polarity':'Bond dipoles cancel by symmetry',
 'question-oxygen-magnetism':'Two unpaired electrons','question-hydrogen-bond-water':'Hydrogen bonding between water molecules'
};
test('63 revised question solutions match reference calculations or explicit conceptual expectations',()=>{
 assert.equal(batch.length,63);assert.equal(Object.keys(numeric).length,39);assert.equal(Object.keys(choices).length,24);
 const ids=new Set(batch.map(d=>d.id));assert.deepEqual([...ids].sort(),[...Object.keys(numeric),...Object.keys(choices)].sort());
 const library=new ContentLibrary(academicReference,validateReference);
 const actor={id:'solution-author',role:'author',subjects:['mathematics','physics','chemistry']};
 for(const q of batch){
  library.create(q,actor);assert.ok(q.body.solution.length>=80,q.id);
  assert.deepEqual(allDrafts.find(d=>d.id===q.id),q,q.id+' active catalogue');
  const a=q.body.answer;
  if(a.type==='numeric')assert.ok(Math.abs(Number(a.value)-numeric[q.id])<1e-9,q.id);
  else assert.equal(a.choices.find(c=>c.id===a.correctId).text,choices[q.id],q.id);
 }
 for(const subject of actor.subjects)assert.equal(batch.filter(q=>academicReference.concepts.find(c=>c.id===q.conceptIds[0]).subject===subject).length,21);
 assert.match(batch.find(q=>q.id==='question-bank-angle').body.stem,/steady circular motion/);
 assert.match(batch.find(q=>q.id==='question-oxygen-magnetism').body.stem,/electronic feature.*paramagnetism/);
});
test('editorial enhancement does not alter catalogue counts or add duplicate stems or solutions',()=>{
 const a=auditAcademic();
 assert.equal(a.summary.lessons,180);assert.equal(a.summary.questions,459);assert.equal(a.summary.conceptsWithQuestions,205);
 assert.equal(a.summary.shortSolutionScreen,255);assert.equal(a.summary.exactStemGroups,0);assert.equal(a.summary.exactSolutionGroups,0);
 assert.equal(a.publicationReady,false);
});
