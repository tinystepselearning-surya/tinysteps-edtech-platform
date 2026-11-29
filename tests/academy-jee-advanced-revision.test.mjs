import test from 'node:test';
import assert from 'node:assert/strict';
import {draftBank} from '../packages/academy/advanced/assessment-bank.ts';
import {cards,references,chapters,concepts} from '../packages/academy/advanced/revision-catalogue.ts';
import {AdvancedSession,defaultConfig} from '../packages/academy/advanced/assessment-engine.ts';
import {emptyHistory,recordAttempt,analyse,targeted,rateCard,dueCards,readHistory} from '../packages/academy/advanced/revision-engine.ts';
const ids=cards.map(c=>c.id),base=Date.UTC(2026,10,29),config=(n=1)=>({...structuredClone(defaultConfig),count:n,minutes:1});
const q=draftBank.find(q=>q.id==='ja-p-rotation-numeric');
const run=(bank,correct)=>{const s=new AdvancedSession(bank,config(bank.length),()=>base);let v=s.startNext();for(let i=0;i<bank.length;i++){const item=bank.find(q=>q.id===v.items[i].id);if(correct)s.save(item.correct);if(i+1<bank.length)v=s.navigate(i+1);}return s.submit().result;};
test('79 unique original recall cards and 79 reused chapter references with valid academic links',()=>{
 assert.equal(cards.length,79);assert.equal(references.length,79);assert.equal(new Set(ids).size,79);
 for(const c of chapters){assert.equal(cards.filter(x=>x.chapterId===c.id&&x.review==='pending').length,1);assert.equal(references.filter(x=>x.chapterId===c.id&&x.review==='pending').length,1);}
 assert.equal(concepts.length,247);for(const r of references)assert.ok(r.practiceIds.every(id=>draftBank.some(q=>q.id===id)));
});
test('idempotent completed history, missed distinct questions, recovery and targeting',()=>{
 let h=recordAttempt(emptyHistory(),'one',base,[run([q],false)],draftBank);assert.equal(recordAttempt(h,'one',base,[run([q],false)],draftBank),h);
 let a=analyse(h,draftBank);assert.equal(a.mistakes.length,1);assert.equal(a.distinctQuestions,1);assert.ok(a.concepts.some(c=>c.priority==='unanswered'));assert.ok(a.concepts.some(c=>c.priority==='unassessed'));assert.equal(a.masteryEstablished,false);
 const t=targeted(h,draftBank);assert.ok(t.length>0&&t[0].tier>=2);assert.ok(new Set(t.map(x=>x.id)).size===t.length);assert.ok(t.some(x=>x.id===q.id));assert.ok(t.every(x=>x.reason));
 h=recordAttempt(h,'two',base+1,[run([q],true)],draftBank);a=analyse(h,draftBank);assert.equal(a.mistakes.length,0);assert.equal(a.distinctQuestions,1);assert.equal(a.totalEvents,2);assert.equal(targeted(h,draftBank).length,0);
});
test('recurring evidence counts distinct latest missed questions, not repeat attempts',()=>{
 const pair=draftBank.filter(x=>x.chapterId===q.chapterId&&x.format==='numeric').slice(0,2);assert.equal(pair.length,2);
 const result=(bank)=>{const s=new AdvancedSession(bank,config(bank.length),()=>base);let v=s.startNext();for(let i=0;i<bank.length;i++){const item=bank.find(q=>q.id===v.items[i].id);s.save(item.correct==='0'?'1':'0');if(i+1<bank.length)v=s.navigate(i+1);}return s.submit().result;};
 let h=recordAttempt(emptyHistory(),'a',base,[result([pair[0]])],draftBank);h=recordAttempt(h,'b',base+1,[result([pair[0]])],draftBank);assert.ok(!analyse(h,draftBank).concepts.some(c=>c.priority==='recurring-review'));
 h=recordAttempt(h,'c',base+2,[result([pair[1]])],draftBank);assert.ok(analyse(h,draftBank).concepts.some(c=>c.priority==='recurring-review'));
});
test('spaced intervals, reset, due selection and validated local history',()=>{
 let h=rateCard(emptyHistory(),ids[0],'good',base,ids);assert.equal(h.cards[0].due,base+86400000);assert.ok(!dueCards(h,cards,base).some(c=>c.id===ids[0]));assert.ok(dueCards(h,cards,base+86400000).some(c=>c.id===ids[0]));
 h=rateCard(h,ids[0],'good',base+86400000,ids);assert.equal(h.cards[0].due,base+4*86400000);h=rateCard(h,ids[0],'again',base+86400000,ids);assert.equal(h.cards[0].stage,0);assert.equal(h.cards[0].due,base+86400000+600000);
 h=recordAttempt(h,'safe',base,[run([q],true)],draftBank);assert.deepEqual(readHistory(JSON.stringify(h),draftBank,ids),h);assert.deepEqual(readHistory('{broken',draftBank,ids),emptyHistory());assert.deepEqual(readHistory(JSON.stringify({...h,cards:[{id:'unknown',stage:1,due:base}]}),draftBank,ids),emptyHistory());
 const raw=JSON.stringify({...h,attempts:h.attempts.map(a=>({...a,secret:'not retained'}))});assert.ok(!JSON.stringify(readHistory(raw,draftBank,ids)).includes('secret'));
});

test('large fresh pool reserves a missed retry while retaining fresh priority',()=>{const h=recordAttempt(emptyHistory(),'retry-reservation',base,[run([q],false)],draftBank);const t=targeted(h,draftBank,2);assert.equal(t.length,2);assert.ok(t[0].tier>=2);assert.equal(t[1].id,q.id);assert.equal(t[1].tier,1);assert.equal(targeted(h,draftBank,1).length,1);assert.ok(targeted(h,draftBank,1)[0].tier>=2);});
