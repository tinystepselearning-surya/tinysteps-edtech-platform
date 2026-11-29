import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import registry from '../packages/academy/neet/registry.json' with {type:'json'};
import {gapInventory,expandedDepthQuestions,expandedDepthFeedback,depthDiagram,unitRevision,validateDiagrams,gapReadinessAudit,allocateGapBlueprints} from '../packages/academy/neet/gap-closure.mjs';
import {newDepthInventory} from '../packages/academy/neet/mock-readiness.mjs';
import {capacity,fullMockReadiness} from '../packages/academy/neet/test-engine.mjs';
import {reviewCatalogue,publicationPlan} from '../packages/academy/neet/review-pages.mjs';
const bank=gapInventory(),previous=newDepthInventory();
const source=readFileSync(new URL('../packages/academy/content/draft-inventory.ts',import.meta.url),'utf8');
const files=[...source.matchAll(/import\s+\w+\s+from\s+'\.\/(.+?\.json)'/g)].map(m=>m[1]);
const shared=files.flatMap(f=>JSON.parse(readFileSync(new URL('../packages/academy/content/'+f,import.meta.url),'utf8')));
test('224 new original draft items retain all previous question records and cover 50 units',()=>{
 assert.equal(bank.length,224);assert.equal(previous.length,112);assert.equal(new Set(bank.map(q=>q.unitId)).size,50);
 assert.deepEqual(['physics','chemistry','biology'].map(s=>bank.filter(q=>q.subject===s).length),[74,61,89]);
 assert.equal(new Set(bank.filter(q=>q.subject==='biology').map(q=>q.chapterId)).size,32);
 const all=[...previous,...bank];assert.equal(new Set(all.map(q=>q.id)).size,336);
 for(const q of all){assert.equal(q.publicationReady,false);assert.equal(q.choices.length,4);assert.ok(q.choices.every(o=>o.rationale));const p=expandedDepthQuestions(q.subject,q.unitId,q.chapterId).find(x=>x.id===q.id);assert.ok(p&&!Object.hasOwn(p,'correct'));assert.ok(p.choices.every(c=>typeof c==='string'));assert.equal(expandedDepthFeedback(q.id,q.correct).correct,true);assert.equal(expandedDepthFeedback(q.id,(q.correct+1)%4).correct,false)}
 assert.throws(()=>expandedDepthFeedback('invalid',0));
});
test('all diagrams are linked, text-described and limited to safe native SVG primitives',()=>{
 const diagrams=bank.map(q=>depthDiagram(q.id)).filter(Boolean);assert.equal(diagrams.length,16);
 assert.equal(new Set(diagrams.map(d=>d.questionId)).size,16);assert.ok(diagrams.every(d=>d.alt&&d.title&&d.elements.length));
 const first=diagrams[0];assert.throws(()=>validateDiagrams([{...first,elements:[{kind:'script',text:'bad'}]}],bank));
 assert.throws(()=>validateDiagrams([{...first,elements:[{kind:'line',x1:1,y1:2,x2:3,y2:4,onload:'bad'}]}],bank));
 assert.throws(()=>validateDiagrams([{...first,questionId:'invalid'}],bank));
 assert.throws(()=>validateDiagrams([first,first],bank));
});
test('all historical syllabus units have distinct draft revision cards',()=>{
 assert.equal(registry.units.length,50);
 for(const u of registry.units){const c=unitRevision(u.id);assert.equal(c.unitId,u.id);assert.ok(c.title&&c.rule&&c.example&&c.trap);assert.equal(c.publicationReady,false)}
 assert.throws(()=>unitRevision('missing'));
});
test('selected numerical answer keys match independently recomputed expressions',()=>{
 const cases=[
 ['velocity-time graph falls linearly', (8-4)*6/2+' m'],
 ['projectile is launched horizontally',12*Math.sqrt(2*45/10)+' m'],
 ['lift accelerates upward',50*(10+2)+' N'],
 ['air resistance does',2*10*5-20+' J'],
 ['ideal spring of k=200',Math.sqrt(200*.1**2/.5).toFixed(0)+' m/s'],
 ['motor raises 100 kg',100*10*6/20+' W'],
 ['2 kg mass is at x=0',(2*0+6*4)/(2+6)+' m'],
 ['hydraulic press',30*100/5+' N'],
 ['12 V and internal resistance',12-12/(1+5)*1+' V'],
 ['10√2 A',10+' A'],
 ['light intensity doubles','Saturation photocurrent'],
 ['approximate average atomic mass',(0.75*35+0.25*37)+' u'],
 ['mass percentage of oxygen',(64/98*100).toFixed(1)+'%'],
 ['molar mass 56','C4H8'],
 ['ΔH for C+½O2',(-394+283)+' kJ/mol'],
 ['0.30 mol solute',(.3/.6).toFixed(2)+' mol/kg'],
 ['Ksp=1.0×10⁻¹⁰','1.0×10⁻⁵ M'],
 ['100 g water warms',100*4.2*5+' J'],
 ['sample contains 30% adenine',(100-2*30)/2+'%'],
 ['entire eight seconds',(0.5*4*6+4*6)+' m'],
 ['0 to 3 m',(2+8)*3/2+' J'],
 ['current through the 4 Ω',9/(2+4)+' A'],
 ['partial pressure of A at the marked',.25*240+' mmHg'],
 ['forward activation energy and reaction energy change','60 kJ/mol and −50 kJ/mol'],
 ['percentage of producer energy',100/10000*100+'%']
 ].filter(([,answer])=>answer);
 for(const [snippet,expected] of cases){const q=bank.find(q=>q.stem.includes(snippet));assert.ok(q,'Missing check item '+snippet);assert.equal(q.choices[q.correct].text.replaceAll('−','-'),expected.replaceAll('−','-'),snippet)}
});
test('actual combined inventory reports all concept gaps and allocates only available non-overlapping papers',()=>{
 const audit=gapReadinessAudit(shared);
 console.log('NEET 19.7B audit',JSON.stringify({subjects:audit.subjects,total:audit.uniqueDraftCandidates,excluded:audit.excluded,ceiling:audit.structuralPaperCeiling,increment:audit.increment}));
 assert.equal(audit.uniqueDraftCandidates+audit.excluded.length,734);assert.equal(audit.increment.newQuestions,224);assert.equal(audit.increment.optionRationales,896);assert.equal(audit.increment.diagramQuestions,16);assert.equal(audit.increment.revisionCards,50);
 assert.equal(audit.unitCoverage.length,50);
 for(const s of ['physics','chemistry'])assert.ok(audit.unitCoverage.filter(u=>u.subject===s).every(u=>u.missingOriginalDepthConceptIds.length===0));
 assert.equal(audit.unitCoverage.filter(u=>u.subject==='biology').reduce((n,u)=>n+u.representedConcepts,0),109);
 assert.equal(audit.approvedPaperCapacity,0);assert.equal(audit.fullMockEnabled,false);assert.equal(audit.currentCycleVerified,false);
 assert.equal(audit.structuralPaperCeiling,4);
 const papers=allocateGapBlueprints(shared,4);assert.equal(papers.length,4);assert.equal(new Set(papers.flatMap(p=>p.rows.map(q=>q.id))).size,720);
 for(const p of papers){assert.equal(p.rows.length,180);assert.equal(p.studentAccessible,false);assert.equal(p.publicationReady,false);for(const [s,n] of [['physics',45],['chemistry',45],['biology',90]])assert.equal(p.rows.filter(q=>q.subject===s).length,n)}
 assert.throws(()=>allocateGapBlueprints(shared,5));
 assert.equal(capacity({mode:'biology'}).questions,215);assert.equal(fullMockReadiness().enabled,false);assert.equal(reviewCatalogue().length,498);assert.deepEqual(publicationPlan().urls,[]);
});
