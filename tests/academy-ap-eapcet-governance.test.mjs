import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdtempSync,readFileSync,rmSync,readdirSync,mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {facultyQueue,reconcileFacultyEvidence,calibrationReport,provisionalPracticeInventory} from '../packages/academy/assessment/ap-eapcet-governance.mjs';
import {studentSnapshot,guideMarkup,buildApProvisional} from '../scripts/build-ap-eapcet-provisional.mjs';
import {assembleApProvisional} from '../scripts/assemble-ap-eapcet-provisional.mjs';
import {workbenchHtml} from '../scripts/ap-eapcet-faculty-workbench.mjs';
import {apSearchRoutes,apPublicationPlan} from '../packages/academy/site/ap-eapcet-search.mjs';
import {apMockCapacity,planApMockSeries} from '../packages/academy/assessment/ap-eapcet-mock-series.mjs';
import {planApAdaptiveDrill} from '../packages/academy/assessment/ap-eapcet-revision.mjs';
const queue=facultyQueue(),q=queue[0];
const vote=(i,patch={})=>({recordId:'r'+i,reviewerRef:'reviewer-'+i,evidenceRef:'local-note-'+i,note:'Evidence only',questionId:q.id,fingerprint:q.fingerprint,decision:'accept',proposedDifficulty:'application',...patch});
test('local faculty queue contains all 545 candidate versions and remains unauthenticated',()=>{
 assert.equal(queue.length,545);assert.equal(new Set(queue.map(x=>x.id)).size,545);
 assert.ok(queue.every(r=>r.question&&r.optionRationales.length===4&&r.faculty==='pending'));
 assert.equal(reconcileFacultyEvidence([],queue).summary.pending,545);
 const agree=reconcileFacultyEvidence([vote(1),vote(2)],queue);
 assert.equal(agree.rows[0].status,'two-local-references-agree');assert.equal(agree.summary.facultyApproved,0);assert.equal(agree.deployAuthorized,false);
 assert.equal(reconcileFacultyEvidence([vote(1),vote(2,{reviewerRef:'reviewer-1'})],queue).rows[0].status,'awaiting-second-reference');
 assert.equal(reconcileFacultyEvidence([vote(1),vote(2,{proposedDifficulty:'challenge'})],queue).rows[0].status,'calibration-disagreement');
 assert.equal(reconcileFacultyEvidence([vote(1),vote(2,{decision:'revise'})],queue).rows[0].status,'changes-requested');
 assert.equal(reconcileFacultyEvidence([vote(1,{fingerprint:'0'.repeat(64)})],queue).stale.length,1);
 assert.throws(()=>reconcileFacultyEvidence([vote(1),vote(1)],queue));
 assert.equal(apPublicationPlan().approvedCount,0);
});
test('difficulty analysis uses version-matched first exposure and original option order',()=>{
 const records=Array.from({length:30},(_,i)=>({attemptId:'a'+i,participantRef:'p'+i,questionId:q.id,fingerprint:q.fingerprint,response:i<24?q.question.answer:(q.question.answer+1)%4,seconds:40+i}));
 const report=calibrationReport([...records,{...records[0],attemptId:'repeat',response:null},{...records[0],attemptId:'stale',fingerprint:'0'.repeat(64)}],queue);
 assert.equal(report.rows[0].attempted,30);assert.equal(report.rows[0].facility,.8);assert.equal(report.rows[0].medianSeconds,54.5);
 assert.equal(report.rows[0].advisory,'easier');assert.equal(report.rows[0].calibrated,false);assert.deepEqual(report.stale,['stale']);
 assert.equal(calibrationReport(records.slice(0,29),queue).rows[0].advisory,'insufficient-sample');
});
test('student snapshot keeps practice additions separate from mock pool and strips evidence metadata',()=>{
 const s=studentSnapshot(),qs=provisionalPracticeInventory();
 assert.equal(qs.length,545);assert.equal(qs.filter(x=>x.practiceStatus==='author-checked').length,50);
 assert.equal(s.baselineIds.length,495);assert.equal(s.references.length,123);assert.equal(s.cards.length,246);
 assert.ok(qs.every(q=>!Object.hasOwn(q,'fingerprint')&&!Object.hasOwn(q,'historicalClause')&&!Object.hasOwn(q,'optionRationales')));
 const i={config:{...s.config,questions:qs.filter(q=>s.baselineIds.includes(q.id))}};
 for(const stream of Object.keys(s.streams)){assert.equal(apMockCapacity(i,stream).capacity,2);assert.equal(planApMockSeries(i,stream).papers.length,2);}
 const x=qs.find(q=>q.practiceStatus==='author-checked');
 const stream=s.units.find(u=>u.id===x.chapterId).sourceSections.engineering?'engineering':'agriculture-pharmacy';
 const drill=planApAdaptiveDrill({config:{...s.config,questions:qs},rows:s.rows},stream,{attempts:[{attemptId:'a',questionId:x.id,outcome:'incorrect',seconds:80}],chapterIds:[x.chapterId],limit:1});
 assert.equal(drill.items.length,1);
});
test('local workbench renders evidence only into escaped JSON and does not claim authenticated approval',()=>{
 const html=workbenchHtml(queue);assert.match(html,/noindex,nofollow,noarchive/);assert.match(html,/not authenticated identities/);assert.match(html,/Download JSON packet/);
 const injected=workbenchHtml([{...q,question:{...q.question,stem:'</script><script>alert(1)</script>'}}]);assert.doesNotMatch(injected,/<script>alert\(1\)<\/script>/);
});
test('provisional AP subtree builds real student bundle with no faculty evidence and distinct historical guides',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ap-provisional-'));
 try{const m=await buildApProvisional(dir);assert.equal(m.questionCount,545);assert.equal(m.mockPool,495);assert.equal(m.routeCount,137);assert.equal(m.indexable.length,8);assert.equal(m.deployAuthorized,false);
  const html=readFileSync(join(dir,'ap-eapcet/practice/index.html'),'utf8');assert.match(html,/noindex,follow/);assert.match(html,/\/ap-eapcet\/practice\/assets\//);assert.doesNotMatch(html,/not a public release/);
  const js=readdirSync(join(dir,'ap-eapcet/practice/assets')).filter(x=>x.endsWith('.js')).map(x=>readFileSync(join(dir,'ap-eapcet/practice/assets',x),'utf8')).join('');
  assert.match(js,/Original practice resources/);assert.match(js,/ap26-quality-q-/);assert.doesNotMatch(js,/assistant-rederivation-not-independent-faculty|reviewMethod|expectedOptions|facultyQueue/);
  const parent=mkdtempSync(join(tmpdir(),'ap-assembly-'));
  try{
   const base=join(parent,'base'),out=join(parent,'assembled');mkdirSync(base);
   for(const [name,body] of Object.entries({'index.html':'<!doctype html><html><body><div id="root">Existing Academy</div></body></html>','404.html':'Not found','robots.txt':'User-agent: *\nAllow: /','sitemap.xml':'<urlset><url><loc>https://academy.tinystepslearning.com/</loc></url></urlset>','existing-resource.txt':'existing bytes'}))writeFileSync(join(base,name),body);
   const assembled=assembleApProvisional(base,dir,out);assert.equal(assembled.indexableAdded,8);assert.equal(assembled.deployAuthorized,false);
   assert.equal(readFileSync(join(out,'existing-resource.txt'),'utf8'),'existing bytes');
   assert.match(readFileSync(join(out,'index.html'),'utf8'),/href="\/ap-eapcet\/"/);
   assert.match(readFileSync(join(out,'sitemap.xml'),'utf8'),/ap-eapcet\//);
   assert.doesNotMatch(readFileSync(join(base,'index.html'),'utf8'),/ap-eapcet/);
   assert.throws(()=>assembleApProvisional(base,dir,out));
   writeFileSync(join(dir,'ap-eapcet/guide.css'),'tampered');
   assert.throws(()=>assembleApProvisional(base,dir,join(parent,'tampered')),/digests/);
  }finally{rmSync(parent,{recursive:true,force:true});}
  for(const r of apSearchRoutes){const {html,indexable}=guideMarkup(r);assert.equal((html.match(/<h1>/g)||[]).length,1);assert.match(html,/Independent faculty review and 2027 syllabus verification are pending/);assert.match(html,/href="\/ap-eapcet\/practice\/"/);assert.equal(indexable,['programme','stream','guide'].includes(r.kind));}
 }finally{rmSync(dir,{recursive:true,force:true});}
});
