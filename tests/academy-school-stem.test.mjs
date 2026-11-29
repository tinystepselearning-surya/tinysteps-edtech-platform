import test from 'node:test';
import assert from 'node:assert/strict';
import {grades,subjects,pathways,lessons,lessonsFor,curriculumSources,fractionStrip} from '../packages/academy/content/school-stem.ts';
import {chapterMappings,chapterSources,simpleCircuit,chapterChecks} from '../packages/academy/content/school-stem-expansion.ts';
import {books,chapters,links,prerequisites,chapterInventory,angleTurn} from '../packages/academy/content/school-stem-curriculum.ts';
import {gapLessons,gapLinks,equationBalance,reflectionRay} from '../packages/academy/content/school-stem-gap-closure.ts';
import {isPublicRoute} from '../packages/academy/site/public-routes.ts';
test('all five grades have six isolated proposed pathways',()=>{
 assert.equal(pathways.length,30);assert.equal(new Set(pathways.map(p=>p.id)).size,30);
 for(const g of grades)assert.deepEqual(pathways.filter(p=>p.grade===g).map(p=>p.subject),[...subjects]);
 for(const p of pathways){assert.ok(curriculumSources.some(s=>s.id===p.sourceId));assert.equal(p.mappingStatus,'proposed');}
});
test('150 Grade 6–7 lessons have unique practice identifiers and progressive levels',()=>{
 assert.equal(lessonsFor(6).length,70);assert.equal(lessonsFor(7).length,80);for(const g of [8,9,10])assert.equal(lessonsFor(g).length,0);
 assert.equal(new Set(lessons.map(l=>l.id)).size,150);const questions=lessons.flatMap(l=>l.questions);
 assert.equal(questions.length,450);assert.equal(new Set(questions.map(q=>q.id)).size,450);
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
 assert.equal(chapterChecks.length,4);const lessonIds=new Set(lessons.flatMap(l=>l.questions.map(q=>q.id)));
 const ids=chapterChecks.flatMap(c=>c.questions.map(q=>q.id));assert.equal(ids.length,16);assert.equal(new Set(ids).size,16);
 for(const c of chapterChecks){assert.ok(lessonsFor(c.grade).some(l=>l.id===c.lessonId));assert.ok(links.some(m=>m.lessonId===c.lessonId&&m.kind==='selected-concept'));for(const q of c.questions){assert.ok(!lessonIds.has(q.id));assert.equal(q.choices.length,4);assert.equal(new Set(q.choices).size,4);assert.ok(q.correct>=0&&q.correct<4&&q.explanation);}}
});
test('all 49 chapter slots have unique book identities and explicit source confidence',()=>{
 assert.deepEqual(books.map(b=>b.topics.length),[10,12,8,7,12]);assert.equal(chapters.length,49);assert.equal(new Set(chapters.map(c=>c.id)).size,49);
 assert.equal(chapterInventory(6).length,22);assert.equal(chapterInventory(7).length,27);
 for(const c of chapters){assert.ok(books.some(b=>b.id===c.bookId&&b.grade===c.grade));assert.ok(['official-topic-checked','catalogue-provisional'].includes(c.sourceStatus));}
 assert.equal(chapters.filter(c=>c.sourceStatus==='official-topic-checked').length,35);
 assert.equal(chapters.filter(c=>c.bookId==='g7-math-2'&&c.sourceStatus==='catalogue-provisional').length,7);
 for(const l of links){const c=chapters.find(c=>c.id===l.chapterId);assert.ok(c);assert.ok(lessonsFor(c.grade).some(x=>x.id===l.lessonId));}
 assert.equal(new Set(links.map(l=>l.lessonId)).size,lessons.length);
 assert.deepEqual(chapterInventory(7).find(c=>c.id==='g7-math-1-3').lessonIds,['stem-decimals','stem-depth-decimal-grid-addition','stem-close-decimal-density']);
 assert.deepEqual(chapterInventory(7).find(c=>c.id==='g7-math-1-3').extensionIds,[]);
 assert.equal(chapterInventory(6).filter(c=>c.lessonIds.length).length,22);
 assert.equal(chapterInventory(7).filter(c=>c.lessonIds.length).length,27);
});
test('prerequisite graph contains valid nodes and no cycles',()=>{
 const ids=new Set(lessons.map(l=>l.id));const graph=new Map(prerequisites.map(p=>[p.lessonId,p.requires]));
 assert.equal(graph.size,prerequisites.length);
 function visit(id,stack=new Set()){assert.ok(ids.has(id));assert.ok(!stack.has(id),'Prerequisite cycle');const next=new Set([...stack,id]);for(const dep of graph.get(id)||[])visit(dep,next);}
 for(const p of prerequisites){assert.ok(p.requires.length);visit(p.lessonId);}
});
test('angle model classifies boundary cases and rejects invalid values',()=>{
 for(const [n,kind] of [[0,'zero'],[45,'acute'],[90,'right'],[135,'obtuse'],[180,'straight']])assert.equal(angleTurn(n).kind,kind);
 assert.ok(Math.abs(angleTurn(90).x-150)<1e-9);assert.ok(Math.abs(angleTurn(90).y-30)<1e-9);
 for(const n of [-1,181,45.5,NaN,Infinity])assert.throws(()=>angleTurn(n));
});
test('gap closure adds exactly one original lesson per formerly empty slot, without silently upgrading source confidence',()=>{
 assert.equal(gapLessons.length,28);assert.equal(gapLinks.length,28);assert.equal(new Set(gapLinks.map(l=>l.chapterId)).size,28);
 for(const c of [...chapterInventory(6),...chapterInventory(7)])assert.ok(c.lessonIds.length>0,c.id);
 assert.equal(chapters.find(c=>c.id==='g7-math-2-5').topic,'Data and averages');
 assert.equal(chapters.find(c=>c.id==='g7-math-2-5').sourceStatus,'catalogue-provisional');
});
test('equation balance preserves equality and reflection angles match at bounded inputs',()=>{
 assert.deepEqual(equationBalance(5,3,0),{leftKnown:3,right:8,solved:false});
 assert.deepEqual(equationBalance(5,3,3),{leftKnown:0,right:5,solved:true});
 assert.throws(()=>equationBalance(5,3,4));assert.throws(()=>equationBalance(NaN,3,1));
 for(const n of [0,35,80])assert.equal(reflectionRay(n).reflection,n);
 assert.equal(reflectionRay(0).x,0);assert.equal(reflectionRay(0).y,100);
 assert.throws(()=>reflectionRay(81));assert.throws(()=>reflectionRay(NaN));
});
