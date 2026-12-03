import test from 'node:test';
import assert from 'node:assert/strict';
import {drafts} from '../scripts/admissions-dal01-preview.mjs';
import {evidenceByArticle,sources} from '../scripts/admissions-dal02-evidence.mjs';
import {refinementSlugs} from '../scripts/admissions-dal-r04-refinements.mjs';
import {sampleTranslation} from '../scripts/admissions-dal10-regional.mjs';
const words=t=>t.trim().split(/\s+/).length;
test('R04 refines every draft in place, preserves identity and provides distinct practical applications',()=>{
 assert.equal(drafts.length,20);assert.deepEqual([...refinementSlugs].sort(),drafts.map(d=>d.slug).sort());
 assert.equal(new Set(drafts.map(d=>evidenceByArticle[d.slug].application)).size,20);
 for(const d of drafts){
  const e=evidenceByArticle[d.slug];assert.equal(d.status,'draft');assert.equal(d.authorId,null);assert.equal(d.approvedAt,null);
  assert.ok(words(d.sections.flat().join(' '))>=220,d.slug);assert.ok(words(e.application)>=25,d.slug);
  assert.ok(e.sourceIds.every(id=>Object.hasOwn(sources,id)));assert.ok(e.limitations&&e.questions.length);
  assert.doesNotMatch(e.application,/The three-step approach in this article/);
 }
 const weekly=drafts.find(d=>d.slug==='weekly-error-review');
 assert.equal(sampleTranslation.sections.length,weekly.sections.length);
 assert.equal(sampleTranslation.questions.length,evidenceByArticle[weekly.slug].questions.length);
});
