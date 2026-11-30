import test from 'node:test';
import assert from 'node:assert/strict';
import {observationPlan,validateObservation,prompts,summariseVisibilityRound} from '../scripts/search-visibility-observation.mjs';
const fixture={promptId:'tg-01',surface:'chatgpt-search',observedAt:'2026-11-30T07:00:00.000Z',market:'Telangana',device:'mobile',sessionMode:'signed-out',status:'OBSERVED_PRESENT',resultDepth:null,rank:null,brandMention:true,officialCitation:true,citationUrl:'https://admissions.tinystepslearning.com/sri-rama/campus-life/'};
test('fixed monitoring plan covers all six active profiles without reintroducing retired campuses',()=>{
 const p=observationPlan();assert.equal(p.prompts.length,28);assert.equal(p.surfaces.length,7);assert.equal(p.activeCampusListingInventory.length,6);assert.equal(p.activeCampusListingInventory.filter(c=>c.locationHold).length,2);assert.ok(p.activeCampusListingInventory.every(c=>!c.listingMutationAuthorized&&c.profileId===null));assert.ok(!JSON.stringify(p).includes('gokul'));
});
test('AI observation keeps brand mention and citation separate',()=>{
 assert.deepEqual(validateObservation(fixture),fixture);
 assert.doesNotThrow(()=>validateObservation({...fixture,officialCitation:false,citationUrl:null}));
 assert.throws(()=>validateObservation({...fixture,rank:1}));
 assert.throws(()=>validateObservation({...fixture,citationUrl:'https://admissions.tinystepslearning.com.evil.invalid/'}));
 assert.throws(()=>validateObservation({...fixture,status:'OBSERVED_ABSENT'}));
});
test('unavailable is not observed absence and organic rank is scoped to inspected depth',()=>{
 const absent={...fixture,status:'UNAVAILABLE',brandMention:null,officialCitation:null,citationUrl:null};assert.deepEqual(validateObservation(absent),absent);
 assert.throws(()=>validateObservation({...absent,brandMention:false}));
 const organic={...absent,surface:'google-organic',status:'OBSERVED_PRESENT',resultDepth:10,rank:3};assert.doesNotThrow(()=>validateObservation(organic));assert.throws(()=>validateObservation({...organic,rank:11}));
});

test('owner dashboard evidence separates verification, location conflicts and unknown profiles',()=>{
 const rows=observationPlan().activeCampusListingInventory;
 assert.equal(rows.filter(r=>r.listingStatus==='DASHBOARD_VERIFIED').length,4);
 assert.deepEqual(rows.filter(r=>r.addressAlignment==='ADDRESS_CONFLICT').map(r=>r.slug).sort(),['mehdipatnam','miyapur-girls']);
 assert.equal(rows.find(r=>r.slug==='kukatpally').listingStatus,'DASHBOARD_VERIFICATION_REQUIRED');
 assert.equal(rows.find(r=>r.slug==='gudimalkapur').listingStatus,'NOT_SHOWN_IN_SUPPLIED_DASHBOARD');
 assert.ok(rows.every(r=>r.verifiedOwner===null&&!r.listingMutationAuthorized&&r.evidenceDate==='2026-11-30'));
});

const round={version:1,kind:'VISIBILITY_ROUND',surface:'chatgpt-search',market:'Telangana',device:'mobile',sessionMode:'signed-out',from:'2026-11-30',to:'2026-11-30',rows:[{observation:fixture,competitors:[{name:'Vignan',rank:null}]}]};
test('LS29 denominator separates incomplete coverage, citation and competitor recording',()=>{
 const s=summariseVisibilityRound(round);
 assert.equal(s.planned,10);assert.equal(s.observed,1);assert.equal(s.notRun,9);assert.equal(s.coverage,.1);
 assert.equal(s.brandMentionRate,1);assert.equal(s.officialCitationRate,1);assert.equal(s.averageObservedRank,null);
 assert.equal(s.competitors.find(x=>x.name==='Vignan').appearanceRate,1);
 const unavailable={...fixture,promptId:'tg-02',status:'UNAVAILABLE',brandMention:null,officialCitation:null,citationUrl:null};
 const absent={...fixture,promptId:'tg-03',status:'OBSERVED_ABSENT',brandMention:false,officialCitation:false,citationUrl:null};
 const t=summariseVisibilityRound({...round,rows:[...round.rows,{observation:unavailable,competitors:null},{observation:absent,competitors:null}]});
 assert.equal(t.observed,2);assert.equal(t.unavailable,1);assert.equal(t.notRun,7);assert.equal(t.presenceRate,.5);assert.equal(t.officialCitationRate,.5);assert.equal(t.competitorRecordedObservations,1);
 const empty=summariseVisibilityRound({...round,rows:[]});assert.equal(empty.presenceRate,null);assert.equal(empty.competitors[0].appearanceRate,null);
});
test('LS29 rejects mismatched contexts, duplicated prompts and invented AI ranks',()=>{
 for(const r of [{...round,market:'India'},{...round,to:'2026-11-29'},{...round,rows:[...round.rows,...round.rows]},{...round,rows:[{observation:fixture,competitors:[{name:'Vignan',rank:1}]}]},{...round,rows:[{observation:fixture,competitors:[{name:'Unknown',rank:null}]}]}])assert.throws(()=>summariseVisibilityRound(r));
});
test('LS29 organic ranks are observed positions only and competitor ranks cannot overlap',()=>{
 const observation={...fixture,surface:'google-organic',resultDepth:10,rank:4,brandMention:null,officialCitation:null,citationUrl:null};
 const r={...round,surface:'google-organic',rows:[{observation,competitors:[{name:'Resonance',rank:2}]}]};
 assert.equal(summariseVisibilityRound(r).averageObservedRank,4);
 assert.equal(summariseVisibilityRound(r).officialCitationRate,null);
 assert.throws(()=>summariseVisibilityRound({...r,rows:[{observation,competitors:[{name:'Resonance',rank:4}]}]}));
});
