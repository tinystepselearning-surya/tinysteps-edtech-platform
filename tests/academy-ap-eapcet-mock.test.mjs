import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {allDrafts} from '../packages/academy/content/draft-inventory.ts';
import {resolveApResources} from '../packages/academy/assessment/ap-eapcet-resources.mjs';
import {extendApBank} from '../packages/academy/assessment/ap-eapcet-bank.mjs';
import {buildApRevision,apRevisionPriorities} from '../packages/academy/assessment/ap-eapcet-revision.mjs';
import {buildApMockInventory,apMockExpansion,apMockCapacity,planApMockSeries,publicApMockStatus} from '../packages/academy/assessment/ap-eapcet-mock-series.mjs';
import {createApMockSession} from '../packages/academy/assessment/ap-eapcet-mock-session.mjs';
import {planApPractice} from '../packages/academy/assessment/ap-eapcet-draft.mjs';
const read=(dir,name)=>JSON.parse(readFileSync(new URL('../packages/academy/'+dir+'/'+name,import.meta.url),'utf8'));
const cross=read('knowledge','ap-eapcet-2026-crosswalk.json');
const revision=buildApRevision(extendApBank(resolveApResources(cross,read('knowledge','ap-eapcet-2026-draft.json'),read('content','ap-eapcet-gap-drafts.json'),allDrafts),cross),cross);
const inventory=buildApMockInventory(revision,cross);
const profiles={engineering:{mathematics:80,physics:40,chemistry:40},'agriculture-pharmacy':{botany:40,zoology:40,physics:40,chemistry:40}};
test('116 original draft additions, 495 unique items and two items per heading',()=>{
 assert.deepEqual(inventory.summary,{questions:495,added:116,subjects:{mathematics:160,physics:90,chemistry:85,botany:80,zoology:80},unitsWithTwo:123});
 for(const q of revision.config.questions)assert.deepEqual(inventory.config.questions.find(x=>x.id===q.id),q);
 assert.equal(inventory.facultyApproved,false);
 assert.equal(inventory.clauseCoverageVerified,false);
 const mutated=structuredClone(apMockExpansion);mutated[0].conceptId='unknown';
 assert.throws(()=>buildApMockInventory(revision,cross,mutated));
});
test('two disjoint papers within each stream with exact subject counts and all relevant headings',()=>{
 for(const [stream,quota] of Object.entries(profiles)){
  const c=apMockCapacity(inventory,stream);
  assert.equal(c.capacity,2);
  const series=planApMockSeries(inventory,stream,{count:2,seed:'audit'});
  assert.equal(series.complete,true);assert.equal(series.papers.length,2);
  assert.deepEqual(series,planApMockSeries(inventory,stream,{count:2,seed:'audit'}));
  assert.equal(new Set(series.papers.flatMap(p=>p.items.map(q=>q.id))).size,320);
  for(const paper of series.papers){
   assert.equal(paper.items.length,160);assert.equal(paper.durationSeconds,10800);
   assert.equal(paper.coverage.headings,stream==='engineering'?94:85);
   assert.equal(paper.coverage.headings,paper.coverage.expectedHeadings);
   assert.deepEqual(Object.fromEntries(Object.keys(quota).map(s=>[s,paper.items.filter(q=>q.subject===s).length])),quota);
   for(const q of paper.items){const original=inventory.config.questions.find(x=>x.id===q.id);assert.equal(q.options[q.answer],original.options[original.answer]);}
  }
 }
});
test('capacity reports exclusions and refuses partial series; publication stays closed',()=>{
 const series=planApMockSeries(inventory,'engineering',{count:3});
 assert.equal(series.complete,false);assert.deepEqual(series.papers,[]);assert.equal(series.capacity.capacity,2);
 const excluded=inventory.config.questions.find(q=>q.chapterId==='ap26-mathematics-functions').id;
 assert.equal(apMockCapacity(inventory,'engineering',{excludeIds:[excluded]}).capacity,1);
 assert.equal(planApMockSeries(inventory,'engineering',{count:2,excludeIds:[excluded]}).complete,false);
 const p=planApMockSeries(inventory,'engineering',{count:1,excludeIds:[excluded],chapterCoverage:false});
 assert.ok(p.papers[0].items.every(q=>q.id!==excluded));
 assert.equal(publicApMockStatus().available,false);
 assert.deepEqual(planApPractice(inventory.config,'engineering').items,[]);
 assert.throws(()=>planApMockSeries(inventory,'unknown'));
});
const paper=planApMockSeries(inventory,'engineering',{count:1,seed:'session-test'}).papers[0];
test('timed session hides key, supports navigation, answer changes, clearing and flags',()=>{
 const s=createApMockSession(paper,1000);
 assert.equal(s.view().remainingSeconds,10800);
 assert.equal(Object.hasOwn(s.view().question,'answer'),false);
 assert.equal(Object.hasOwn(s.view().question,'solution'),false);
 assert.throws(()=>s.result());
 s.action({type:'answer',option:paper.items[0].answer},11000);
 s.action({type:'flag',value:true},12000);
 s.action({type:'navigate',index:1},13000);
 s.action({type:'answer',option:1},15000);
 s.action({type:'clear'},16000);
 s.action({type:'navigate',index:0},17000);
 assert.equal(s.view().question.response,paper.items[0].answer);
 assert.equal(s.view().question.flagged,true);
 assert.equal(s.view().palette[1].answered,false);
 assert.throws(()=>s.action({type:'tick'},16000));
 s.action({type:'submit'},21000);
 const r=s.result();
 assert.equal(r.reason,'manual');assert.equal(r.elapsedSeconds,20);
 assert.equal(r.total.marks,1);assert.equal(r.total.unanswered,159);
 assert.equal(r.total.incorrect,0);assert.equal(r.total.accuracy,1);
 assert.equal(r.total.seconds,20);
 assert.equal(r.review[0].seconds,16);
 assert.equal(r.review[1].seconds,4);
 assert.equal(r.review[0].flagged,true);
 assert.equal(r.review[0].answer,paper.items[0].answer);
 assert.deepEqual(r,s.result());
});
test('deadline auto-submits before accepting a late response; submitted result is immutable',()=>{
 const s=createApMockSession(paper,0);
 s.action({type:'answer',option:(paper.items[0].answer+1)%4},1000);
 s.action({type:'navigate',index:1},2000);
 const v=s.action({type:'answer',option:paper.items[1].answer},10801000);
 assert.equal(v.status,'submitted');assert.equal(v.remainingSeconds,0);
 const r=s.result();assert.equal(r.reason,'deadline');assert.equal(r.elapsedSeconds,10800);
 assert.equal(r.total.incorrect,1);assert.equal(r.total.unanswered,159);
 assert.equal(r.total.marks,0);assert.equal(r.total.seconds,10800);
 s.action({type:'answer',option:0},10802000);
 assert.deepEqual(s.result(),r);
});
test('analytics reconcile totals and expose revision evidence only after submission',()=>{
 const s=createApMockSession(paper,0);
 s.action({type:'answer',option:paper.items[0].answer},2000);
 s.action({type:'navigate',index:1},3000);
 s.action({type:'answer',option:(paper.items[1].answer+1)%4},4000);
 s.action({type:'submit'},5000);
 const r=s.result();
 assert.equal(r.total.attempted,2);assert.equal(r.total.accuracy,.5);
 assert.equal(r.total.completion,2/160);
 for(const groups of [r.subjects,r.chapters,r.concepts,r.difficulty]){
  assert.equal(groups.reduce((n,g)=>n+g.count,0),160);
  assert.equal(groups.reduce((n,g)=>n+g.marks,0),1);
  assert.equal(groups.reduce((n,g)=>n+g.seconds,0),5);
 }
 const evidence=r.review.map((q,i)=>({attemptId:'mock-a-'+i,questionId:q.id,outcome:q.outcome,seconds:q.seconds}));
 // The expanded question inventory must be passed to the prior revision policy.
 const p=apRevisionPriorities({...revision,config:inventory.config},'engineering',evidence);
 assert.ok(p.some(x=>x.state==='review-errors'));
 assert.ok(r.revisionPriorities.length>0);
});
test('reject invalid or tampered papers and actions',()=>{
 assert.throws(()=>createApMockSession({...paper,items:paper.items.slice(1)},0));
 assert.throws(()=>createApMockSession({...paper,publicationReady:true},0));
 const bad=structuredClone(paper);bad.items[0].answer=4;assert.throws(()=>createApMockSession(bad,0));
 const s=createApMockSession(paper,0);
 assert.throws(()=>s.action({type:'navigate',index:160},0));
 assert.throws(()=>s.action({type:'answer',option:4},0));
 assert.throws(()=>s.action({type:'flag',value:'yes'},0));
});
