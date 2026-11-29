import test from 'node:test';
import assert from 'node:assert/strict';
import {grades,subjects,pathways,lessons,lessonsFor,curriculumSources,fractionStrip} from '../packages/academy/content/school-stem.ts';
import {isPublicRoute} from '../packages/academy/site/public-routes.ts';
test('all five grades have six isolated proposed pathways',()=>{
 assert.equal(pathways.length,30);assert.equal(new Set(pathways.map(p=>p.id)).size,30);
 for(const g of grades)assert.deepEqual(pathways.filter(p=>p.grade===g).map(p=>p.subject),[...subjects]);
 for(const p of pathways){assert.ok(curriculumSources.some(s=>s.id===p.sourceId));assert.equal(p.mappingStatus,'proposed');}
});
test('six grade 6 pilot lessons have original unique practice identifiers and progressive levels',()=>{
 assert.equal(lessonsFor(6).length,6);for(const g of [7,8,9,10])assert.equal(lessonsFor(g).length,0);
 assert.equal(new Set(lessons.map(l=>l.id)).size,6);const questions=lessons.flatMap(l=>l.questions);
 assert.equal(questions.length,18);assert.equal(new Set(questions.map(q=>q.id)).size,18);
 for(const l of lessons){assert.ok(pathways.some(p=>p.id===l.pathwayId));assert.ok(l.explanation&&l.example&&l.investigate&&l.misconception);assert.deepEqual(l.questions.map(q=>q.level),['understand','apply','reason']);}
 for(const q of questions){assert.equal(q.choices.length,4);assert.equal(new Set(q.choices).size,4);assert.ok(Number.isInteger(q.correct)&&q.correct>=0&&q.correct<4&&q.explanation);}
});
test('equal-part teaching model handles extremes and rejects invalid inputs',()=>{
 assert.deepEqual(fractionStrip(4,2),{parts:4,selected:2,cells:[true,true,false,false],proportion:.5});
 assert.equal(fractionStrip(8,4).proportion,.5);assert.equal(fractionStrip(12,0).proportion,0);assert.equal(fractionStrip(12,12).proportion,1);
 for(const [p,s] of [[1,0],[13,0],[4,5],[4,-1],[4,1.5],[NaN,0],[4,NaN]])assert.throws(()=>fractionStrip(p,s));
});
test('unapproved STEM foundation route stays outside public release allowlist',()=>assert.equal(isPublicRoute('foundation'),false));
