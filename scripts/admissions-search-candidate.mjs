// W04: offline review candidate generator, never imported by either hosting application.
// Input evidence remains draft. No approval path, active schema or public sitemap is emitted.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {pages,partners} from '../apps/admissions-review/src/catalogue.ts';
import {buildSeoManifest,ORIGIN} from '../apps/admissions-review/src/seo.ts';
export function candidatePlan(research,packet,readHtml,commit){
 assert.match(commit,/^[a-f0-9]{40}$/);
 assert.equal(research.publicIndexing,false);assert.equal(packet.publicationEnabled,false);
 assert.equal(packet.status,'verification-required');assert.equal(packet.programmeApproval,'held');
 assert.equal(research.sharedGroup.canonicalDecision,'held');assert.equal(research.sharedGroup.gbpDecision,'held');
 assert.equal(research.campuses.length,9);assert.equal(packet.campuses.length,9);
 assert.ok(packet.requirements.every(r=>r.status==='missing'&&r.approvedValue===null&&r.evidenceRef===null));
 const seo=buildSeoManifest(pages);
 const rows=seo.routes.map(r=>{
  const p=pages.find(p=>p.path===r.path),html=readHtml(r.path);
  assert.match(html,/<meta name="robots" content="noindex,nofollow">/);
  assert.doesNotMatch(html,/<link[^>]*rel=["']canonical["']/i);
  assert.doesNotMatch(html,/<script[^>]*application\/ld\+json/i);
  assert.equal((html.match(/<h1(?:\s|>)/g)||[]).length,1);
  const local=research.campuses.find(x=>x.path===r.path),required=packet.campuses.find(x=>x.path===r.path);
  if(p.kind==='campus'){assert.ok(local&&required);assert.equal(local.indexEligible,false);assert.equal(required.publicationEnabled,false);assert.equal(local.publicationHold,required.hold);}
  const shared=local?.locationGroup==='gokul-shared';
  const localConflict=local&&['miyapur-ac','miyapur-girls'].includes(local.slug);
  // Candidate canonical is a proposed URL, not a canonical selection for a disputed location.
  return {path:r.path,kind:p.kind,canonicalCandidate:r.canonicalCandidate,canonicalDisposition:shared?'shared-location-review':localConflict?'location-conflict-review':'held-until-approved',
   title:r.title,description:r.description,sha256: createHash('sha256').update(html).digest('hex'),
   keywordCandidate:local?.primary??null,localHold:local?.publicationHold??null,
   schemaPreview:{'@context':'https://schema.org','@graph':[{'@type':'WebPage','name':r.title,'description':r.description,'url':r.canonicalCandidate,'inLanguage':'en'},...(r.breadcrumbs.length>1?[{'@type':'BreadcrumbList',itemListElement:r.breadcrumbs.map((c,i)=>({'@type':'ListItem',position:i+1,name:c.name,item:ORIGIN+c.path}))}]:[])]},
   entitySchemaStatus:p.kind==='campus'||p.kind==='institution'?'held-verified-identity-and-visible-facts-required':'not-proposed',
   aeoGeo:{answerPolicy:'visible, accurate, source-linked, date-aware; no fabricated answers or rankings',requirements:r.contentRequirements},
   indexEligible:false,publicationEnabled:false,sitemapEligible:false};
 });
 assert.equal(rows.length,19);assert.equal(new Set(rows.map(r=>r.canonicalCandidate)).size,19);
 return {formatVersion:1,commit,mode:'OFFLINE_REVIEW_ONLY',origin:ORIGIN,publicationEnabled:false,indexEligibleCount:0,rows,sitemap:{status:'held',eligibleUrls:[],candidateUrls:rows.map(r=>r.canonicalCandidate)},releaseGates:['institutional authority and approved version-bound content','resolve shared Gokul identity and Miyapur conflicts','approved canonical disposition and matching visible schema','approved HTTP status, crawl, accessibility and browser evidence','explicit scoped deployment approval']};
}
