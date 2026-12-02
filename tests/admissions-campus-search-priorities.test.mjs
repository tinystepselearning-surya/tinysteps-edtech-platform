import test from 'node:test';
import assert from 'node:assert/strict';
import {campusSearchResearch,campusSearchGroups,campusSearchSummary,renderCampusSearchPriorities,enrichCampusSearchPriorities} from '../scripts/admissions-campus-search-priorities.mjs';
import {campusContacts,retiredCampusSlugs} from '../scripts/admissions-public-content.mjs';
import {regionalGuides,neighbourhoodTargets,localIntentSummary} from '../scripts/admissions-regional-search-intents.mjs';
import {discoveryRoutes,renderDiscovery,base} from '../scripts/admissions-college-discovery.mjs';
test('Programme R06 has ten distinct decision questions for each of six active campuses and their directory',()=>{
 assert.equal(campusSearchResearch.measuredSearchDemand,false);
 assert.equal(campusSearchGroups.length,7);assert.equal(campusSearchSummary.newCanonicalRoutes,0);
 const rows=campusSearchGroups.flatMap(g=>g.rows);
 for(const key of ['id','query','question'])assert.equal(new Set(rows.map(r=>r[key])).size,70,key);
 assert.deepEqual(campusSearchGroups.filter(g=>g.slug!=='directory').map(g=>g.slug).sort(),Object.keys(campusContacts).sort());
 assert.equal(campusSearchSummary.mapPolicyChanged,false);assert.equal(campusSearchSummary.contactHandoffChanged,false);
 for(const g of campusSearchGroups){
  assert.equal(g.rows.length,10);
  for(const r of g.rows){assert.ok(r.answer&&r.label);assert.doesNotMatch(r.answer,/₹|guaranteed admission|guaranteed rank/i);assert.ok(!retiredCampusSlugs.some(slug=>r.href.includes('/'+slug+'/')));}
 }
});
test('Programme R06 inserts static questions without altering metadata, contact handoff, scripts or existing body',()=>{
 for(const g of campusSearchGroups){
  const original='<html><head><title>Existing</title><link rel="canonical" href="https://admissions.tinystepslearning.com'+g.path+'"></head><body><main id="content"><h1>Existing</h1><section id="admissions-enquiry"><a href="tel:+910000000000">Call</a></section></main></body></html>';
  const panel=renderCampusSearchPriorities(g),after=enrichCampusSearchPriorities(original,g);
  assert.equal(after.replace(panel,''),original);
  assert.equal((panel.match(/data-r06-question=/g)||[]).length,10);
  assert.doesNotMatch(panel,/<script|<form|<input|<iframe|<h1\b|style=/i);
  assert.throws(()=>enrichCampusSearchPriorities(after,g));
 }
});

test('regional intent owns four broad keywords on two existing routes, not four competing pages',()=>{
 assert.deepEqual(localIntentSummary.broadQueries,['best intermediate colleges in Hyderabad','best junior colleges in Hyderabad','best intermediate colleges in Telangana','best junior colleges in Telangana']);
 assert.equal(discoveryRoutes.length,8);assert.equal(localIntentSummary.newCanonicalRoutes,0);
 assert.equal(localIntentSummary.keywordMeasurement,'UNMEASURED');assert.equal(localIntentSummary.gbpVerified,false);
 for(const g of regionalGuides){
  const r=discoveryRoutes.find(x=>x.path===g.path);assert.ok(r);assert.equal(r.questions.length,10);
  assert.equal(new Set(r.questions.map(([q])=>q)).size,10);
  assert.match(r.title,/Best Intermediate and junior colleges/);
  assert.ok(r.title.includes(g.region));
  assert.ok(r.links.includes(base+'campuses/'));
  for(const c of neighbourhoodTargets.filter(c=>g.region==='Hyderabad'||c.slug.startsWith('miyapur-')))assert.ok(r.links.includes(c.path));
  const html=renderDiscovery(r,'<header>Test</header>','<footer>Test</footer>');
  assert.doesNotMatch(html,/<form|<input|#1 college|ranked number one/i);
 }
 assert.equal(new Set(neighbourhoodTargets.map(c=>c.path)).size,6);
 assert.equal(new Set(localIntentSummary.localQueryHypotheses).size,localIntentSummary.localQueryHypotheses.length);
 assert.equal(localIntentSummary.nearMeDirectory,base+'campuses/');
 for(const group of campusSearchGroups){const html=renderCampusSearchPriorities(group);for(const g of regionalGuides)assert.ok(html.includes('href="'+g.path+'"'));}
});
