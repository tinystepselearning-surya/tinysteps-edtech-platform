import test from 'node:test';
import assert from 'node:assert/strict';
import {grades,subjects,pathways,lessons,lessonsFor,curriculumSources,fractionStrip} from '../packages/academy/content/school-stem.ts';
import {chapterMappings,chapterSources,simpleCircuit,chapterChecks} from '../packages/academy/content/school-stem-expansion.ts';
import {isPublicRoute} from '../packages/academy/site/public-routes.ts';
test('all five grades have six isolated proposed pathways',()=>{
 assert.equal(pathways.length,30);assert.equal(new Set(pathways.map(p=>p.id)).size,30);
 for(const g of grades)assert.deepEqual(pathways.filter(p=>p.grade===g).map(p=>p.subject),[...subjects]);
 for(const p of pathways){assert.ok(curriculumSources.some(s=>s.id===p.sourceId));assert.equal(p.mappingStatus,'proposed');}
});
test('sixteen Grade 6–7 lessons have unique practice identifiers and progressive levels',()=>{
 assert.equal(lessonsFor(6).length,10);assert.equal(lessonsFor(7).length,6);for(const g of [8,9,10])assert.equal(lessonsFor(g).length,0);
 assert.equal(new Set(lessons.map(l=>l.id)).size,16);const questions=lessons.flatMap(l=>l.questions);
 assert.equal(questions.length,48);assert.equal(new Set(questions.map(q=>q.id)).size,48);
 for(const l of lessons){assert.ok(pathways.some(p=>p.id===l.pathwayId));assert.ok(l.explanation&&l.example&&l.investigate&&l.misconception);assert.deepEqual(l.questions.map(q=>q.level),['understand','apply','reason']);}
 for(const q of questions){assert.equal(q.choices.length,4);assert.equal(new Set(q.choices).size,4);assert.ok(Number.isInteger(q.correct)&&q.correct>=0&&q.correct<4&&q.explanation);}
});
test('equal-part teaching model handles extremes and rejects invalid inputs',()=>{
 assert.deepEqual(fractionStrip(4,2),{parts:4,selected:2,cells:[true,true,false,false],proportion:.5});
 assert.equal(fractionStrip(8,4).proportion,.5);assert.equal(fractionStrip(12,0).proportion,0);assert.equal(fractionStrip(12,12).proportion,1);
 for(const [p,s] of [[1,0],[13,0],[4,5],[4,-1],[4,1.5],[NaN,0],[4,NaN]])assert.throws(()=>fractionStrip(p,s));
});
test('unapproved STEM foundation route stays outside public release allowlist',()=>assert.equal(isPublicRoute('foundation'),false));
test('selected chapter mappings resolve to the correct grade and official reference, not full approval',()=>{
 assert.equal(chapterMappings.length,12);assert.equal(new Set(chapterMappings.map(m=>m.lessonId)).size,12);
 for(const m of chapterMappings){assert.ok(lessonsFor(m.grade).some(l=>l.id===m.lessonId));assert.equal(m.scope,'chapter-reference-checked');assert.equal(m.source,m.grade===6?chapterSources.grade6:chapterSources.grade7);assert.ok(Number.isInteger(m.chapter)&&m.chapter>0);}
 assert.ok(chapterSources.grade7Part2.includes('ciet.ncert.gov.in'));
});
test('circuit requires both a closed switch and connected wire',()=>{
 for(const closed of [true,false])for(const connected of [true,false])assert.deepEqual(simpleCircuit(closed,connected),{lampOn:closed&&connected,complete:closed&&connected});
 assert.throws(()=>simpleCircuit(null,true));assert.throws(()=>simpleCircuit(true,1));
});
test('concept checkpoints have original non-overlapping practice items and mapped lessons',()=>{
 assert.equal(chapterChecks.length,2);const lessonIds=new Set(lessons.flatMap(l=>l.questions.map(q=>q.id)));
 const ids=chapterChecks.flatMap(c=>c.questions.map(q=>q.id));assert.equal(ids.length,8);assert.equal(new Set(ids).size,8);
 for(const c of chapterChecks){assert.ok(lessonsFor(c.grade).some(l=>l.id===c.lessonId));assert.ok(chapterMappings.some(m=>m.lessonId===c.lessonId));for(const q of c.questions){assert.ok(!lessonIds.has(q.id));assert.equal(q.choices.length,4);assert.equal(new Set(q.choices).size,4);assert.ok(q.correct>=0&&q.correct<4&&q.explanation);}}
});
