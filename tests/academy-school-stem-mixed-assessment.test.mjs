import test from 'node:test';
import assert from 'node:assert/strict';
import {lessons,lessonsFor} from '../packages/academy/content/school-stem.ts';
import {chapterChecks} from '../packages/academy/content/school-stem-expansion.ts';
import {chapters,links,prerequisites} from '../packages/academy/content/school-stem-curriculum.ts';
import {mixedItems,expandedBanks,expandedBanksFor,prepareMixedAssessment,evaluateMixedAssessment,prepareMixedRetry,parseStemNumber,isMixedAnswered} from '../packages/academy/content/school-stem-mixed-assessment.ts';
import {deeperLessons,deeperLinks,deeperPrerequisites,numberLineMoves,dataOutlier} from '../packages/academy/content/school-stem-advanced-depth.ts';
import {isPublicRoute} from '../packages/academy/site/public-routes.ts';
test('expanded chapter bank has 520 unique items with all 49 chapter slots represented',()=>{
 assert.equal(expandedBanks.length,49);assert.equal(mixedItems.length,520);
 assert.equal(new Set(mixedItems.map(q=>q.id)).size,520);
 assert.equal(new Set(mixedItems.map(q=>q.prompt.trim().toLowerCase())).size,520);
 assert.equal(mixedItems.filter(q=>q.kind==='mcq').length,392);assert.equal(mixedItems.filter(q=>q.kind==='numeric').length,30);assert.equal(mixedItems.filter(q=>q.kind==='written').length,98);
 const legacyIds=new Set([...lessons.flatMap(l=>l.questions),...chapterChecks.flatMap(c=>c.questions)].map(q=>q.id));
 for(const q of mixedItems){assert.ok(!legacyIds.has(q.id));assert.ok(chapters.some(c=>c.id===q.chapterId));assert.ok(q.prompt.trim());if(q.kind==='mcq'){assert.equal(q.choices.length,4);assert.equal(new Set(q.choices).size,4);assert.ok(Number.isInteger(q.correct)&&q.correct>=0&&q.correct<4&&q.explanation);}else if(q.kind==='numeric'){assert.ok(Number.isFinite(q.answer)&&q.explanation);}else{assert.ok(q.modelAnswer.trim());assert.equal(q.rubric.length,2);assert.ok(q.rubric.every(s=>s.trim()));}}
 for(const b of expandedBanks){assert.equal(b.items.filter(q=>q.kind==='mcq').length,8);assert.equal(b.items.filter(q=>q.kind==='written').length,2);assert.ok([10,11].includes(b.items.length));assert.equal(b.sourceStatus,chapters.find(c=>c.id===b.chapterId).sourceStatus);}
 assert.equal(expandedBanksFor(6).reduce((n,b)=>n+b.items.length,0),232);assert.equal(expandedBanksFor(7).reduce((n,b)=>n+b.items.length,0),288);
});
test('mixed plans bound grade and chapters and exclude unavailable formats',()=>{
 const all=prepareMixedAssessment(6,['g6-math-7','g6-science-2']);assert.equal(all.items.length,21);
 assert.equal(prepareMixedAssessment(6,['g6-math-7'],'numeric').items.length,1);
 assert.equal(prepareMixedAssessment(6,['g6-science-2'],'written').items.length,2);
 assert.throws(()=>prepareMixedAssessment(6,['g6-science-2'],'numeric'));assert.throws(()=>prepareMixedAssessment(6,['g6-science-2','g6-math-7'],'numeric'));assert.throws(()=>prepareMixedAssessment(6,['g7-math-1-1']));
 assert.throws(()=>prepareMixedAssessment(6,[]));assert.throws(()=>prepareMixedAssessment(6,['g6-math-1','g6-math-1']));
 assert.throws(()=>prepareMixedAssessment(6,['g6-math-1','g6-math-2','g6-math-3','g6-math-4']));assert.throws(()=>prepareMixedAssessment(6,['g6-math-1'],'unknown'));
 assert.equal(new Set(all.items.map(q=>q.id)).size,all.items.length);
});
test('strict numeric parsing handles decimals and signed values without interpreting arbitrary expressions',()=>{
 for(const [input,expected] of [['-1',-1],['−1',-1],[' 0.840 ',.84],['.5',.5],['+7',7],['12.',12],['0',0]])assert.equal(parseStemNumber(input),expected);
 for(const input of ['',' ','Infinity','NaN','0x10','2+3','3/4','5 cm','1e2','1,200','1 2','-'])assert.equal(parseStemNumber(input),null);
});
test('mixed scoring never claims to grade written reasoning and keeps skipped items distinct',()=>{
 const plan=prepareMixedAssessment(7,['g7-math-2-7']);
 const mcq=plan.items.find(q=>q.kind==='mcq'),numeric=plan.items.find(q=>q.kind==='numeric'),written=plan.items.find(q=>q.kind==='written');
 const answers={[mcq.id]:mcq.correct,[numeric.id]:'7.0',[written.id]:'I isolate x and substitute back.'};
 const result=evaluateMixedAssessment(plan,answers);assert.deepEqual([result.correct,result.incorrect,result.unanswered,result.selfReview,result.objectiveTotal],[2,0,8,1,9]);
 assert.ok(result.lessonIds.includes('stem-gap-balance-equation'));assert.ok(result.prerequisiteIds.includes('stem-expression'));
 assert.equal(result.byChapter[0].total,11);
 assert.equal(prepareMixedRetry(plan,answers).items.length,8);
 assert.equal(evaluateMixedAssessment(plan,{[numeric.id]:'0x7'}).incorrect,1);
 assert.equal(evaluateMixedAssessment(plan,{[numeric.id]:'   '}).unanswered,11);
 assert.throws(()=>evaluateMixedAssessment(plan,{[numeric.id]:7}));assert.throws(()=>evaluateMixedAssessment(plan,{[mcq.id]:5}));assert.throws(()=>evaluateMixedAssessment(plan,{unknown:'x'}));
 const complete=Object.fromEntries(plan.items.map(q=>[q.id,q.kind==='mcq'?q.correct:q.kind==='numeric'?String(q.answer):'My own explanation']));
 const finished=evaluateMixedAssessment(plan,complete);assert.equal(finished.correct,9);assert.equal(finished.selfReview,2);assert.equal(prepareMixedRetry(plan,complete),null);
 assert.equal(isMixedAnswered(written,'   '),false);
});
test('depth links and model boundaries remain valid without public release',()=>{
 assert.equal(deeperLessons.length,6);assert.equal(deeperLinks.length,6);assert.equal(deeperPrerequisites.length,6);
 for(const l of deeperLessons){assert.ok(lessons.some(x=>x.id===l.id));assert.ok(links.some(x=>x.lessonId===l.id));assert.ok(prerequisites.some(x=>x.lessonId===l.id));}
 assert.equal(lessonsFor(6).length,48);assert.equal(lessonsFor(7).length,58);assert.equal(isPublicRoute('foundation'),false);
 assert.deepEqual(numberLineMoves(-4,3),{start:-4,end:3,change:7,distance:7});assert.equal(numberLineMoves(3,-4).change,-7);assert.equal(numberLineMoves(3,-4).distance,7);
 assert.throws(()=>numberLineMoves(-11,0));assert.throws(()=>numberLineMoves(0,NaN));
 assert.deepEqual(dataOutlier(36),{values:[2,3,4,5,36],mean:10,median:4});assert.equal(dataOutlier(6).mean,4);
 assert.throws(()=>dataOutlier(5));assert.throws(()=>dataOutlier(47));
});
