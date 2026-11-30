import test from 'node:test';
import assert from 'node:assert/strict';
import {pages,heldLocations} from '../scripts/admissions-public-content.mjs';
import {buildKeywordRegistry,districts,regionalTownCandidates,apOriginCandidates,residentialIntent} from '../scripts/admissions-geographic-keywords.mjs';
import {intentFor} from '../scripts/admissions-search-readiness.mjs';
const registry=buildKeywordRegistry(pages,heldLocations);
test('geographic research covers all 33 districts, 27 towns, six campus profiles and online acquisition',()=>{
 assert.equal(districts.length,33);
 assert.equal(regionalTownCandidates.length,27);
 assert.equal(registry.counts.campuses,6);
 assert.equal(registry.rows.filter(r=>r.scope==='district-origin').length,264);
 assert.equal(registry.rows.filter(r=>r.scope==='town-origin').length,216);
 assert.equal(registry.rows.filter(r=>r.scope==='national-online').length,12);
 assert.equal(apOriginCandidates.length,16);
 assert.equal(registry.rows.filter(r=>r.scope==='ap-origin').length,128);
 assert.equal(registry.rows.filter(r=>r.scope==='hyperlocal'&&r.intentType==='LOCAL_DISCOVERY_NOT_PROGRAMME_ASSERTION').length,52);
 assert.equal(registry.rows.length,new Set(registry.rows.map(r=>r.query.toLowerCase())).size);
 for(const district of districts)assert.equal(registry.rows.filter(r=>r.origin===district).length,8);
});
test('every research candidate has a single destination, no invented metrics or publishing authority',()=>{
 assert.ok(registry.rows.every(r=>!/gokul/i.test(r.query+' '+r.target)));assert.ok(!Object.keys(registry.campusCatchments).some(k=>k.startsWith('gokul-')));
 const known=new Set([...pages.map(p=>p.path),'/sri-rama/fees/']);
 for(const r of registry.rows){
  assert.equal(r.monthlySearchVolume,null);
  assert.equal(r.keywordDifficulty,null);
  assert.equal(r.publication,'RESEARCH_ONLY');
  if(r.scope==='national-online')assert.equal(r.target,'https://academy.tinystepslearning.com/');
  else assert.ok(known.has(r.target));
  if(['district-origin','town-origin','ap-origin'].includes(r.scope)){
   assert.equal(r.physicalLocation,'Hyderabad');
   assert.ok(r.query.includes('in Hyderabad for students from '));
   assert.ok(!r.target.includes('/campuses/'));
  }
  if(r.scope==='hyperlocal')assert.ok(!heldLocations.includes(r.campus));
 }
 for(const type of ['direct','indirect','semantic','transactional','branded','geographic','regional-language'])assert.ok(registry.rows.some(r=>r.family===type));
});
test('statewide content uses one existing campus-life hub and programme links without changing held campus intent',()=>{
 const hub=pages.find(p=>p.kind==='campus-life');
 assert.equal(intentFor(hub).title,residentialIntent.title);
 assert.match(intentFor(hub).answer,/any Telangana district/);
 for(const page of pages.filter(p=>p.programme||p.kind==='institution'))assert.ok(intentFor(page).links.some(([path])=>path===hub.path));
 for(const page of pages.filter(p=>heldLocations.includes(p.campus?.slug)))assert.match(intentFor(page).answer,/Confirm the correct campus and entrance with central admissions/);
});

test('LS32 target coverage reports the full existing route inventory and maps new semantic intentions',()=>{
 assert.equal(registry.targetCoverage.length,26);
 assert.equal(new Set(registry.targetCoverage.map(r=>r.target)).size,26);
 for(const r of registry.targetCoverage){
  const rows=registry.rows.filter(x=>x.target===r.target);
  assert.equal(r.candidateCount,rows.length);
  assert.deepEqual(r.families,[...new Set(rows.map(x=>x.family))].sort());
  assert.equal(r.status,rows.length?'MAPPED':'NO_CANDIDATES');
 }
 for(const slug of ['jee','neet','tg-eapcet','mpc','bipc','mec','cec']){
  const coverage=registry.targetCoverage.find(r=>r.target==='/sri-rama/programmes/'+slug+'/');
  assert.ok(coverage.candidateCount>0);
 }
 assert.equal(registry.rows.find(r=>r.query==='how to compare intermediate college examination results').target,'/sri-rama/achievements/');
 assert.equal(registry.rows.find(r=>r.query==='MEC vs CEC after SSC').publication,'RESEARCH_ONLY');
});
