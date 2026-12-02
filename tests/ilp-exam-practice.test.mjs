import test from 'node:test';
import assert from 'node:assert/strict';
import {examPractice,programmes,practiceFor} from '../packages/interactive-learning/activities/exam-practice.ts';
test('each non-main programme has a complete distinct draft question bank',()=>{
 const labs=['math','physics','chemistry','friction','energy','collision','circuit'];
 for(const lab of labs){
  const seen=new Set();
  for(const p of programmes.slice(1)){
   const q=examPractice[p][lab];assert.ok(q.question&&q.explanation&&q.options[q.answer]);assert.equal(q.options.length,new Set(q.options).size);assert.ok(!seen.has(q.question));seen.add(q.question);
  }
 }
 const base={question:'Base',options:['a','b'],answer:0,explanation:'Base explanation'};
 assert.equal(practiceFor('JEE Main','math',base),base);assert.notEqual(practiceFor('JEE Advanced','math',base),base);
});
