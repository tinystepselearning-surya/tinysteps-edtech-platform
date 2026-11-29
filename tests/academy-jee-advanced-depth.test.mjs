import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {draftBank} from '../packages/academy/advanced/assessment-bank.ts';
import {makeBlindReviewPacket,makeFormatBalancedMock} from '../packages/academy/advanced/expansion-review.mjs';
import {scoreAdvanced,validateItem} from '../packages/academy/advanced/scoring.mjs';
const load=n=>JSON.parse(readFileSync(new URL('../packages/academy/advanced/'+n+'.json',import.meta.url),'utf8'));
const batches=["depth-physics-02","depth-chemistry-02","depth-mathematics-02","depth-challenges-02"].map(load),items=batches.flatMap(b=>b.questions),ledger=load('depth-review-ledger-02'),reg=load('syllabus-registry-2026');
test('second expansion: 100 additions, 418 integrated items, precise low-depth objective links',()=>{
 assert.equal(items.length,100);assert.equal(draftBank.length,696);assert.equal(new Set(draftBank.map(q=>q.id)).size,696);assert.equal(new Set(draftBank.map(q=>q.stem.toLowerCase().normalize('NFKC').replace(/\s+/g,' ').trim())).size,696);
 assert.ok(batches.every(b=>!b.facultyApproved&&!b.publicationReady));assert.equal(items.filter(q=>q.conceptIds.length===1).length,95);assert.equal(ledger.objectiveDepth.length,241);
 const old=draftBank.filter(q=>!q.id.startsWith('ja-depth-')&&!q.id.startsWith('ja-exclusive-')&&!q.id.startsWith('ja-complex-')&&!q.id.startsWith('ja-five-')&&!['ja-p-001','ja-p-002','ja-c-001','ja-c-002','ja-m-001','ja-m-002'].includes(q.id)),combined=[...old,...items];
 for(const row of ledger.objectiveDepth){assert.equal(row.before,old.filter(q=>q.conceptIds.includes(row.id)).length);assert.equal(row.after,combined.filter(q=>q.conceptIds.includes(row.id)).length);assert.ok(row.after>=3);if(row.before<3)assert.ok(items.some(q=>q.conceptIds.length===1&&q.conceptIds[0]===row.id));}
 assert.equal(ledger.objectiveDepth.filter(x=>x.before<3).length,80);
 for(const q of items){const c=reg.chapters.find(x=>x.id===q.chapterId);assert.ok(c&&c.subject===q.subject&&q.conceptIds.every(id=>c.objectives.some(o=>o.id===id)));assert.equal(q.review,'pending');assert.equal(q.calibrationStatus,'pending-independent-review');assert.ok(q.solution.trim());validateItem(q);const rule={full:4,wrong:-1,blank:0,partialPerCorrect:q.format==='multiple-correct'?1:0};assert.equal(scoreAdvanced(q,q.correct,rule).points,4);assert.equal(scoreAdvanced(q,null,rule).points,0);if(q.options){assert.equal(new Set(q.options.map(o=>o.text)).size,4);for(const opt of q.options.filter(o=>!q.correct.includes(o.id)))assert.equal(scoreAdvanced(q,[opt.id],rule).points,-1);}}
});
test('19 numerical recomputations and mathematical quantitative choice anchors',()=>{
 const expected={
  "ja-depth-p-measurement-03-02": 1,
  "ja-depth-p-collisions-01-04": 2,
  "ja-depth-p-rotation-01-05": 0.25,
  "ja-depth-p-gravitation-02-08": 8,
  "ja-depth-p-fluids-01-09": 20.000000000000004,
  "ja-depth-p-fluids-02-11": 4,
  "ja-depth-p-thermal-01-13": 7,
  "ja-depth-p-induction-01-19": 0.6000000000000001,
  "ja-depth-p-nuclear-02-25": 4.724,
  "ja-depth-p-nuclear-03-26": 9.000000000000004,
  "ja-depth-challenge-p-dynamics-02": 6,
  "ja-depth-challenge-p-current-02": 6,
  "ja-depth-challenge-p-electrostatic-02": 3.464102,
  "ja-depth-challenge-c-equilibrium-02": 10,
  "ja-depth-challenge-c-coordination-02": 5,
  "ja-depth-challenge-c-stoichiometry-02": 162,
  "ja-depth-challenge-m-complex-02": 3,
  "ja-depth-challenge-m-counting-02": 18432,
  "ja-depth-challenge-m-integral-02": 6
};
 assert.equal(items.filter(q=>q.format==='numeric').length,19);for(const q of items.filter(q=>q.format==='numeric'))assert.ok(Math.abs(Number(q.correct)-expected[q.id])<1e-8,q.id);
 const m=Object.fromEntries(items.filter(q=>q.subject==='mathematics'&&q.format==='single-choice').map(q=>[q.conceptIds[0],q.options.find(o=>q.correct.includes(o.id)).text]));
 assert.equal(Number(m['ja26-mathematics-progressions-03']),Array.from({length:8},(_,i)=>(i+1)*2**i).reduce((a,b)=>a+b,0));
 assert.equal(Number(m['ja26-mathematics-statistics-02']),((1-3)**2+2*(3-3)**2+(5-3)**2)/4);
 assert.equal(Number(m['ja26-mathematics-counting-02']),120-2*24+6);assert.equal(Number(m['ja26-mathematics-binomial-01'].replace('−','-')),1-4+6);
 assert.equal(m['ja26-mathematics-integral-01'],'7/12');assert.equal(m['ja26-mathematics-limits-02'],'−1/6');
});
test('blind reviewer packet and disjoint custom mock capacity remain gated',()=>{
 const p=load('depth-blind-review-02');assert.deepEqual(p.items.map(({review,...q})=>q),makeBlindReviewPacket(items));assert.ok(p.items.every(q=>Object.values(q.review).every(v=>v===null)));assert.equal(ledger.records.length,100);assert.ok(ledger.records.every(q=>q.independentRating===null&&q.reviewStatus==='pending'));assert.equal(ledger.publicationReady,false);
 const mock=makeFormatBalancedMock(draftBank,42);assert.equal(new Set(mock.papers.flatMap(p=>p.items.map(q=>q.id))).size,108);assert.equal(mock.officialPattern,false);
});
