import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createNeetReviewEngine,validateDraft,screenSharedQuestion} from '../packages/academy/neet/engine.mjs';
const read=n=>JSON.parse(readFileSync(new URL('../packages/academy/neet/'+n+'.json',import.meta.url),'utf8'));
const input=()=>[read('registry'),read('biology-starter'),read('source-crosswalk')];
test('all chapter anchors and review inventory are available',()=>{
 const e=createNeetReviewEngine(...input());
 assert.deepEqual(e.inventory(),{units:50,chapters:32,conceptGroups:171,lessons:3,questions:12,chapterAnchors:32,sectionAnchors:8,pcmScreened:4,publicationReady:false});
 const c=e.chapter('neet-bio-cell');assert.equal(c.anchor.grade,11);assert.equal(c.anchor.number,8);assert.equal(c.questions.length,4);assert.ok(c.questions.every(q=>!Object.hasOwn(q,'correct')&&!Object.hasOwn(q,'solution')));
 assert.throws(()=>e.chapter('unknown'));c.chapter.title='changed';assert.notEqual(e.chapter('neet-bio-cell').chapter.title,'changed');
});
test('invalid content, duplicate stems and false approvals fail closed',()=>{
 for(const change of [(r,d,c)=>d.publicationReady=true,(r,d)=>d.questions[0].type='numeric',(r,d)=>d.questions[0].choices[1]=d.questions[0].choices[0],(r,d)=>d.questions[0].correct=4,(r,d)=>d.questions[0].concept='unmapped',(r,d)=>d.questions[1].stem=d.questions[0].stem.toUpperCase(),(r,d)=>d.lessons[0].revision=[],(r,d)=>d.lessons[0].id=d.questions[0].id,(r,d,c)=>c.chapters.pop(),(r,d,c)=>c.chapters[0].conceptIds=[],(r,d,c)=>c.chapters[0].status='approved',(r,d,c)=>c.sectionEvidence[0].sections[0].conceptId='unmapped',(r,d,c)=>c.pcmScreens[0].status='approved']){
 const args=input();change(...args);assert.throws(()=>validateDraft(...args));
 }
});
test('practice is capacity-limited, answer-free until feedback, and scoped to chapter',()=>{
 const e=createNeetReviewEngine(...input()),qs=e.reviewPractice(['neet-bio-cell'],4);
 assert.equal(qs.length,4);assert.equal(new Set(qs.map(q=>q.id)).size,4);
 assert.ok(qs.every(q=>q.chapter==='neet-bio-cell'&&!Object.hasOwn(q,'correct')));
 assert.equal(e.feedback(qs[0].id,1).correct,true);assert.equal(e.feedback(qs[0].id,0).correct,false);
 for(const [ids,n] of [[['neet-bio-cell'],5],[['unknown'],1],[['neet-bio-cell','neet-bio-cell'],2],[['neet-bio-cell'],0],[['neet-bio-cell'],1.5]])assert.throws(()=>e.reviewPractice(ids,n));
 assert.throws(()=>e.feedback(qs[0].id,4));assert.throws(()=>e.feedback('missing',0));
});
test('reuse queue never grants publication or auto-converts numeric entries',()=>{
 const e=createNeetReviewEngine(...input());assert.equal(e.reuseQueue().length,40);assert.ok(e.reuseQueue().every(u=>!u.eligibleForPublication));
 const q={id:'sample',conceptIds:['a'],body:{kind:'question',answer:{type:'single-choice'}}};
 assert.equal(screenSharedQuestion(q,['a']).reason,'requires-neet-scope-and-faculty-review');
 assert.equal(screenSharedQuestion(q,['b']).reason,'unmapped-concept');
 q.body.answer.type='numeric';assert.equal(screenSharedQuestion(q,['a']).reason,'not-single-choice');
});
test('review lab builds in an isolated directory and retains noindex',()=>{
 const dir=mkdtempSync(join(tmpdir(),'neet-lab-'));
 try{const p=spawnSync(process.execPath,['node_modules/vite/bin/vite.js','build','apps/neet-lab','--outDir',dir,'--emptyOutDir'],{encoding:'utf8',timeout:60000});assert.equal(p.status,0,p.stdout+'\n'+p.stderr);
 const html=readFileSync(join(dir,'index.html'),'utf8');assert.match(html,/noindex,nofollow/);assert.match(html,/Biology Visual Lab/);
 }finally{rmSync(dir,{recursive:true,force:true})}
});
