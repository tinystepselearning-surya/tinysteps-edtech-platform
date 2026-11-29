import test from 'node:test';
import assert from 'node:assert/strict';
import {draftBank} from '../packages/academy/advanced/assessment-bank.ts';
import {AdvancedSession,createPlan,defaultConfig,eligible,validateBank} from '../packages/academy/advanced/assessment-engine.ts';
const cfg=(p={})=>({...structuredClone(defaultConfig),...p});
test('actual bank, deterministic filtered sampling, insufficiency and balanced disjoint dual papers',()=>{
 validateBank(draftBank);assert.equal(draftBank.length,696);const c=cfg({mode:'dual',count:18,minutes:180}),a=createPlan(draftBank,c),b=createPlan(draftBank,c);assert.deepEqual(a,b);assert.equal(new Set(a.papers.flatMap(p=>p.items.map(q=>q.id))).size,36);
 for(const p of a.papers)for(const s of ['physics','chemistry','mathematics'])assert.equal(p.items.filter(q=>q.subject===s).length,6);
 const f=cfg({subject:'physics',chapterId:'ja26-physics-rotation',format:'numeric',count:1});assert.ok(eligible(draftBank,f).length>=1);assert.ok(createPlan(draftBank,f).papers[0].items.every(q=>q.subject==='physics'&&q.chapterId===f.chapterId&&q.format==='numeric'));
 assert.equal(createPlan(draftBank,cfg({mode:'dual',count:90})).papers[0].items.length,90);assert.throws(()=>createPlan(draftBank,cfg({mode:'dual',count:17})));assert.throws(()=>createPlan(draftBank,cfg({mode:'dual',format:'single-choice',count:90})),/Insufficient/);
});
test('timed sessions, saved review answers, blank, expiry, independent second paper and combined result',()=>{
 let now=1000;const s=new AdvancedSession(draftBank,cfg({mode:'dual',count:6,minutes:1}),()=>now);let v=s.startNext();assert.equal(v.remainingSeconds,60);assert.ok(v.items.every(q=>!('correct'in q)&&!('solution'in q)));assert.throws(()=>s.startNext());
 const item=draftBank.find(q=>q.id===v.items[0].id);now+=5000;v=s.save(item.correct,true);assert.ok(v.review.includes(item.id));v=s.navigate(1);assert.equal(v.index,1);now+=55000;v=s.view();assert.equal(v.status,'submitted');assert.equal(v.result.reason,'deadline');assert.equal(v.result.correct,1);assert.equal(v.result.blank,5);const firstIds=v.items.map(q=>q.id);assert.deepEqual(v.result.rows,[]);assert.deepEqual(v.result.conceptEvidence,[]);assert.deepEqual(s.summary().results[0].rows,[]);assert.throws(()=>s.save(null));assert.equal(s.submit().result.score,v.result.score);assert.equal(s.summary().complete,false);
 now+=600000;v=s.startNext();assert.equal(v.remainingSeconds,60);assert.equal(Object.keys(v.responses).length,0);assert.ok(v.items.every(q=>!firstIds.includes(q.id)));v=s.submit();assert.equal(v.result.blank,6);assert.equal(s.summary().complete,true);assert.equal(s.summary().results[0].rows[0].seconds,5);assert.equal(s.summary().results[0].rows[1].seconds,55);assert.deepEqual(s.summary().results[0].rows[0].correct,item.correct);assert.equal(s.summary().maximum,s.summary().results.reduce((n,r)=>n+r.maximum,0));
});
test('partial credit, wrong selection, clear response, invalid input, clock regression',()=>{
 let now=1000;const s=new AdvancedSession(draftBank,cfg({format:'multiple-correct',count:2,minutes:1}),()=>now);let v=s.startNext();let q=draftBank.find(q=>q.id===v.items[0].id);assert.throws(()=>s.save(['invalid']));v=s.save([q.correct[0]]);assert.equal(v.responses[q.id].length,1);v=s.save(null);assert.equal(v.responses[q.id],undefined);s.save([q.correct[0]],true);now+=10000;v=s.navigate(1);q=draftBank.find(q=>q.id===v.items[1].id);s.save([q.options.find(o=>!q.correct.includes(o.id)).id]);now-=5000;assert.equal(s.view().remainingSeconds,50);v=s.submit();assert.equal(v.result.partial,1);assert.equal(v.result.incorrect,1);assert.equal(v.result.score,-1);assert.equal(v.result.masteryEstablished,false);
});
test('rejects unapproved rule mutation, duplicate bank, changed provenance and invalid decimal',()=>{
 const c=cfg({format:'numeric',count:1});const s=new AdvancedSession(draftBank,c,()=>0);s.startNext();assert.throws(()=>s.save('NaN'));assert.throws(()=>s.save(['a']));c.rules.numeric.full=99;assert.equal(s.submit().result.maximum,4);
 const bad=cfg();bad.rules['multiple-correct'].partialPerCorrect=2;assert.throws(()=>createPlan(draftBank,bad));assert.throws(()=>validateBank([...draftBank,draftBank[0]]));assert.throws(()=>validateBank([{...draftBank[0],review:'approved'}]));
});
