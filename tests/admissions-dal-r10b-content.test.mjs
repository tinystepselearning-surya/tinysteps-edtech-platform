import test from 'node:test';
import assert from 'node:assert/strict';
import {drafts,base,renderPreview,previewRoutes,regionalSample} from '../scripts/admissions-dal01-preview.mjs';
import {evidenceByArticle,sources} from '../scripts/admissions-dal02-evidence.mjs';
import {pilotSlugs,academicSlugs} from '../scripts/admissions-dal-r10-academic.mjs';
import {expansion} from '../scripts/admissions-dal-r10b-content.mjs';
import {sampleTranslation} from '../scripts/admissions-dal10-regional.mjs';
import {createEditorialRecord} from '../scripts/admissions-dal05-workflow.mjs';
test('R10B covers all existing identities without adding routes or approval',()=>{
 assert.equal(Object.keys(expansion).length,17);assert.equal(pilotSlugs.length,3);assert.equal(drafts.length,20);assert.equal(previewRoutes.length,34);
 assert.deepEqual([...academicSlugs].sort(),drafts.map(d=>d.slug).sort());
 assert.equal(new Set(academicSlugs).size,20);
 const examples=new Set();let count=0;
 for(const d of drafts){
  const e=evidenceByArticle[d.slug],r=createEditorialRecord(d,e);
  assert.equal(d.status,'draft');assert.equal(d.authorId,null);assert.equal(d.approvedAt,null);
  assert.equal(r.evidence.questions.length,10);assert.equal(new Set(e.questions.map(q=>q.q.trim().toLowerCase())).size,10);
  assert.ok(e.questions.every(q=>q.q.trim()&&q.a.trim()&&q.q.length<=500&&q.a.length<=8000));
  assert.ok(e.sourceIds.every(id=>Object.hasOwn(sources,id)));
  assert.match(d.sections.at(-1)[0],/^Worked/);assert.ok(d.sections.at(-1)[1].length>200);
  examples.add(d.sections.at(-1)[1]);count+=e.questions.length;
  const html=renderPreview(base+d.topic+'/'+d.slug+'/');
  assert.equal((html.match(/<details>/g)||[]).length,10);
  assert.match(html,/noindex,nofollow,noarchive/);
 }
 assert.equal(examples.size,20);assert.equal(count,200);
});
test('Telugu sample matches source structure but remains an unapproved translation',()=>{
 const d=drafts.find(x=>x.slug==='weekly-error-review');
 assert.equal(sampleTranslation.sections.length,d.sections.length);
 assert.equal(sampleTranslation.questions.length,evidenceByArticle[d.slug].questions.length);
 assert.equal(sampleTranslation.questions.length,10);
 assert.ok(sampleTranslation.questions.every(q=>/[\u0C00-\u0C7F]/u.test(q.q)&&/[\u0C00-\u0C7F]/u.test(q.a)));
 const html=renderPreview(regionalSample);assert.match(html,/noindex,nofollow,noarchive/);assert.match(html,/అనువాద ముసాయిదా/);
});
