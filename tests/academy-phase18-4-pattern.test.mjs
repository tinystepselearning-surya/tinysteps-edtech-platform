import test from 'node:test';
import assert from 'node:assert/strict';
import {integerAnswerIds,paper1Pattern,planPaperPattern} from '../packages/academy/assessment/paper-pattern.ts';
import {allDrafts} from '../packages/academy/content/draft-inventory.ts';
import {academicReference} from '../packages/academy/site/academic-pages.ts';
import {ContentLibrary} from '../packages/academy/content/library.ts';
import {validateReference} from '../packages/academy/knowledge/registry.ts';
import {PracticeEngine} from '../packages/academy/assessment/engine.ts';
const subjects=['mathematics','physics','chemistry'];
const lib=new ContentLibrary(academicReference,validateReference);
for(const d of allDrafts.filter(d=>d.body.kind==='question')){lib.create(d,{id:'pattern-author',role:'author',subjects});lib.transition(d.id,1,'submit',{id:'pattern-author',role:'author',subjects});lib.transition(d.id,2,'approve',{id:'pattern-reviewer',role:'reviewer',subjects},'Simulation only');}
const engine=new PracticeEngine(lib,()=>1000),pool=engine.discover(),ints=integerAnswerIds(allDrafts);
test('official format is pinned and actual catalogue supports exact subject and full-length response mixes',()=>{
 assert.equal(paper1Pattern.cycle,2027);assert.equal(paper1Pattern.standardMinutes,180);assert.equal(paper1Pattern.extendedMinutes,240);
 const plan=planPaperPattern(pool,ints,'paper-1','mathematics');
 assert.equal(plan.complete,true);assert.equal(plan.items.length,75);assert.equal(new Set(plan.items.map(q=>q.id)).size,75);
 for(const s of subjects){
  const q=plan.items.filter(q=>q.subject===s);assert.equal(q.filter(x=>x.type==='single-choice').length,20);assert.equal(q.filter(x=>x.type==='numeric').length,5);
  assert.ok(q.filter(x=>x.type==='numeric').every(x=>ints.includes(x.id)));
  assert.equal(planPaperPattern(pool,ints,'subject',s).items.length,25);
 }
 assert.deepEqual(plan,planPaperPattern(pool.slice().reverse(),ints,'paper-1','mathematics'));
 const alternate=planPaperPattern(pool,ints,'paper-1','mathematics',[],1);
 assert.notDeepEqual(alternate.items.map(q=>q.id),plan.items.map(q=>q.id));
 const excluded=plan.items.map(q=>q.id),next=planPaperPattern(pool,ints,'paper-1','mathematics',excluded);
 assert.ok(next.items.every(q=>!excluded.includes(q.id)));
 const blocked=planPaperPattern(pool,ints,'paper-1','mathematics',pool.filter(q=>q.subject==='physics').map(q=>q.id));
 assert.equal(blocked.complete,false);assert.equal(blocked.missing,25);
 assert.throws(()=>planPaperPattern([...pool,pool[0]],ints,'paper-1','mathematics'));
 assert.throws(()=>planPaperPattern(pool,ints,'paper-1','mathematics',[],-1));
});
test('75-question practice uses the existing engine and exact marking, without exposing answer keys in the attempt',()=>{
 const plan=planPaperPattern(pool,ints,'paper-1','mathematics');
 engine.createBlueprint({id:'pattern-test',title:'2027 pattern practice',mode:'practice-simulation',durationSeconds:10800,sections:subjects.map(s=>({id:'section-'+s,subject:s,items:plan.items.filter(q=>q.subject===s).map(({id,version,revision})=>({id,version,revision})),rule:paper1Pattern.rule}))});
 let a=engine.start('pattern-test','pattern-attempt','pattern-learner');assert.equal(a.deadline-a.startedAt,10800000);
 assert.equal(a.sections.flatMap(s=>s.items).length,75);
 assert.ok(a.sections.flatMap(s=>s.items).every(q=>!Object.hasOwn(q,'answer')&&!Object.hasOwn(q,'solution')));
 const q=plan.items[0],key=allDrafts.find(d=>d.id===q.id).body.answer;
 a=engine.save(a.id,'pattern-learner',a.revision,q.id,{type:'single-choice',choiceId:key.correctId});
 const n=plan.items.find(q=>q.type==='numeric'),v=allDrafts.find(d=>d.id===n.id).body.answer.value;
 a=engine.save(a.id,'pattern-learner',a.revision,n.id,{type:'numeric',value:String(Number(v)+1)});
 const result=engine.submit(a.id,'pattern-learner',a.revision);
 assert.equal(result.maximum,300);assert.equal(result.score,3);assert.equal(result.correct,1);assert.equal(result.incorrect,1);assert.equal(result.blank,73);
});
