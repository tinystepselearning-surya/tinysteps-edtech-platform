import test from 'node:test';
import assert from 'node:assert/strict';
import {allDrafts,phase187b5Drafts} from '../packages/academy/content/draft-inventory.ts';
import {academicReference} from '../packages/academy/site/academic-pages.ts';
import {ContentLibrary} from '../packages/academy/content/library.ts';
import {validateReference} from '../packages/academy/knowledge/registry.ts';
import {inventoryCoverage} from '../packages/academy/assessment/inventory.ts';
import {assessmentReadiness} from '../packages/academy/assessment/assessment-readiness.ts';
import {integerAnswerIds,paperCoverageContext,reviewedPracticeFamilies} from '../packages/academy/assessment/paper-pattern.ts';
import {buildChapterPathways} from '../packages/academy/resources/chapter-pathways.ts';
import {auditAcademic} from '../scripts/academy-academic-inventory.mjs';
const physics=[
 'ML²T⁻²',3*4**2/2,Math.sqrt(2*45/10),1/(.3+.2),12*.5,100*(10/100)**2/2*1000,(2*3+3*4)/6,'Zero',400*2/(2e-6*2e11)*1000,800*10*.5,6*2/2,2*.03*.1*1000,'From higher to lower temperature',450/300*2/3,Math.sqrt(4),3,Math.sqrt(4),18/3,4+1,'2/9','Zero',5*6,2/(1/2),12/(4+8),2**2*10,'Zero',2*100*.5,50*.02/.1,'In phase',200*100/500,1, 'A constant phase difference',6/200*1000,'Converts electrical energy into light',1,428-3,'ML⁻¹T⁻²',2.7*1000,(1-9/10)*1000,2*2+3
];
const chemistry=[
 3.011/6.022*2*14,'CH₃O',54/(2*12+3)*(2+3),3*2,3,3,'Linear',4*3,'Mobile ions',3**2/3,'Provides an alternative mechanism with a lower effective activation barrier','Period 4, group 16',(14-2)/2,4+2,'Cis and trans',3,'Pentan-2-one',4,'Staggered',1,6,'Propanone','CH₃COO⁻',4-1,'2-Deoxyribose',100*9/12,'Tyndall effect'
];
const expected=new Map([['p187b5-m-01',new Set([1,3,4,9]).size],...physics.map((v,i)=>['p187b5-p-'+String(i+1).padStart(2,'0'),v]),...chemistry.map((v,i)=>['p187b5-c-'+String(i+1).padStart(2,'0'),v]),['p187b5-chapter-01',2**2+5**2],['p187b5-chapter-02',2*4+3*5],['p187b5-chapter-03',3*2**2+2],['p187b5-chapter-04','Internal energy']]);
const prefix=allDrafts.slice(0,allDrafts.findIndex(d=>d.id===phase187b5Drafts[0].id)),before=inventoryCoverage(academicReference,prefix),after=inventoryCoverage(academicReference,allDrafts);
test('72 original additions have independent expected keys, canonical schema and developed rationales',()=>{
 assert.equal(expected.size,72);assert.equal(phase187b5Drafts.length,72);
 const lib=new ContentLibrary(academicReference,validateReference),actor={id:'p187b5-author',role:'author',subjects:['mathematics','physics','chemistry']};
 for(const q of phase187b5Drafts){lib.create(q,actor);const a=q.body.answer,e=expected.get(q.id);assert.notEqual(e,undefined,q.id);assert.ok(q.body.solution.trim().length>=80,q.id);
 if(a.type==='numeric'){assert.equal(typeof e,'number',q.id);assert.ok(Math.abs(Number(a.value)-e)<1e-9,q.id);}
 else {assert.equal(a.choices.find(c=>c.id===a.correctId).text,e,q.id);assert.ok(a.choices.every(c=>c.rationale.trim().length>=30),q.id);}
 }
 assert.deepEqual(phase187b5Drafts.map(q=>q.id).sort(),[...expected.keys()].sort());
 assert.equal(phase187b5Drafts.filter(q=>q.body.answer.type==='single-choice').length,23);
 assert.equal(phase187b5Drafts.filter(q=>q.body.answer.type==='numeric').length,49);
 assert.equal(before.total.total,556);assert.equal(after.total.total,628);
 assert.deepEqual(allDrafts.filter(q=>q.body.kind==='question').map(q=>q.id).sort(),[...prefix.filter(q=>q.body.kind==='question').map(q=>q.id),...expected.keys()].sort());
});
test('each of the 68 baseline two-question concepts receives one addition; all 205 now meet the internal target',()=>{
 const gaps=before.concepts.filter(c=>c.total<3);assert.equal(gaps.length,68);assert.ok(gaps.every(c=>c.total===2));
 const depthItems=phase187b5Drafts.filter(q=>!q.id.startsWith('p187b5-chapter-'));
 assert.deepEqual(depthItems.flatMap(q=>q.conceptIds).sort(),gaps.map(c=>c.id).sort());
 assert.equal(after.concepts.length,205);assert.equal(after.concepts.filter(c=>c.total<3).length,0);
 for(const old of gaps)assert.equal(after.concepts.find(c=>c.id===old.id).total,3,old.id);
 const paths=buildChapterPathways(academicReference,allDrafts);for(const q of phase187b5Drafts)assert.ok(paths.some(p=>p.practice.some(g=>g.questionIds.includes(q.id))),q.id);
 const a=auditAcademic();assert.equal(a.summary.questions,628);assert.equal(a.summary.lessons,180);assert.equal(a.summary.conceptsBelowThree,0);assert.equal(a.summary.conceptsWithOneQuestion,0);assert.equal(a.summary.shortSolutionScreen,0);assert.equal(a.questions.reduce((s,q)=>s+q.shortRationaleCount,0),0);assert.equal(a.summary.exactStemGroups,0);assert.equal(a.summary.exactSolutionGroups,0);assert.equal(a.summary.duplicateChoiceQuestions,0);assert.equal(a.publicationReady,false);assert.equal(a.facultyApproved,false);assert.equal(a.currentCycleVerified,false);
});
test('all 54 balanced chapter plans meet two items per level and four disjoint 2027 practice papers remain available',()=>{
 const report=assessmentReadiness(academicReference,allDrafts);assert.equal(report.chapterBlueprints.length,54);assert.ok(report.chapterBlueprints.every(p=>p.complete),JSON.stringify(report.chapterBlueprints.filter(p=>!p.complete)));
 for(const b of report.chapterBlueprints){assert.equal(b.questionIds.length,6);assert.ok(b.cells.every(c=>c.requested===2&&c.selected===2));}
 const previous=assessmentReadiness(academicReference,prefix);assert.equal(previous.chapterBlueprints.filter(p=>p.complete).length,48);
 const p=report.paperReadiness;assert.ok(p.constructedCompleteForms>=4);const complete=p.papers.filter(f=>f.complete),ids=complete.flatMap(f=>f.questionIds);assert.equal(ids.length,75*complete.length);assert.equal(new Set(ids).size,ids.length);
 const ints=new Set(integerAnswerIds(allDrafts)),context=paperCoverageContext(academicReference);
 for(const form of complete){for(const c of form.coverage){const rows=after.items.filter(q=>q.subject===c.subject&&form.questionIds.includes(q.id));assert.equal(rows.length,25);assert.equal(rows.filter(q=>q.type==='single-choice').length,20);assert.equal(rows.filter(q=>q.type==='numeric'&&ints.has(q.id)).length,5);assert.equal(c.coveredUnits,new Set(rows.flatMap(q=>q.conceptIds.flatMap(id=>context.unitIdsByConcept[id]||[]))).size);}}
 for(const family of Object.values(reviewedPracticeFamilies))assert.ok(ids.filter(id=>family.includes(id)).length<=1);
 assert.equal(report.publicationReady,false);
});
