import test from 'node:test';
import assert from 'node:assert/strict';
import {drafts,topics,base,renderPreview,relatedDrafts,official} from '../scripts/admissions-dal01-preview.mjs';
import {sources,evidenceByArticle,publicationMetadata} from '../scripts/admissions-dal02-evidence.mjs';
import {foundationalDrafts,foundationalEvidence,foundationalSources} from '../scripts/admissions-dal07-foundational.mjs';
test('twenty distinct drafts cover every topic and carry resolved research evidence',()=>{
 assert.equal(foundationalDrafts.length,17);assert.equal(drafts.length,20);
 assert.equal(new Set(drafts.map(d=>d.slug)).size,20);assert.equal(new Set(drafts.map(d=>d.title)).size,20);
 assert.deepEqual(Object.keys(foundationalEvidence).sort(),foundationalDrafts.map(d=>d.slug).sort());
 for(const t of topics)assert.ok(drafts.filter(d=>d.topic===t.slug).length>=3,t.slug);
 for(const d of drafts){
  assert.equal(d.authorId,null);assert.equal(d.status,'draft');assert.equal(d.approvedAt,null);
  assert.ok(d.sections.length>=3);assert.ok(d.sections.flat().join(' ').split(/\s+/).length>=100,d.slug);
  const ev=evidenceByArticle[d.slug];assert.ok(ev.answer&&ev.application&&ev.limitations&&ev.questions.length);
  assert.ok(ev.sourceIds.length&&ev.sourceIds.every(id=>Object.hasOwn(sources,id)),d.slug);
  assert.throws(()=>publicationMetadata(d,null,ev,'2026-12-02'),/Not published/);
  const html=renderPreview(base+d.topic+'/'+d.slug+'/');
  assert.match(html,/noindex,nofollow,noarchive/);assert.ok(html.includes('href="'+official+'"'));
  assert.equal(relatedDrafts(d).length,3);assert.ok(!relatedDrafts(d).includes(d));
  assert.ok(relatedDrafts(d).some(x=>x.topic===d.topic));
 }
});
test('new research records use HTTPS and appear on relevant drafts',()=>{
 assert.equal(Object.keys(foundationalSources).length,4);
 for(const [id,s] of Object.entries(foundationalSources)){
  assert.equal(new URL(s.url).protocol,'https:');assert.equal(s.checkedOn,'2026-12-02');
  const uses=drafts.filter(d=>evidenceByArticle[d.slug].sourceIds.includes(id));assert.ok(uses.length);
  for(const d of uses)assert.ok(renderPreview(base+d.topic+'/'+d.slug+'/').includes(s.url));
 }
});
