import test from 'node:test';
import assert from 'node:assert/strict';
import {allDrafts,fifthDrafts,sixthDrafts,seventhDrafts} from '../packages/academy/content/draft-inventory.ts';
import {academicReference} from '../packages/academy/site/academic-pages.ts';
import {chapterPages} from '../packages/academy/site/knowledge-pages.ts';
import {ContentLibrary} from '../packages/academy/content/library.ts';
import {validateReference} from '../packages/academy/knowledge/registry.ts';
import {formulaDirectory} from '../packages/academy/resources/revision.ts';
import {complexPlane} from '../packages/academy/content/advanced-visuals.ts';
import {auditAcademic} from '../scripts/academy-academic-inventory.mjs';
// Independent computations from the problem premises; not read from stored answers.
const fact=n=>n<2?1:n*fact(n-1);
const choose=(n,r)=>fact(n)/(fact(r)*fact(n-r));
const numeric={
 'question-binomial-cubic':choose(6,3)*2**3,
 'question-binomial-middle':choose(8,4),
 'question-binomial-reciprocal':choose(4,3)*2**3,
 'question-binomial-odd-sum':Array.from({length:11},(_,r)=>r%2?choose(10,r):0).reduce((a,b)=>a+b,0),
 'question-rotation-cm':(1*0+3*8)/(1+3),
 'question-rotation-beam':100*2/5,
 'question-rotation-angular-speed':8*5/4,
 'question-rotation-momentum':8*3/2,
 'question-solution-dilution':1.5*.100/.300,
 'question-solution-molality':.4/.2,
 'question-solution-raoult':.4*100+.6*50,
 'question-solution-freezing':6/(.6/2*.2),
 'question-ap-term-difference':(29-9)/(8-3),
 'question-ap-sum-twelve':Array.from({length:12},(_,i)=>7+3*i).reduce((a,b)=>a+b,0),
 'question-gp-finite-sum':Array.from({length:6},(_,i)=>2*2**i).reduce((a,b)=>a+b,0),
 'question-gp-constant-sum':1-6/24,
 'question-means-insert':2+2*(22-2)/4,
 'question-gravity-height':16/2**2,
 'question-gravity-escape':Math.sqrt(2*200),
 'question-gravity-potential-change':2*90*(1-1/3),
 'question-orbit-period-ratio':Math.sqrt(4**3),
 'question-equilibrium-reverse':1/5,
 'question-acid-strong-ph':-Math.log10(.0001),
 'question-buffer-ratio-ph':5+Math.log10(10),
 'question-solubility-stoich':Math.cbrt(4e-6/4),
 'question-limit-factor':5+5,
 'question-limit-radian':4/2,
 'question-continuity-parameter':3*2+2,
 'question-chain-rule-value':2*(3*1+1)*3,
 'question-derivative-minimum':4**2-8*4+19,
 'question-elastic-stress':200/.0001,
 'question-hydrostatic-pressure':1000*10*2,
 'question-ideal-pipe-speed':2/(1/3),
 'question-surface-drop-pressure':2*.05/.001,
 'question-thermal-heat':2*400*5,
 'question-redox-sulfur':-2-4*(-2),
 'question-cell-voltage':.50-(-.20),
 'question-conductivity-molar':.4/20,
 'question-faraday-deposition':.6/3
};
const mcq={
 'question-binomial-number':'10',
 'question-binomial-alternating':'0',
 'question-rotation-axis':'I+Md²',
 'question-rotation-roll':'1/2',
 'question-solution-temperature':'Molality',
 'question-solution-factor':'3',
 'question-gp-convergence':'−0.5',
 'question-gravity-interior':'1/2',
 'question-orbit-energy':'−K',
 'question-equilibrium-direction':'Forward',
 'question-equilibrium-catalyst':'Time to approach equilibrium',
 'question-continuity-corner':'Continuous but not differentiable',
 'question-bernoulli-assumptions':'Decreases',
 'question-redox-agent':'Zn',
 'question-cell-nernst-direction':'Decreases',
 'q-matter-wave-momentum':'Becomes one-third',
 'q-refraction-critical-angle':'60°',
 'q-bridge-resistance-observation':'12 Ω'
};
const extra=['q-matter-wave-momentum','q-refraction-critical-angle','q-bridge-resistance-observation'];
const ids=[...fifthDrafts,...sixthDrafts,...seventhDrafts].filter(d=>d.body.kind==='question').map(d=>d.id).concat(extra);
test('Phase 18.7B: 57 distinct re-solved questions agree with explicit expected keys and have developed reasoning',()=>{
 assert.equal(ids.length,57);assert.equal(new Set(ids).size,57);
 assert.equal(Object.keys(numeric).length,39);assert.equal(Object.keys(mcq).length,18);
 assert.deepEqual(ids.slice().sort(),[...Object.keys(numeric),...Object.keys(mcq)].sort());
 const library=new ContentLibrary(academicReference,validateReference);
 const actor={id:'phase187b-author',role:'author',subjects:['mathematics','physics','chemistry']};
 for(const id of ids){const d=allDrafts.find(q=>q.id===id);library.create(d,actor);assert.ok(d.body.solution.length>=80,id);const a=d.body.answer;
 if(a.type==='numeric')assert.ok(Math.abs(Number(a.value)-numeric[id])<1e-9,id);
 else {assert.equal(a.choices.find(c=>c.id===a.correctId).text,mcq[id],id);assert.ok(a.choices.every(c=>c.rationale.trim().length>=30),id);}}
 assert.ok(Math.abs(1/Math.sqrt(9)-1/3)<1e-12);
 assert.ok(60>Math.asin(1/1.5)*180/Math.PI);
 assert.equal(8*60/(100-60),12);
 assert.match(allDrafts.find(d=>d.id==='q-matter-wave-momentum').body.stem,/kinetic energy to nine times/);
 assert.match(allDrafts.find(d=>d.id==='q-bridge-resistance-observation').body.stem,/uniform 100 cm wire/);
 assert.match(allDrafts.find(d=>d.id==='question-rotation-axis').body.stem,/axis through its centre of mass/);
 assert.match(allDrafts.find(d=>d.id==='q-refraction-critical-angle').body.stem,/which listed incidence angle/);
});
test('canonical revision entries and signed-zero Argand branch are corrected',()=>{
 const formulas=formulaDirectory(chapterPages),byId=id=>formulas.find(f=>f.id===id);
 assert.equal(formulas.length,243);
 assert.match(byId('jm26-chemistry-06:0').expression,/Q below K: forward; Q above K: reverse; Q = K: equilibrium/);
 assert.match(byId('jm26-mathematics-11:3').condition,/nonobtuse/);
 assert.match(byId('jm26-chemistry-03:2').expression,/Approximate/);
 assert.equal(complexPlane(-1,-0).argument,180);assert.equal(complexPlane(-1,0).argument,180);
 assert.equal(complexPlane(1,-0).argument,0);assert.equal(complexPlane(0,-0).argument,null);
});
test('quality screens improve while inventory, scoring formats and historical review status remain unchanged',()=>{
 const report=auditAcademic();
 assert.equal(report.summary.questions,459);assert.equal(report.summary.lessons,180);
 assert.equal(report.summary.conceptsWithQuestions,205);assert.equal(report.summary.shortSolutionScreen,105);
 assert.equal(report.questions.filter(q=>q.shortRationaleCount>0).length,105);
 assert.equal(report.questions.reduce((n,q)=>n+q.shortRationaleCount,0),312);
 assert.equal(report.summary.exactStemGroups,0);assert.equal(report.summary.exactSolutionGroups,0);
 assert.equal(report.summary.duplicateChoiceQuestions,0);
 assert.equal(report.publicationReady,false);assert.equal(report.currentCycleVerified,false);
});
