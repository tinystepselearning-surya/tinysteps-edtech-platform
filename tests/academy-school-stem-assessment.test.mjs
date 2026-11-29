import test from 'node:test';
import assert from 'node:assert/strict';
import {lessons,lessonsFor} from '../packages/academy/content/school-stem.ts';
import {chapterChecks} from '../packages/academy/content/school-stem-expansion.ts';
import {chapters,links,prerequisites} from '../packages/academy/content/school-stem-curriculum.ts';
import {chapterBankItems} from '../packages/academy/content/school-stem-chapter-bank.ts';
import {assessmentLevels,chapterBanks,banksFor,prepareStemAssessment,evaluateStemAssessment,prepareStemReview} from '../packages/academy/content/school-stem-assessment.ts';
import {additionalDepthLessons,additionalDepthLinks,additionalDepthPrerequisites,rectangleGrid,journeySpeed} from '../packages/academy/content/school-stem-assessment-depth.ts';
import {isPublicRoute} from '../packages/academy/site/public-routes.ts';
test('49 starter banks cover every registered chapter with distinct IDs and three thinking levels',()=>{
 assert.equal(chapterBanks.length,49);assert.equal(chapterBankItems.length,147);
 assert.equal(banksFor(6).length,22);assert.equal(banksFor(7).length,27);
 const ids=new Set(chapterBankItems.map(q=>q.id));assert.equal(ids.size,147);
 assert.equal(new Set(chapterBankItems.map(q=>q.prompt.trim().toLowerCase())).size,147);
 for(const q of [...lessons.flatMap(l=>l.questions),...chapterChecks.flatMap(c=>c.questions)])assert.ok(!ids.has(q.id),q.id);
 for(const b of chapterBanks){
  const chapter=chapters.find(c=>c.id===b.chapterId);assert.ok(chapter);assert.equal(chapter.grade,b.grade);assert.equal(chapter.sourceStatus,b.sourceStatus);
  assert.deepEqual(b.questions.map(q=>q.level),[...assessmentLevels]);
  for(const q of b.questions){assert.equal(q.chapterId,b.chapterId);assert.equal(q.origin,'independent-chapter-bank');assert.equal(q.choices.length,4);assert.equal(new Set(q.choices).size,4);assert.ok(Number.isInteger(q.correct)&&q.correct>=0&&q.correct<4);assert.ok(q.prompt.trim()&&q.explanation.trim());}
 }
});
test('assessment selection is bounded, unique, level-aware and restricted to the chosen grade',()=>{
 const plan=prepareStemAssessment(6,['g6-math-7','g6-science-4','g6-math-6']);
 assert.equal(plan.items.length,9);assert.equal(new Set(plan.items.map(q=>q.id)).size,9);
 assert.deepEqual(plan.items.map(q=>q.level),['understand','understand','understand','apply','apply','apply','reason','reason','reason']);
 assert.equal(prepareStemAssessment(7,['g7-math-2-7'],'reason').items.length,1);
 assert.throws(()=>prepareStemAssessment(6,[]));assert.throws(()=>prepareStemAssessment(6,['g6-math-7','g6-math-7']));
 assert.throws(()=>prepareStemAssessment(6,['g7-math-1-1']));assert.throws(()=>prepareStemAssessment(8,['g6-math-7']));
 assert.throws(()=>prepareStemAssessment(7,['unknown']));assert.throws(()=>prepareStemAssessment(7,['g7-math-1-1'],'random'));
 assert.throws(()=>prepareStemAssessment(6,['g6-math-1','g6-math-2','g6-math-3','g6-math-4']));
});
test('scoring distinguishes correct, incorrect and unanswered, and retry selects only unresolved items',()=>{
 const plan=prepareStemAssessment(6,['g6-math-7','g6-science-4']);
 const [a,b]=plan.items;const responses={[a.id]:a.correct,[b.id]:(b.correct+1)%4};
 const score=evaluateStemAssessment(plan,responses);
 assert.deepEqual([score.correct,score.incorrect,score.unanswered,score.total],[1,1,4,6]);
 assert.equal(score.byChapter.reduce((n,x)=>n+x.total,0),6);assert.equal(score.byLevel.reduce((n,x)=>n+x.correct,0),1);
 assert.equal(score.reviewItemIds.length,5);assert.ok(!score.reviewItemIds.includes(a.id));
 const retry=prepareStemReview(plan,responses);assert.ok(retry);assert.equal(retry.items.length,5);assert.deepEqual(retry.items.map(q=>q.id),score.reviewItemIds);
 const full=Object.fromEntries(plan.items.map(q=>[q.id,q.correct]));
 assert.equal(evaluateStemAssessment(plan,full).correct,6);assert.equal(prepareStemReview(plan,full),null);
 assert.equal(evaluateStemAssessment(plan,{}).unanswered,6);
 assert.throws(()=>evaluateStemAssessment(plan,{'unknown':0}));assert.throws(()=>evaluateStemAssessment(plan,{[a.id]:4}));assert.throws(()=>evaluateStemAssessment(plan,{[a.id]:-1}));assert.throws(()=>evaluateStemAssessment(plan,{[a.id]:1.5}));
});
test('additional lessons integrate without creating new public routes or abandoning existing mappings',()=>{
 assert.equal(additionalDepthLessons.length,8);assert.equal(additionalDepthLinks.length,8);assert.equal(additionalDepthPrerequisites.length,8);
 assert.equal(lessonsFor(6).length,48);assert.equal(lessonsFor(7).length,58);
 for(const l of additionalDepthLessons){assert.ok(lessons.some(x=>x.id===l.id));assert.ok(links.some(x=>x.lessonId===l.id));assert.ok(prerequisites.some(x=>x.lessonId===l.id));}
 assert.equal(isPublicRoute('foundation'),false);
});
test('new models preserve fixed perimeter and use distance divided by total elapsed time',()=>{
 assert.deepEqual(rectangleGrid(3),{length:3,width:7,area:21,perimeter:20});
 assert.equal(Math.max(...Array.from({length:9},(_,i)=>rectangleGrid(i+1).area)),25);
 assert.throws(()=>rectangleGrid(0));assert.throws(()=>rectangleGrid(10));assert.throws(()=>rectangleGrid(1.5));
 assert.deepEqual(journeySpeed(20,30),{distance:90,time:50,average:1.8,firstSpeed:3,secondSpeed:1});
 assert.equal(journeySpeed(10,20).average,3);assert.throws(()=>journeySpeed(0,30));assert.throws(()=>journeySpeed(30,61));
});
