import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {planApPractice,scoreApPractice} from '../packages/academy/assessment/ap-eapcet-draft.mjs';
const read=name=>JSON.parse(readFileSync(new URL('../packages/academy/knowledge/'+name,import.meta.url),'utf8'));
const c=read('ap-eapcet-2026-draft.json');
const jee=read('jee-main-2026-reference.json');
test('official historical exam quotas and publication hold',()=>{
  assert.deepEqual(c.streams.engineering,{mathematics:80,physics:40,chemistry:40});
  assert.deepEqual(c.streams['agriculture-pharmacy'],{botany:40,zoology:40,physics:40,chemistry:40});
  assert.equal(c.durationSeconds,10800);
  assert.deepEqual(c.scoring,{correct:1,incorrect:0,unanswered:0});
  assert.equal(c.currentCycleVerified,false);
  assert.equal(c.syllabusComplete,false);
  assert.equal(c.publicationReady,false);
});
test('draft source references, concept identity and unique questions',()=>{
  for(const url of Object.values(c.sources))assert.equal(new URL(url).hostname,'cets.apsche.ap.gov.in');
  const seen=new Set();
  for(const ch of c.chapters){
    assert.ok(ch.anchor&&ch.revision);
    assert.equal(ch.mappingStatus,'draft');
    for(const id of ch.sharedConceptIds)assert.ok(jee.concepts.some(x=>x.id===id&&x.subject===ch.subject),id);
    assert.ok(c.questions.some(q=>q.chapterId===ch.id));
  }
  for(const q of c.questions){
    assert.ok(!seen.has(q.stem));seen.add(q.stem);
    assert.equal(q.review,'pending');
    assert.equal(q.origin,'original-academy-draft');
  }
  assert.equal(c.questions.length,13);
});
test('full mock refuses underfilled banks and never pads or exposes partial paper',()=>{
  for(const [stream,available] of [['engineering',8],['agriculture-pharmacy',10]]){
    const p=planApPractice(c,stream);
    assert.equal(p.requested,160);assert.equal(p.available,available);
    assert.equal(p.missing,160-available);assert.equal(p.complete,false);assert.equal(p.items.length,0);
    assert.equal(p.durationSeconds,10800);
    assert.equal(p.publicationReady,false);
  }
});
test('chapter practice is exact; speed mode is bounded and scoring has no penalty',()=>{
  const p=planApPractice(c,'engineering',{mode:'chapter',chapterId:'ap26-matrices',limit:2});
  assert.equal(p.items.length,2);assert.equal(p.complete,true);assert.equal(p.durationSeconds,135);
  assert.deepEqual(scoreApPractice(p.items,[0,0]),{correct:1,incorrect:1,unanswered:0,marks:1,maxMarks:2});
  assert.deepEqual(scoreApPractice(p.items,[null,1]),{correct:1,incorrect:0,unanswered:1,marks:1,maxMarks:2});
  const speed=planApPractice(c,'engineering',{mode:'speed',limit:30});
  assert.equal(speed.complete,false);assert.equal(speed.available,8);
  assert.throws(()=>planApPractice(c,'engineering',{mode:'chapter',chapterId:'ap26-circulation',limit:2}));
  assert.throws(()=>planApPractice(c,'agriculture-pharmacy',{mode:'speed',limit:31}));
  assert.throws(()=>scoreApPractice(p.items,[9,0]));
});
test('duplicate IDs and malformed answers are rejected',()=>{
  const bad=structuredClone(c);bad.questions.push(bad.questions[0]);
  assert.throws(()=>planApPractice(bad,'engineering'));
  const malformed=structuredClone(c);malformed.questions[0].answer=4;
  assert.throws(()=>planApPractice(malformed,'engineering'));
});
