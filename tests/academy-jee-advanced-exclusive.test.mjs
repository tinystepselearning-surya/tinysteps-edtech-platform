import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {draftBank} from '../packages/academy/advanced/assessment-bank.ts';
import {validateItem,scoreAdvanced} from '../packages/academy/advanced/scoring.mjs';
import {makeBlindReviewPacket,makeFormatBalancedMock} from '../packages/academy/advanced/expansion-review.mjs';
const load=n=>JSON.parse(readFileSync(new URL('../packages/academy/advanced/'+n+'.json',import.meta.url),'utf8'));
const batches=["exclusive-chemistry-03","exclusive-mathematics-03","exclusive-physics-03","exclusive-challenges-03"].map(load),items=batches.flatMap(b=>b.questions),ledger=load('exclusive-review-ledger-03'),previous=load('depth-review-ledger-02'),registry=load('syllabus-registry-2026');
test('130 new questions; 118 exact gap closures, 241 objectives with exclusive items',()=>{
 assert.equal(items.length,130);assert.equal(draftBank.length,696);assert.equal(new Set(draftBank.map(q=>q.id)).size,696);
 assert.equal(new Set(draftBank.map(q=>q.stem.toLowerCase().normalize('NFKC').replace(/\s+/g,' ').trim())).size,696);
 const prior=previous.objectiveDepth.filter(r=>r.exactAfter===0).map(r=>r.id).sort();
 assert.deepEqual(items.filter(q=>q.conceptIds.length===1).map(q=>q.conceptIds[0]).sort(),prior);assert.equal(prior.length,118);
 assert.equal(ledger.objectiveDepth.length,241);const base=draftBank.filter(q=>!q.id.startsWith('ja-exclusive-')&&!q.id.startsWith('ja-complex-')&&!q.id.startsWith('ja-five-')&&!['ja-p-001','ja-p-002','ja-c-001','ja-c-002','ja-m-001','ja-m-002'].includes(q.id));const all=[...base,...items];
 for(const row of ledger.objectiveDepth){assert.equal(row.baseline,base.filter(q=>q.conceptIds.includes(row.id)).length);assert.equal(row.after,all.filter(q=>q.conceptIds.includes(row.id)).length);assert.equal(row.exactAfter,all.filter(q=>q.conceptIds.length===1&&q.conceptIds[0]===row.id).length);assert.ok(row.exactAfter>=1);}
 for(const b of batches){assert.equal(b.facultyApproved,false);assert.equal(b.publicationReady,false);}
 for(const q of items){const ch=registry.chapters.find(c=>c.id===q.chapterId);assert.ok(ch&&ch.subject===q.subject&&q.conceptIds.every(id=>ch.objectives.some(o=>o.id===id)));assert.equal(q.review,'pending');assert.equal(q.calibrationStatus,'pending-independent-review');validateItem(q);assert.ok(q.solution.trim());const rule={full:4,wrong:-1,blank:0,partialPerCorrect:q.format==='multiple-correct'?1:0};assert.equal(scoreAdvanced(q,q.correct,rule).points,4);assert.equal(scoreAdvanced(q,null,rule).points,0);if(q.options){assert.equal(new Set(q.options.map(o=>o.text)).size,4);for(const o of q.options.filter(o=>!q.correct.includes(o.id)))assert.equal(scoreAdvanced(q,[o.id],rule).points,-1);}}
 assert.equal(items.filter(q=>q.difficulty==='advanced-candidate'&&q.alternativeSolution).length,12);
});
test('63 new numeric anchors match the recomputation snapshot',()=>{
 const expected={
  "ja-exclusive-c-stoichiometry-01": 0.16,
  "ja-exclusive-c-stoichiometry-02": 0.048,
  "ja-exclusive-c-thermo-01": -55,
  "ja-exclusive-c-equilibrium-02": 5,
  "ja-exclusive-c-kinetics-02": 4,
  "ja-exclusive-c-solutions-01": 0.666667,
  "ja-exclusive-c-solutions-02": 60.00000000000001,
  "ja-exclusive-c-s-block-02": 20,
  "ja-exclusive-c-d-block-03": 140,
  "ja-exclusive-c-alcohols-03": 120.00000000000003,
  "ja-exclusive-c-biomolecules-03": 190,
  "ja-exclusive-c-polymers-02": 19,
  "ja-exclusive-m-complex-01": 3,
  "ja-exclusive-m-quadratics-02": 19,
  "ja-exclusive-m-progressions-02": 57,
  "ja-exclusive-m-matrices-01": -1,
  "ja-exclusive-m-lines-01": 9,
  "ja-exclusive-m-lines-03": 4,
  "ja-exclusive-m-circles-02": 2.5,
  "ja-exclusive-m-conics-01": 6,
  "ja-exclusive-m-conics-02": 9,
  "ja-exclusive-m-spatial-02": 2,
  "ja-exclusive-m-spatial-03": 64,
  "ja-exclusive-m-differential-02": 2,
  "ja-exclusive-m-differential-04": 4,
  "ja-exclusive-m-integral-03": 8,
  "ja-exclusive-m-ode-02": 2.833333,
  "ja-exclusive-m-vectors-01": 65,
  "ja-exclusive-m-vectors-02": 13,
  "ja-exclusive-p-measurement-02": 6,
  "ja-exclusive-p-measurement-04": 1.5,
  "ja-exclusive-p-kinematics-01": 12,
  "ja-exclusive-p-kinematics-02": 17,
  "ja-exclusive-p-dynamics-03": 0.909091,
  "ja-exclusive-p-energy-01": 9,
  "ja-exclusive-p-energy-03": 12,
  "ja-exclusive-p-collisions-02": 1,
  "ja-exclusive-p-collisions-03": 13.5,
  "ja-exclusive-p-rotation-03": 9,
  "ja-exclusive-p-rotation-04": 106.666667,
  "ja-exclusive-p-oscillations-01": 5,
  "ja-exclusive-p-gravitation-01": 1,
  "ja-exclusive-p-fluids-03": 2,
  "ja-exclusive-p-waves-03": 5,
  "ja-exclusive-p-thermal-04": 3000,
  "ja-exclusive-p-electrostatic-01": 6,
  "ja-exclusive-p-capacitors-02": 3,
  "ja-exclusive-p-capacitors-03": 54,
  "ja-exclusive-p-current-01": 2,
  "ja-exclusive-p-current-02": 4.5,
  "ja-exclusive-p-current-03": 1,
  "ja-exclusive-p-induction-02": 0.0625,
  "ja-exclusive-p-ray-optics-01": 9.285714,
  "ja-exclusive-p-wave-optics-02": 3,
  "ja-exclusive-p-quantum-02": 2,
  "ja-exclusive-challenge-p-dynamics-1": 3,
  "ja-exclusive-challenge-p-current-2": 0.255319,
  "ja-exclusive-challenge-p-thermal-3": 1800.0000000000002,
  "ja-exclusive-challenge-p-rotation-4": 0.28,
  "ja-exclusive-challenge-c-equilibrium-5": 10.999999999999998,
  "ja-exclusive-challenge-c-stoichiometry-7": 40,
  "ja-exclusive-challenge-m-probability-10": 3,
  "ja-exclusive-challenge-m-integral-12": 6.75
};
 assert.equal(Object.keys(expected).length,63);for(const q of items.filter(q=>q.format==='numeric'))assert.ok(Math.abs(Number(q.correct)-expected[q.id])<1e-8,q.id);
 assert.equal(ledger.numericChecks.length,63);assert.ok(ledger.numericChecks.every(q=>q.match));
});
test('review packet excludes answer material and balanced mock remains non-official',()=>{
 const p=load('exclusive-blind-review-03');assert.deepEqual(p.items.map(({review,...q})=>q),makeBlindReviewPacket(items));assert.ok(p.items.every(q=>Object.values(q.review).every(v=>v===null)));assert.ok(ledger.records.every(q=>q.independentRating===null&&q.reviewStatus==='pending'));assert.equal(ledger.publicationReady,false);
 const a=makeFormatBalancedMock(draftBank,47);assert.equal(a.officialPattern,false);assert.equal(new Set(a.papers.flatMap(p=>p.items.map(q=>q.id))).size,108);
});
