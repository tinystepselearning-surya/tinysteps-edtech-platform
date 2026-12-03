import test from 'node:test';
import assert from 'node:assert/strict';
import {assessmentPathways,buildAssessmentBank,filterBank} from '../packages/interactive-learning/assessment/bank.ts';
import {conceptReviewFromBank,reviewAnswer,reviewInventory} from '../packages/interactive-learning/assessment/concept-review.ts';
test('R08 revision decks preserve all 825 existing bank slots and exact programme/concept filters',()=>{
 const inventory=reviewInventory();assert.equal(inventory.deckAssociations,275);assert.equal(inventory.cardAssociations,825);assert.equal(inventory.newBankSlots,0);
 const kinds=new Set(),ids=new Set();
 for(const pathway of assessmentPathways){
  const bank=buildAssessmentBank(pathway);
  for(const lab of new Set(bank.map(q=>q.lab))){
   const deck=conceptReviewFromBank(bank,pathway,lab);assert.ok(deck);
   const selected=filterBank(bank,deck.filter);
   assert.equal(selected.length,3);assert.deepEqual(deck.cards.map(c=>c.id),selected.map(q=>q.id));
   for(let i=0;i<3;i++){const item=selected[i].item,card=deck.cards[i];assert.equal(card.prompt,item.prompt);assert.equal(card.explanation,item.explanation);assert.equal(card.answer,reviewAnswer(item));assert.deepEqual(card.options,item.kind==='numeric'?[]:item.options);assert.ok(card.answer.trim());kinds.add(item.kind);assert.ok(!ids.has(card.id));ids.add(card.id);}
  }
  assert.equal(conceptReviewFromBank(bank,pathway,'unknown'),null);
 }
 assert.equal(ids.size,825);assert.deepEqual([...kinds].sort(),['multiple','numeric','single']);
});
test('R08 refuses incomplete or inconsistent decks without changing the assessment bank',()=>{
 const bank=buildAssessmentBank('JEE Main'),items=bank.filter(q=>q.lab==='math'),original=structuredClone(items);
 assert.equal(conceptReviewFromBank(items.slice(0,2),'JEE Main','math'),null);
 assert.equal(conceptReviewFromBank([items[0],items[0],items[2]],'JEE Main','math'),null);
 assert.equal(conceptReviewFromBank([items[0],{...items[1],unit:'unrelated'},items[2]],'JEE Main','math'),null);
 const deck=conceptReviewFromBank(items,'JEE Main','math');deck.cards[0].answer='changed';assert.deepEqual(items,original);
});

test('R08 revision remains available after future academic approval without modifying bank review state',()=>{
 const bank=buildAssessmentBank('JEE Main').filter(q=>q.lab==='math');
 const approved=bank.map(q=>({...q,review:'approved'}));
 assert.equal(conceptReviewFromBank(approved,'JEE Main','math').academicReview,'approved');
 assert.equal(conceptReviewFromBank([approved[0],...bank.slice(1)],'JEE Main','math').academicReview,'pending');
 assert.equal(conceptReviewFromBank([{...bank[0],review:'rejected'},...bank.slice(1)],'JEE Main','math'),null);
 assert.ok(bank.every(q=>q.review==='pending'));
});
