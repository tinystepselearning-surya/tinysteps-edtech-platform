import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {drafts,base,renderPreview,previewRoutes} from '../scripts/admissions-dal01-preview.mjs';
import {academyOrigin,mappedArticleSlugs,resourcesForArticle} from '../scripts/admissions-dal-r10c-resources.mjs';
import {auditAcademicResources} from '../scripts/admissions-dal-r10c-resource-audit.mjs';
import {publishStudentPage} from '../scripts/academy-public-indexing.mjs';
import {programmeQuestions,renderProgrammeQuestions} from '../packages/academy/site/programme-question-priorities.mjs';
const head='a'.repeat(40),all=drafts.flatMap(d=>resourcesForArticle(d.slug));
test('all existing drafts have contextual preview-only resources with distinct per-article targets',()=>{
 assert.equal(drafts.length,20);assert.equal(previewRoutes.length,34);
 assert.deepEqual([...mappedArticleSlugs].sort(),drafts.map(d=>d.slug).sort());
 assert.equal(new Set(all.map(x=>x.programme)).size,6);
 assert.ok(all.some(x=>x.kind==='priority-lab'));
 for(const d of drafts){
  const rows=resourcesForArticle(d.slug),html=renderPreview(base+d.topic+'/'+d.slug+'/');
  assert.ok(rows.length);assert.equal(new Set(rows.map(x=>x.url)).size,rows.length);
  assert.equal((html.match(/data-dal-resource="/g)||[]).length,rows.length);
  for(const row of rows){assert.ok(row.reason&&row.label);assert.ok(html.includes('href="'+row.url.replaceAll('&','&amp;')+'"'));assert.equal(new URL(row.url).origin,academyOrigin);}
  assert.match(html,/noindex,nofollow,noarchive/);assert.doesNotMatch(html,/rel="canonical"|application\/ld\+json/);
 }
 assert.deepEqual(resourcesForArticle('unknown'),[]);assert.deepEqual(resourcesForArticle('__proto__'),[]);
});
function fixture(){
 const paths=new Set(all.flatMap(x=>x.kind==='priority-lab'?[x.path,x.priorityPath]:[x.path])),files=new Map();
 const set=(path,text)=>files.set(path,Buffer.from(text));
 for(const path of paths){
  const g=programmeQuestions.find(g=>g.path===path);
  const body='<main><h1>Fixture</h1></main>'+(g?renderProgrammeQuestions(g):'');
  set(path.slice(1)+'index.html',publishStudentPage('<html><head><title>Fixture</title><meta name="description" content="Fixture only"></head><body>'+body+'</body></html>',path,{title:'Fixture',description:'Fixture only',heading:'Fixture'}).html);
 }
 set('sitemap.xml','<urlset>'+[...paths].map(p=>'<url><loc>'+academyOrigin+p+'</loc></url>').join('')+'</urlset>');
 const manifest={mode:'UNIFIED_FULL_LEARNING_PUBLIC_CANDIDATE_NO_DEPLOYMENT',sourceHead:head,deployAuthorized:false,held:0,routes:paths.size,indexable:paths.size,files:[]};
 const rehash=()=>manifest.files=[...files].map(([path,b])=>({path,sha256:createHash('sha256').update(b).digest('hex')}));
 rehash();return {manifest,expectedHead:head,readArtifact:p=>files.get(p),files,set,rehash};
}
test('exact-head full-learning manifest, actual digests, sitemap, canonical and priority links pass synthetic audit',()=>{
 const f=fixture(),r=auditAcademicResources(f);
 assert.equal(r.articles,20);assert.equal(r.mappings,all.length);assert.equal(r.programmeCount,6);
 assert.equal(r.actualLiveReachabilityVerified,false);assert.equal(r.publicationAuthorized,false);assert.equal(r.deployAuthorized,false);
});
test('candidate audit fails closed on stale source, missing or modified content, noncanonical targets and removed deep links',()=>{
 let f=fixture();assert.throws(()=>auditAcademicResources({...f,expectedHead:'b'.repeat(40)}),/source mismatch/);
 f=fixture();f.manifest.mode='OWNER_REVIEW';assert.throws(()=>auditAcademicResources(f),/Full-learning candidate required/);
 f=fixture();const path=all[0].path.slice(1)+'index.html';f.files.delete(path);f.rehash();assert.throws(()=>auditAcademicResources(f),/Missing manifest file/);
 f=fixture();f.set(path,'changed');assert.throws(()=>auditAcademicResources(f),/digest mismatch/);
 f=fixture();f.set(path,f.files.get(path).toString().replace('content="index,follow"','content="noindex,follow"'));f.rehash();assert.throws(()=>auditAcademicResources(f),/index,follow/);
 f=fixture();const lab=all.find(x=>x.kind==='priority-lab'),priority=lab.priorityPath.slice(1)+'index.html';f.set(priority,f.files.get(priority).toString().replace('href="'+new URL(lab.url).pathname+new URL(lab.url).search.replaceAll('&','&amp;')+'"','href="/learning-lab/"'));f.rehash();assert.throws(()=>auditAcademicResources(f),/Priority deep link not present/);
});
