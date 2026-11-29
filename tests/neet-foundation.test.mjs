import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cardiacOutput,calvinCycle,circulationPath} from '../packages/academy/neet/models.mjs';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const registry=read('../packages/academy/neet/registry.json');
const starter=read('../packages/academy/neet/biology-starter.json');
const jee=read('../packages/academy/knowledge/jee-main-2026-reference.json');
const unique=values=>assert.equal(new Set(values).size,values.length);
const concepts=new Map(registry.chapters.flatMap(ch=>ch.concepts.map(c=>[c.id,ch.id])));
test('NEET 2026 unit index is complete, provisional and publication-disabled',()=>{
 assert.equal(registry.exam,'neet-ug');assert.equal(registry.referenceCycle,2026);assert.equal(registry.targetCycle,2027);
 assert.equal(registry.currentCycleStatus,'not-located');assert.equal(registry.publicationReady,false);assert.equal(registry.facultyReview,'pending');
 assert.equal(registry.units.length,50);unique(registry.units.map(u=>u.id));
 for(const [subject,n] of [['physics',20],['chemistry',20],['biology',10]]){
  assert.deepEqual(registry.units.filter(u=>u.subject===subject).map(u=>u.ordinal),Array.from({length:n},(_,i)=>i+1));
 }
 assert.equal(new URL(registry.source.listing).hostname,'neet.nta.nic.in');
 assert.equal(new URL(registry.source.pdf).hostname,'cdnbbsr.s3waas.gov.in');
});
test('PCM reuse candidates reference existing same-subject units and exact concept mappings; no auto-approval',()=>{
 for(const u of registry.units.filter(u=>u.subject!=='biology')){
  const target=jee.units.find(j=>j.id===u.reuse.unitId);
  assert.equal(target?.subject,u.subject);assert.equal(target?.ordinal,u.ordinal);
  assert.equal(u.reuse.status,'candidate-only');assert.equal(u.reuse.review,'pending-clause-comparison');
  unique(u.reuse.conceptIds);assert.ok(u.reuse.conceptIds.length>0);
  assert.deepEqual(u.reuse.conceptIds.slice().sort(),jee.mappings.filter(m=>m.unitId===target.id).map(m=>m.conceptId).sort());
  assert.ok(u.reuse.conceptIds.every(id=>jee.concepts.some(c=>c.id===id&&c.subject===u.subject)));
 }
});
test('Biology chapters have canonical IDs, single track ownership and mapped draft concept groups',()=>{
 const chapters=registry.chapters;assert.equal(chapters.length,32);
 unique(chapters.map(c=>c.id));unique(chapters.flatMap(c=>c.concepts.map(v=>v.id)));
 assert.equal(concepts.size,171);
 for(const u of registry.units.filter(u=>u.subject==='biology')){
  assert.ok(chapters.some(c=>c.unitId===u.id));assert.ok(u.sourcePages.every(p=>p>=14&&p<=17));
 }
 for(const c of chapters){assert.ok(['shared','botany','zoology'].includes(c.track));assert.ok(registry.units.some(u=>u.id===c.unitId&&u.subject==='biology'));assert.ok(c.concepts.length>0);assert.ok(c.concepts.every(v=>v.review==='draft'&&v.title.trim()));}
});
test('original draft lessons cover existing concepts with explicit worked practice and revision',()=>{
 assert.equal(starter.publicationReady,false);assert.equal(starter.status,'draft');assert.equal(starter.referenceCycle,2026);
 assert.equal(starter.lessons.length,3);unique(starter.lessons.map(l=>l.id));
 for(const l of starter.lessons){
  assert.equal(l.status,'draft');assert.ok(l.concepts.every(id=>concepts.get(id)===l.chapter));unique(l.concepts);
  for(const k of ['explanation','workedExample','practice','practiceAnswer','misconception'])assert.ok(l[k].trim().length>30);
  assert.ok(l.retrieval.length>=2&&l.revision.length>=3);
 }
});
test('NEET starter assessment uses four distinct options, one answer, rationale and balanced keys',()=>{
 const qs=starter.questions;assert.equal(qs.length,12);unique(qs.map(q=>q.id));unique(qs.map(q=>q.stem));
 for(const q of qs){
  assert.equal(q.status,'draft');assert.equal(q.type,'single-choice');assert.equal(concepts.get(q.concept),q.chapter);
  assert.equal(q.choices.length,4);unique(q.choices.map(c=>c.trim().toLowerCase()));assert.ok(q.choices.every(c=>c.trim()));
  assert.ok(Number.isInteger(q.correct)&&q.correct>=0&&q.correct<4);assert.ok(q.solution.length>80);
  assert.ok(starter.lessons.some(l=>l.chapter===q.chapter&&l.concepts.includes(q.concept)));
 }
 assert.deepEqual([0,1,2,3].map(i=>qs.filter(q=>q.correct===i).length),[3,3,3,3]);
 for(const l of starter.lessons)assert.deepEqual(qs.filter(q=>q.chapter===l.chapter).map(q=>q.difficulty).sort(),['application','application','challenge','foundation']);
});
test('bounded educational model invariants and reference calculations',()=>{
 assert.equal(cardiacOutput(75,70).litresPerMinute,5.25);assert.equal(cardiacOutput(72,75).litresPerMinute,5.4);
 assert.equal(cardiacOutput(60,80).litresPerMinute,cardiacOutput(80,60).litresPerMinute);
 for(const args of [[0,70],[75,NaN],[221,70],[75,151]])assert.throws(()=>cardiacOutput(...args),RangeError);
 assert.deepEqual(calvinCycle(3),{carbonDioxide:3,atp:9,nadph:6,netTriosePhosphate:1,regenerationTriosePhosphate:5});
 for(const n of [0,4,NaN,33])assert.throws(()=>calvinCycle(n),RangeError);
 assert.equal(circulationPath[0],circulationPath.at(-1));assert.ok(circulationPath.indexOf('lungs')>circulationPath.indexOf('right ventricle'));assert.ok(circulationPath.indexOf('lungs')<circulationPath.indexOf('left ventricle'));
});
