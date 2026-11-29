import test from 'node:test';
import assert from 'node:assert/strict';
import {examProfile,reference,chapters,questions,validateInventory,planFullMock,planChapterDrill,scoreDraft} from '../packages/academy/tg-eapcet/programme.ts';
test('historical cycle and exact independent stream quotas',()=>{
 assert.equal(reference.currentCycleVerified,false);
 assert.equal(reference.publicationReady,false);
 for(const stream of ['engineering','agriculture-pharmacy']){const p=examProfile(stream);assert.equal(Object.values(p.quotas).reduce((a,b)=>a+b),160);assert.equal(p.durationSeconds,10800);assert.equal(p.incorrect,0);}
 assert.equal(examProfile('engineering').quotas.mathematics,80);
 assert.equal(examProfile('agriculture-pharmacy').quotas.mathematics,0);
 assert.equal(examProfile('agriculture-pharmacy').quotas.botany,40);
 assert.equal(examProfile('agriculture-pharmacy').quotas.zoology,40);
 assert.throws(()=>examProfile('ap-eapcet'));
});
test('five subject drafts have valid linkage and no duplicate questions',()=>{
 assert.equal(chapters.length,5);assert.equal(questions.length,10);
 assert.doesNotThrow(()=>validateInventory());
 assert.throws(()=>validateInventory([...questions,questions[0]]));
 assert.throws(()=>validateInventory([{...questions[0],subject:'zoology'}]));
 assert.throws(()=>validateInventory([{...questions[0],correctIndex:4}]));
});
test('mock plans report shortages without substituting another subject or repeating questions',()=>{
 const e=planFullMock('engineering'),a=planFullMock('agriculture-pharmacy');
 assert.equal(e.missing,154);assert.equal(a.missing,152);
 assert.equal(e.complete,false);assert.equal(a.complete,false);
 assert.equal(e.publicationReady,false);assert.equal(a.publicationReady,false);
 assert.deepEqual(e,planFullMock('engineering',[...questions].reverse()));
 assert.ok(e.cells.every(c=>c.selected.every(q=>q.subject===c.subject)));
 assert.ok(a.cells.every(c=>c.selected.every(q=>q.subject===c.subject)));
});
test('chapter drills preserve scope and report actual time and inventory gaps',()=>{
 const p=planChapterDrill('engineering','tg-functions',3);
 assert.equal(p.selected.length,2);assert.equal(p.missing,1);assert.equal(p.durationSeconds,120);
 assert.throws(()=>planChapterDrill('engineering','tg-circulation',2));
 assert.throws(()=>planChapterDrill('engineering','tg-functions',0));
});
test('correct answers score one, wrong and unanswered score zero',()=>{
 const items=questions.slice(0,3);
 assert.deepEqual(scoreDraft(items,{[items[0].id]:items[0].correctIndex,[items[1].id]:0}),{correct:1,incorrect:1,unanswered:1,marks:1,maximum:3});
 assert.throws(()=>scoreDraft(items,{unknown:0}));
 assert.throws(()=>scoreDraft(items,{[items[0].id]:4}));
});
