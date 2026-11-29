import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {draftBank} from '../packages/academy/advanced/assessment-bank.ts';
import {validateItem,scoreAdvanced} from '../packages/academy/advanced/scoring.mjs';
import {makeBlindReviewPacket} from '../packages/academy/advanced/expansion-review.mjs';
import {mockCapacity,makeDisjointMockSeries,practiceQuota} from '../packages/academy/advanced/mock-series.mjs';
const load=n=>JSON.parse(readFileSync(new URL('../packages/academy/advanced/'+n+'.json',import.meta.url),'utf8'));
const batches=["complex-physics-04","complex-mathematics-04","complex-chemistry-04"].map(load),items=batches.flatMap(b=>b.questions),ledger=load('complex-review-ledger-04'),registry=load('syllabus-registry-2026');
test('72 original additions, linked objective mappings and pending-review gates',()=>{
 assert.equal(items.length,72);assert.equal(draftBank.length,696);assert.equal(new Set(draftBank.map(q=>q.id)).size,696);assert.equal(new Set(draftBank.map(q=>q.stem.toLowerCase().normalize('NFKC').replace(/\s+/g,' ').trim())).size,696);
 assert.ok(batches.every(b=>!b.facultyApproved&&!b.publicationReady));assert.equal(items.filter(q=>q.difficulty==='advanced-candidate').length,51);assert.equal(items.filter(q=>q.difficulty==='bridge-or-advanced-candidate').length,21);
 for(const q of items){const ch=registry.chapters.find(c=>c.id===q.chapterId);assert.ok(ch&&ch.subject===q.subject&&q.conceptIds.length&&q.conceptIds.every(id=>ch.objectives.some(o=>o.id===id)),q.id);assert.equal(q.review,'pending');assert.equal(q.calibrationStatus,'pending-independent-review');assert.ok(q.solution.trim()&&q.alternativeSolution.trim());validateItem(q);const rule={full:4,wrong:-1,blank:0,partialPerCorrect:q.format==='multiple-correct'?1:0};assert.equal(scoreAdvanced(q,q.correct,rule).points,4);assert.equal(scoreAdvanced(q,null,rule).points,0);if(q.options){assert.equal(new Set(q.options.map(o=>o.text)).size,4);for(const o of q.options.filter(o=>!q.correct.includes(o.id)))assert.equal(scoreAdvanced(q,[o.id],rule).points,-1);}}
});
test('36 numerical recomputation anchors and selected quantitative single-correct checks',()=>{
 const expected={
  "ja-complex-p-measurement-13": 5,
  "ja-complex-p-kinematics-14": 18,
  "ja-complex-p-rotation-15": 8,
  "ja-complex-p-elasticity-16": 0.333333,
  "ja-complex-p-waves-17": 120,
  "ja-complex-p-thermal-18": 12.5,
  "ja-complex-p-magnetism-19": 4,
  "ja-complex-p-ray-optics-20": 14.999999999999996,
  "ja-complex-p-wave-optics-21": 3.6,
  "ja-complex-p-quantum-22": 3,
  "ja-complex-p-electrostatic-23": -1,
  "ja-complex-p-nuclear-24": 9,
  "ja-complex-m-sets-functions-13": 24,
  "ja-complex-m-complex-14": 1.0000000000000004,
  "ja-complex-m-quadratics-15": 25,
  "ja-complex-m-logarithms-16": 3,
  "ja-complex-m-counting-17": 36,
  "ja-complex-m-matrices-18": 2,
  "ja-complex-m-probability-19": 4,
  "ja-complex-m-lines-20": 24.999999999999993,
  "ja-complex-m-circles-21": 12,
  "ja-complex-m-spatial-22": 4,
  "ja-complex-m-integral-23": 7,
  "ja-complex-m-ode-24": 8,
  "ja-complex-c-stoichiometry-01": 6.949999999999999,
  "ja-complex-c-gas-liquid-02": 4,
  "ja-complex-c-atomic-03": 20,
  "ja-complex-c-thermo-04": -5,
  "ja-complex-c-equilibrium-05": 20,
  "ja-complex-c-electrochem-06": 11387,
  "ja-complex-c-kinetics-07": 0.7,
  "ja-complex-c-solids-08": 0.661157,
  "ja-complex-c-solutions-09": 59.99999999999999,
  "ja-complex-c-coordination-10": 0.2500000000000001,
  "ja-complex-c-organic-basics-11": 4,
  "ja-complex-c-carbonyls-12": 100.00000000000003
};
 assert.equal(items.filter(q=>q.format==='numeric').length,36);for(const q of items.filter(q=>q.format==='numeric'))assert.ok(Math.abs(Number(q.correct)-expected[q.id])<1e-8,q.id);
 const choice=id=>{const q=items.find(q=>q.id===id);assert.equal(q.format,'single-choice');return q.options.find(o=>q.id===q.id&&o.id===q.correct[0]).text;};
 assert.equal(choice('ja-complex-p-dynamics-01'),'8/3 N');assert.equal(choice('ja-complex-p-collisions-03'),String((4**2)/(2*.2*10))+' m');assert.equal(choice('ja-complex-p-gravitation-06'),'1/7');assert.equal(choice('ja-complex-p-current-11'),'36/25');assert.equal(choice('ja-complex-p-induction-12'),'1.125 J');
});
test('capacity grows from two to four mutually disjoint dual-paper mock pairs',()=>{
 const waveBank=draftBank.filter(q=>!q.id.startsWith('ja-five-'));const old=waveBank.filter(q=>!q.id.startsWith('ja-complex-'));assert.equal(old.length,548);const previous=mockCapacity(old),current=mockCapacity(waveBank);
 assert.equal(previous.maxPairs,2);assert.deepEqual(previous.counts,ledger.mockCapacity.before);assert.equal(current.maxPairs,4);assert.deepEqual(current.counts,ledger.mockCapacity.after);
 const a=makeDisjointMockSeries(waveBank,4,37),b=makeDisjointMockSeries(waveBank,4,37);assert.deepEqual(a,b);assert.deepEqual(a,makeDisjointMockSeries([...waveBank].reverse(),4,37));assert.notDeepEqual(a.mocks,makeDisjointMockSeries(waveBank,4,38).mocks);
 const papers=a.mocks.flatMap(m=>m.papers);assert.equal(a.mocks.length,4);assert.equal(papers.length,8);assert.equal(new Set(papers.map(p=>p.id)).size,8);assert.equal(new Set(papers.flatMap(p=>p.items.map(q=>q.id))).size,432);assert.equal(a.uniqueItems,432);assert.equal(a.unusedItems,188);
 for(const paper of papers){assert.equal(paper.durationMinutes,180);assert.equal(paper.items.length,54);for(const subject of ['physics','chemistry','mathematics'])for(const [format,n] of Object.entries(practiceQuota))assert.equal(paper.items.filter(q=>q.subject===subject&&q.format===format).length,n);assert.ok(paper.items.every(q=>!('correct'in q)&&!('solution'in q)&&!('alternativeSolution'in q)));}
 assert.equal(a.officialPattern,false);assert.equal(a.facultyApproved,false);assert.equal(a.publicationReady,false);
 assert.throws(()=>makeDisjointMockSeries(waveBank,5),/Insufficient/);assert.throws(()=>makeDisjointMockSeries(waveBank,0),/Invalid/);assert.throws(()=>makeDisjointMockSeries(waveBank,2,-1),/Invalid/);assert.throws(()=>mockCapacity([...draftBank,draftBank[0]]),/Duplicate/);
});
test('blind review packet and ledger do not assert independent approval',()=>{
 const p=load('complex-blind-review-04');assert.deepEqual(p.items.map(({review,...q})=>q),makeBlindReviewPacket(items));assert.ok(p.items.every(q=>Object.values(q.review).every(v=>v===null)));assert.equal(ledger.numericChecks.length,36);assert.ok(ledger.numericChecks.every(x=>x.match));assert.equal(ledger.records.length,72);assert.ok(ledger.records.every(x=>x.independentRating===null&&x.reviewStatus==='pending'));assert.equal(ledger.publicationReady,false);
});
