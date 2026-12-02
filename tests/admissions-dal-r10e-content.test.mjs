import test from 'node:test';
import assert from 'node:assert/strict';
import {drafts,base} from '../scripts/admissions-dal01-preview.mjs';
import {evidenceByArticle} from '../scripts/admissions-dal02-evidence.mjs';
import {auditAcademicContent} from '../scripts/admissions-dal-r10e-content-audit.mjs';
import {suggestedEditorialResources} from '../scripts/admissions-dal-r10d-editorial-resources.mjs';
import {createEditorialRecord,transition} from '../scripts/admissions-dal05-workflow.mjs';
import {planEditorialCandidate,hub} from '../scripts/admissions-dal06-release.mjs';
test('R10E checks every existing draft, distinct questions, answers, example, metadata and resource mappings',()=>{
 const report=auditAcademicContent();
 assert.equal(report.articleCount,20);assert.equal(report.questionCount,200);assert.equal(report.resourceMappings,37);
 assert.equal(report.publicationAuthorized,false);assert.equal(report.actualSearchDemandVerified,false);
 assert.ok(report.rows.every(r=>/^[a-f0-9]{64}$/.test(r.contentDigest)));
});
test('audit rejects duplicated questions and missing draft resources',()=>{
 const ev=structuredClone(evidenceByArticle),a=drafts[0].slug,b=drafts[1].slug;
 ev[b].questions[0].q=ev[a].questions[0].q;
 assert.throws(()=>auditAcademicContent({evidence:ev}),/Duplicate question across library/);
 assert.throws(()=>auditAcademicContent({resourceFor:()=>[]}),/missing application link/);
});
test('corrected worked examples preserve exact educational checks',()=>{
 const ex=id=>drafts.find(d=>d.slug===id).sections.at(-1)[1];
 assert.ok(ex('weekly-error-review').includes('N·kg, not units of acceleration'));assert.equal(6/2,3);assert.equal(8/4,2);
 assert.ok(ex('physics-concept-to-calculation').includes('24 Ω'));assert.equal(6/(250/1000),24);assert.equal(12/24,.5);assert.equal(12/(400/1000),30);
 assert.ok(ex('mixed-mathematics-practice').includes('Assuming the sequence'));assert.equal(3*2**4,48);assert.equal(5*3**3,135);
 assert.ok(ex('biology-active-recall').includes('tricuspid valve')&&ex('biology-active-recall').includes('aortic valve'));
 assert.ok(ex('choosing-study-support').includes('3x + 2 = 17, giving x = 5'));assert.equal((17-2)/3,5);
});
test('all twenty synthetic local approved revisions render their own questions and approved resource URLs; no production grant',()=>{
 const asOf='2026-12-03',admin={id:'test-admin',role:'platform-admin'},founder={id:'test-founder',role:'founder'};
 const author={id:founder.id,name:'Synthetic Test Author',designation:'Test',bio:'Fixture only',slug:'test-founder',approved:true,approvedAt:asOf};
 const records=drafts.map(d=>{
  let r=createEditorialRecord(d,{...evidenceByArticle[d.slug],resources:suggestedEditorialResources(d.slug)});
  for(const [command,actor] of [[{action:'assign-author',author},admin],[{action:'submit',note:'Synthetic test only',confirmEvidence:true},admin],[{action:'approve',confirmAttribution:true},founder],[{action:'prepare-release'},admin]])r=transition(r,command,actor,{expectedVersion:r.version,asOf});
  return r;
 });
 const plan=planEditorialCandidate(records,{asOf});
 assert.equal(plan.mode,'LOCAL_CANDIDATE_ONLY');assert.equal(plan.measurementCatalogue.length,20);
 assert.equal(plan.routes.length,28);
 for(const r of records){const d=r.article,path=hub+d.topic+'/'+d.slug+'/',h=plan.files.find(f=>f.path===path.slice(1)+'index.html').html;
  assert.match(h,/Continue learning with Academy resources/);assert.match(h,/Common questions/);
  assert.doesNotMatch(h,/"@type":"FAQPage"/);
  for(const x of r.evidence.resources)assert.ok(h.includes('href="'+x.url.replaceAll('&','&amp;')+'"'));
  assert.ok(h.includes('rel="canonical" href="https://admissions.tinystepslearning.com'+path+'"'));
 }
});
