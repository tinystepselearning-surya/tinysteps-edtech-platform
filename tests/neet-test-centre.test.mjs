import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import registry from '../packages/academy/neet/registry.json' with {type:'json'};
import {biologyDraft} from '../packages/academy/neet/biology-inventory.mjs';
import {examBlueprint,fullMockReadiness,capacity,generatePractice,createAttempt} from '../packages/academy/neet/test-engine.mjs';
import {auditSharedCandidates} from '../packages/academy/neet/shared-candidate-audit.mjs';
const scope={mode:'biology'},random=()=>.42;
test('official historical blueprint is locked and immutable by callers',()=>{
 const b=examBlueprint();assert.deepEqual(b.subjects,{physics:45,chemistry:45,biology:90});assert.equal(b.questions,180);assert.equal(b.minutes,180);assert.equal(b.maximumMarks,720);assert.deepEqual(b.marking,{correct:4,incorrect:-1,unanswered:0});
 b.subjects.physics=0;assert.equal(examBlueprint().subjects.physics,45);assert.equal(fullMockReadiness().enabled,false);assert.deepEqual(fullMockReadiness().approved,{physics:0,chemistry:0,biology:0});assert.throws(()=>generatePractice({mode:'full'},180));
});
test('scope validation, track and chapter filtering, no accidental fallback',()=>{
 assert.equal(capacity(scope).questions,215);assert.equal(capacity({mode:'biology',difficulty:'challenge'}).questions,35);
 const chapter=registry.chapters[0];assert.equal(capacity({mode:'chapter',chapterIds:[chapter.id]}).questions,5);
 for(const track of ['botany','zoology']){const s={mode:'track',track};const p=generatePractice(s,Math.min(90,capacity(s).questions),[],random);assert.ok(p.questions.every(q=>{const c=registry.chapters.find(c=>c.id===q.chapter);return c.track===track||c.track==='shared'}))}
 const s={mode:'part',chapterIds:[chapter.id],unitIds:[chapter.unitId]};assert.equal(capacity(s).questions,21);
 for(const s of [{mode:'part'},{mode:'chapter',chapterIds:['missing']},{mode:'track',track:'all'},{mode:'biology',unitIds:[chapter.unitId]},{mode:'biology',difficulty:'wrong'},{mode:'chapter',chapterIds:[chapter.id,chapter.id]}])assert.throws(()=>capacity(s));
 assert.throws(()=>generatePractice({mode:'chapter',chapterIds:[chapter.id]},6));assert.throws(()=>generatePractice(scope,91));assert.throws(()=>capacity(scope,['missing']));
});
test('diverse non-repeating 90-question practice and explicit exclusions',()=>{
 const a=generatePractice(scope,90,[],random);assert.equal(a.questions.length,90);assert.equal(a.maximumMarks,360);assert.equal(a.fee,0);
 assert.equal(new Set(a.questions.map(q=>q.id)).size,90);assert.equal(new Set(a.questions.slice(0,32).map(q=>q.chapter)).size,32);assert.ok(a.questions.every(q=>!Object.hasOwn(q,'correct')&&!Object.hasOwn(q,'solution')));
 const seen=a.questions.map(q=>q.id),b=generatePractice(scope,90,seen,random);assert.ok(b.questions.every(q=>!seen.includes(q.id)));
 const all=[...seen,...b.questions.map(q=>q.id)];assert.equal(capacity(scope,all).questions,35);assert.throws(()=>generatePractice(scope,36,all));
});
test('ordinary marking, answer clearing, flags, concept diagnostics and idempotent submission',()=>{
 const p=generatePractice(scope,3,[],random),[a,b,c]=p.questions;let now=1000;const x=createAttempt(p,{durationSeconds:null,now:()=>now});const key=id=>biologyDraft.questions.find(q=>q.id===id).correct;
 now+=2000;x.answer(a.id,key(a.id));x.flag(a.id);x.navigate(b.id);now+=3000;x.answer(b.id,(key(b.id)+1)%4);x.navigate(c.id);x.answer(c.id,0);x.answer(c.id,null);now+=1000;
 assert.equal(x.snapshot().flagged.length,1);assert.equal(x.result(),null);const r=x.submit();assert.equal(r.score,3);assert.equal(r.maximumMarks,12);assert.equal(r.correct,1);assert.equal(r.incorrect,1);assert.equal(r.unanswered,1);assert.equal(r.accuracy,.5);assert.equal(r.elapsedSeconds,6);assert.deepEqual(r.rows.map(q=>q.seconds),[2,3,1]);assert.equal(r.revision.reduce((n,c)=>n+c.incorrect+c.unanswered,0),2);assert.deepEqual(x.submit(),r);assert.throws(()=>x.answer(a.id,1));assert.throws(()=>x.navigate('missing'));
});
test('expiry is automatic, irreversible and clamps elapsed time',()=>{
 let now=0;const p=generatePractice(scope,2,[],random);const x=createAttempt(p,{durationSeconds:60,now:()=>now});now=59999;assert.equal(x.snapshot().remainingSeconds,1);now=70000;assert.equal(x.snapshot().finished,true);const r=x.result();assert.equal(r.reason,'expired');assert.equal(r.elapsedSeconds,60);assert.equal(r.score,0);assert.equal(r.accuracy,null);assert.throws(()=>x.answer(p.questions[0].id,0));
 assert.throws(()=>createAttempt(p,{durationSeconds:0}));assert.throws(()=>createAttempt({questions:[p.questions[0],p.questions[0]]},{durationSeconds:null}));
});
test('shared candidate audit uses all actual imported draft batches, never approves a candidate',()=>{
 const source=readFileSync(new URL('../packages/academy/content/draft-inventory.ts',import.meta.url),'utf8');const files=[...source.matchAll(/import\s+\w+\s+from\s+'\.\/(.+?\.json)'/g)].map(m=>m[1]);assert.ok(files.length>=23);
 const records=files.flatMap(f=>JSON.parse(readFileSync(new URL('../packages/academy/content/'+f,import.meta.url),'utf8'))),r=auditSharedCandidates(records);
 assert.ok(r.counts.physics.mappedSingleChoice>0);assert.ok(r.counts.chemistry.mappedSingleChoice>0);assert.ok(r.candidates.every(c=>!c.eligibleForPublication));assert.deepEqual(r.approved,{physics:0,chemistry:0});assert.equal(r.publicationReady,false);
 const original=records.find(x=>x.id===r.candidates[0].id);const bad=structuredClone(original);bad.body.answer.choices[1].text=bad.body.answer.choices[0].text;
 const invalid=auditSharedCandidates([bad]);assert.equal(invalid.candidates.length,0);const numeric=structuredClone(original);numeric.body.answer={type:'numeric',value:'1'};assert.equal(auditSharedCandidates([numeric]).candidates.length,0);
});
