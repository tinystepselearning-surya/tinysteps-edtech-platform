import test from 'node:test';
import assert from 'node:assert/strict';
import {base,library,research,topics,drafts,previewRoutes,renderPreview,readingMinutes,relatedDrafts,previewCss} from '../scripts/admissions-dal01-preview.mjs';
import {evidenceByArticle,sources} from '../scripts/admissions-dal02-evidence.mjs';
test('discovery pages expose each topic and every draft with valid references',()=>{
 assert.equal(drafts.length,20);assert.equal(previewRoutes.length,32);
 const l=renderPreview(library),r=renderPreview(research),home=renderPreview(base);
 for(const t of topics)assert.ok(l.includes('id="group-'+t.slug+'"'));
 for(const d of drafts){
  const path=base+d.topic+'/'+d.slug+'/';
  assert.ok(l.includes('href="'+path+'"'));assert.ok(r.includes('href="'+path+'"'));
  const page=renderPreview(path);
  assert.ok(page.includes('~'+readingMinutes(d)+' min read'));
  assert.ok(page.includes('What the research says'));assert.ok(page.includes('aria-label="Breadcrumb"'));
  assert.ok(evidenceByArticle[d.slug].sourceIds.every(id=>Object.hasOwn(sources,id)));
  assert.equal(d.authorId,null);assert.equal(d.status,'draft');
 }
 assert.ok(home.includes('href="'+library+'"')&&home.includes('href="'+research+'"'));
 assert.match(previewCss,/\.dal-featured/);
});
test('article related-reading excludes itself and all previews remain unindexable',()=>{
 for(const d of drafts){
  const path=base+d.topic+'/'+d.slug+'/',html=renderPreview(path);
  const related=html.split('Continue exploring')[1];
  assert.ok(related);assert.ok(!related.includes('href="'+path+'"'));
  for(const other of relatedDrafts(d))assert.ok(related.includes(base+other.topic+'/'+other.slug+'/'));
 }
 for(const path of previewRoutes)assert.match(renderPreview(path),/noindex,nofollow,noarchive/);
});
