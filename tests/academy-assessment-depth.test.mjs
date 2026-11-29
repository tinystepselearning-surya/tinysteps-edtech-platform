import test from 'node:test';
import assert from 'node:assert/strict';
import {allDrafts,assessmentDepthDrafts} from '../packages/academy/content/draft-inventory.ts';
import {academicReference,conceptPages} from '../packages/academy/site/academic-pages.ts';
import {ContentLibrary} from '../packages/academy/content/library.ts';
import {validateReference} from '../packages/academy/knowledge/registry.ts';
import {inventoryCoverage} from '../packages/academy/assessment/inventory.ts';
import {auditAcademic} from '../scripts/academy-academic-inventory.mjs';
const priorityUnits=['jm26-mathematics-05','jm26-mathematics-06','jm26-mathematics-08','jm26-physics-05','jm26-physics-06','jm26-physics-07','jm26-chemistry-05','jm26-chemistry-06','jm26-chemistry-07'];
test('assessment depth adds original, valid, balanced questions without rewriting the historical prefix',()=>{
 const start=allDrafts.findIndex(d=>d.id===assessmentDepthDrafts[0].id);assert.ok(start>=0);
 const historical=allDrafts.slice(0,start),phase=allDrafts.slice(0,start+assessmentDepthDrafts.length);
 assert.deepEqual(phase.slice(start),assessmentDepthDrafts);
 const library=new ContentLibrary(academicReference,validateReference);
 const actor={id:'depth-author',role:'author',subjects:['mathematics','physics','chemistry']};
 for(const d of allDrafts)library.create(d,actor);
 const before=inventoryCoverage(academicReference,historical),after=inventoryCoverage(academicReference,phase);
 assert.equal(before.total.total,399);assert.equal(after.total.total,435);
 assert.equal(assessmentDepthDrafts.length,36);assert.ok(assessmentDepthDrafts.every(d=>d.body.kind==='question'&&d.body.solution.length>=80));
 assert.equal(assessmentDepthDrafts.filter(d=>d.conceptIds.length>1).length,12);
 for(const subject of actor.subjects){
  const batch=assessmentDepthDrafts.filter(d=>academicReference.concepts.find(c=>c.id===d.conceptIds[0]).subject===subject);
  assert.equal(batch.length,12);assert.equal(batch.filter(d=>d.body.answer.type==='single-choice').length,6);assert.equal(batch.filter(d=>d.body.answer.type==='numeric').length,6);
  for(const [level,count] of [['foundation',3],['application',6],['challenge',3]])assert.equal(batch.filter(d=>d.body.difficulty===level).length,count);
 }
 for(const id of priorityUnits){
  const old=before.units.find(u=>u.id===id),next=after.units.find(u=>u.id===id);
  assert.equal(next.total-old.total,4,id);assert.ok(next.total>=10,id);
  assert.equal(next.types['single-choice']-old.types['single-choice'],2,id);
  assert.equal(next.types.numeric-old.types.numeric,2,id);
 }
 for(const d of assessmentDepthDrafts)for(const id of d.conceptIds){const page=conceptPages.find(p=>p.concept.id===id);if(page)assert.ok(page.questionIds.includes(d.id),id);}
 assert.equal(after.concepts.filter(c=>c.total===0).length,0);assert.equal(after.publicationReady,false);
});
test('audit records improved breadth and does not silently accept exact duplicate questions or choices',()=>{
 const start=allDrafts.findIndex(d=>d.id===assessmentDepthDrafts[0].id);
 const before=auditAcademic({drafts:allDrafts.slice(0,start)}),after=auditAcademic({drafts:allDrafts.slice(0,start+assessmentDepthDrafts.length)});
 const crossed=before.units.filter(u=>u.questions<10&&after.units.find(v=>v.id===u.id).questions>=10).length;
 assert.ok(crossed>=6);
 assert.equal(after.summary.unitsBelowTen,before.summary.unitsBelowTen-crossed);
 assert.ok(after.summary.conceptsBelowThree<before.summary.conceptsBelowThree);
 assert.equal(after.summary.multiConceptQuestions,before.summary.multiConceptQuestions+12);
 assert.equal(after.summary.shortSolutionScreen,before.summary.shortSolutionScreen);
 assert.equal(after.summary.exactStemGroups,0);assert.equal(after.summary.exactSolutionGroups,0);assert.equal(after.summary.duplicateChoiceQuestions,0);
 assert.equal(after.summary.unitsMissingResponseType,0);
});
