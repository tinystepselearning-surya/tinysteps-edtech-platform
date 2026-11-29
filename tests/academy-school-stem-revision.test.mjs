import test from 'node:test';
import assert from 'node:assert/strict';
import {lessons,lessonsFor} from '../packages/academy/content/school-stem.ts';
import {chapters,links,prerequisites} from '../packages/academy/content/school-stem-curriculum.ts';
import {revisionDepthLessons,revisionDepthLinks,revisionDepthPrerequisites} from '../packages/academy/content/school-stem-revision-depth.ts';
import {starterMathAudit} from '../packages/academy/content/school-stem-mcq-audit.ts';
import {recallCards,buildRevisionPlan,recallQueue,referencesFor,revisionReferences,revisionChaptersFromAttempt} from '../packages/academy/content/school-stem-revision.ts';
import {prepareMixedAssessment} from '../packages/academy/content/school-stem-mixed-assessment.ts';
import {isPublicRoute} from '../packages/academy/site/public-routes.ts';
test('revision-depth lessons preserve explicit links and chapter coverage',()=>{
 assert.equal(revisionDepthLessons.length,20);assert.equal(revisionDepthLinks.length,20);assert.equal(revisionDepthPrerequisites.length,20);
 assert.equal(lessonsFor(6).length,48);assert.equal(lessonsFor(7).length,58);
 for(const l of revisionDepthLessons){assert.ok(lessons.some(x=>x.id===l.id));assert.ok(links.some(x=>x.lessonId===l.id));assert.ok(prerequisites.some(x=>x.lessonId===l.id));}
 assert.equal(isPublicRoute('foundation'),false);
});
test('all 75 independently re-solved mathematics starter answers match unique stored options',()=>{
 const a=starterMathAudit();assert.equal(a.length,75);assert.equal(new Set(a.map(x=>x.itemId)).size,75);
 assert.equal(new Set(a.map(x=>x.chapterId)).size,25);
 for(const x of a){assert.ok(x.match&&x.uniqueChoice,x.itemId);assert.ok(x.reason.trim());}
});
test('recall cards reuse existing lesson prompts and answers without counting new questions',()=>{
 assert.equal(recallCards.length,106);assert.equal(new Set(recallCards.map(c=>c.id)).size,106);
 for(const c of recallCards){const l=lessons.find(x=>x.id===c.lessonId);assert.ok(l);assert.equal(c.prompt,l.questions[0].prompt);assert.equal(c.answer,l.questions[0].choices[l.questions[0].correct]);assert.ok(chapters.some(x=>x.id===c.chapterId&&x.grade===c.grade));}
});
test('revision planner validates grade, places transitive prerequisites before dependants, and never duplicates cards',()=>{
 const p=buildRevisionPlan(7,['g7-math-2-7']);
 assert.ok(p.lessonIds.includes('stem-gap-balance-equation'));assert.ok(p.prerequisiteIds.includes('stem-expression'));assert.ok(p.prerequisiteIds.includes('stem-patterns'));
 const order=p.cards.map(c=>c.lessonId);assert.equal(new Set(order).size,order.length);
 for(const dep of prerequisites.filter(x=>order.includes(x.lessonId)))for(const id of dep.requires)assert.ok(order.indexOf(id)>=0&&order.indexOf(id)<order.indexOf(dep.lessonId),id);
 assert.throws(()=>buildRevisionPlan(7,[]));assert.throws(()=>buildRevisionPlan(7,['g6-math-1']));assert.throws(()=>buildRevisionPlan(7,['g7-math-2-7','g7-math-2-7']));
 assert.throws(()=>buildRevisionPlan(7,['g7-math-1-1','g7-math-1-2','g7-math-1-3','g7-math-1-4']));
});
test('recall queue puts unseen cards first and retains again ratings without treating self-report as mastery',()=>{
 const p=buildRevisionPlan(7,['g7-math-2-7']);const [a,b]=p.cards;
 assert.deepEqual(recallQueue(p,{}),p.cards);
 const queue=recallQueue(p,{[a.id]:'again',[b.id]:'remembered'});
 assert.equal(queue.at(-1).id,a.id);assert.ok(!queue.some(x=>x.id===b.id));
 assert.equal(recallQueue(p,Object.fromEntries(p.cards.map(c=>[c.id,'remembered']))).length,0);
 assert.throws(()=>recallQueue(p,{unknown:'again'}));assert.throws(()=>recallQueue(p,{[a.id]:'mastered'}));
});
test('assessment recommendations include unresolved and written self-review chapters, not fully correct objective-only chapters',()=>{
 const p=prepareMixedAssessment(7,['g7-math-2-7'],'numeric');const q=p.items[0];
 assert.deepEqual(revisionChaptersFromAttempt(p,{[q.id]:'7'}),[]);
 assert.deepEqual(revisionChaptersFromAttempt(p,{[q.id]:'6'}),['g7-math-2-7']);
 assert.deepEqual(revisionChaptersFromAttempt(p,{}),['g7-math-2-7']);
 const w=prepareMixedAssessment(7,['g7-math-2-7'],'written');assert.deepEqual(revisionChaptersFromAttempt(w,Object.fromEntries(w.items.map(x=>[x.id,'My explanation']))),['g7-math-2-7']);
});
test('formula and concept references are grade scoped, contextual and linked to registered chapters',()=>{
 assert.equal(revisionReferences.length,22);assert.equal(referencesFor(6).length,9);assert.equal(referencesFor(7).length,13);
 assert.equal(referencesFor(7,'g7-science-11').length,2);assert.equal(referencesFor(6,'g7-science-11').length,0);
 for(const r of revisionReferences){assert.ok(chapters.some(c=>c.id===r.chapterId));assert.ok(r.rule&&r.example&&r.condition);}
});
