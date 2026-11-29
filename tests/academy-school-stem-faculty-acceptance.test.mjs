import test from 'node:test';
import assert from 'node:assert/strict';
import {academicItems} from '../packages/academy/content/school-stem-bank-quality.ts';
import {exactNumericOption,screenStemAssessment,facultyReviewManifest} from '../packages/academy/content/school-stem-faculty-acceptance.ts';
import {stemReleaseReadiness} from '../packages/academy/content/school-stem-release-readiness.ts';
test('numeric screening compares exact simple rational values with same unit, without evaluating arbitrary code',()=>{
 assert.equal(exactNumericOption('1/2'),exactNumericOption('8/16'));
 assert.equal(exactNumericOption('0.29×2.1'),exactNumericOption('2.9×0.21'));
 assert.equal(exactNumericOption('−0.5'),exactNumericOption('-1/2'));
 assert.equal(exactNumericOption('0 cm'),exactNumericOption('0.00 cm'));
 assert.notEqual(exactNumericOption('1 cm'),exactNumericOption('1 m'));
 assert.equal(exactNumericOption('1/0'),null);
 assert.equal(exactNumericOption('2+3'),null);
 assert.equal(exactNumericOption('1e2'),null);
 assert.equal(exactNumericOption('Math.random()'),null);
});
test('screening distinguishes literal numeric equivalence from human interpretation',()=>{
 const q=academicItems().find(i=>i.question.kind==='mcq');
 const a={...q,id:'a',question:{...q.question,prompt:'Find the value of the fraction in this example',choices:['1/2','2/4','2','3'],correct:0}};
 const b={...a,id:'b',question:{...a.question,prompt:'Find the value of the fraction in this model'}};
 const s=screenStemAssessment([a,b]);
 assert.equal(s.numericOptions.length,2);assert.equal(s.numericOptions[0].containsKey,true);
 assert.equal(s.similarPrompts.length,1);assert.match(s.scope,/human semantic/);
});
test('three targeted distractor corrections preserve four distinct numerical choices and original answers',()=>{
 const items=academicItems();
 for(const [prompt,answer] of [['Which division equals 4.5 ÷ 0.5?','45 ÷ 5'],['Calculate 5/6 × 3/10.','1/4'],['Three friends share two equal cakes equally. What fraction of one cake does each receive?','2/3']]){
 const item=items.find(i=>i.question.prompt===prompt);assert.ok(item,prompt);
 assert.equal(item.question.kind,'mcq');assert.equal(item.question.choices[item.question.correct],answer);
 const values=item.question.choices.map(exactNumericOption);assert.ok(values.every(v=>v!==null));assert.equal(new Set(values).size,4);
 }
});
test('faculty packages reconcile entire inventory and cannot record approval',()=>{
 const six=facultyReviewManifest(6),seven=facultyReviewManifest(7),all=[...six,...seven];
 assert.equal(six.length,22);assert.equal(seven.length,27);
 assert.equal(all.reduce((n,c)=>n+c.lessonIds.length,0),150);
 assert.equal(all.reduce((n,c)=>n+c.itemIds.length,0),986);
 assert.equal(new Set(all.flatMap(c=>c.itemIds)).size,986);
 assert.equal(all.filter(c=>c.supplementary).length,14);
 assert.ok(all.every(c=>c.faculty==='pending'));
 const result=screenStemAssessment(academicItems());assert.equal(result.scanned,986);assert.equal(result.mcqs,858);
 assert.equal(stemReleaseReadiness().eligible,false);assert.equal(stemReleaseReadiness().publicRoute,false);
});
