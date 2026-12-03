import test from 'node:test';
import assert from 'node:assert/strict';
import {drafts} from '../scripts/admissions-dal01-preview.mjs';
import {evidenceByArticle} from '../scripts/admissions-dal02-evidence.mjs';
import {createEditorialRecord,transition} from '../scripts/admissions-dal05-workflow.mjs';
import {planEditorialCandidate,origin,hub} from '../scripts/admissions-dal06-release.mjs';
import {approveTranslation,sampleTranslation} from '../scripts/admissions-dal10-regional.mjs';
import {auditEditorialSearch} from '../scripts/admissions-dal-r05-search.mjs';
const asOf='2026-12-02',admin={id:'fixture-admin',role:'platform-admin'},founder={id:'fixture-author',role:'founder'};
const author={id:founder.id,name:'Synthetic test author',designation:'Test designation',bio:'Fixture only',slug:'fixture-author',approved:true,approvedAt:asOf};
const basePaths=['/','/sri-raama/','/sri-raama/apply/'];
const baseSitemap='<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+basePaths.map(p=>'<url><loc>'+origin+p+'</loc></url>').join('')+'</urlset>';
const baseHtml=Object.fromEntries(basePaths.map((p,i)=>[origin+p,'<html><head><title>Base '+i+'</title><meta name="description" content="Base description '+i+'"><meta name="robots" content="index,follow"><link rel="canonical" href="'+origin+p+'"></head><body><main><h1>Base '+i+'</h1>'+ (i===0?'<a href="/sri-raama/">Institution</a>':i===1?'<a href="'+hub+'">Insights</a><a href="/sri-raama/apply/">Guidance</a>':'<a href="/sri-raama/">Institution</a>')+'</main></body></html>']));
const baseline={baseHtml,baseSitemap,baseFiles:basePaths.map(p=>p.slice(1)+'index.html').concat(['assets/site.css','assets/sri-raama-logo.jpg']),robots:'User-agent: *\nAllow: /\nSitemap: '+origin+'/sitemap.xml\n',asOf};
function plan(){
 const d=drafts[0];let r=createEditorialRecord(d,evidenceByArticle[d.slug]);const go=(action,actor,extra={})=>r=transition(r,{action,...extra},actor,{expectedVersion:r.version,asOf});
 go('assign-author',admin,{author});go('submit',admin,{note:'Fixture',confirmEvidence:true});go('approve',founder,{confirmAttribution:true});go('prepare-release',admin);
 const c=approveTranslation(r,sampleTranslation,{asOf,admin,founder,confirmMeaning:true,confirmAttribution:true});
 return planEditorialCandidate([r],{asOf,translations:[{path:hub+d.topic+'/'+d.slug+'/',candidate:c}]});
}
const edit=(p,fn)=>{const q=structuredClone(p);const f=q.files.find(x=>x.path.endsWith('jee/weekly-error-review/index.html')&&!x.path.includes('/te/'));f.html=fn(f.html);return q;};
test('candidate search acceptance uses combined sitemap and reciprocal language graph without production authority',()=>{
 const p=plan(),r=auditEditorialSearch(p,baseline);assert.equal(r.editorialRoutes,5);assert.equal(r.articleRoutes,2);assert.equal(r.projectedIndexable,8);assert.equal(r.languagePairs,1);assert.equal(r.productionAuthorized,false);assert.equal(r.actualCrawlerReachabilityVerified,false);assert.equal(Object.keys(r.artifactHashes).length,5);
});
test('reject sitemap, canonical, citation, language, metadata and blocked crawler regressions',()=>{
 const p=plan(),q=structuredClone(p);q.sitemapUrls.pop();assert.throws(()=>auditEditorialSearch(q,baseline),/sitemap mismatch/);
 assert.throws(()=>auditEditorialSearch(edit(p,h=>h.replace(/rel="canonical" href="[^"]+"/,'rel="canonical" href="'+origin+'/"')),baseline),/Canonical mismatch/);
 assert.throws(()=>auditEditorialSearch(edit(p,h=>h.replace(/data-dal-source="[^"]+"/g,'data-dal-source="missing"')),baseline),/Registered citation missing/);
 assert.throws(()=>auditEditorialSearch(edit(p,h=>h.replace(/<link rel="alternate" hreflang="te-IN"[^>]*>/,'')),baseline));
 assert.throws(()=>auditEditorialSearch(edit(p,h=>h.replace('<title>','<title>Different</title><title>')),baseline),/title/);
 assert.throws(()=>auditEditorialSearch(p,{...baseline,robots:baseline.robots.replace('Allow: /','Disallow: /sri-raama/insights/')}),/blocked/);
 assert.throws(()=>auditEditorialSearch(edit(p,h=>h.replace('href="/sri-raama/apply/"','href="/surya/"')),baseline),/Editorial link issue/);
 const bad=structuredClone(p);bad.measurementCatalogue.pop();assert.throws(()=>auditEditorialSearch(bad,baseline),/catalogue mismatch/);
});
