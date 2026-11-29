import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {newDepthInventory,newDepthQuestions,newDepthFeedback,validateNewDepth,mockReadinessAudit,allocateOfflineBlueprints} from '../packages/academy/neet/mock-readiness.mjs';
import {capacity,fullMockReadiness} from '../packages/academy/neet/test-engine.mjs';
import {reviewCatalogue,publicationPlan} from '../packages/academy/neet/review-pages.mjs';
const files=[...readFileSync(new URL('../packages/academy/content/draft-inventory.ts',import.meta.url),'utf8').matchAll(/import\s+\w+\s+from\s+'\.\/(.+?\.json)'/g)].map(m=>m[1]);
const shared=files.flatMap(f=>JSON.parse(readFileSync(new URL('../packages/academy/content/'+f,import.meta.url),'utf8')));
const bank=newDepthInventory();
test('112 authored questions cover every registered unit and Biology chapter, with four option rationales',()=>{
 assert.equal(bank.length,112);assert.equal(new Set(bank.map(q=>q.id)).size,112);assert.equal(new Set(bank.map(q=>q.unitId)).size,50);
 for(const [subject,n] of [['physics',40],['chemistry',40],['biology',32]]){
 const rows=bank.filter(q=>q.subject===subject);assert.equal(rows.length,n);assert.deepEqual([0,1,2,3].map(i=>rows.filter(q=>q.correct===i).length),Array(4).fill(n/4));
 for(const q of rows){assert.ok(q.choices.every(c=>c.rationale));assert.equal(q.publicationReady,false);const p=newDepthQuestions(subject,q.unitId,q.chapterId).find(x=>x.id===q.id);assert.ok(!Object.hasOwn(p,'correct'));assert.ok(p.choices.every(x=>typeof x==='string'));assert.equal(newDepthFeedback(q.id,q.correct).correct,true);assert.equal(newDepthFeedback(q.id,(q.correct+1)%4).correct,false)}
 }assert.equal(new Set(bank.filter(q=>q.subject==='biology').map(q=>q.chapterId)).size,32);
});
test('validation rejects ambiguous choices, duplicate stems and manufactured publication authority',()=>{
 const first=bank[0],wrap=q=>[{schemaVersion:1,referenceCycle:2026,questions:q}];
 assert.throws(()=>validateNewDepth(wrap([{...first,publicationReady:true}])));
 assert.throws(()=>validateNewDepth(wrap([{...first,conceptId:'unknown'}])));
 assert.throws(()=>validateNewDepth(wrap([{...first,correct:4}])));
 assert.throws(()=>validateNewDepth(wrap([{...first,choices:[first.choices[0],first.choices[0],...first.choices.slice(2)]}])));
 assert.throws(()=>validateNewDepth(wrap([first,{...first,id:first.id+'-duplicate'}])));
 assert.throws(()=>newDepthFeedback('missing',0));
});
test('actual shared inventory audit reports draft counts, overlap exclusions and targets without approval',()=>{
 const a=mockReadinessAudit(shared);console.log('NEET 19.7 audit',JSON.stringify({subjects:a.subjects,total:a.uniqueDraftCandidates,excluded:a.excluded,ceiling:a.structuralPaperCeiling}));
 assert.equal(a.subjects.physics.sharedCandidates,69);assert.equal(a.subjects.chemistry.sharedCandidates,82);
 assert.equal(a.subjects.biology.priorOriginal,247);assert.equal(a.subjects.biology.newOriginal,32);
 assert.equal(a.rows.length,a.uniqueDraftCandidates);assert.equal(new Set(a.rows.map(q=>q.id)).size,a.rows.length);
 assert.equal(a.uniqueDraftCandidates+a.excluded.length,510);assert.equal(a.structuralPaperCeiling,2);assert.equal(a.approvedPaperCapacity,0);
 assert.equal(a.fullMockEnabled,false);assert.equal(a.currentCycleVerified,false);assert.ok(Object.values(a.subjects).every(s=>s.approved===0));
 assert.equal(capacity({mode:'biology'}).questions,215);assert.equal(fullMockReadiness().enabled,false);
});
test('offline allocation proves subject quotas and non-overlapping IDs, but cannot enable a student mock',()=>{
 const papers=allocateOfflineBlueprints(shared,2);assert.equal(papers.length,2);
 const all=papers.flatMap(p=>p.rows);assert.equal(new Set(all.map(q=>q.id)).size,360);
 for(const p of papers){assert.equal(p.rows.length,180);assert.equal(p.minutes,180);assert.equal(p.maximumMarks,720);assert.equal(p.studentAccessible,false);assert.equal(p.publicationReady,false);assert.ok(p.rows.every(q=>!Object.hasOwn(q,'stem')&&!Object.hasOwn(q,'correct')));
 for(const [s,n] of [['physics',45],['chemistry',45],['biology',90]])assert.equal(p.rows.filter(q=>q.subject===s).length,n)}
 assert.throws(()=>allocateOfflineBlueprints(shared,3));assert.throws(()=>allocateOfflineBlueprints(shared,0));
});
test('previous SEO catalogue keeps 498 unique titles and zero approved URLs',()=>{
 const pages=reviewCatalogue();assert.equal(pages.length,498);assert.equal(new Set(pages.map(p=>p.title)).size,498);assert.deepEqual(publicationPlan().urls,[]);
});
