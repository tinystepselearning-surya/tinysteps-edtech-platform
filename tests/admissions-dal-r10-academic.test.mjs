import test from 'node:test';
import assert from 'node:assert/strict';
import {drafts,base,renderPreview,previewRoutes} from '../scripts/admissions-dal01-preview.mjs';
import {evidenceByArticle} from '../scripts/admissions-dal02-evidence.mjs';
import {pilotSlugs,academicPreviewResources} from '../scripts/admissions-dal-r10-academic.mjs';
import {publicRoutes} from '../packages/academy/site/public-routes.ts';
import {isReviewOnlyProgrammePath} from '../packages/academy/site/programme-registry.ts';
import {createEditorialRecord} from '../scripts/admissions-dal05-workflow.mjs';
test('R10A pilot keeps identities, ten distinct student questions and worked examples in draft records',()=>{
 assert.equal(drafts.length,20);assert.equal(previewRoutes.length,34);assert.equal(pilotSlugs.length,3);
 for(const slug of pilotSlugs){
  const d=drafts.find(x=>x.slug===slug),e=evidenceByArticle[slug];
  assert.ok(d);assert.equal(d.status,'draft');assert.equal(d.authorId,null);assert.equal(d.approvedAt,null);
  assert.equal(e.questions.length,10);assert.equal(new Set(e.questions.map(x=>x.q.toLowerCase())).size,10);
  assert.ok(e.questions.every(x=>x.q.trim()&&x.a.trim()));
  assert.match(d.sections.at(-1)[0],/^Worked/);assert.ok(d.sections.at(-1)[1].length>200);
  const r=createEditorialRecord(d,e);assert.equal(r.evidence.questions.length,10);assert.deepEqual(r.article.sections,d.sections);
  const h=renderPreview(base+d.topic+'/'+d.slug+'/');assert.match(h,/noindex,nofollow,noarchive/);
  assert.equal((h.match(/<details>/g)||[]).length,10);assert.ok(h.includes('Apply the concept with Academy resources'));
 }
});
test('contextual preview resource links resolve to public-scope Academy routes and only appear on their own articles',()=>{
 const paths=new Set(publicRoutes.map(x=>x.path));
 for(const d of drafts){
  const resources=academicPreviewResources(d),html=renderPreview(base+d.topic+'/'+d.slug+'/');
  assert.equal(resources.length>0,pilotSlugs.includes(d.slug));
  for(const x of resources){
   assert.ok(paths.has(x.path),x.path);assert.equal(isReviewOnlyProgrammePath(x.path),false);
   assert.equal(x.url,'https://academy.tinystepslearning.com'+x.path);assert.ok(x.reason&&html.includes('href="'+x.url+'"'));
  }
  if(!resources.length)assert.doesNotMatch(html,/Apply the concept with Academy resources/);
 }
 const weekly=drafts.find(d=>d.slug==='weekly-error-review');assert.equal(evidenceByArticle[weekly.slug].questions.length,10);
});
