import test from 'node:test';
import assert from 'node:assert/strict';
import {lessonsFor} from '../packages/academy/content/school-stem.ts';
import {chapters,links,prerequisites} from '../packages/academy/content/school-stem-curriculum.ts';
import {grade6Closure} from '../packages/academy/content/school-stem-closure-grade6.ts';
import {grade7Closure} from '../packages/academy/content/school-stem-closure-grade7.ts';
import {starterMathAudit} from '../packages/academy/content/school-stem-mcq-audit.ts';
import {starterScienceAudit} from '../packages/academy/content/school-stem-science-audit.ts';
import {academicItems,inspectAcademicItems,academicQualityStatus,normalizeStem} from '../packages/academy/content/school-stem-bank-quality.ts';
import {buildRevisionPlan,recallCards} from '../packages/academy/content/school-stem-revision.ts';
import {isPublicRoute} from '../packages/academy/site/public-routes.ts';
test('44 additional lessons reach 150 and retain chapter and prerequisite integrity',()=>{
 assert.equal(grade6Closure.lessons.length,22);assert.equal(grade7Closure.lessons.length,22);
 assert.equal(lessonsFor(6).length,70);assert.equal(lessonsFor(7).length,80);assert.equal(recallCards.length,150);
 for(const resource of [grade6Closure,grade7Closure])for(const l of resource.lessons){assert.ok(links.some(x=>x.lessonId===l.id));assert.ok(prerequisites.some(x=>x.lessonId===l.id));}
 for(const c of chapters){assert.ok(links.filter(l=>l.chapterId===c.id&&l.kind==='selected-concept').length>=2,c.id);const plan=buildRevisionPlan(c.grade,[c.id]);assert.ok(plan.cards.length>=2);assert.equal(new Set(plan.cards.map(x=>x.id)).size,plan.cards.length);}
 assert.equal(isPublicRoute('foundation'),false);
});
test('all 147 starter MCQs have matching separately reasoned answers and unique matching options',()=>{
 const result=[...starterMathAudit(),...starterScienceAudit()];
 assert.equal(starterScienceAudit().length,72);assert.equal(result.length,147);assert.equal(new Set(result.map(q=>q.itemId)).size,147);
 for(const q of result){assert.ok(q.match&&q.uniqueChoice,q.itemId);assert.ok(q.reason.trim());}
});
test('full runtime inventory has 986 items and valid structural fields without equating those checks to academic approval',()=>{
 const items=academicItems(),report=inspectAcademicItems(items);
 assert.equal(report.total,986);assert.deepEqual(report.counts,{mcq:858,numeric:30,written:98});
 assert.equal(new Set(items.map(x=>x.id)).size,986);assert.deepEqual(report.issues,[]);
 assert.equal(report.keys.reduce((n,k)=>n+k,0),858);
 const six=academicQualityStatus(6),seven=academicQualityStatus(7);
 assert.equal(six.total,450);assert.equal(seven.total,536);assert.equal(six.independentlyChecked,100);assert.equal(seven.independentlyChecked,126);
 assert.equal(six.remainingObjective+seven.remainingObjective,662);assert.equal(six.writtenPending+seven.writtenPending,49);
});
test('quality checker exposes deliberate duplicate prompts, repeated options and malformed keys',()=>{
 const a=academicItems().find(x=>x.question.kind==='mcq');
 const b={...a,id:'fixture-duplicate',question:{...a.question,choices:['A','A','C','D'],correct:5}};
 const result=inspectAcademicItems([a,b]);
 assert.equal(result.exactPromptGroups.length,1);assert.equal(result.issues.length,2);
 assert.equal(normalizeStem('  A  question? '),'a question?');
 assert.notEqual(normalizeStem('−3'),normalizeStem('3'));
});
