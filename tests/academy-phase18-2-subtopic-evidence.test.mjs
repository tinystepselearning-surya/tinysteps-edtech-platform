import test from 'node:test';
import assert from 'node:assert/strict';
import evidence from '../packages/academy/knowledge/jee-main-2027-subtopic-evidence.json' with {type:'json'};
import historical from '../packages/academy/knowledge/jee-main-2026-reference.json' with {type:'json'};
import crosswalk from '../packages/academy/knowledge/jee-main-2027-reconciliation.json' with {type:'json'};
import {allDrafts} from '../packages/academy/content/draft-inventory.ts';
import {academicReference,conceptPages} from '../packages/academy/site/academic-pages.ts';
import {ContentLibrary} from '../packages/academy/content/library.ts';
import {validateReference} from '../packages/academy/knowledge/registry.ts';
import {auditAcademic} from '../scripts/academy-academic-inventory.mjs';
test('2027 selected subtopic evidence links official source pages to published-candidate lesson blocks without asserting completeness',()=>{
 assert.equal(evidence.cycle,2027);assert.equal(evidence.paper,1);
 assert.equal(evidence.source.listing,crosswalk.source.listing);assert.equal(evidence.source.pdf,crosswalk.source.pdf);
 assert.equal(evidence.currentCycleVerified,false);assert.equal(evidence.publicationReady,false);
 assert.equal(evidence.rows.length,9);
 assert.equal(new Set(evidence.rows.map(r=>r.id)).size,9);
 assert.equal(new Set(evidence.rows.map(r=>r.lessonId)).size,6);
 assert.equal(new Set(evidence.rows.map(r=>r.historicalUnitId)).size,4);
 const used=new Set(),library=new ContentLibrary(academicReference,validateReference);
 const actor={id:'subtopic-author',role:'author',subjects:['mathematics','physics','chemistry']};
 for(const lessonId of new Set(evidence.rows.map(r=>r.lessonId)))library.create(allDrafts.find(d=>d.id===lessonId),actor);
 for(const row of evidence.rows){
  const unit=crosswalk.units.find(u=>u.unitId===row.historicalUnitId);
  assert.ok(unit?.sourcePages.includes(row.sourcePage),row.id);
  assert.ok(historical.mappings.some(m=>m.unitId===row.historicalUnitId&&m.conceptId===row.conceptId),row.id);
  const lesson=allDrafts.find(d=>d.id===row.lessonId);
  assert.equal(lesson.body.kind,'lesson');assert.ok(lesson.conceptIds.includes(row.conceptId),row.id);
  assert.deepEqual(row.blockIndexes.map(i=>lesson.body.blocks[i].kind),['explanation','worked-example','independent-practice']);
  assert.ok(lesson.body.blocks[row.blockIndexes[0]].text.startsWith(row.title+'. '),row.id);
  assert.match(lesson.body.blocks[row.blockIndexes[2]].text,/Check:/);
  for(const i of row.blockIndexes){const k=lesson.id+':'+i;assert.ok(!used.has(k),k);used.add(k);}
  const page=conceptPages.find(p=>p.concept.id===row.conceptId);
  if(page)assert.ok(page.lessons.some(l=>l.id===row.lessonId),row.id);
  assert.equal(row.questionBankCoverage,'not-reviewed');
 }
 assert.equal(used.size,27);
});
test('new subtopic material preserves lesson/question inventory and review boundary',()=>{
 const a=auditAcademic();
 assert.equal(a.summary.lessons,180);assert.equal(a.summary.questions,556);
 assert.equal(a.summary.conceptsWithQuestions,205);assert.equal(a.summary.lessonsMissingBlocks,0);
 assert.equal(a.summary.exactStemGroups,0);assert.equal(a.summary.exactSolutionGroups,0);
 assert.equal(a.publicationReady,false);assert.equal(a.currentCycleVerified,false);
});
