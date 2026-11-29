import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {draftBank,pilotCrosswalk} from '../packages/academy/advanced/assessment-bank.ts';
import {gapReferences} from '../packages/academy/advanced/revision-catalogue.ts';
import {analyse,emptyHistory} from '../packages/academy/advanced/revision-engine.ts';
import {candidateRoutes} from '../packages/academy/advanced/programme-routes.ts';
import {validateItem,scoreAdvanced} from '../packages/academy/advanced/scoring.mjs';
import {AdvancedSession,defaultConfig} from '../packages/academy/advanced/assessment-engine.ts';
const load=p=>JSON.parse(readFileSync(new URL('../packages/academy/advanced/'+p,import.meta.url),'utf8'));
const historical=load('release-audit-2026-11-29.json'),registry=load('syllabus-registry-2026.json'),gaps=load('gap-remediation-drafts.json'),slugs=load('objective-slugs.json');
const missing=historical.objectiveRows.filter(x=>x.status==='unlinked').map(x=>x.id).sort();
test('13 original gap-specific lessons and 26 questions; exact registry scope, no approval',()=>{
 assert.equal(draftBank.length,620);assert.equal(gapReferences.length,13);assert.equal(gaps.questions.length,26);assert.equal(gaps.facultyApproved,false);assert.equal(gaps.publicationReady,false);
 assert.deepEqual(gaps.lessons.flatMap(l=>l.conceptIds).sort(),missing);
 const ids=new Set(draftBank.map(q=>q.id));assert.equal(ids.size,620);
 for(const l of gapReferences){const chapter=registry.chapters.find(c=>c.id===l.chapterId);assert.ok(chapter);assert.deepEqual(l.sourcePages,chapter.pages);assert.equal(l.review,'pending');assert.ok(l.derivation.length>=3&&l.explanation&&l.workedExample&&l.misconception);assert.equal(l.practiceIds.length,2);for(const id of l.practiceIds){const q=draftBank.find(q=>q.id===id);assert.ok(q);assert.deepEqual(q.conceptIds,l.conceptIds);assert.equal(q.chapterId,l.chapterId);assert.equal(q.review,'pending');validateItem(q);assert.equal(scoreAdvanced(q,q.correct,{full:4,wrong:-1,blank:0,partialPerCorrect:0}).points,4);}}
 const universe=registry.chapters.flatMap(c=>c.objectives.map(o=>o.id));assert.ok(universe.every(id=>draftBank.some(q=>q.conceptIds.includes(id))));assert.ok(draftBank.every(q=>q.conceptIds.every(id=>universe.includes(id))));
});
test('numerical anchors for all new gap items',()=>{
 const expected={'physics-measurement-03':(12.4-.4)/2,'physics-kinematics-03':Math.hypot(2*2**2,6),'physics-thermal-01':.1*4200*40/336000*1000,'physics-thermal-02':100-(100-20)/(2+6)*2,'physics-thermal-05':(600**4-300**4)/300**4,'physics-magnetism-03':50*.004*.2*.01/.002,'physics-induction-04':40**2/(2*20),'physics-ray-optics-03':(Math.sin(Math.PI/3)/Math.sin(Math.PI/6))**2,'physics-nuclear-03':200*(8.4-7.5),'chemistry-hydrogen-03':.25*2,'chemistry-p-block-03':.3*(6-4),'chemistry-organic-basics-04':84/14*3,'mathematics-sets-functions-02':Array.from({length:8},(_,a)=>Array.from({length:8},(_,b)=>(a-b)%3===0?1:0).reduce((x,y)=>x+y,0)).reduce((x,y)=>x+y,0)};
 assert.equal(Object.keys(expected).length,13);for(const [id,n] of Object.entries(expected)){const q=draftBank.find(q=>q.id==='ja-gap-'+id+'-numeric');assert.ok(q);assert.ok(Math.abs(Number(q.correct)-n)<1e-8,id);}
});
test('clarified stems, original answers retained, canonical pilot crosswalk',()=>{
 const q=draftBank.find(q=>q.id==='ja-p-001'),p=draftBank.find(q=>q.id==='ja-p-kinematics-numeric');assert.match(q.stem,/initially stationary/);assert.match(p.stem,/horizontal component 18.*vertically upward component 10/);assert.deepEqual(q.correct,['a','b','d']);assert.equal(p.correct,'30');
 assert.equal(Object.keys(pilotCrosswalk).length,6);for(const c of registry.chapters)for(const id of c.pilotConceptIds)assert.ok(pilotCrosswalk[id].every(x=>c.objectives.some(o=>o.id===x)));
});
test('complete registry diagnosis even with empty bank, and frozen preview path identity',()=>{
 const a=analyse(emptyHistory(),[]);assert.equal(a.concepts.length,241);assert.equal(a.chapters.length,79);assert.ok(a.concepts.every(x=>x.priority==='unassessed'));assert.equal(a.evidenceWindowSessions,30);
 assert.equal(Object.keys(slugs).length,241);for(const c of registry.chapters)for(const o of c.objectives){const expected=o.objective.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,90).replace(/-$/,'')+'-'+o.id.slice(-2);assert.equal(slugs[o.id],expected);const route=candidateRoutes.find(r=>r.id===o.id);assert.ok(route.path.endsWith('/concepts/'+slugs[o.id]+'/'));assert.equal(route.indexable,false);}
 assert.equal(candidateRoutes.length,326);assert.ok(candidateRoutes.every(r=>!r.publicationReady));
});
test('first paper and incomplete summary contain no detailed results; final unlocks both',()=>{
 const s=new AdvancedSession(draftBank,{...structuredClone(defaultConfig),mode:'dual',count:6,minutes:1},()=>1000);let v=s.startNext();const first=draftBank.find(q=>q.id===v.items[0].id);s.save(first.correct);v=s.submit();assert.deepEqual(v.result.rows,[]);assert.deepEqual(v.result.conceptEvidence,[]);assert.deepEqual(s.summary().results[0].rows,[]);s.startNext();assert.deepEqual(s.summary().results[0].rows,[]);s.submit();assert.equal(s.summary().complete,true);assert.equal(s.summary().results[0].rows.length,6);assert.deepEqual(s.summary().results[0].rows[0].correct,first.correct);
});