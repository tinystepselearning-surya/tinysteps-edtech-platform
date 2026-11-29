import test from 'node:test';
import assert from 'node:assert/strict';
import {allDrafts,targetedGapDrafts} from '../packages/academy/content/draft-inventory.ts';
import {academicReference,conceptPages} from '../packages/academy/site/academic-pages.ts';
import {ContentLibrary} from '../packages/academy/content/library.ts';
import {validateReference} from '../packages/academy/knowledge/registry.ts';
import {inventoryCoverage} from '../packages/academy/assessment/inventory.ts';
import {academicAnswer} from '../packages/academy/site/academic-answers.ts';
const targets=['physics-si-units','chem-matter-classification','chem-particle-model','chem-relative-mass'];
test('targeted additions are valid and close every historical zero-question concept',()=>{
 const library=new ContentLibrary(academicReference,validateReference);
 const actor={id:'gap-author',role:'author',subjects:['mathematics','physics','chemistry']};
 for(const d of allDrafts)library.create(d,actor);
 const start=allDrafts.findIndex(d=>d.id===targetedGapDrafts[0].id);
 assert.ok(start>=0);
 const before=inventoryCoverage(academicReference,allDrafts.slice(0,start));
 const after=inventoryCoverage(academicReference,allDrafts.slice(0,start+targetedGapDrafts.length));
 assert.deepEqual(before.concepts.filter(c=>!c.total).map(c=>c.id).sort(),targets.slice().sort());
 assert.equal(after.concepts.filter(c=>!c.total).length,0);
 assert.equal(after.total.total,399);
 assert.equal(allDrafts.slice(0,start+targetedGapDrafts.length).filter(d=>d.body.kind==='lesson').length,177);
 assert.equal(targetedGapDrafts.filter(d=>d.body.kind==='question').length,18);
 for(const id of targets){
  const q=targetedGapDrafts.filter(d=>d.body.kind==='question'&&d.conceptIds.includes(id));
  assert.equal(q.length,3);
  assert.deepEqual(q.map(d=>d.body.difficulty).sort(),['application','challenge','foundation']);
  const page=conceptPages.find(p=>p.concept.id===id);
  assert.ok(page);
  assert.ok(q.every(d=>page.questionIds.includes(d.id)));
  assert.ok(academicAnswer(id).answer.length>60);
 }
 for(const id of ['jm26-physics-03','jm26-physics-04','jm26-chemistry-04']){
  assert.equal(before.units.find(u=>u.id===id).types['single-choice'],0);
  assert.ok(after.units.find(u=>u.id===id).types['single-choice']>=2);
 }
 assert.equal(after.units.filter(u=>u.types['single-choice']===0).length,0);
 assert.equal(after.publicationReady,false);
});
