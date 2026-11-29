import test from 'node:test';
import assert from 'node:assert/strict';
import {biologyEngine,biologyDraft,biologyCoverage,phase193Draft} from '../packages/academy/neet/biology-inventory.mjs';
import {monohybridCross,hardyWeinberg,populationBalance} from '../packages/academy/neet/genetics-ecology-models.mjs';
test('all 32 chapters and 171 groups have introductory draft lessons and practice',()=>{
 const inv=biologyEngine.inventory();assert.equal(inv.lessons,35);assert.equal(inv.questions,215);assert.equal(inv.publicationReady,false);
 const rows=biologyCoverage();assert.equal(rows.length,32);assert.ok(rows.every(r=>r.chapterGroupCoverage&&r.lessonConcepts===r.concepts&&r.questionConcepts===r.concepts&&!r.publicationReady));assert.equal(rows.reduce((n,r)=>n+r.concepts,0),171);
 for(const r of rows){const qs=biologyEngine.reviewPractice([r.id],r.questions);assert.equal(qs.length,r.questions);assert.ok(qs.every(q=>q.chapter===r.id&&!Object.hasOwn(q,'correct')&&!Object.hasOwn(q,'solution')));assert.throws(()=>biologyEngine.reviewPractice([r.id],r.questions+1))}
});
test('Phase 19.4 adds exactly 20 chapter lessons, 100 concept MCQs and 20 challenge MCQs without modifying earlier records',()=>{
 const newLessons=biologyDraft.lessons.filter(l=>l.id.startsWith('neet-bio-19-4-')),newQs=biologyDraft.questions.filter(q=>q.id.startsWith('neet-bio-19-4-'));
 assert.equal(newLessons.length,20);assert.equal(newQs.length,120);assert.equal(newQs.filter(q=>q.difficulty==='challenge').length,20);assert.equal(new Set(newQs.filter(q=>q.difficulty!=='challenge').map(q=>q.concept)).size,100);
 assert.equal(new Set(newQs.filter(q=>q.difficulty==='challenge').map(q=>q.chapter)).size,20);
 assert.deepEqual(biologyDraft.lessons.slice(0,15),phase193Draft.lessons);assert.deepEqual(biologyDraft.questions.slice(0,95),phase193Draft.questions);
 assert.deepEqual([0,1,2,3].map(i=>newQs.filter(q=>q.correct===i).length),[30,30,30,30]);
});
test('single-locus Mendelian model yields correct proportions for every parental combination',()=>{
 assert.deepEqual(monohybridCross('Aa','Aa').counts,{AA:1,Aa:2,aa:1});assert.deepEqual(monohybridCross('AA','aa').counts,{AA:0,Aa:4,aa:0});
 for(const a of ['AA','Aa','aa'])for(const b of ['AA','Aa','aa']){const r=monohybridCross(a,b);assert.equal(Object.values(r.counts).reduce((x,y)=>x+y,0),4);assert.deepEqual(r.counts,monohybridCross(b,a).counts);assert.equal(r.dominantPhenotype+r.recessivePhenotype,4)}
 assert.throws(()=>monohybridCross('Bb','Aa'),RangeError);
});
test('Hardy-Weinberg model conserves frequency and rejects invalid inputs',()=>{
 for(const q of [0,.1,.3,.5,.9,1]){const r=hardyWeinberg(q);assert.ok(Math.abs(r.AA+r.Aa+r.aa-1)<1e-12);assert.ok(Math.abs(r.p+r.q-1)<1e-12)}
 assert.ok(Math.abs(hardyWeinberg(.3).Aa-.42)<1e-12);
 for(const q of [-.1,1.1,NaN,'0.5'])assert.throws(()=>hardyWeinberg(q),RangeError);
});
test('population balance models births, deaths and migration with safe bounds',()=>{
 assert.deepEqual(populationBalance(200,30,20,8,3),{final:215,netChange:15});assert.deepEqual(populationBalance(10,0,10,0,0),{final:0,netChange:-10});
 for(const a of [[10,0,11,0,0],[-1,0,0,0,0],[10,.5,0,0,0],[10,0,0,Infinity,0]])assert.throws(()=>populationBalance(...a),RangeError);
});
