import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {lessons} from '../packages/academy/content/school-stem.ts';
import {programmeQuestions,renderProgrammeQuestions,attachProgrammeQuestions,resourceHref,enrichProgrammePayload,enrichPriorityRouter,priorityCssPath} from '../packages/academy/site/programme-question-priorities.mjs';
test('six canonical programme roots each have ten original concept questions, ten query hypotheses, and dated evidence without invented search metrics',()=>{
 assert.deepEqual(programmeQuestions.map(g=>g.path),['/jee/','/jee-advanced/','/neet/','/tg-eapcet/','/ap-eapcet/','/classes-6-10/']);
 const prompts=new Set();
 for(const g of programmeQuestions){
  assert.equal(g.rows.length,10);assert.equal(new Set(g.rows.map(r=>r.id)).size,10);
  assert.equal(g.queries.length,10);assert.equal(new Set(g.queries).size,10);
  assert.equal(g.measuredVolume,null);assert.match(g.selectionBasis,/not ranked demand/);
  assert.ok(g.sources.length>=2&&g.sources.every(s=>s.startsWith('https://')));
  assert.match(g.sourceChecked,/^2026-12-03$/);
  for(const row of g.rows){
   assert.ok(row.question.endsWith('?')&&row.answer.length>65&&row.keyword.length>8);
   assert.ok(!prompts.has(row.question),'Duplicated question');prompts.add(row.question);
   const href=resourceHref(g,row);
   if(href){const u=new URL(href,'https://academy.tinystepslearning.com');assert.equal(u.origin,'https://academy.tinystepslearning.com');if(u.searchParams.get('lab')==='exam')assert.equal(u.searchParams.get('pathway'),g.pathway);}
  }
  const html=renderProgrammeQuestions(g);assert.equal((html.match(/data-priority-question=/g)||[]).length,10);assert.doesNotMatch(html,/<script|<h1\b|style=/);
  assert.ok(attachProgrammeQuestions('<html><head></head><body><h1>Programme</h1></body></html>',g).includes(html));
 }
 assert.equal(prompts.size,60);
 const stem=programmeQuestions.at(-1);
 assert.equal(stem.rows.filter(r=>r.subject.startsWith('Class 6')).length,5);
 assert.equal(stem.rows.filter(r=>r.subject.startsWith('Class 7')).length,5);
 assert.match(renderProgrammeQuestions(stem),/Classes 8–10 are planned/);
});

test('derived payloads and router preserve matching programme sections across same-document transitions',()=>{
 for(const group of programmeQuestions){
  const payload={path:group.path,body:'<main>Existing</main>',styles:[],scripts:[]};
  const output=enrichProgrammePayload('export default '+JSON.stringify(payload)+';\n',group);
  const enriched=JSON.parse(output.slice('export default '.length,-2));
  assert.equal(enriched.body,payload.body+renderProgrammeQuestions(group));
  assert.ok(enriched.body.includes('data-priority-path="'+group.path+'"'));
  assert.deepEqual(enriched.styles,payload.styles);
  for(const row of group.rows){
   if(row.resourceTitle)assert.ok(row.resource&&!row.resource.startsWith('/'));
   if(row.stemLesson)assert.ok(lessons.some(l=>l.title===row.stemLesson&&l.pathwayId.startsWith('stem-g'+row.subject.slice(6,7)+'-')),row.stemLesson);
  }
 }
 const router=readFileSync(new URL('../scripts/academy-shell-router.js',import.meta.url),'utf8'),derived=enrichPriorityRouter(router);
 assert.ok(derived.includes(priorityCssPath)&&derived.includes('syncPriorityView(path);'));
 assert.ok(derived.includes("location.pathname!==path")&&derived.includes("if(path!=='/jee/')return"));
 assert.ok(derived.includes("showPriorityFailure('programme',path)"));assert.doesNotMatch(derived,/catch\(\(\)=>\{if\(location.pathname===path\)location.reload\(\);\}\)/);
});
