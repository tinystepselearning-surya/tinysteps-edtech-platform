import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import registry from '../packages/academy/neet/registry.json' with {type:'json'};
import {capacityInventory,cumulativeDepthCount,capacityQuestions,capacityFeedback,capacityAudit,allocateCapacityBlueprints,lexicalReviewHints,depthDiagram,unitRevision} from '../packages/academy/neet/capacity-19-7c.mjs';
import {gapInventory,gapReadinessAudit,allocateGapBlueprints} from '../packages/academy/neet/gap-closure.mjs';
import {capacity,fullMockReadiness} from '../packages/academy/neet/test-engine.mjs';
import {reviewCatalogue,publicationPlan} from '../packages/academy/neet/review-pages.mjs';
const bank=capacityInventory(),old=gapInventory(),source=readFileSync(new URL('../packages/academy/content/draft-inventory.ts',import.meta.url),'utf8');
const files=[...source.matchAll(/import\s+\w+\s+from\s+'\.\/(.+?\.json)'/g)].map(m=>m[1]);
const shared=files.flatMap(f=>JSON.parse(readFileSync(new URL('../packages/academy/content/'+f,import.meta.url),'utf8')));
test('166 new original MCQs retain previous snapshots and give option-specific feedback without exposing keys in question projection',()=>{
 assert.equal(bank.length,166);assert.equal(old.length,224);assert.equal(cumulativeDepthCount(),502);assert.equal(new Set(bank.map(q=>q.id)).size,166);
 assert.deepEqual(['physics','chemistry','biology'].map(s=>bank.filter(q=>q.subject===s).length),[42,42,82]);
 for(const q of bank){assert.equal(q.publicationReady,false);assert.equal(q.status,'draft');assert.ok(q.choices.every(x=>x.rationale.trim()));const projected=capacityQuestions(q.subject,q.unitId,q.chapterId).find(x=>x.id===q.id);assert.ok(projected&&!Object.hasOwn(projected,'correct'));assert.ok(projected.choices.every(x=>typeof x==='string'));assert.equal(capacityFeedback(q.id,q.correct).correct,true);assert.equal(capacityFeedback(q.id,(q.correct+1)%4).correct,false)}
 assert.throws(()=>capacityFeedback('unknown',0));assert.throws(()=>capacityQuestions('biology','neet26-physics-01'));assert.throws(()=>capacityFeedback(bank[0].id,4));
 for(const u of registry.units)assert.ok(unitRevision(u.id).rule);
 assert.equal(old.filter(q=>depthDiagram(q.id)).length,16);
});
test('five-paper quota audit is exact-deduplicated across actual shared and original records, and covers all registered concept IDs',()=>{
 const a=capacityAudit(shared);
 console.log('NEET 19.7C audit',JSON.stringify({subjects:a.subjects,total:a.uniqueDraftCandidates,excluded:a.excluded,ceiling:a.structuralPaperCeiling,increment:a.increment,coverage:['physics','chemistry','biology'].map(s=>a.coverage.filter(u=>u.subject===s).reduce((n,u)=>n+u.represented,0)),lexicalHints:lexicalReviewHints().length}));
 assert.equal(a.uniqueDraftCandidates,900);assert.equal(a.excluded.length,0);assert.deepEqual(['physics','chemistry','biology'].map(s=>a.subjects[s].uniqueDraftCandidates),[225,225,450]);assert.equal(a.structuralPaperCeiling,5);assert.equal(a.fivePaperStructuralCapacity,true);assert.equal(a.allTargetQuotasMet,false);
 assert.equal(a.coverage.length,50);assert.ok(a.coverage.every(u=>u.missing.length===0&&u.represented===u.total));assert.deepEqual(['physics','chemistry','biology'].map(s=>a.coverage.filter(u=>u.subject===s).reduce((n,u)=>n+u.represented,0)),[78,71,171]);
 assert.equal(a.approvedPaperCapacity,0);assert.equal(a.fullMockEnabled,false);assert.equal(a.publicationReady,false);assert.equal(a.currentCycleVerified,false);assert.equal(a.academicApprovalRequired,true);
});
test('five independent offline allocations satisfy quotas and reject sixth paper without student or publication authority',()=>{
 const papers=allocateCapacityBlueprints(shared,5);assert.equal(papers.length,5);assert.equal(new Set(papers.flatMap(p=>p.rows.map(q=>q.id))).size,900);
 for(const p of papers){assert.equal(p.rows.length,180);assert.equal(p.maximumMarks,720);assert.equal(p.minutes,180);assert.equal(p.studentAccessible,false);assert.equal(p.publicationReady,false);assert.ok(p.rows.every(r=>!Object.hasOwn(r,'stem')&&!Object.hasOwn(r,'correct')));for(const [s,n] of [['physics',45],['chemistry',45],['biology',90]])assert.equal(p.rows.filter(r=>r.subject===s).length,n)}
 assert.throws(()=>allocateCapacityBlueprints(shared,6));assert.throws(()=>allocateCapacityBlueprints(shared,0));assert.equal(gapReadinessAudit(shared).uniqueDraftCandidates,734);assert.equal(allocateGapBlueprints(shared,4).length,4);
 assert.equal(capacity({mode:'biology'}).questions,215);assert.equal(fullMockReadiness().enabled,false);assert.equal(reviewCatalogue().length,498);assert.deepEqual(publicationPlan().urls,[]);
});
test('lexical similarity hints remain non-authoritative and include a new item',()=>{
 const hints=lexicalReviewHints(.5),ids=new Set(bank.map(q=>q.id));assert.ok(hints.every(h=>(ids.has(h.left)||ids.has(h.right))&&h.score>=.5&&h.score<=1&&h.status==='manual-semantic-review-required'));assert.deepEqual(lexicalReviewHints(.72),lexicalReviewHints(.72));assert.throws(()=>lexicalReviewHints(.2));
});
test('selected numerical answer keys agree with separate arithmetic checks',()=>{
 const cases=[
 ['physics-c001',null],
 ['physics-c003',6/4+' s'],
 ['physics-c004',Math.hypot(12,5)+' m/s'],
 ['physics-c005',10/(2+3)*3+' N'],
 ['physics-c008',Math.sqrt(2*10*1.8)+' m/s'],
 ['physics-c009',(0.2*10*.3).toFixed(1)+' N m'],
 ['physics-c015',2e5*2e-3+' J'],
 ['physics-c016','+'+(-80+120)+' J'],
 ['physics-c023',4+1/(1/6+1/3)+' Ω'],
 ['physics-c024',2*3*60+' C'],
 ['physics-c026',10/.001-100+' Ω'],
 ['physics-c027',24*4/240+' A'],
 ['physics-c030',3e8/1e8+' m'],
 ['physics-c042',.2*500*30+' J'],
 ['chemistry-c001',(10/100).toFixed(2)+' mol'],
 ['chemistry-c007',436+243-2*431+' kJ/mol'],
 ['chemistry-c011',(1/100).toFixed(2)],
 ['chemistry-c013',.5*2+' mol'],
 ['chemistry-c015',.693/.0693+' min'],
 ['chemistry-c025',3/6+''],
 ['chemistry-c026',.2/.1+''],
 ['biology-c025',6000/75+' mL/beat'],
 ['biology-c047',(0.2**2).toFixed(2)],
 ['biology-c057',(18-6)/240+'']
 ].filter(([,v])=>v!==null);
 const normalize=s=>s.replaceAll('−','-');
 for(const [suffix,expected] of cases){const q=bank.find(x=>x.id==='neet19-7-'+suffix);assert.ok(q,suffix);assert.equal(normalize(q.choices[q.correct].text),normalize(expected),suffix)}
});
