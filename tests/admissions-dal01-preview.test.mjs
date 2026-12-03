import test from 'node:test';
import {sources} from '../scripts/admissions-dal02-evidence.mjs';
import {authorities} from '../scripts/admissions-dal04-authorities.mjs';
import {founderSnapshot} from '../scripts/admissions-dal09-leadership.mjs';
import {academicPreviewResources} from '../scripts/admissions-dal-r10-academic.mjs';
import {longTailForDraft} from '../scripts/admissions-dal-r07-long-tail.mjs';
import assert from 'node:assert/strict';
import {base,leadership,topics,drafts,previewRoutes,renderPreview,esc,previewCss} from '../scripts/admissions-dal01-preview.mjs';
test('DAL01 route catalogue is unique and uses canonical Sri Raama spelling',()=>{
 assert.equal(previewRoutes.length,new Set(previewRoutes).size);
 assert.equal(topics.length,6);
 assert.ok(previewRoutes.includes(base)&&previewRoutes.includes(leadership));
 assert.ok(previewRoutes.every(p=>p.startsWith('/sri-raama/')));
 assert.ok(topics.every(t=>t.prompts.length>=3));
});
test('DAL01 previews are crawl-blocked, script-free and all local links resolve',()=>{
 for(const route of previewRoutes){
  const html=renderPreview(route);
  assert.match(html,/name="robots" content="noindex,nofollow,noarchive"/);
  assert.equal((html.match(/<h1>/g)||[]).length,1,route);
  assert.doesNotMatch(html,/<script\b|<form\b|rel="canonical"|application\/ld\+json/i);
  const ids=new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]));
  for(const [,href] of html.matchAll(/href="([^"]+)"/g)){
   if(href.startsWith('#'))assert.ok(ids.has(href.slice(1)),route+' '+href);
   else assert.ok(href==='/assets/dal01.css'||previewRoutes.includes(href)||Object.values(sources).some(s=>s.url===href)||Object.values(authorities).some(a=>a.url===href)||href===founderSnapshot.source||drafts.some(d=>route===base+d.topic+'/'+d.slug+'/'&&(academicPreviewResources(d).some(x=>x.url===href)||(longTailForDraft(d)?.resources??[]).some(x=>x.url===href&&x.publicationApproved===false&&x.releaseArtifactVerified===false))),route+' '+href);
  }
 }
 assert.match(previewCss,/@media\(max-width:700px\)/);
 assert.throws(()=>renderPreview('/unknown/'),/Unknown DAL/);
});
test('DAL01 has no falsely attributed or approved articles and escapes text',()=>{
 assert.ok(drafts.length>0);
 for(const d of drafts){
  assert.equal(d.status,'draft');assert.equal(d.authorId,null);assert.equal(d.approvedAt,null);
  assert.ok(topics.some(t=>t.slug===d.topic));
  assert.match(renderPreview(base+d.topic+'/'+d.slug+'/'),/Editorial draft · not approved · no named author/);
 }
 assert.equal(esc('<img src="x" onerror="alert(1)">'),'&lt;img src=&quot;x&quot; onerror=&quot;alert(1)&quot;&gt;');
});
