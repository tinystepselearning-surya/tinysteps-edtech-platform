import test from 'node:test';
import assert from 'node:assert/strict';
import {buildRecallDeck,recallPriorities,recallQueue,rateRecall} from '../packages/academy/resources/recall.ts';
import {formulaDirectory} from '../packages/academy/resources/revision.ts';
import {chapterPages} from '../packages/academy/site/knowledge-pages.ts';
import {academicReference} from '../packages/academy/site/academic-pages.ts';
import {allDrafts} from '../packages/academy/content/draft-inventory.ts';
import conceptCards from '../packages/academy/content/jee-recall-concepts.json' with {type:'json'};
const formulas=formulaDirectory(chapterPages),deck=buildRecallDeck(formulas,conceptCards,academicReference);
const refs=allDrafts.filter(d=>d.body.kind==='question').map(d=>({id:d.id,version:1,revision:3}));
const session=(id,outcome,revision=3)=>({result:{items:[{id,outcome,version:1,revision}]}});
const priority=history=>recallPriorities(academicReference,allDrafts,history,refs);
test('recall deck derives every formula and condition exactly, adds 18 mapped original cards',()=>{
 assert.equal(formulas.length,243);assert.equal(deck.length,261);assert.equal(new Set(deck.map(c=>c.id)).size,261);
 assert.equal(new Set(deck.map(c=>c.unitId)).size,54);
 for(const f of formulas){const c=deck.find(c=>c.id==='formula:'+f.id);assert.equal(c.back,f.expression);assert.equal(c.condition,f.condition);}
 for(const subject of ['mathematics','physics','chemistry'])assert.equal(deck.filter(c=>c.subject===subject&&c.kind==='concept').length,6);
 for(const c of deck.filter(c=>c.kind==='concept')){assert.ok(allDrafts.some(d=>d.body.kind==='lesson'&&d.conceptIds.includes(c.conceptId)));assert.ok(allDrafts.some(d=>d.body.kind==='question'&&d.conceptIds.includes(c.conceptId)));}
 assert.throws(()=>buildRecallDeck(formulas,[...conceptCards,conceptCards[0]],academicReference));
 assert.throws(()=>buildRecallDeck(formulas,[{...conceptCards[0],unitId:'jm26-physics-01'}],academicReference));
});
test('latest compatible incorrect answers prioritise exact concepts and chapter-level cards without using blank or stale evidence',()=>{
 const id='p183-mo-oxygen-anion',filter={subject:'chemistry',unitId:'jm26-chemistry-03',mode:'all'};
 const incorrect=priority([session(id,'incorrect')]),q=recallQueue(deck,{},incorrect,filter);
 assert.ok(incorrect.concepts.has('chem-bond-orbitals'));assert.equal(q[0].priorityReason,'concept-error');
 assert.ok(q.some(c=>c.kind==='formula'&&c.priorityReason==='chapter-error'));
 for(const h of [[session(id,'blank')],[session(id,'incorrect',2)],[session(id,'incorrect'),session(id,'correct')],[session(id,'incorrect'),session(id,'blank')]])assert.equal(priority(h).concepts.size,0);
 assert.deepEqual(recallQueue(deck,{},incorrect,filter),recallQueue(deck.slice().reverse(),{},incorrect,filter));
});
test('self-rating is independent of assessment outcomes and drives exact review filters',()=>{
 const empty=priority([]),filter={subject:'mathematics',unitId:'jm26-mathematics-03',mode:'all'};
 const q=recallQueue(deck,{},empty,filter),id=q[1].id;
 const ratings=rateRecall(deck,{},id,'revisit');
 assert.equal(recallQueue(deck,ratings,empty,filter)[0].id,id);
 assert.deepEqual(recallQueue(deck,ratings,empty,{...filter,mode:'revisit'}).map(c=>c.id),[id]);
 assert.equal(recallQueue(deck,ratings,empty,{...filter,mode:'unreviewed'}).length,q.length-1);
 const next=rateRecall(deck,ratings,id,'recalled');assert.equal(ratings[id],'revisit');assert.equal(next[id],'recalled');
 assert.equal(recallQueue(deck,next,empty,{...filter,mode:'revisit'}).length,0);
 assert.throws(()=>rateRecall(deck,{},'unknown','recalled'));
 assert.equal(empty.concepts.size,0);
});
