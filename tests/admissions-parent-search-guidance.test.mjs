import test from 'node:test';
import assert from 'node:assert/strict';
import {pages,heldLocations,retiredCampusSlugs} from '../scripts/admissions-public-content.mjs';
import {guidanceFor} from '../scripts/admissions-parent-search-guidance.mjs';
import {auditContentUniqueness,intentFor,topicalLinksFor,editorialProvenance} from '../scripts/admissions-search-readiness.mjs';
test('parent guidance covers six campuses, seven programmes, residential education and admission decisions',()=>{
 const inventory=pages.filter(p=>p.campus||p.programme||['campus-life','apply','guidance','programmes'].includes(p.kind));
 assert.equal(inventory.filter(p=>p.campus).length,6);
 assert.equal(inventory.filter(p=>p.programme).length,7);
 const questions=inventory.flatMap(p=>{const rows=guidanceFor(p);assert.ok(rows.length,p.path);return rows;});
 assert.equal(new Set(questions.map(q=>q.question)).size,questions.length);
 for(const q of questions){assert.ok(q.answer.length>80);assert.ok(pages.some(p=>p.path===q.href));assert.doesNotMatch(q.answer,/gokul|guaranteed admission/i);}
 for(const p of pages.filter(p=>heldLocations.includes(p.campus?.slug)))assert.match(guidanceFor(p)[0].answer,/central admissions/);
 assert.equal(retiredCampusSlugs.length,3);
});

test('deeper editorial answers differentiate campus and programme decisions, without expanding the route inventory',()=>{
 const scoped=pages.filter(p=>p.campus||p.programme||['campus-life','methodology','digital-learning','special-programmes','achievements','brochures'].includes(p.kind));
 const all=scoped.flatMap(p=>{
  const rows=guidanceFor(p);
  assert.ok(rows.length>=(p.campus||p.programme?2:1),p.path);
  for(const row of rows){
   assert.ok(row.answer.length>80,p.path);
   assert.ok(pages.some(target=>target.path===row.href),row.href);
   assert.notEqual(row.href,p.path);
   assert.doesNotMatch(row.answer,/gokul|guaranteed admission|guaranteed rank/i);
  }
  return rows;
 });
 assert.equal(new Set(all.map(q=>q.question)).size,all.length);
 assert.equal(new Set(all.map(q=>q.answer)).size,all.length);
 assert.equal(pages.length,25);
 const campus=slug=>pages.find(p=>p.campus?.slug===slug);
 assert.match(guidanceFor(campus('nizampet'))[1].answer,/should not be assumed to include overnight accommodation/);
 for(const slug of heldLocations)assert.match(guidanceFor(campus(slug))[1].answer,/confirm/i);
 assert.match(guidanceFor(pages.find(p=>p.kind==='achievements'))[0].answer,/do not provide the total cohort/);
 assert.match(guidanceFor(campus('mehdipatnam'))[0].answer,/different Mehdipatnam addresses/);
 assert.match(guidanceFor(pages.find(p=>p.kind==='methodology'))[0].question,/teaches for understanding/);
 assert.ok(guidanceFor(pages.find(p=>p.kind==='campus-life')).some(q=>q.question.includes('arrange before moving')));
});

test('LS26 audits all editorial questions and answers, detecting normalized duplicates and repeated prose',()=>{
 const para='Students compare the academic timetable with their independent revision plan and discuss feedback from teachers before deciding.';
 const entry=(path,question,answer,paragraph=para)=>({path,intent:{question,answer},html:'<main><h1>Page title</h1><p>'+paragraph+'</p><nav><p>Navigation is deliberately excluded from the substantive prose audit for editorial decisions.</p></nav></main>'});
 const a=entry('/a/','What is MPC?','Mathematics, Physics and Chemistry');
 const b=entry('/b/','What is BiPC?','Biology, Physics and Chemistry');
 const report=auditContentUniqueness([a,b]);
 assert.equal(report.routeCount,2);
 assert.equal(report.blocking.length,0);
 assert.equal(report.sharedParagraphs.length,1);
 assert.equal(report.nearDuplicatePages[0].fiveWordShingleJaccard,1);
 assert.equal(report.routes[0].exclusiveParagraphs,0);
 const duplicate=entry('/c/',' WHAT is MPC! ','Mathematics &amp; Physics and Chemistry');
 const detected=auditContentUniqueness([a,duplicate]);
 assert.ok(detected.blocking.some(x=>x.type==='DUPLICATE_EDITORIAL_QUESTION'));
 assert.ok(detected.blocking.some(x=>x.type==='DUPLICATE_EDITORIAL_ANSWER'));
 assert.ok(auditContentUniqueness([{...a,html:'<main><p>Short.</p></main>'}]).blocking.some(x=>x.type==='NO_SUBSTANTIVE_PROSE'));
 assert.ok(auditContentUniqueness([{...a,html:'<p>Missing main.</p>'}]).blocking.some(x=>x.type==='MISSING_MAIN'));
});
test('LS26 source editorial copy has no normalized duplicate questions or answers across all candidate routes',()=>{
 const inventory=[...pages,{path:'/sri-rama/fees/',kind:'fees'}];
 const entries=inventory.map(page=>({path:page.path,intent:intentFor(page),guidance:guidanceFor(page),html:'<main><p>Editorial source fixture for testing normalized questions and answers before generating actual public HTML content.</p></main>'}));
 const report=auditContentUniqueness(entries);
 assert.equal(report.routeCount,26);
 assert.equal(report.blocking.length,0,JSON.stringify(report.blocking));
 assert.equal(report.editorialQuestions,report.editorialAnswers);
});

test('LS30A practical guidance covers every active campus and programme and preserves residential location cautions',()=>{
 const campus=pages.filter(p=>p.campus),programmes=pages.filter(p=>p.programme);
 assert.equal(campus.length,6);assert.equal(programmes.length,7);
 for(const p of [...campus,...programmes]){
  const rows=guidanceFor(p);
  assert.ok(rows.length>=3,p.path);
  for(const q of rows){
   assert.ok(pages.some(x=>x.path===q.href),q.href);
   assert.notEqual(q.href,p.path);
   assert.doesNotMatch(q.answer,/guaranteed admission|guaranteed rank|gokul/i);
  }
 }
 for(const p of campus.filter(p=>heldLocations.includes(p.campus.slug))){
  assert.match(guidanceFor(p).at(-1).answer,/confirm the (actual campus entrance|correct location)/i);
 }
 const hub=pages.find(p=>p.kind==='campus-life');
 assert.ok(guidanceFor(hub).some(q=>q.question.includes('sample residential college timetable')));
 assert.ok(guidanceFor(hub).some(q=>q.question.includes('first residential campus visit')));
 assert.ok(guidanceFor(pages.find(p=>p.kind==='achievements')).some(q=>q.answer.includes('denominator')));
});

test('LS31 contextual links connect existing complementary topics without self links or duplicates',()=>{
 const inventory=[...pages,{path:'/sri-rama/fees/',kind:'fees'}];
 const known=new Set(inventory.map(p=>p.path));
 for(const page of inventory){
  const links=topicalLinksFor(page);
  assert.equal(new Set(links.map(([href])=>href)).size,links.length,page.path);
  for(const [href,label] of links){
   assert.ok(known.has(href),href);assert.notEqual(href,page.path);assert.ok(label.trim());
  }
 }
 const jee=pages.find(p=>p.programme?.slug==='jee');
 assert.ok(topicalLinksFor(jee).some(([href])=>href==='/sri-rama/programmes/mpc/'));
 const mpc=pages.find(p=>p.programme?.slug==='mpc');
 assert.ok(topicalLinksFor(mpc).some(([href])=>href===jee.path));
 for(const page of pages.filter(p=>p.programme)){
  assert.ok(topicalLinksFor(page).some(([href])=>href==='/sri-rama/achievements/'));
 }
});
test('LS33 provenance separates historical source, confirmed coverage and editorial suggestions',()=>{
 const results=pages.find(p=>p.kind==='achievements');
 const historical=editorialProvenance(results);
 assert.equal(historical.backgroundType,'HISTORICAL_INSTITUTIONAL_PUBLICATION');
 assert.equal(historical.coverageConfirmedOn,null);
 const campus=editorialProvenance(pages.find(p=>p.campus));
 assert.equal(campus.coverageConfirmedOn,'2026-11-30');
 assert.equal(campus.independentVerification,false);
 assert.equal(campus.contextualGuidanceType,'EDITORIAL_DECISION_SUPPORT');
 const residential=editorialProvenance(pages.find(p=>p.kind==='campus-life'));
 assert.equal(residential.backgroundType,'HISTORICAL_INSTITUTIONAL_PUBLICATION');
 assert.equal(residential.coverageConfirmedOn,'2026-11-30');
});
