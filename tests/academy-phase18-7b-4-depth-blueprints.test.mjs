import test from 'node:test';
import assert from 'node:assert/strict';
import {allDrafts,phase187b4Drafts} from '../packages/academy/content/draft-inventory.ts';
import {academicReference} from '../packages/academy/site/academic-pages.ts';
import {ContentLibrary} from '../packages/academy/content/library.ts';
import {validateReference} from '../packages/academy/knowledge/registry.ts';
import {inventoryCoverage} from '../packages/academy/assessment/inventory.ts';
import {assessmentReadiness} from '../packages/academy/assessment/assessment-readiness.ts';
import {planChapterAssessment} from '../packages/academy/assessment/chapter-blueprint.ts';
import {integerAnswerIds,paperCoverageContext,planPaperPattern,reviewedPracticeFamilies} from '../packages/academy/assessment/paper-pattern.ts';
import {buildChapterPathways} from '../packages/academy/resources/chapter-pathways.ts';
import {auditAcademic} from '../scripts/academy-academic-inventory.mjs';
const math=[
 '{2} is an element of A','{−2,−1,0,1,2,3}','Vertex (−2,−3); x-intercepts −5 and 1','4','8','48','Aᶜ∩Bᶜ','4','100 cm²','(0,0)','(x−2)²+(y−2)²=9','(3,0)','x+y+z=7','1','0.35','2','[−3,1]'
];
const physics=[
 'Dimensionless',.5-(-.5),'Decreases',-(-3)*(-8-12),'Mechanical energy decreases while total energy is conserved',2*4**2/2,'Zero',100*6/(6+4),'15 Ω','Its measured static resistance decreases from 2 kΩ to 1 kΩ','Capillary rise','5/2','Mechanical energy is being dissipated',100*(1-(8/10)**2),'Real image',(100**2-60**2)/(4*100),'A pronounced increase in sound amplitude',320/(2*.40),'40 J',120-50,'Opposite to the applied field',6/(-2),'A low-resistance shunt connected in parallel',.001*99/(.1-.001),'The passenger moves east with the train',Math.hypot(6,8),'Forms a real intermediate image near its focal plane',100/(9+1),'Its electric-field oscillations are transverse to propagation',80*Math.cos(Math.PI/3)**2,'Kinetic energy',100*(1-1/4),'2','25.8 cm','A and B have the same temperature',(2*360+6*280)/(2+6)
];
const chemistry=[
 'h/p',2,'2',Math.min(7,2*4),'Glucose and galactose','Maltose and lactose','CH₃CHO','CH₃CH(OH)CN',12+32,'1:3','CH₃OCH₂CH₃',2+1,'4f',7,'Methanol','Ethanol can form intermolecular O–H hydrogen bonds in the pure liquid','–Cl','(CH₃)₃C⁺','Addition','Nucleophilic substitution','300/7%',12*(44/44+28/28),'Negative',500*4,'The observation supports a carboxylic acid among the stated candidates','Ethanal','Saturated','Precipitation is thermodynamically favoured','The acid and base have reacted in the balanced stoichiometric ratio','0.08 M','Vitamin D','Insulin is a peptide hormone that acts as a chemical messenger'
];
const phaseStart=allDrafts.findIndex(d=>d.id===phase187b4Drafts[0].id),prefix=allDrafts.slice(0,phaseStart),phaseCatalogue=allDrafts.slice(0,phaseStart+phase187b4Drafts.length),before=inventoryCoverage(academicReference,prefix),after=inventoryCoverage(academicReference,phaseCatalogue),items=after.items.map(q=>({...q,version:1,revision:1}));
test('85 new original items have explicit expected answers, valid schema and full diagnostic explanations',()=>{
 const expected=new Map([['m',math],['p',physics],['c',chemistry]].flatMap(([s,rows])=>rows.map((v,i)=>['p187b4-'+s+'-'+String(i+1).padStart(2,'0'),v])));
 assert.equal(expected.size,85);assert.equal(phase187b4Drafts.length,85);
 const lib=new ContentLibrary(academicReference,validateReference);
 const actor={id:'p187b4-author',role:'author',subjects:['mathematics','physics','chemistry']};
 for(const q of phase187b4Drafts){lib.create(q,actor);const a=q.body.answer,e=expected.get(q.id);assert.notEqual(e,undefined,q.id);assert.ok(q.body.solution.trim().length>=80,q.id);
 if(a.type==='numeric'){assert.equal(typeof e,'number',q.id);assert.ok(Math.abs(Number(a.value)-e)<1e-9,q.id);}
 else {assert.equal(a.choices.find(c=>c.id===a.correctId).text,e,q.id);assert.ok(a.choices.every(c=>c.rationale.trim().length>=30),q.id);}
 }
 assert.deepEqual(phase187b4Drafts.map(q=>q.id).sort(),[...expected.keys()].sort());
 assert.equal(after.total.total,556);assert.equal(before.total.total,471);
 assert.equal(phase187b4Drafts.filter(q=>q.body.answer.type==='single-choice').length,63);
 assert.equal(phase187b4Drafts.filter(q=>q.body.answer.type==='numeric').length,22);
 assert.deepEqual(phaseCatalogue.filter(q=>q.body.kind==='question').map(q=>q.id).sort(),[...prefix.filter(q=>q.body.kind==='question').map(q=>q.id),...expected.keys()].sort());
});
test('all 34 single-question concepts gain both missing author-assigned levels and 17 of 18 low-depth mathematics concepts reach three',()=>{
 const singles=before.concepts.filter(c=>c.total===1),mathGaps=before.concepts.filter(c=>c.subject==='mathematics'&&c.total===2);
 assert.equal(singles.length,34);assert.equal(mathGaps.length,18);
 for(const old of singles){const next=after.concepts.find(c=>c.id===old.id);assert.equal(next.total,3,old.id);assert.ok(['foundation','application','challenge'].every(l=>next.difficulty[l]===1),old.id);}
 for(const old of mathGaps)assert.equal(after.concepts.find(c=>c.id===old.id).total,old.id==='math-set-operations'?2:3,old.id);
 assert.equal(after.concepts.filter(c=>c.total===1).length,0);assert.equal(after.concepts.filter(c=>c.total<3).length,68);
 assert.deepEqual(after.concepts.filter(c=>c.subject==='mathematics'&&c.total<3).map(c=>c.id),['math-set-operations']);
 const pathways=buildChapterPathways(academicReference,allDrafts);
 for(const q of phase187b4Drafts)assert.ok(pathways.some(p=>p.practice.some(g=>g.questionIds.includes(q.id))),q.id);
 const a=auditAcademic({drafts:phaseCatalogue});assert.equal(a.summary.shortSolutionScreen,0);assert.equal(a.questions.reduce((s,q)=>s+q.shortRationaleCount,0),0);assert.equal(a.summary.exactStemGroups,0);assert.equal(a.summary.exactSolutionGroups,0);assert.equal(a.summary.duplicateChoiceQuestions,0);assert.equal(a.summary.lessons,180);
});
test('54 chapter blueprints expose exact quotas, mapped coverage, explicit shortages and deterministic exclusion',()=>{
 const report=assessmentReadiness(academicReference,phaseCatalogue);assert.equal(report.chapterBlueprints.length,54);assert.equal(report.publicationReady,false);
 for(const b of report.chapterBlueprints){const unit=academicReference.units.find(u=>u.id===b.unitId),conceptIds=academicReference.mappings.filter(m=>m.unitId===unit.id).map(m=>m.conceptId),chapter={unitId:unit.id,subject:unit.subject,conceptIds};
 const plan=planChapterAssessment(items,chapter,6,'balanced');assert.deepEqual(plan.items.map(q=>q.id),b.questionIds);assert.equal(plan.requested,6);assert.equal(plan.items.length+plan.missing,6);assert.equal(new Set(plan.items.map(q=>q.id)).size,plan.items.length);
 for(const c of plan.cells){assert.equal(c.requested,2);assert.equal(c.selected,Math.min(c.available,2));}
 const covered=new Set(plan.items.flatMap(q=>q.conceptIds.filter(id=>conceptIds.includes(id))));assert.equal(plan.coverage.coveredConcepts,covered.size);assert.equal(plan.coverage.uncoveredConceptIds.length+covered.size,new Set(conceptIds).size);
 assert.deepEqual(plan,planChapterAssessment(items.slice().reverse(),chapter,6,'balanced'));
 const excluded=plan.items.map(q=>q.id),next=planChapterAssessment(items,chapter,6,'balanced',excluded);assert.ok(next.items.every(q=>!excluded.includes(q.id)));
 const blocked=planChapterAssessment([],chapter,6,'balanced');assert.equal(blocked.complete,false);assert.equal(blocked.missing,6);
 }
});
test('actual catalogue constructs four disjoint 75-item 2027 pattern forms with measured unit coverage and known-family exclusion',()=>{
 const report=assessmentReadiness(academicReference,phaseCatalogue),r=report.paperReadiness,context=paperCoverageContext(academicReference),integers=new Set(integerAnswerIds(allDrafts));
 assert.equal(r.countOnlyUpperBound,4);assert.equal(r.constructedCompleteForms,4);assert.equal(r.uniqueQuestionsInCompleteForms,300);
 const ids=r.papers.flatMap(p=>p.questionIds);assert.equal(new Set(ids).size,300);assert.equal(r.curatedFamilyGroups,4);assert.equal(r.curatedFamilies,9);
 for(const family of Object.values(reviewedPracticeFamilies)){assert.ok(family.every(id=>items.some(q=>q.id===id)));assert.ok(ids.filter(id=>family.includes(id)).length<=1);}
 for(const p of r.papers){assert.equal(p.complete,true);assert.equal(p.questionIds.length,75);const selected=p.questionIds.map(id=>items.find(q=>q.id===id));
 for(const c of p.coverage){const rows=selected.filter(q=>q.subject===c.subject);assert.equal(rows.length,25);assert.equal(rows.filter(q=>q.type==='single-choice').length,20);assert.equal(rows.filter(q=>q.type==='numeric'&&integers.has(q.id)).length,5);const covered=new Set(rows.flatMap(q=>q.conceptIds.flatMap(id=>context.unitIdsByConcept[id]||[])));assert.equal(c.coveredUnits,covered.size);assert.equal(c.coveredUnits+c.uncoveredUnits.length,c.mappedUnits);assert.equal(Object.values(c.difficulty).reduce((a,b)=>a+b,0),25);}
 }
 const plan=planPaperPattern(items,[...integers],'paper-1','mathematics',[],0,context);assert.deepEqual(plan,planPaperPattern(items.slice().reverse(),[...integers],'paper-1','mathematics',[],0,context));
 const excluded=['question-matter-wave-ratio'],next=planPaperPattern(items,[...integers],'paper-1','mathematics',excluded,0,context);assert.ok(next.items.every(q=>!reviewedPracticeFamilies['matter-wave-momentum'].includes(q.id)));
});
