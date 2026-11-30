import test from 'node:test';
import assert from 'node:assert/strict';
import {observationPlan,validateObservation,prompts} from '../scripts/search-visibility-observation.mjs';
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
