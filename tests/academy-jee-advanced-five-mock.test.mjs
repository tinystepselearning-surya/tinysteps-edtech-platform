import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {draftBank} from '../packages/academy/advanced/assessment-bank.ts';
import {validateItem,scoreAdvanced} from '../packages/academy/advanced/scoring.mjs';
import {makeBlindReviewPacket} from '../packages/academy/advanced/expansion-review.mjs';
import {mockCapacity,makeDisjointMockSeries,practiceQuota} from '../packages/academy/advanced/mock-series.mjs';
import {balancedCapacity,makeBalancedMockSeries} from '../packages/academy/advanced/balanced-mock-series.mjs';
const load=n=>JSON.parse(readFileSync(new URL('../packages/academy/advanced/'+n+'.json',import.meta.url),'utf8'));
const batches=["five-physics-05","five-chemistry-05","five-mathematics-05","five-mathematics-extra-05"].map(load),items=batches.flatMap(b=>b.questions),ledger=load('five-review-ledger-05'),registry=load('syllabus-registry-2026');
test('76 original pending-review additions, answer boundaries and canonical mappings',()=>{
 assert.equal(items.length,76);assert.equal(draftBank.length,696);assert.equal(new Set(draftBank.map(q=>q.id)).size,696);assert.equal(new Set(draftBank.map(q=>q.stem.toLowerCase().normalize('NFKC').replace(/\s+/g,' ').trim())).size,696);
 assert.ok(batches.every(b=>!b.facultyApproved&&!b.publicationReady));assert.equal(items.filter(q=>q.difficulty==='advanced-candidate').length,44);assert.equal(items.filter(q=>q.difficulty==='bridge-or-advanced-candidate').length,32);
 for(const q of items){const ch=registry.chapters.find(c=>c.id===q.chapterId);assert.ok(ch&&ch.subject===q.subject&&q.conceptIds.length&&q.conceptIds.every(id=>ch.objectives.some(o=>o.id===id)),q.id);assert.equal(q.review,'pending');assert.equal(q.calibrationStatus,'pending-independent-review');assert.ok(q.solution.trim()&&q.alternativeSolution.trim(),q.id);validateItem(q);const rule={full:4,wrong:-1,blank:0,partialPerCorrect:q.format==='multiple-correct'?1:0};assert.equal(scoreAdvanced(q,q.correct,rule).points,4);assert.equal(scoreAdvanced(q,null,rule).points,0);if(q.options){assert.equal(new Set(q.options.map(o=>o.text)).size,4);for(const o of q.options.filter(o=>!q.correct.includes(o.id)))assert.equal(scoreAdvanced(q,[o.id],rule).points,-1);}}
});
test('all thirty numerical anchors and selected quantitative choices',()=>{
 const expected={
  "ja-five-p-measurement-17": 1.9999999999999996,
  "ja-five-p-fluids-18": 2,
  "ja-five-p-collisions-19": 16,
  "ja-five-p-waves-20": 20.000000000000018,
  "ja-five-p-capacitors-21": 1728,
  "ja-five-p-thermal-22": 19,
  "ja-five-p-magnetism-23": 16,
  "ja-five-p-quantum-24": 0.388889,
  "ja-five-c-stoichiometry-01": 380,
  "ja-five-c-equilibrium-02": 10,
  "ja-five-c-electrochem-03": 59,
  "ja-five-c-kinetics-04": 60,
  "ja-five-c-thermo-05": -1.5,
  "ja-five-c-solutions-06": 59.99999999999998,
  "ja-five-c-solids-07": 35,
  "ja-five-c-coordination-08": 14,
  "ja-five-c-unsaturated-09": 4,
  "ja-five-c-carbonyls-10": 19.64,
  "ja-five-c-organic-basics-11": 6,
  "ja-five-c-electrochem-12": 10.200000000000001,
  "ja-five-m-counting-15": 960,
  "ja-five-m-ode-19": 0.9999999999999999,
  "ja-five-m-integral-20": 5,
  "ja-five-m-matrices-21": 0,
  "ja-five-m-complex-22": 63.99999999999998,
  "ja-five-m-lines-24": 29.000000000000007,
  "ja-five-m-extra-counting-13": 42,
  "ja-five-m-extra-probability-14": 17,
  "ja-five-m-extra-ode-15": 4,
  "ja-five-m-extra-integral-16": 252
};
 assert.equal(Object.keys(expected).length,30);assert.equal(items.filter(q=>q.format==='numeric').length,30);for(const q of items.filter(q=>q.format==='numeric'))assert.ok(Math.abs(Number(q.correct)-expected[q.id])<1e-8,q.id);
 const choice=id=>{const q=items.find(q=>q.id===id);assert.equal(q.format,'single-choice');return q.options.find(o=>o.id===q.correct[0]).text;};
 assert.equal(choice('ja-five-p-dynamics-01'),'14/17 s');assert.equal(choice('ja-five-p-rotation-02'),'2/3');assert.equal(choice('ja-five-p-current-06'),'432/289 W');assert.equal(choice('ja-five-m-extra-counting-04'),'288');assert.equal(choice('ja-five-m-extra-binomial-05'),'51');assert.equal(choice('ja-five-m-extra-quadratics-03'),'2');
});
test('five format-balanced mock pairs: capacity verified, 540 distinct items',()=>{
 const old=draftBank.filter(q=>!q.id.startsWith('ja-five-'));assert.equal(old.length,620);assert.equal(mockCapacity(old).maxPairs,4);const capacity=mockCapacity(draftBank);assert.deepEqual(capacity.counts,ledger.mockCapacity.after);assert.equal(capacity.maxPairs,5);
 const a=makeDisjointMockSeries(draftBank,5,71);assert.equal(a.uniqueItems,540);assert.equal(a.unusedItems,156);assert.equal(new Set(a.mocks.flatMap(m=>m.papers.flatMap(p=>p.items.map(q=>q.id)))).size,540);assert.throws(()=>makeDisjointMockSeries(draftBank,6),/Insufficient/);
});
test('chapter-aware difficulty-aware allocation: five pairs, ten papers, exact constraints',()=>{
 const a=makeBalancedMockSeries(draftBank,{seed:71}),b=makeBalancedMockSeries([...draftBank].reverse(),{seed:71});assert.deepEqual(a,b);assert.equal(a.mocks.length,5);assert.equal(a.uniqueItems,540);assert.equal(a.unusedItems,156);
 const papers=a.mocks.flatMap(m=>m.papers),byId=new Map(draftBank.map(q=>[q.id,q]));assert.equal(papers.length,10);assert.equal(new Set(papers.flatMap(p=>p.items.map(q=>q.id))).size,540);
 for(const p of papers){assert.equal(p.items.length,54);assert.equal(p.durationMinutes,180);assert.ok(p.items.every(q=>!('correct'in q)&&!('solution'in q)&&!('difficulty'in q)));for(const s of ['physics','chemistry','mathematics']){const subset=p.items.filter(q=>q.subject===s).map(q=>byId.get(q.id));const chapters={};for(const q of subset)chapters[q.chapterId]=(chapters[q.chapterId]||0)+1;assert.deepEqual(p.summary[s].chapterCounts,chapters);assert.ok(Object.keys(chapters).length>=8);assert.ok(Math.max(...Object.values(chapters))<=3);assert.ok(subset.filter(q=>q.difficulty==='advanced-candidate').length>=7);for(const [f,n] of Object.entries(practiceQuota))assert.equal(subset.filter(q=>q.format===f).length,n);}}
 for(const s of ['physics','chemistry','mathematics']){const counts=papers.map(p=>p.summary[s].advancedCandidates);assert.ok(Math.max(...counts)-Math.min(...counts)<=1);}
 assert.equal(a.difficultyBasis,'author-assigned-candidate-labels');assert.equal(a.officialPattern,false);assert.equal(a.facultyApproved,false);assert.equal(a.publicationReady,false);
});
test('constraints fail closed; no false feasibility or publication approval',()=>{
 assert.equal(balancedCapacity(draftBank).maxPairs,5);assert.throws(()=>makeBalancedMockSeries(draftBank,{pairCount:6}),/Insufficient format/);assert.throws(()=>makeBalancedMockSeries(draftBank,{minAdvanced:18,targetAdvanced:18}),/Insufficient author/);assert.throws(()=>makeBalancedMockSeries(draftBank,{seed:-1}),/Invalid/);assert.throws(()=>balancedCapacity([{...draftBank[0],chapterId:'invalid'}]),/canonical chapter/);const concentrated=draftBank.map(q=>q.subject==='physics'?{...q,chapterId:'ja26-physics-rotation'}:q);assert.throws(()=>makeBalancedMockSeries(concentrated,{maxPerChapter:1,minDistinctChapters:18,attemptLimit:1}),/No feasible/);
});
test('blind review packet does not leak answers or imply approval',()=>{
 const p=load('five-blind-review-05');assert.deepEqual(p.items.map(({review,...q})=>q),makeBlindReviewPacket(items));assert.ok(p.items.every(q=>Object.values(q.review).every(v=>v===null)));assert.equal(ledger.records.length,76);assert.ok(ledger.records.every(x=>x.independentRating===null&&x.reviewStatus==='pending'));assert.ok(ledger.numericChecks.every(x=>x.match));assert.equal(ledger.publicationReady,false);
});
