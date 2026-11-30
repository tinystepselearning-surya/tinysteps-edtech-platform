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
