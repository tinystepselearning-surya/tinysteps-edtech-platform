import test from 'node:test';
import assert from 'node:assert/strict';
import {allDrafts,eighthDrafts,ninthDrafts,tenthDrafts,eleventhDrafts,twelfthDrafts,thirteenthDrafts} from '../packages/academy/content/draft-inventory.ts';
import {academicReference} from '../packages/academy/site/academic-pages.ts';
import {ContentLibrary} from '../packages/academy/content/library.ts';
import {validateReference} from '../packages/academy/knowledge/registry.ts';
import {auditAcademic} from '../scripts/academy-academic-inventory.mjs';
// Expected values derived from the question premises, not from stored keys.
const numeric={
 'question-integral-polynomial-value':2**3,
 'question-integral-substitution-value':((2**2+1)**2-1)/2,
 'question-integral-odd-symmetry':(3**6-(-3)**6)/6,
 'question-integral-area-lines':4*12/2,
 'question-integral-area-parabola':3*(16-16/3),
 'question-thermal-first-law':400-150,
 'question-thermal-isobaric-work':100000*.002,
 'question-thermal-engine-efficiency':100*(500-300)/500,
 'question-thermal-carnot-limit':100*(1-320/800),
 'question-kinetics-initial-order':Math.log2(8),
 'question-kinetics-zero-order-time':.8/.02,
 'question-kinetics-half-lives':.64/2**4,
 'question-kinetics-arrhenius-slope':7500*8,
 'question-ode-highest-order':3,
 'question-ode-separation-value':2*2**3+2,
 'question-ode-linear-initial-slope':12-3*2,
 'question-gas-fixed-temperature':100*6/3,
 'question-gas-number-law':4800/(8*300),
 'question-gas-rms-ratio':Math.sqrt(800/200),
 'question-gas-monatomic-cv':1.5*8*50,
 'question-gas-diatomic-gamma':(5+2)/5,
 'question-periodic-phosphorus-group':10+2+3,
 'q-coordinate-distance':Math.hypot(4-(-2),9-1),
 'q-coordinate-normal':Math.abs(3*2+4*3-3)/Math.hypot(3,4),
 'q-coordinate-circle-intersection':2+Math.sqrt(25),
 'q-shm-angular-frequency':Math.sqrt(50/2),
 'q-shm-energy':200*(.2**2-.1**2)/2,
 'q-wave-pipe-resonance':3*340/(4*.5),
 'q-pblock-oxidation':-3*(-2),
 'q-space-distance':Math.hypot(3-1,2-(-1),8-2),
 'q-space-skew-separation':Math.abs(-2*4)/2,
 'q-electrostatic-force':9e9*2e-6*8e-6/.2**2,
 'q-capacitor-series-energy':(1/(1/4+1/12))*20**2/2,
 'q-transition-d-count':6-1,
 'q-transition-dichromate-electrons':.5*2*(6-3),
 'q-vector-resultant':Math.hypot(3-3,-2+5,1+3),
 'q-vector-triangle-area':2*5/2,
 'q-current-charge':.4*25,
 'q-cell-load-power':(15/(2+3))**2*3,
 'q-coordination-number':2*2+2,
 'q-crystal-low-spin':0,
 'q-data-weighted-mean':(2+4*2+8)/4,
 'q-random-expectation':0*.2+2*.5+4*.3,
 'q-magnetic-wire-field':4*Math.PI*1e-7*10/(2*Math.PI*.2)*1e6,
 'q-meter-series-resistance':6/.002-80,
 'q-organic-carbon-percent':100*(.44*12/44)/.4,
 'q-organic-oxygen-difference':100-40-6
};
const mcq={
 'question-integral-parts-choice':'(x−1)eˣ+C',
 'question-thermal-equilibrium-law':'A and B are in thermal equilibrium',
 'question-thermal-adiabatic-condition':'No heat transfer',
 'question-kinetics-order-units':'s⁻¹',
 'question-kinetics-first-order-graph':'ln([A]/[A]₀)',
 'question-ode-degree-polynomial':'3',
 'question-ode-equilibrium-solution':'y=2',
 'question-ode-homogeneous-substitution':'y=x(ln|x|+C)',
 'question-gas-mean-energy':'Translational kinetic energy',
 'question-periodic-modern-order':'Atomic number',
 'question-periodic-isoelectronic-size':'Al³⁺',
 'question-periodic-ionization-exception':'B loses a 2p electron',
 'question-periodic-affinity-exception':'Chlorine',
 'question-periodic-electronegativity':'Attracting shared electron density',
 'q-coordinate-section':'(6,6)',
 'q-coordinate-circumcentre':'(4,3)',
 'q-coordinate-conic':'Hyperbola, 5',
 'q-shm-phase':'Speed zero; acceleration negative and maximum in magnitude',
 'q-wave-direction':'Negative x, 5 m/s',
 'q-wave-beat-harmonic':'4 Hz',
 'q-pblock-group':'Group 17',
 'q-pblock-inert-pair':'Pb(II) compared with Pb(IV)',
 'q-pblock-hydrogen-bond':'Water forms strong intermolecular hydrogen bonds',
 'q-pblock-multiple-bonds':'Compact 2p orbitals overlap effectively for π bonding',
 'q-pblock-compare':'Compact 2p orbitals help explain multiple bonding; heavier-element lower oxidation states may be favoured by the inert-pair trend',
 'q-space-section':'(6,5,2)',
 'q-space-angle':'60°',
 'q-space-fixed-coordinate':'(2,5,0)',
 'q-space-skew-criterion':'They are skew with perpendicular directions',
 'q-electrostatic-field-sign':'Toward the source',
 'q-electrostatic-flux':'Zero',
 'q-electrostatic-work':'+120 μJ',
 'q-capacitor-isolated-dielectric':'Q unchanged, V/3, U/3',
 'q-transition-definition':'Zn',
 'q-transition-magnetic':'√35 BM',
 'q-transition-permanganate-medium':'5 and 3',
 'q-inner-transition-contraction':'Imperfect 4f shielding and lanthanoid contraction',
 'q-vector-unit':'(−3/5,4/5,0)',
 'q-vector-dot-angle':'90°',
 'q-vector-projection':'−6',
 'q-vector-normal':'(2,5,−4)',
 'q-resistance-geometry':'1',
 'q-dc-parallel':'4 Ω',
 'q-dc-junction':'4 A',
 'q-cell-energy-loss':'80 J',
 'q-coordination-oxidation':'+3',
 'q-coordination-linkage':'Linkage',
 'q-coordination-fac-mer':'Mer only',
 'q-crystal-spin-compare':'5 and 1',
 'q-data-scale-variance':'36',
 'q-probability-union':'0.7',
 'q-probability-bayes':'0.75',
 'q-probability-independent':'0.3',
 'q-magnetic-material-sign':'Diamagnetic',
 'q-magnetic-charge-force':'Zero',
 'q-magnetic-coil-ratio':'Unchanged',
 'q-magnetic-loop-torque':'90°',
 'q-organic-sublimation':'Sublimation',
 'q-organic-fractional':'Fractional distillation',
 'q-organic-hydrogen-percent':'10%',
 'q-organic-vacuum-distillation':'Reduced-pressure distillation'
};
const batches=[eighthDrafts,ninthDrafts,tenthDrafts,eleventhDrafts,twelfthDrafts,thirteenthDrafts];
const questions=batches.flat().filter(d=>d.body.kind==='question');
test('Phase 18.7B.2: all 108 selected questions match explicit expected results and pass schema',()=>{
 assert.equal(questions.length,108);
 assert.equal(Object.keys(numeric).length,47);assert.equal(Object.keys(mcq).length,61);
 assert.deepEqual(questions.map(d=>d.id).sort(),[...Object.keys(numeric),...Object.keys(mcq)].sort());
 const library=new ContentLibrary(academicReference,validateReference);
 const actor={id:'phase187b2-author',role:'author',subjects:['mathematics','physics','chemistry']};
 for(const d of questions){library.create(d,actor);assert.deepEqual(allDrafts.find(q=>q.id===d.id),d);assert.ok(d.body.solution.trim().length>=80,d.id);const a=d.body.answer;
 if(a.type==='numeric')assert.ok(Math.abs(Number(a.value)-numeric[d.id])<1e-9,d.id);
 else {assert.equal(a.choices.find(c=>c.id===a.correctId).text,mcq[d.id],d.id);assert.ok(a.choices.every(c=>c.rationale.trim().length>=30),d.id);}}
 for(const batch of batches)assert.equal(batch.filter(d=>d.body.kind==='question').length,18);
 for(const subject of actor.subjects)assert.equal(questions.filter(d=>academicReference.concepts.find(c=>c.id===d.conceptIds[0]).subject===subject).length,36);
});
test('Phase 18.7B.2: clarify assumptions and preserve selected-answer rationale alignment',()=>{
 const byId=id=>allDrafts.find(d=>d.id===id).body;
 assert.match(byId('question-gas-fixed-temperature').stem,/ideal gas/);
 assert.match(byId('question-thermal-isobaric-work').stem,/quasistatically/);
 assert.match(byId('q-capacitor-isolated-dielectric').stem,/parallel-plate/);
 assert.match(byId('q-wave-beat-harmonic').stem,/fixed at both ends/);
 const vector=byId('q-vector-normal').answer,shm=byId('q-shm-phase').answer;
 assert.match(vector.choices.find(c=>c.id===vector.correctId).rationale,/component expansion/);
 assert.match(shm.choices.find(c=>c.id===shm.correctId).rationale,/positive turning point/);
});
test('Phase 18.7B.2: exact quality screens improve without changing scored inventory',()=>{
 const a=auditAcademic();assert.equal(a.summary.questions,459);assert.equal(a.summary.lessons,180);
 assert.equal(a.summary.shortSolutionScreen,105);assert.equal(a.questions.filter(q=>q.shortRationaleCount>0).length,105);
 assert.equal(a.questions.reduce((n,q)=>n+q.shortRationaleCount,0),312);
 assert.equal(a.summary.exactStemGroups,0);assert.equal(a.summary.exactSolutionGroups,0);assert.equal(a.summary.duplicateChoiceQuestions,0);
 assert.equal(a.summary.conceptsWithQuestions,205);assert.equal(a.summary.conceptsWithOneQuestion,46);
 assert.equal(a.currentCycleVerified,false);assert.equal(a.facultyApproved,false);assert.equal(a.publicationReady,false);
});

test('cross-subject lexical advisory and single-question queue reconcile the entire catalogue',()=>{
 const a=auditAcademic(),bySubject=a.subjects.map(s=>s.total);
 const expectedPairs=bySubject[0]*bySubject[1]+bySubject[0]*bySubject[2]+bySubject[1]*bySubject[2];
 assert.equal(a.duplicateScreen.crossSubjectPairs,expectedPairs);
 assert.ok(a.duplicateScreen.crossSubjectEligiblePairs<=expectedPairs);
 assert.equal(a.priority.singleQuestionConcepts.length,46);
 for(const c of a.priority.singleQuestionConcepts){assert.equal(c.questionIds.length,1);assert.ok(c.lessonIds.length);assert.ok(c.unitIds.length);assert.ok(allDrafts.find(d=>d.id===c.questionIds[0]).conceptIds.includes(c.id));}
 const math=allDrafts.find(d=>d.body.kind==='question'&&academicReference.concepts.find(c=>c.id===d.conceptIds[0]).subject==='mathematics');
 const physics=allDrafts.find(d=>d.body.kind==='question'&&academicReference.concepts.find(c=>c.id===d.conceptIds[0]).subject==='physics');
 const stem='A hypothetical synthetic comparison item describes a quantity under fixed conditions and asks for its measured value';
 const synthetic=[{...structuredClone(math),id:'cross-screen-math',body:{...math.body,stem}},{...structuredClone(physics),id:'cross-screen-physics',body:{...physics.body,stem:stem+' today'}}];
 const s=auditAcademic({drafts:synthetic,models:[],experiments:[]});
 assert.equal(s.duplicateScreen.crossSubjectPairs,1);
 assert.equal(s.duplicateScreen.crossSubjectNearStems.length,1);
 assert.deepEqual(s.duplicateScreen.crossSubjectNearStems[0].ids,['cross-screen-math','cross-screen-physics']);
 assert.equal(s.duplicateScreen.nearStems.length,0);
});
