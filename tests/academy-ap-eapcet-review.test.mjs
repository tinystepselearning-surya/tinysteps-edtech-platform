import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync,mkdtempSync,rmSync,readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'vite';
import {inventory,learning,scope,questionScope,unitResources,references,cards,views,getView,formatTime,makePractice,makeAdaptive,makeSeries,attemptEvidence,sources} from '../apps/ap-eapcet-review/src/data.mjs';
import {createApMockSession} from '../packages/academy/assessment/ap-eapcet-mock-session.mjs';
const root=fileURLToPath(new URL('../apps/ap-eapcet-review/',import.meta.url));
test('AP review reads committed inventories and keeps stream scopes separate',()=>{
 assert.equal(inventory.summary.questions,495);
 assert.equal(learning.config.questions.length,495);
 assert.equal(scope('engineering').length,94);
 assert.equal(scope('agriculture-pharmacy').length,85);
 assert.equal(questionScope('engineering').length,335);
 assert.equal(questionScope('agriculture-pharmacy').length,335);
 assert.ok(scope('engineering').every(u=>!['botany','zoology'].includes(u.subject)));
 assert.ok(scope('agriculture-pharmacy').every(u=>u.subject!=='mathematics'));
 assert.equal(references.length,123);assert.equal(cards.length,246);
 assert.equal(unitResources('ap26-mathematics-induction').lessons.length,1);
 assert.equal(unitResources('ap26-mathematics-induction').reference.unitId,'ap26-mathematics-induction');
 assert.ok(sources.engineering.url.startsWith('https://cets.apsche.ap.gov.in/'));
 assert.throws(()=>scope('other'));
});
test('chapter practice and adaptive review consume expanded draft inventory',()=>{
 const chapter='ap26-mathematics-functions',p=makePractice('engineering',{chapterIds:[chapter],limit:10});
 assert.ok(p.items.length>0&&p.items.every(q=>q.chapterId===chapter));
 assert.equal(p.missing,10-p.items.length);
 const a=makeAdaptive('engineering',{attempts:[{attemptId:'test',questionId:p.items[0].id,outcome:'incorrect',seconds:30}],chapterIds:[chapter],limit:1});
 assert.equal(a.reason,'accuracy-first');assert.equal(a.items[0].chapterId,chapter);
});
test('review mock result maps to valid local revision evidence',()=>{
 const series=makeSeries('engineering');assert.equal(series.papers.length,2);
 const s=createApMockSession(series.papers[0],0);
 s.action({type:'answer',option:series.papers[0].items[0].answer},1000);
 s.action({type:'navigate',index:1},2000);
 s.action({type:'submit'},3000);
 const r=s.result(),e=attemptEvidence(r,7);
 assert.equal(r.total.marks,1);assert.equal(e.length,2);
 assert.equal(e[0].attemptId,'review-7-0');
 assert.equal(e[0].outcome,'correct');assert.equal(e[1].outcome,'unanswered');
 assert.equal(new Set(e.map(a=>a.attemptId)).size,2);
 assert.equal(formatTime(10800),'03:00:00');assert.equal(formatTime(67.1),'00:01:08');
});
test('review-only navigation and noindex entrypoints',()=>{
 assert.deepEqual(views,['overview','chapters','revision','questions','mock','performance']);
 for(const v of views)assert.equal(getView('#'+v),v);
 assert.equal(getView('#unknown'),'overview');
 const html=readFileSync(join(root,'index.html'),'utf8');
 assert.match(html,/name="robots" content="noindex,nofollow,noarchive"/);
 assert.equal(readFileSync(join(root,'public','robots.txt'),'utf8').trim(),'User-agent: *\nDisallow: /');
 assert.equal(inventory.publicationReady,false);
});
test('Vite compiles standalone AP review into disposable non-public output',async()=>{
 const out=mkdtempSync(join(tmpdir(),'ap-eapcet-review-'));
 try{
  await build({root,configFile:false,logLevel:'silent',build:{outDir:out,emptyOutDir:true}});
  const html=readFileSync(join(out,'index.html'),'utf8');
  assert.match(html,/name="robots" content="noindex,nofollow,noarchive"/);
  assert.match(html,/assets\/[^"]+\.js/);
  assert.equal(readFileSync(join(out,'robots.txt'),'utf8').trim(),'User-agent: *\nDisallow: /');
  const files=readdirSync(join(out,'assets'));
  assert.ok(files.some(f=>f.endsWith('.js'))&&files.some(f=>f.endsWith('.css')));
 }finally{rmSync(out,{recursive:true,force:true});}
});
