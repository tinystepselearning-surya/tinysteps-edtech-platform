import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {draftBank} from '../packages/academy/advanced/assessment-bank.ts';
import {validateItem,scoreAdvanced} from '../packages/academy/advanced/scoring.mjs';
import {makeBlindReviewPacket,ratingBand,validateReviewSubmission,makeFormatBalancedMock} from '../packages/academy/advanced/expansion-review.mjs';
const load=p=>JSON.parse(readFileSync(new URL('../packages/academy/advanced/'+p,import.meta.url),'utf8'));
const batches=['physics-01','chemistry-01','mathematics-01','multiconcept-01'].map(n=>load('expansion-'+n+'.json')),items=batches.flatMap(b=>b.questions),ledger=load('expansion-review-ledger-01.json'),reg=load('syllabus-registry-2026.json');
test('100 original additions, scoped mappings, complete chapter representation, draft gates and keys',()=>{
 assert.equal(items.length,100);assert.equal(draftBank.length,620);assert.equal(new Set(draftBank.map(q=>q.id)).size,620);assert.equal(new Set(draftBank.map(q=>q.stem.toLowerCase().normalize('NFKC').replace(/\s+/g,' ').trim())).size,620);
 assert.equal(new Set(items.map(q=>q.chapterId)).size,79);assert.equal(items.filter(q=>q.id.endsWith('-02')).length,21);
 for(const b of batches){assert.equal(b.facultyApproved,false);assert.equal(b.publicationReady,false);}
 for(const q of items){const c=reg.chapters.find(c=>c.id===q.chapterId);assert.ok(c&&c.subject===q.subject);assert.ok(q.conceptIds.length&&q.conceptIds.every(id=>c.objectives.some(o=>o.id===id)));assert.equal(q.review,'pending');assert.equal(q.calibrationStatus,'pending-independent-review');assert.ok(q.solution&&q.alternativeSolution);validateItem(q);const rule={full:4,wrong:-2,blank:0,partialPerCorrect:q.format==='multiple-correct'?1:0};assert.equal(scoreAdvanced(q,q.correct,rule).points,4);assert.equal(scoreAdvanced(q,null,rule).points,0);if(q.options){assert.equal(new Set(q.options.map(o=>o.text)).size,4);const wrong=q.options.find(o=>!q.correct.includes(o.id));if(wrong)assert.equal(scoreAdvanced(q,[wrong.id],rule).points,-2);}}
 assert.equal(items.filter(q=>q.format==='numeric').length,63);assert.equal(items.filter(q=>q.format==='single-choice').length,13);assert.equal(items.filter(q=>q.format==='multiple-correct').length,24);
});
test('all 63 new numerical keys match independent recomputation snapshot',()=>{
 const expected={
  "p-measurement-01": 5.5,
  "p-energy-01": 18,
  "p-collisions-01": 36,
  "p-rotation-01": 10.8,
  "p-fluids-01": 5,
  "p-waves-01": 6.67,
  "p-thermal-01": 2.886,
  "p-capacitors-01": 4.8,
  "p-magnetism-01": 0.5000000000000001,
  "p-induction-01": 1.125,
  "p-ray-optics-01": 24.999999999999993,
  "p-quantum-01": 0.428571,
  "c-stoichiometry-01": 75,
  "c-gas-liquid-01": 1.777778,
  "c-atomic-01": 4,
  "c-equilibrium-01": 5,
  "c-electrochem-01": 3.375,
  "c-kinetics-01": 15,
  "c-solids-01": 0.895206,
  "c-surfaces-01": 1.5,
  "c-s-block-01": 0.30000000000000004,
  "c-d-block-01": 1.1,
  "c-metallurgy-01": -60,
  "c-environment-01": 24,
  "c-organic-basics-01": 4,
  "c-alkanes-01": 2.6,
  "c-alcohols-01": 1.3,
  "c-carboxylic-01": 1.2,
  "c-polymers-01": 0.5,
  "m-complex-01": 16,
  "m-quadratics-01": 0,
  "m-counting-01": 274,
  "m-binomial-01": 126,
  "m-probability-01": 5,
  "m-statistics-01": 19,
  "m-trigonometry-01": 1.69697,
  "m-lines-01": 0.222222,
  "m-circles-01": 93.777778,
  "m-conics-01": 0.5,
  "m-limits-01": 0,
  "m-integral-01": 5,
  "m-ode-01": 1,
  "m-vectors-01": 105,
  "p-energy-02": 2,
  "p-rotation-02": 15,
  "p-gravitation-02": 3,
  "p-thermal-02": 4,
  "p-capacitors-02": 400,
  "p-magnetism-02": 50,
  "p-wave-optics-02": 30.000000000000004,
  "c-stoichiometry-02": 0.10000000000000003,
  "c-electrochem-02": 59,
  "c-kinetics-02": 0.45000000000000007,
  "c-unsaturated-02": 2,
  "c-carbonyls-02": 15.719999999999999,
  "c-carboxylic-02": 23.4,
  "m-counting-02": 5280,
  "m-probability-02": 0.39999999999999997,
  "m-complex-02": 3,
  "m-matrices-02": -2,
  "m-conics-02": 3,
  "m-integral-02": 1023.9999999999999,
  "m-differential-02": -1
};
 const numeric=items.filter(q=>q.format==='numeric');assert.equal(Object.keys(expected).length,numeric.length);
 for(const q of numeric){assert.ok(Object.hasOwn(expected,q.id.slice(7)),q.id);assert.ok(Math.abs(Number(q.correct)-expected[q.id.slice(7)])<1e-8,q.id);}
});
test('blind review packet excludes answer material and rejects incomplete independent review',()=>{
 assert.equal(ledger.independentlyRated,0);assert.equal(ledger.records.length,100);assert.equal(ledger.authorBands.bridge,54);assert.equal(ledger.authorBands['advanced-candidate'],46);assert.ok(ledger.records.every(r=>r.reviewStatus==='pending'&&r.independentRating===null));
 const packet=makeBlindReviewPacket(items);assert.equal(packet.length,100);for(const q of packet){assert.ok(!('correct'in q)&&!('solution'in q)&&!('alternativeSolution'in q)&&!('difficulty'in q)&&!('conceptIds'in q));}
 assert.equal(ratingBand(3),'bridge');assert.equal(ratingBand(6),'advanced-candidate');assert.equal(ratingBand(8),'stretch-candidate');assert.throws(()=>validateReviewSubmission(items[0],{}));
 const result=validateReviewSubmission(items[0],{id:items[0].id,reviewer:'synthetic-test-only',independentSolution:'test-only reasoning',ratings:{modelSelection:1,reasoningChain:2,constraints:1,representation:1},keyAssessment:'match'});assert.equal(result.score,5);assert.equal(result.publicationReady,false);
});
test('two balanced 54-question custom mock papers without overlap',()=>{
 const a=makeFormatBalancedMock(draftBank,7),b=makeFormatBalancedMock(draftBank,7);assert.deepEqual(a,b);assert.equal(a.officialPattern,false);assert.equal(a.publicationReady,false);assert.equal(a.papers.length,2);assert.equal(new Set(a.papers.flatMap(p=>p.items.map(q=>q.id))).size,108);
 for(const p of a.papers){assert.equal(p.durationMinutes,180);assert.equal(p.items.length,54);for(const s of ['physics','chemistry','mathematics'])for(const [f,n] of Object.entries(a.quota))assert.equal(p.items.filter(q=>q.subject===s&&q.format===f).length,n);assert.ok(p.items.every(q=>!('correct'in q)&&!('solution'in q)));}
 assert.throws(()=>makeFormatBalancedMock(draftBank.slice(0,20)),/Insufficient/);
});

test('static blind packet matches projection and never embeds answer keys',()=>{const p=load('expansion-blind-review-01.json');assert.equal(p.items.length,100);assert.deepEqual(p.items.map(({review,...q})=>q),makeBlindReviewPacket(items));assert.ok(p.items.every(q=>Object.values(q.review).every(v=>v===null)));});
test('nine quantitative single-choice answers are independently checked',()=>{const expected={'ja-exp-p-kinematics-01':12-8/(2*16/10),'ja-exp-p-elasticity-01':2/(1+2),'ja-exp-p-nuclear-01':2*2**(16/4-16/8),'ja-exp-m-sets-functions-01':8*7/2,'ja-exp-m-progressions-01':26**2-4*100,'ja-exp-m-logarithms-01':2,'ja-exp-m-matrices-01':1+2**2+(-1)**2+3**2,'ja-exp-m-spatial-01':((17-(1+2*2+2*3))/(1+2))**2*2,'ja-exp-m-differential-01':2*(12-2**2)};for(const [id,n] of Object.entries(expected)){const q=items.find(x=>x.id===id);assert.equal(q.format,'single-choice');const key=q.options.find(o=>o.id===q.correct[0]).text;const actual=key.includes('/')?key.split('/').map(Number).reduce((a,b)=>a/b):Number(key);assert.ok(Math.abs(actual-n)<1e-8,id);}});
