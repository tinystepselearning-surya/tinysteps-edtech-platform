import test from 'node:test';
import assert from 'node:assert/strict';
import {allDrafts,phase183Drafts} from '../packages/academy/content/draft-inventory.ts';
import {academicReference,conceptPages} from '../packages/academy/site/academic-pages.ts';
import {ContentLibrary} from '../packages/academy/content/library.ts';
import {validateReference} from '../packages/academy/knowledge/registry.ts';
import {inventoryCoverage} from '../packages/academy/assessment/inventory.ts';
import {buildChapterPathways} from '../packages/academy/resources/chapter-pathways.ts';
import {auditAcademic} from '../scripts/academy-academic-inventory.mjs';
import teaching from '../packages/academy/knowledge/jee-main-2027-subtopic-evidence.json' with {type:'json'};
import evidence from '../packages/academy/knowledge/jee-main-2027-subtopic-assessment-evidence.json' with {type:'json'};
const phase183Start=allDrafts.findIndex(d=>d.id===phase183Drafts[0].id);
const prefix=allDrafts.slice(0,phase183Start);
const phase183Catalogue=allDrafts.slice(0,phase183Start+phase183Drafts.length);
const questions=phase183Drafts.filter(d=>d.body.kind==='question');
const lessons=phase183Drafts.filter(d=>d.body.kind==='lesson');
const numeric={
 'p183-rel-equivalence-count':2**2+3**2,
 'p183-function-injective-count':5*4*3,
 'p183-matrix-trace-product':1*2+3*(-1)+2*0+(-1)*4,
 'p183-det-row-operation':-7*3,
 'p183-equilibrium-tension':40/(2*.5),
 'p183-equilibrium-oblique':Math.hypot(60,80),
 'p183-rolling-traction':(110-.025*200*10)/200,
 'p183-impulse-reversal':(.5*8-12*.5)/.5,
 'p183-circle-limit':.4*10*50,
 'p183-lattice-cycle':-290-610,
 'p183-mo-nitrogen-ion':(7-2)/2,
 'p183-mo-oxygen-anion':(8-5)/2
};
const correct={
 'p183-rel-symmetric':'Symmetric only',
 'p183-function-into':'One-to-one and into',
 'p183-matrix-skew':'[[0,−2],[2,0]]',
 'p183-system-singular':'No solution',
 'p183-equilibrium-components':'9 N west and 12 N south',
 'p183-rolling-model':'It can arise from deformation and energy loss',
 'p183-circle-force':'Static friction from the road',
 'p183-lattice-sign':'−750 kJ/mol',
 'p183-fajans-anion':'LiI',
 'p183-metal-carriers':'Mobile delocalised electrons',
 'p183-mo-boron-magnetism':'Paramagnetic with bond order 1',
 'p183-fajans-charge-density':'MgCl₂ has greater covalent character because Mg²⁺ is more polarising.'
};
test('Phase 18.3 has 24 original scored items and 3 application lessons with independent answer checks',()=>{
 assert.equal(questions.length,24);assert.equal(lessons.length,3);
 assert.deepEqual(phase183Catalogue.slice(prefix.length),phase183Drafts);
 const library=new ContentLibrary(academicReference,validateReference);
 const actor={id:'p183-author',role:'author',subjects:['mathematics','physics','chemistry']};
 for(const d of allDrafts)library.create(d,actor);
 assert.equal(Object.keys(numeric).length,12);assert.equal(Object.keys(correct).length,12);
 for(const q of questions){
  const a=q.body.answer;
  if(a.type==='numeric')assert.ok(Math.abs(Number(a.value)-numeric[q.id])<1e-9,q.id);
  else {assert.equal(a.choices.find(c=>c.id===a.correctId).text,correct[q.id],q.id);assert.ok(a.choices.every(c=>c.rationale.length>=30),q.id);}
  assert.ok(q.body.solution.length>=80,q.id);
 }
 for(const subject of actor.subjects){
  const belongs=d=>academicReference.concepts.find(c=>c.id===d.conceptIds[0]).subject===subject;
  const q=questions.filter(belongs);assert.equal(q.length,8);assert.equal(lessons.filter(belongs).length,1);
  assert.deepEqual([...new Set(q.map(d=>d.body.difficulty))].sort(),['application','challenge','foundation']);
 }
});
test('all nine selected 2027 subtopics now have explicit scored question evidence, not completeness approval',()=>{
 assert.equal(evidence.currentCycleVerified,false);assert.equal(evidence.publicationReady,false);
 assert.deepEqual(evidence.rows.map(r=>r.subtopicId).sort(),teaching.rows.map(r=>r.id).sort());
 const ids=evidence.rows.flatMap(r=>r.questionIds);assert.equal(ids.length,18);assert.equal(new Set(ids).size,18);
 for(const row of evidence.rows){
  const sub=teaching.rows.find(t=>t.id===row.subtopicId);assert.ok(sub);
  assert.ok(row.questionIds.length);
  for(const id of row.questionIds){const q=questions.find(d=>d.id===id);assert.ok(q?.conceptIds.includes(sub.conceptId),id);}
 }
});
test('expanded content improves actual mapped unit and concept depth without new route proliferation',()=>{
 const before=inventoryCoverage(academicReference,prefix),after=inventoryCoverage(academicReference,phase183Catalogue);
 assert.equal(before.total.total,435);assert.equal(after.total.total,459);
 assert.equal(after.concepts.filter(c=>c.total>0).length,205);
 assert.ok(after.concepts.filter(c=>c.total<3).length<before.concepts.filter(c=>c.total<3).length);
 for(const id of ['jm26-mathematics-01','jm26-mathematics-03','jm26-physics-03','jm26-chemistry-03']){
  const old=before.units.find(u=>u.id===id),next=after.units.find(u=>u.id===id);
  assert.ok(next.total>old.total,id);assert.ok(next.total>=10,id);
 }
 const plans=buildChapterPathways(academicReference,allDrafts);
 for(const q of questions)assert.ok(plans.some(p=>p.practice.some(g=>g.questionIds.includes(q.id))),q.id);
 for(const l of lessons)assert.ok(plans.some(p=>p.steps.some(s=>s.lessons.some(x=>x.id===l.id))),l.id);
 assert.equal(conceptPages.length,110);
 const audit=auditAcademic();assert.equal(audit.summary.lessons,180);assert.equal(audit.summary.questions,471);
 assert.equal(audit.summary.shortSolutionScreen,0);assert.equal(audit.summary.exactStemGroups,0);assert.equal(audit.summary.exactSolutionGroups,0);
 assert.equal(audit.currentCycleVerified,false);assert.equal(audit.publicationReady,false);
});
