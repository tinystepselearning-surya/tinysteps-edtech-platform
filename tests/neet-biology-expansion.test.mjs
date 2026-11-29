import test from 'node:test';
import assert from 'node:assert/strict';
import {biologyDraft,biologyEngine,biologyCoverage,mergeBiologyDrafts,phase193Draft} from '../packages/academy/neet/biology-inventory.mjs';
import {lungVolumes,chromosomeCounts,nephronStages} from '../packages/academy/neet/physiology-models.mjs';
import {createNeetReviewEngine} from '../packages/academy/neet/engine.mjs';
import registry from '../packages/academy/neet/registry.json' with {type:'json'};
import crosswalk from '../packages/academy/neet/source-crosswalk.json' with {type:'json'};
test('Phase 19.3 snapshot remains intact after further expansion',()=>{
 const prior=createNeetReviewEngine(registry,phase193Draft,crosswalk),inv=prior.inventory();assert.equal(inv.lessons,15);assert.equal(inv.questions,95);assert.equal(inv.chapters,32);assert.equal(inv.publicationReady,false);
 const complete=registry.chapters.filter(c=>{const v=prior.chapter(c.id);return c.concepts.every(x=>v.lessons.some(l=>l.concepts.includes(x.id))&&v.questions.some(q=>q.concept===x.id))});assert.equal(complete.length,12);assert.equal(complete.reduce((n,c)=>n+c.concepts.length,0),71);
});
test('new questions have unique normalized stems, valid chapter links, and explanations',()=>{
 const questions=biologyDraft.questions,ids=new Set(questions.map(q=>q.id));
 assert.equal(ids.size,questions.length);assert.equal(new Set(questions.map(q=>q.stem.normalize('NFC').toLowerCase().trim().replace(/\s+/g,' '))).size,questions.length);
 for(const q of questions){assert.equal(q.type,'single-choice');assert.equal(q.choices.length,4);assert.equal(new Set(q.choices.map(c=>c.toLowerCase())).size,4);assert.ok(q.solution.length>=60);assert.ok(q.correct>=0&&q.correct<4);assert.ok(biologyDraft.lessons.some(l=>l.chapter===q.chapter&&l.concepts.includes(q.concept)));assert.equal(biologyEngine.feedback(q.id,q.correct).correct,true);}
 const newQuestions=questions.filter(q=>q.id.startsWith('neet-bio-19-3-'));
 assert.equal(newQuestions.length,83);assert.equal(newQuestions.filter(q=>q.difficulty==='challenge').length,12);
 const positions=[0,1,2,3].map(i=>newQuestions.filter(q=>q.correct===i).length);
 assert.ok(Math.max(...positions)-Math.min(...positions)<=1);
});
test('each expanded chapter serves its full draft question pool without exposed answer fields',()=>{
 for(const c of biologyCoverage().filter(c=>c.questions)){
  const qs=biologyEngine.reviewPractice([c.id],c.questions);
  assert.equal(qs.length,c.questions);assert.ok(qs.every(q=>q.chapter===c.id&&!Object.hasOwn(q,'correct')&&!Object.hasOwn(q,'solution')));
  assert.throws(()=>biologyEngine.reviewPractice([c.id],c.questions+1));
 }
});
test('merged batches reject unsafe metadata and duplicate content',()=>{
 assert.throws(()=>mergeBiologyDrafts([{...biologyDraft,publicationReady:true}]));
 assert.throws(()=>createNeetReviewEngine(registry,mergeBiologyDrafts([biologyDraft,biologyDraft]),crosswalk));
});
test('lung-volume model preserves capacity identities and rejects invalid values',()=>{
 assert.deepEqual(lungVolumes(500,2500,1000,1200),{inspiratoryCapacity:3000,functionalResidualCapacity:2200,vitalCapacity:4000,totalLungCapacity:5200});
 assert.equal(lungVolumes(450,2500,1100,1200).totalLungCapacity,5250);
 for(const input of [[0,1,1,1],[-1,2,3,4],[500,Infinity,0,0],[500,7000,0,0]])assert.throws(()=>lungVolumes(...input),RangeError);
});
test('chromosome counts reflect replication and reduction',()=>{
 assert.deepEqual(chromosomeCounts(8,'g1'),{chromosomes:8,dnaMolecules:8,cells:1});
 assert.deepEqual(chromosomeCounts(8,'s'),{chromosomes:8,dnaMolecules:16,cells:1});
 assert.deepEqual(chromosomeCounts(8,'mitosis'),{chromosomes:8,dnaMolecules:8,cells:2});
 assert.deepEqual(chromosomeCounts(8,'meiosis1'),{chromosomes:4,dnaMolecules:8,cells:2});
 assert.deepEqual(chromosomeCounts(8,'meiosis2'),{chromosomes:4,dnaMolecules:4,cells:4});
 for(const args of [[3,'g1'],[0,'g1'],[42,'g1'],[8,'unknown']])assert.throws(()=>chromosomeCounts(...args),RangeError);
});
test('nephron model follows physiological order and remains immutable',()=>{
 assert.equal(nephronStages.length,6);assert.match(nephronStages[0].label,/Bowman/);assert.match(nephronStages[5].detail,/ADH/);assert.ok(nephronStages.every(Object.isFrozen));assert.ok(Object.isFrozen(nephronStages));
});
