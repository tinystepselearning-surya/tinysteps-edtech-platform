import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {finalTargetInventory,finalDepthCount,finalDepthQuestions,finalDepthFeedback,finalTargetAudit,allocateFinalBlueprints,finalLexicalReview} from '../packages/academy/neet/final-target-19-7c.mjs';
import {capacityAudit,allocateCapacityBlueprints} from '../packages/academy/neet/capacity-19-7c.mjs';
import {capacity,fullMockReadiness} from '../packages/academy/neet/test-engine.mjs';
import {reviewCatalogue,publicationPlan} from '../packages/academy/neet/review-pages.mjs';
const source=readFileSync(new URL('../packages/academy/content/draft-inventory.ts',import.meta.url),'utf8');
const files=[...source.matchAll(/import\s+\w+\s+from\s+'\.\/(.+?\.json)'/g)].map(m=>m[1]);
const shared=files.flatMap(f=>JSON.parse(readFileSync(new URL('../packages/academy/content/'+f,import.meta.url),'utf8')));
const bank=finalTargetInventory();
test('466 new draft items preserve prior banks and provide option-specific practice feedback',()=>{
 assert.equal(bank.length,466);assert.equal(finalDepthCount(),802);
 assert.deepEqual(['physics','chemistry','biology'].map(s=>bank.filter(q=>q.subject===s).length),[117,117,232]);
 assert.equal(new Set(bank.map(q=>q.id)).size,466);
 for(const q of bank){assert.equal(q.status,'draft');assert.equal(q.publicationReady,false);assert.ok(q.choices.every(o=>o.rationale.trim()));const view=finalDepthQuestions(q.subject,q.unitId,q.chapterId).find(x=>x.id===q.id);assert.ok(view&&!Object.hasOwn(view,'correct'));assert.ok(view.choices.every(o=>typeof o==='string'));assert.equal(finalDepthFeedback(q.id,q.correct).correct,true);assert.equal(finalDepthFeedback(q.id,(q.correct+1)%4).correct,false)}
 assert.throws(()=>finalDepthFeedback('missing',0));assert.throws(()=>finalDepthQuestions('invalid'));
});
test('final inventory audit checks exact deduplication, quotas and coverage using actual shared records',()=>{
 const a=finalTargetAudit(shared),hints=finalLexicalReview(shared);
 console.log('NEET 19.7C final audit',JSON.stringify({subjects:a.subjects,total:a.uniqueDraftCandidates,excluded:a.excluded,ceiling:a.structuralPaperCeiling,increment:a.increment,lexicalHints:hints.length}));
 assert.equal(a.uniqueDraftCandidates,1200);assert.equal(a.excluded.length,0);
 assert.deepEqual(['physics','chemistry','biology'].map(s=>a.subjects[s].uniqueDraftCandidates),[300,300,600]);assert.equal(a.allTargetQuotasMet,true);assert.equal(a.structuralPaperCeiling,6);assert.equal(a.fivePaperStructuralCapacity,true);
 assert.equal(a.coverage.length,50);assert.ok(a.coverage.every(u=>u.missing.length===0&&u.represented===u.total));
 assert.equal(a.currentCycleVerified,false);assert.equal(a.approvedPaperCapacity,0);assert.equal(a.fullMockEnabled,false);assert.equal(a.publicationReady,false);
 const newIds=new Set(bank.map(q=>q.id));assert.ok(hints.every(h=>(newIds.has(h.left)||newIds.has(h.right))&&h.score>=.72&&h.status==='manual-semantic-review-required'));
 assert.throws(()=>finalLexicalReview(shared,.1));
});
test('six non-overlapping ID-only draft blueprints maintain quotas; five-paper checkpoint remains reproducible',()=>{
 const papers=allocateFinalBlueprints(shared,6);assert.equal(papers.length,6);assert.equal(new Set(papers.flatMap(p=>p.rows.map(q=>q.id))).size,1080);
 for(const p of papers){assert.equal(p.rows.length,180);assert.equal(p.studentAccessible,false);assert.equal(p.publicationReady,false);for(const [s,n] of [['physics',45],['chemistry',45],['biology',90]])assert.equal(p.rows.filter(q=>q.subject===s).length,n);assert.ok(p.rows.every(r=>!Object.hasOwn(r,'stem')&&!Object.hasOwn(r,'correct')))}
 assert.throws(()=>allocateFinalBlueprints(shared,7));assert.equal(capacityAudit(shared).uniqueDraftCandidates,900);assert.equal(allocateCapacityBlueprints(shared,5).length,5);
 assert.equal(capacity({mode:'biology'}).questions,215);assert.equal(fullMockReadiness().enabled,false);assert.equal(reviewCatalogue().length,498);assert.deepEqual(publicationPlan().urls,[]);
});
test('selected additional numerical items agree with separately calculated values',()=>{
 const cases=[
 ['A car moving at 20 m/s brakes',20**2/(2*50)+' m/s²'],
 ['acceleration-time graph is constant',9-2*3+' m/s'],
 ['force of 10 N acts at 60°',10*5*.5+' J'],
 ['Two identical point masses are at coordinates',Math.hypot(3,4)+' m'],
 ['A couple consists of opposite 12 N',12*.5+' N m'],
 ['A rigid body has moment of inertia 3',.5*3*2**2+' J'],
 ['heater rated 500 W',.5*.5+' kWh'],
 ['coil of 50 turns',50*.02/.1+' V'],
 ['large tank has a small hole',Math.sqrt(2*10*1.25)+' m/s'],
 ['100 mL sample of 0.5 M',(.5*100/250).toFixed(2)+' M'],
 ['calorimeter absorbs 250 J',250/2+' J/K'],
 ['mass fraction of carbon in pure methane',12/16+''],
 ['tidal volume is 0.50 L',.5*12+' L/min'],
 ['32 of 200 offspring',32/200*100+'%'],
 ['population begins with 500',500+20-10+15-5+''],
 ['GPP is 1200',1200-500+' g m⁻² yr⁻¹']
 ];
 for(const [snippet,answer] of cases){const q=bank.find(q=>q.stem.includes(snippet));assert.ok(q,snippet);assert.equal(q.choices[q.correct].text,answer,snippet)}
});
