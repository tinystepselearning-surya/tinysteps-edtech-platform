import test from 'node:test';
import assert from 'node:assert/strict';
import {lessons,lessonsFor} from '../packages/academy/content/school-stem.ts';
import {chapterChecks} from '../packages/academy/content/school-stem-expansion.ts';
import {chapters,links,prerequisites} from '../packages/academy/content/school-stem-curriculum.ts';
import {mixedItems,expandedBanks,prepareMixedAssessment} from '../packages/academy/content/school-stem-mixed-assessment.ts';
import {completionMcqs,completionWritten} from '../packages/academy/content/school-stem-completion-bank.ts';
import {completionLessons,completionLinks,completionPrerequisites,fractionProductGrid,rulerOffset,shadowGeometry,distanceTimeGraph} from '../packages/academy/content/school-stem-completion-depth.ts';
import {isPublicRoute} from '../packages/academy/site/public-routes.ts';
test('23B.6 meets initial per-chapter and overall inventory thresholds with unique identities',()=>{
 assert.equal(completionMcqs.length,98);assert.equal(completionWritten.length,49);
 for(const c of chapters){assert.equal(completionMcqs.filter(q=>q.chapterId===c.id).length,2);assert.equal(completionWritten.filter(q=>q.chapterId===c.id).length,1);}
 assert.equal(expandedBanks.filter(b=>b.items.length===10).length,19);
 assert.equal(expandedBanks.filter(b=>b.items.length===11).length,30);
 const all=[...mixedItems,...lessons.flatMap(l=>l.questions),...chapterChecks.flatMap(c=>c.questions)];
 assert.equal(all.length,986);assert.equal(new Set(all.map(q=>q.id)).size,986);
 for(const b of expandedBanks){const p=prepareMixedAssessment(b.grade,[b.chapterId]);assert.equal(p.items.length,b.items.length);assert.ok(p.items.every(q=>q.chapterId===b.chapterId));}
});
test('eight new lessons retain explicit chapter and prerequisite links',()=>{
 assert.equal(completionLessons.length,8);assert.equal(completionLinks.length,8);assert.equal(completionPrerequisites.length,8);
 assert.equal(lessonsFor(6).length,70);assert.equal(lessonsFor(7).length,80);
 for(const l of completionLessons){assert.ok(lessons.some(x=>x.id===l.id));assert.ok(links.some(x=>x.lessonId===l.id));assert.ok(prerequisites.some(x=>x.lessonId===l.id));}
 assert.equal(isPublicRoute('foundation'),false);
});
test('fraction area model calculates overlap and handles zero/full selections',()=>{
 assert.deepEqual(fractionProductGrid(3,4,2,3),{columns:3,rows:4,selectedColumns:2,selectedRows:3,total:12,overlap:6});
 assert.equal(fractionProductGrid(3,4,0,3).overlap,0);
 assert.equal(fractionProductGrid(6,6,6,6).overlap,36);
 for(const args of [[1,4,1,1],[3,4,4,1],[3,4,1,-1],[3,4,1.5,2]])assert.throws(()=>fractionProductGrid(...args));
});
test('measurement offset model preserves length at nonzero and maximum start',()=>{
 assert.deepEqual(rulerOffset(2,7),{start:2,end:9,length:7});
 assert.deepEqual(rulerOffset(8,12),{start:8,end:20,length:12});
 assert.equal(rulerOffset(0,7).length,rulerOffset(8,7).length);
 assert.throws(()=>rulerOffset(9,7));assert.throws(()=>rulerOffset(2,0));assert.throws(()=>rulerOffset(NaN,1));
});
test('ideal point-source shadow and motion graph preserve mathematical relationships',()=>{
 assert.equal(shadowGeometry(10).shadowHeight,8);assert.equal(shadowGeometry(20).shadowHeight,4);
 assert.ok(shadowGeometry(30).shadowHeight<shadowGeometry(20).shadowHeight);
 assert.throws(()=>shadowGeometry(0));assert.throws(()=>shadowGeometry(31));
 assert.deepEqual(distanceTimeGraph(10),{pause:10,points:[[0,0],[10,40],[20,40],[30,60]],distance:60,time:30,average:2});
 assert.equal(distanceTimeGraph(0).average,3);assert.equal(distanceTimeGraph(20).average,1.5);
 assert.throws(()=>distanceTimeGraph(-1));assert.throws(()=>distanceTimeGraph(21));
});
