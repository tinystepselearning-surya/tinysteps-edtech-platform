import test from 'node:test';
import assert from 'node:assert/strict';
import {campusSearchResearch,campusSearchGroups,campusSearchSummary,renderCampusSearchPriorities,enrichCampusSearchPriorities} from '../scripts/admissions-campus-search-priorities.mjs';
import {campusContacts,retiredCampusSlugs} from '../scripts/admissions-public-content.mjs';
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
