import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {drafts} from '../scripts/admissions-dal01-preview.mjs';
import {evidenceByArticle} from '../scripts/admissions-dal02-evidence.mjs';
import {createEditorialRecord,transition} from '../scripts/admissions-dal05-workflow.mjs';
import {planEditorialCandidate,assertEditorialHold,hub,origin} from '../scripts/admissions-dal06-release.mjs';
import {integrateEditorialNav,editorialCss} from '../scripts/admissions-dal-r03-design.mjs';
const asOf='2026-12-02';
const make=(draft,scope)=>{
 let r=createEditorialRecord(draft,evidenceByArticle[draft.slug],scope);
 const go=(action,role,extra={})=>r=transition(r,{action,...extra},{id:role==='founder'?'fixture-author':'fixture-'+role,role},{expectedVersion:r.version,asOf});
 go('assign-author','platform-admin',{author:{id:'fixture-author',name:'Synthetic Test Author',designation:'Test designation',bio:'Test-only profile',slug:'fixture-author',approved:true,approvedAt:asOf}});
 go('submit','platform-admin',{note:'Fixture review',confirmEvidence:true});go('approve','founder',{confirmAttribution:true});go('prepare-release','platform-admin');return r;
};
test('empty registry generates zero routes; draft and duplicate paths rejected',()=>{
 assert.deepEqual(planEditorialCandidate([],{asOf}).routes,[]);
 assert.throws(()=>planEditorialCandidate([],{asOf:'2026-02-30'}),/Valid release date/);
 assert.throws(()=>planEditorialCandidate([createEditorialRecord(drafts[0],evidenceByArticle[drafts[0].slug])],{asOf}),/No valid release candidate/);
 const r=make(drafts[0]);assert.throws(()=>planEditorialCandidate([r,r],{asOf}),/Duplicate article/);
});
test('static candidate links article, populated topic, profile and hub; no empty categories',()=>{
 const result=planEditorialCandidate(drafts.slice(0,2).map(d=>make(d)),{asOf});
 assert.equal(result.routes.length,6);
 assert.equal(result.files.length,6);assert.equal(result.measurementCatalogue.length,2);for(const item of result.measurementCatalogue){const page=result.files.find(f=>f.path===item.path.slice(1)+'index.html').html;assert.ok(page.includes('data-dal-article="'+item.path+'"'));for(const id of item.sourceIds)assert.ok(page.includes('data-dal-source="'+id+'"'));assert.ok(page.includes('data-dal-action="admission-guidance"'));}assert.equal(new Set(result.sitemapUrls).size,6);
 assert.ok(result.sitemapUrls.includes(origin+hub));
 for(const d of drafts.slice(0,2)){
  const page=result.files.find(f=>f.path===hub.slice(1)+d.topic+'/'+d.slug+'/index.html').html;
  assert.match(page,/Research references|Evidence limitations/);
  const graph=JSON.parse(page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
  assert.ok(graph.some(x=>x['@type']==='BlogPosting'&&x.author['@id'].includes('fixture-author')));
  assert.ok(graph.some(x=>x['@type']==='BreadcrumbList'));
 }
 assert.ok(!result.sitemapUrls.includes(origin+hub+'neet/'));
});
test('date-scoped evidence is checked again and included visibly and in schema',()=>{
 const r=make(drafts[0],{examScope:{mode:'year-specific',year:2027,factIds:['jee-advanced-2027-exam-date']}});
 const plan=planEditorialCandidate([r],{asOf});
 const a=plan.files.find(f=>f.path.includes(drafts[0].slug)).html;
 assert.match(a,/23 May 2027/);assert.match(a,/recheck by 2026-12-09/);
 assert.throws(()=>planEditorialCandidate([r],{asOf:'2026-12-10'}),/stale/);
});
test('production hold rejects editorial routes, sitemap entries, artifacts and links',()=>{
 const dir=mkdtempSync(join(tmpdir(),'dal06-')),routes=[{path:'/sri-raama/',indexable:true}],sitemap='<urlset><url><loc>'+origin+'/sri-raama/</loc></url></urlset>';
 try{
  writeFileSync(join(dir,'index.html'),'<h1>Admissions</h1>');
  assert.equal(assertEditorialHold(dir,{routes,sitemap}).routes,0);
  assert.throws(()=>assertEditorialHold(dir,{routes:[...routes,{path:hub}],sitemap}),/route/);
  assert.throws(()=>assertEditorialHold(dir,{routes,sitemap:'<urlset><loc>'+origin+hub+'</loc></urlset>'}),/sitemap/);
  writeFileSync(join(dir,'index.html'),'<a href="'+hub+'">Insights</a>');
  assert.throws(()=>assertEditorialHold(dir,{routes,sitemap}),/inbound link/);
  writeFileSync(join(dir,'index.html'),'<h1>Admissions</h1>');
  mkdirSync(join(dir,'sri-raama','insights'),{recursive:true});
  assert.throws(()=>assertEditorialHold(dir,{routes,sitemap}),/artifact/);
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('candidate uses institutional shell, article contents and only populated links; production nav remains untouched',()=>{
 const result=planEditorialCandidate(drafts.slice(0,2).map(d=>make(d)),{asOf}),article=result.files.find(f=>f.path.includes(drafts[0].slug));
 assert.match(article.html,/dal-reading-layout/);assert.match(article.html,/dal-toc/);assert.match(article.html,/href="#dal-section-1"/);assert.match(article.html,/id="dal-section-1"/);assert.match(article.html,/assets\/sri-raama-logo\.jpg/);assert.match(article.html,/assets\/dal-editorial\.css/);assert.match(editorialCss,/prefers-reduced-motion/);
 const root='<nav aria-label="Sri Raama navigation"><a href="/sri-raama/">Institution</a></nav><main>Unchanged</main>';
 assert.equal(integrateEditorialNav(root,[]),root);const copy=integrateEditorialNav(root,result.routes.map(r=>r.path));assert.ok(copy.includes('href="'+hub+'"'));assert.ok(copy.includes('<main>Unchanged'));assert.ok(copy.includes('Explore Academic Insights'));assert.throws(()=>integrateEditorialNav(copy,[hub]),/duplicate/);assert.throws(()=>integrateEditorialNav('<nav>Other</nav>',[hub]),/contract changed/);
});

test('production hold also denies held private workspace route, sitemap, link and overlay bytes',()=>{
 const dir=mkdtempSync(join(tmpdir(),'dal-private-')),routes=[{path:'/surya/',indexable:false}],sitemap='<urlset><loc>'+origin+'/sri-raama/</loc></urlset>',privatePath='/surya/blogs/';
 try{
  writeFileSync(join(dir,'index.html'),'<a href="/surya/">Owner</a>');assert.equal(assertEditorialHold(dir,{routes,sitemap}).routes,0);
  assert.throws(()=>assertEditorialHold(dir,{routes:[...routes,{path:privatePath}],sitemap}),/route/);
  assert.throws(()=>assertEditorialHold(dir,{routes,sitemap:'<urlset><loc>'+origin+privatePath+'</loc></urlset>'}),/sitemap/);
  writeFileSync(join(dir,'index.html'),'<a href="'+privatePath+'">Private workspace</a>');assert.throws(()=>assertEditorialHold(dir,{routes,sitemap}),/inbound link/);
  writeFileSync(join(dir,'index.html'),'<h1>Admissions</h1>');mkdirSync(join(dir,'surya','blogs'),{recursive:true});writeFileSync(join(dir,'surya','blogs','index.html'),'Held overlay');
  assert.throws(()=>assertEditorialHold(dir,{routes,sitemap}),/workspace artifact/);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
