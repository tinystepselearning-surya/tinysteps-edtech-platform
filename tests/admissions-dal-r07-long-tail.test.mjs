import test from 'node:test';
import assert from 'node:assert/strict';
import {drafts,base,renderPreview,previewRoutes} from '../scripts/admissions-dal01-preview.mjs';
import {longTailResearch,longTailForDraft,longTailSummary} from '../scripts/admissions-dal-r07-long-tail.mjs';
import {evidenceByArticle} from '../scripts/admissions-dal02-evidence.mjs';
test('Programme R07 maps all existing draft identities to distinct long-tail intents without broad regional cannibalisation',()=>{
 assert.equal(previewRoutes.length,34);assert.equal(drafts.length,20);assert.equal(longTailSummary.queryHypotheses,60);
 assert.equal(longTailResearch.measuredSearchDemand,false);assert.equal(longTailSummary.publicationApproved,false);
 assert.deepEqual(longTailResearch.entries.map(e=>e.slug).sort(),drafts.map(d=>d.slug).sort());
 for(const d of drafts){
  const e=longTailForDraft(d);assert.ok(e);assert.equal(e.articlePath,base+d.topic+'/'+d.slug+'/');assert.equal(e.queries.length,3);assert.ok(e.resources.length>=2);
  assert.equal(d.status,'draft');assert.equal(d.approvedAt,null);assert.equal(evidenceByArticle[d.slug].questions.length,10);
  const html=renderPreview(e.articlePath);assert.match(html,/noindex,nofollow,noarchive/);assert.equal((html.match(/data-programme-r07=/g)||[]).length,1);
  for(const res of e.resources){assert.ok(html.includes('href="'+res.url+'"'));assert.equal(res.publicationApproved,false);assert.equal(res.releaseArtifactVerified,false);}
 }
 assert.equal(longTailForDraft({slug:'unknown',topic:'jee'}),null);
 assert.equal(longTailForDraft({slug:'weekly-error-review',topic:'neet'}),null);
});
test('R07 regional authority stays on existing college guides, with no indexation of unapproved drafts',()=>{
 const d=drafts.find(d=>d.slug==='choosing-study-support'),e=longTailForDraft(d);
 for(const p of ['junior-colleges-in-hyderabad/','junior-colleges-in-telangana/','campuses/'])assert.ok(e.resources.some(r=>r.path==='/sri-raama/'+p));
 assert.doesNotMatch(renderPreview(base),/data-programme-r07=/);
});
