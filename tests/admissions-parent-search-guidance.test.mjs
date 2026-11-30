import test from 'node:test';
import assert from 'node:assert/strict';
import {pages,heldLocations,retiredCampusSlugs} from '../scripts/admissions-public-content.mjs';
import {guidanceFor} from '../scripts/admissions-parent-search-guidance.mjs';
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
