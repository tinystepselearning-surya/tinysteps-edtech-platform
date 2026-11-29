import test from 'node:test';
import assert from 'node:assert/strict';
import {allDrafts,initialDrafts,openingDrafts,secondDrafts,thirdDrafts,fourthDrafts,fifthDrafts,sixthDrafts,seventhDrafts,eighthDrafts,ninthDrafts,tenthDrafts,eleventhDrafts,twelfthDrafts,thirteenthDrafts,phase183Drafts,fourteenthDrafts,fifteenthDrafts,sixteenthDrafts,seventeenthDrafts,eighteenthDrafts,nineteenthDrafts,twentiethDrafts,targetedGapDrafts,assessmentDepthDrafts,phase187b3Drafts} from '../packages/academy/content/draft-inventory.ts';
import {academicReference} from '../packages/academy/site/academic-pages.ts';
import {ContentLibrary} from '../packages/academy/content/library.ts';
import {validateReference} from '../packages/academy/knowledge/registry.ts';
import {inventoryCoverage} from '../packages/academy/assessment/inventory.ts';
import {auditAcademic} from '../scripts/academy-academic-inventory.mjs';
import {buildChapterPathways} from '../packages/academy/resources/chapter-pathways.ts';
const fact=n=>n<2?1:n*fact(n-1);
const choose=(n,k)=>fact(n)/(fact(k)*fact(n-k));
// Independent expected values from question premises, not extracted from answer keys.
const numeric={
 'q-trig-sine-reference':2*Math.sin(Math.PI/6),
 'q-trig-principal-degrees':-30,
 'q-induction-coil-emf':20*.03/.2,
 'q-transformer-primary-current':8*100/400,
 'q-organic-butene-isomers':2,
 'q-organic-carboxyl-count':4+1,
 'q-relation-divisibility-count':4+2+1+1,
 'q-antiderivative-initial-value':2**3-2*2**2+2*2+(5-(1-2+2)),
 'q-em-wavelength-metre':3e8/1.5e8,
 'q-em-magnetic-amplitude':900/3e8*1e6,
 'q-ethane-stagger-angle':360/3/2,
 'q-ethyne-hydrogen-count':3*(6-2)/2,
 'q-calculus-stationary-minimum':Math.min(...[0,2,3].map(x=>x**3-12*x+5)),
 'q-trig-composed-principal':12*Math.acos(Math.cos(5*Math.PI/3))/Math.PI,
 'q-lens-converging-image':1/(1/15-1/30),
 'q-single-slit-width-mm':2*500e-9*2/.0002*1000,
 'q-halogen-aryl-count':1,
 'q-sn1-rate-factor':3,
 'q-sequence-ap-gp-middle':(2*36-36)/2,
 'q-vector-parallelogram-area':3*4,
 'q-photoelectric-stopping-voltage':6-2.5,
 'q-photoelectric-frequency-factor':2.5*2-2,
 'q-ether-carbon-count':1+2,
 'q-acid-pka-ratio':10**(-3)/10**(-5),
 'q-binomial-weighted-coefficients':6*2**5,
 'q-triangle-centroid-line-distance':Math.abs(3*(6/3)+4*(9/3)-3)/5,
 'q-hydrogen-level-energy':-13.6/2**2,
 'q-nuclear-mass-defect-conversion':.04*931.5,
 'q-amine-nh-count':3-3,
 'q-azo-nitrogen-count':2,
 'q-function-composition-fixed':2,
 'q-random-variable-affine-variance':3**2*((0-1)**2+(2-1)**2)/2,
 'q-rectifier-pulse-frequency':2*50,
 'q-nand-or-composition':3,
 'q-peptide-bond-count':8-1,
 'q-dna-duplex-base-count':(1000-2*220)/2,
 'q-complex-modulus-shift':3**2+5**2-(3**2+4**2),
 'q-ellipse-focus-distance':2*Math.sqrt(25-9),
 'q-variance-constant-observations':[2,4,6,8,10].reduce((s,x)=>s+(x-6)**2,0)/5,
 'q-instrument-vernier-corrected':1.2+4*.01-.01,
 'q-sound-resonance-length':400*2*(.62-.19),
 'q-optics-lens-measured-focal':15*30/(15+30),
 'q-practical-yield-percent':100*6.4/8,
 'q-calorimetry-reaction-enthalpy':-200*4*3/1000/.1,
 'q-practical-average-disappearance':(.080-.020)/30,
 'q-gap-si-resistance-exponent':-3,
 'q-gap-particles-ammonia':5*3,
 'q-gap-particles-hydrate':3*(4+5),
 'q-gap-relative-mass-water':2+16,
 'q-gap-relative-mass-calcium-nitrate':40+2*(14+3*16),
 'q-depth-binomial-negative-coefficient':choose(5,3)*2**2*(-1)**3,
 'q-depth-binomial-adjacent-equality':7,
 'q-depth-geometric-means':2*3**2,
 'q-depth-gp-middle-and-ratio':4,
 'q-depth-integral-ftc-variable':1+3**2,
 'q-depth-integral-signed-area':(1*1+2*2)/2,
 'q-depth-torque-oblique':40*.5*Math.sin(Math.PI/6),
 'q-depth-rotation-energy-torque':(1*2)**2/(2*(2*.5**2/2)),
 'q-depth-gravity-altitude-factor':Math.sqrt(9)-1,
 'q-depth-orbit-energy-change':120/2-120/4,
 'q-depth-elastic-extension':100*2/(1e-6*2e11)*1000,
 'q-depth-calorimetry-mixing':(100*80+300*20)/400,
 'q-depth-osmotic-pressure':.25*24,
 'q-depth-colligative-apparent-mass':120/80,
 'q-depth-weak-acid-ph':-Math.log10(Math.sqrt(.1*1e-5)),
 'q-depth-buffer-neutralization':5+Math.log10((.04-.01)/(.02+.01)),
 'q-depth-redox-permanganate':7-2,
 'q-depth-electrolysis-copper-charge':2*965/(2*96500)*64,
 'p187b3-set-membership':4,
 'p187b3-set-representation':Math.floor(3.5)-Math.ceil(-2.5)+1,
 'p187b3-graph-intersections':(6+4)/2+(6-4)/2,
 'p187b3-data-missing-frequency':(2*10+4*30-22*6)/(22-20),
 'p187b3-dimensions-viscosity':-2-(-1),
 'p187b3-unit-speed':90*1000/3600,
 'p187b3-screw-resolution':.5/100*1000,
 'p187b3-measurement-error':100*(.2/20+.2/10),
 'p187b3-amount-mass':.75*(12+2*16),
 'p187b3-empirical-composition':(6.4/16)/.1,
 'p187b3-molecular-mass':180/(12+2+16),
 'p187b3-activation-ratio':-48000/8
};
const mcq={
 'q-trig-tan-period':'π',
 'q-trig-double-angle':'1−2sin²θ',
 'q-trig-domain-cancel':'2sin θ for sin θ nonzero',
 'q-trig-arccos-range':'5π/6',
 'q-induction-lenz':'Downward',
 'q-ac-rms':'100 V',
 'q-ac-series-resonance':'R',
 'q-transformer-power':'1 A',
 'q-organic-aldehyde-name':'Propanal',
 'q-organic-functional-isomers':'Functional-group isomers',
 'q-organic-resonance':'Atom connectivity',
 'q-organic-elimination':'Elimination',
 'q-set-nested-membership':'Both 1 and {1} are elements of A',
 'q-set-builder-square':'{−3,−2,2,3}',
 'q-function-domain-fraction-root':'[1,3)∪(3,∞)',
 'q-graph-absolute-intersections':'Two',
 'q-em-band-order':'Radio, infrared, visible, ultraviolet',
 'q-em-field-direction':'Positive x',
 'q-em-displacement':'Displacement current from changing electric flux',
 'q-em-photon-ratio':'2',
 'q-alkane-substitution-class':'Substitution',
 'q-propene-hbr-orientation':'2-bromopropane',
 'q-aromatic-halogen-direction':'Deactivating and ortho/para directing',
 'q-aromatic-electron-count':'6',
 'q-matrix-parameter-solvability':'k is neither 2 nor −2',
 'q-calculus-intersection-area':'4/3',
 'q-space-lines-orthogonal-separation':'They are skew and distance 3',
 'q-probability-conditional-union':'2/7',
 'q-telescope-normal-adjustment':'20',
 'q-young-fringe-ratio':'3/4',
 'q-polarizer-three-axes':'20 W/m²',
 'q-halogen-bond-structure':'Chlorobenzene',
 'q-sn2-kinetic-ratio':'6',
 'q-sn1-intermediate':'Carbocation',
 'q-aryl-sn2-reason':'Backside attack geometry and conjugation disfavour ordinary SN2',
 'q-binomial-even-coefficients':'128',
 'q-ode-separable-initial':'3e',
 'q-circle-line-tangent':'3x+4y=25',
 'q-quadratic-conjugate-coefficients':'x²−4x+13',
 'q-photoelectric-intensity':'Remains unchanged',
 'q-electron-voltage-ratio':'2',
 'q-matter-wave-energy-mass':'1/2',
 'q-alcohol-secondary-structure':'Propan-2-ol',
 'q-carbonyl-reduction-product':'Butan-2-ol',
 'q-acid-inductive-position':'2-chlorobutanoic acid compared with 4-chlorobutanoic acid',
 'q-phenol-conjugate-base':'Phenoxide conjugate base has resonance stabilisation',
 'q-permutation-adjacent-block':'240',
 'q-arithmetic-mean-insertion':'128',
 'q-linear-ode-exponential-solution':'2+3e^(−2x)',
 'q-trig-arcsin-double-angle':'π/6',
 'q-rutherford-scattering-evidence':'A small fraction underwent large deflection',
 'q-hydrogen-balmer-energy':'2 to 1',
 'q-binding-energy-per-nucleon':'A',
 'q-nuclear-radius-ratio':'2',
 'q-amine-nitrogen-groups':'CH₃NHCH₂CH₃',
 'q-aniline-lone-pair-basicity':'Its nitrogen lone pair is delocalised into the ring',
 'q-diazonium-azo-linkage':'–N=N–',
 'q-diazonium-substitution-coupling':'Substitution may release N₂; coupling retains the nitrogen pair',
 'q-set-power-intersection':'8',
 'q-piecewise-continuity-limit':'4',
 'q-integral-substitution-bounds':'ln 2',
 'q-relation-parity-equivalence':'{1,3,5} and {2,4}',
 'q-junction-forward-bias':'p side at higher potential',
 'q-photodiode-device-role':'Photodiode',
 'q-zener-regulator-function':'Rated Zener reverse-breakdown region',
 'q-logic-nand-tied':'NOT A',
 'q-sucrose-hydrolysis-products':'Glucose and fructose',
 'q-protein-denaturation-structure':'Loss of native folding with primary sequence retained',
 'q-rna-nucleotide-sugar':'Ribose and uracil',
 'q-vitamin-hormone-classification':'K fat-soluble; C water-soluble; insulin hormone',
 'q-committee-conditional-count':'40',
 'q-geometric-tail-fraction':'1/9',
 'q-plane-equidistant-locus':'x−2y=−3',
 'q-set-complement-cardinality':'10',
 'q-quadratic-shifted-root-sum':'x²−9x+20',
 'q-mechanics-damped-energy-ratio':'1/9',
 'q-fluid-capillary-radius-ratio':'3',
 'q-electronics-ohmic-curve':'An ohmic resistor',
 'q-instrument-negative-zero':'2.60 mm',
 'q-organic-reported-acid-test':'Ethanoic acid',
 'q-titration-equivalence-ratio':'2:1',
 'q-salt-ionic-product':'Precipitation favoured',
 'q-colloid-scattering-evidence':'Consistent with particle scattering, not a unique identity test',
 'q-practical-yield-purity':'Retained solvent or impurities may inflate mass',
 'q-gap-si-base-unit':'kilogram',
 'q-gap-si-pressure':'kg m⁻¹ s⁻²',
 'q-gap-matter-element':'Pure nitrogen gas',
 'q-gap-matter-solution':'Homogeneous mixture',
 'q-gap-matter-separation':'Filter first, then evaporate the filtrate',
 'q-gap-particles-coefficient':'Three molecules containing three carbon and six oxygen atoms in total',
 'q-gap-relative-mass-isotopes':'10.8',
 'q-gap-newton-third-law':"The book's downward contact force on the table",
 'q-gap-friction-static':'8 N',
 'q-gap-work-perpendicular':'0 J',
 'q-gap-collision-inelastic':'24 J',
 'q-gap-chem-thermo-first-law':'+110 J',
 'q-gap-chem-gibbs-temperature':'400 K',
 'q-depth-binomial-index':'Fourth',
 'q-depth-binomial-evaluation':'3⁵',
 'q-depth-means-comparison':'A is greater than G',
 'q-depth-ap-sum-function':'6n−1',
 'q-depth-antiderivative-family':'3x²+C',
 'q-depth-integration-partial-fraction':'(1/2)(1/x−1/(x+2))',
 'q-depth-com-origin-shift':'It increases by 2 m',
 'q-depth-inertia-radius-gyration':'4',
 'q-depth-gravity-shell-potential':'Field is zero and potential is a negative constant',
 'q-depth-orbit-escape-speed':'It is √2 times the orbital speed',
 'q-depth-hydrostatic-equal-depth':'The pressures are equal',
 'q-depth-capillary-depression':'A depression',
 'q-depth-raoult-deviation':'It is higher',
 'q-depth-vapour-enrichment':'2/3',
 'q-depth-equilibrium-pressure':'Toward ammonia',
 'q-depth-equilibrium-henry':'It doubles',
 'q-depth-salt-bridge-role':'Maintain charge balance by ion migration',
 'q-depth-kohlrausch-limit':'126'
};
const priorB1=new Set(['q-refraction-critical-angle','q-matter-wave-momentum','q-bridge-resistance-observation']);
const remaining=[fourteenthDrafts,fifteenthDrafts,sixteenthDrafts,seventeenthDrafts,eighteenthDrafts,nineteenthDrafts,twentiethDrafts,targetedGapDrafts,assessmentDepthDrafts].flat().filter(d=>d.body.kind==='question'&&!priorB1.has(d.id));
const newItems=phase187b3Drafts;
const phaseB3End=allDrafts.findIndex(d=>d.id===newItems[0].id)+newItems.length;
const phaseB3Catalogue=allDrafts.slice(0,phaseB3End);
test('Phase 18.7B.3 checks remaining 183 legacy keys plus 12 new concept items',()=>{
 assert.equal(remaining.length,183);assert.equal(newItems.length,12);
 const items=[...remaining,...newItems];
 assert.deepEqual(items.map(d=>d.id).sort(),[...Object.keys(numeric),...Object.keys(mcq)].sort());
 const library=new ContentLibrary(academicReference,validateReference),actor={id:'p187b3-author',role:'author',subjects:['mathematics','physics','chemistry']};
 for(const d of items){library.create(d,actor);const a=d.body.answer;
 if(a.type==='numeric')assert.ok(Math.abs(Number(a.value)-numeric[d.id])<1e-9,d.id);
 else assert.equal(a.choices.find(c=>c.id===a.correctId).text,mcq[d.id],d.id);}
});
test('targeted depth expansion resolves exactly 12 prior single-question concepts',()=>{
 const prefix=phaseB3Catalogue.slice(0,-newItems.length),before=inventoryCoverage(academicReference,prefix),after=inventoryCoverage(academicReference,phaseB3Catalogue);
 assert.equal(before.total.total,459);assert.equal(after.total.total,471);
 assert.equal(before.concepts.filter(c=>c.total===1).length,46);
 assert.equal(after.concepts.filter(c=>c.total===1).length,34);
 assert.equal(new Set(newItems.flatMap(d=>d.conceptIds)).size,12);
 for(const d of newItems){const id=d.conceptIds[0];assert.equal(before.concepts.find(c=>c.id===id).total,1,id);assert.equal(after.concepts.find(c=>c.id===id).total,2,id);}
 for(const subject of ['mathematics','physics','chemistry'])assert.equal(newItems.filter(d=>academicReference.concepts.find(c=>c.id===d.conceptIds[0]).subject===subject).length,4);
 assert.equal(after.concepts.filter(c=>c.subject==='mathematics'&&c.total===1).length,0);
 const pathways=buildChapterPathways(academicReference,allDrafts);
 for(const d of newItems)assert.ok(pathways.some(p=>p.practice.some(g=>g.questionIds.includes(d.id))),d.id);
});
test('catalogue-wide length screens clear without academic certification or new lesson counts',()=>{
 const a=auditAcademic();assert.equal(a.summary.questions,628);assert.equal(a.summary.lessons,180);
 assert.equal(a.summary.shortSolutionScreen,0);assert.equal(a.questions.reduce((s,q)=>s+q.shortRationaleCount,0),0);
 assert.equal(a.summary.exactStemGroups,0);assert.equal(a.summary.exactSolutionGroups,0);assert.equal(a.summary.duplicateChoiceQuestions,0);
 assert.equal(a.summary.conceptsWithQuestions,205);assert.equal(a.priority.singleQuestionConcepts.length,0);
 assert.equal(a.facultyApproved,false);assert.equal(a.currentCycleVerified,false);assert.equal(a.publicationReady,false);
});

test('all 471 Phase 18.7B.3 question IDs are partitioned by the documented expected-answer suites',()=>{
 const prior=[initialDrafts,openingDrafts,secondDrafts,thirdDrafts,fourthDrafts,fifthDrafts,sixthDrafts,seventhDrafts,eighthDrafts,ninthDrafts,tenthDrafts,eleventhDrafts,twelfthDrafts,thirteenthDrafts,phase183Drafts].flat().filter(d=>d.body.kind==='question').map(d=>d.id).concat([...priorB1]);
 assert.equal(prior.length,276);
 const covered=[...prior,...remaining.map(d=>d.id),...newItems.map(d=>d.id)];
 assert.equal(covered.length,471);assert.equal(new Set(covered).size,471);
 assert.deepEqual(covered.sort(),phaseB3Catalogue.filter(d=>d.body.kind==='question').map(d=>d.id).sort());
});
