import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync,mkdtempSync,rmSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {apSearchRoutes,apSearchRoute,auditApSearchRoutes,plannedSchema,breadcrumbIds,apPublicationPlan,recordedApEvidence,origin} from '../packages/academy/site/ap-eapcet-search.mjs';
import {publicRoutes,publicSitemap} from '../packages/academy/site/public-routes.ts';
import {buildApSearchReview} from '../scripts/build-ap-eapcet-search-review.mjs';
test('AP candidate hierarchy is distinct, reachable and does not multiply shared subjects by stream',()=>{
 const a=auditApSearchRoutes(publicRoutes.map(r=>r.path));
 assert.equal(a.routeCount,136);assert.equal(a.coreCount,8);assert.equal(a.subjectCount,5);assert.equal(a.chapterCount,123);
 assert.equal(a.reachable,136);assert.equal(a.headingReferenceOnly,115);assert.equal(a.localLessonDrafts,8);assert.equal(a.conceptPageCandidates,329);
 assert.equal(new Set(apSearchRoutes.map(r=>r.path)).size,136);
 assert.equal(apSearchRoutes.filter(r=>r.kind==='chapter'&&r.subject==='physics').length,30);
 assert.equal(apSearchRoutes.filter(r=>r.kind==='chapter'&&r.subject==='chemistry').length,26);
 assert.equal(apSearchRoute('/ap-eapcet/physics/kinematics').path,'/ap-eapcet/physics/kinematics/');
 assert.equal(apSearchRoute('/ap-eapcet/physics/not-a-chapter/'),null);
 assert.throws(()=>auditApSearchRoutes(['/ap-eapcet/']));
});
test('planned metadata is distinct and includes evidence-linked historical answers and breadcrumbs',()=>{
 for(const r of apSearchRoutes){
  assert.equal(r.canonical,origin+r.path);
  assert.ok(r.title.includes('AP EAPCET')&&r.description.trim()&&r.answer.trim());
  assert.equal(r.historicalCycle,2026);assert.equal(r.indexable,false);
  assert.match(r.contentFingerprint,/^[a-f0-9]{64}$/);
  assert.ok(r.sources.every(s=>s.url.startsWith('https://cets.apsche.ap.gov.in/')));
  const schema=plannedSchema(r.id)['@graph'];
  assert.deepEqual(schema.map(s=>s['@type']),['WebPage','BreadcrumbList']);
  assert.equal(schema[0].url,r.canonical);
  assert.equal(schema[1].itemListElement.length,breadcrumbIds(r).length);
  assert.equal(schema[1].itemListElement.at(-1).item,r.canonical);
 }
});
test('historical content cannot be published even when reference-shaped evidence is supplied',()=>{
 const p=apPublicationPlan();
 assert.equal(recordedApEvidence.length,0);assert.equal(p.approvedCount,0);assert.deepEqual(p.urls,[]);assert.equal(p.sitemap,null);assert.equal(p.deployAuthorized,false);
 const r=apSearchRoutes[0],e={id:r.id,cycle:2027,contentFingerprint:r.contentFingerprint,currentSyllabusRef:'test-only',clauseReviewRef:'test-only',facultyReviewRef:'test-only',technicalReviewRef:'test-only',ownerApprovalRef:'test-only',uniqueValueReviewRef:'test-only',crossProgrammeDuplicateReviewRef:'test-only',duplicateDisposition:'distinct-ap-value'};
 assert.equal(apPublicationPlan([e]).approvedCount,0);
 assert.throws(()=>apPublicationPlan([{...e,cycle:2026}]));
 assert.throws(()=>apPublicationPlan([{...e,contentFingerprint:'stale'}]));
 assert.throws(()=>apPublicationPlan([{...e,facultyReviewRef:''}]));
 assert.throws(()=>apPublicationPlan([{...e,academicReviewWaiverRef:'EDX-14.3-OWNER-ACADEMIC-WAIVER'}]));
 assert.throws(()=>apPublicationPlan([{...e,duplicateDisposition:'consolidate'}]));
 assert.throws(()=>apPublicationPlan([e,e]));
});
test('existing public catalogue and sitemap remain AP-free',()=>{
 assert.ok(publicRoutes.every(r=>!r.path.startsWith('/ap-eapcet/')));
 assert.ok(!publicSitemap().includes('/ap-eapcet/'));
 assert.ok(!publicSitemap().includes('ap-eapcet-review'));
});
test('isolated static preview renders HTML, links and metadata with no sitemap, no canonical or live schema',()=>{
 const out=mkdtempSync(join(tmpdir(),'ap-search-review-'));
 try{
  const result=buildApSearchReview(out);assert.equal(result.audit.routeCount,136);assert.equal(result.files.length,141);
  const manifest=JSON.parse(readFileSync(join(out,'review-manifest.json'),'utf8'));
  assert.equal(manifest.routes.length,136);assert.equal(manifest.approvedCount,0);
  assert.equal(manifest.sitemap,null);assert.equal(manifest.deployAuthorized,false);
  const byPath=new Set(apSearchRoutes.map(r=>r.path));
  for(const r of apSearchRoutes){
   const html=readFileSync(join(out,r.path.slice(1),'index.html'),'utf8');
   assert.equal((html.match(/<h1>/g)||[]).length,1);
   assert.match(html,/name="robots" content="noindex,nofollow,noarchive"/);
   assert.match(html,/name="description" content="/);
   assert.match(html,/Official references/);
   assert.doesNotMatch(html,/rel="canonical"|application\/ld\+json|<script\b/);
   for(const m of html.matchAll(/href="(\/ap-eapcet\/[^"]*)"/g))assert.ok(byPath.has(m[1]),m[1]);
  }
  assert.equal(existsSync(join(out,'sitemap.xml')),false);
  assert.equal(readFileSync(join(out,'robots.txt'),'utf8').trim(),'User-agent: *\nDisallow: /');
 }finally{rmSync(out,{recursive:true,force:true});}
});
