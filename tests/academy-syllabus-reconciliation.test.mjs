import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';

const read = name => JSON.parse(readFileSync(new URL('../packages/academy/knowledge/'+name, import.meta.url),'utf8'));
const historical = read('jee-main-2026-reference.json');
const current = read('jee-main-2027-reconciliation.json');

test('2027 crosswalk accounts for every historical unit and concept without altering IDs',()=>{
  assert.equal(current.cycle,2027);
  assert.equal(current.paper,1);
  assert.equal(current.historicalCycle,historical.cycle);
  assert.equal(current.units.length,historical.units.length);
  assert.equal(current.concepts.length,historical.concepts.length);
  const units=new Map(current.units.map(u=>[u.unitId,u]));
  const concepts=new Map(current.concepts.map(c=>[c.conceptId,c]));
  assert.equal(units.size,current.units.length);
  assert.equal(concepts.size,current.concepts.length);
  assert.equal(new Set(current.units.map(u=>u.officialUnitKey)).size,54);
  for(const [subject,count] of Object.entries({mathematics:14,physics:20,chemistry:20})){
    assert.equal(current.units.filter(u=>u.subject===subject).length,count);
  }
  for(const u of historical.units){
    const row=units.get(u.id);
    assert.ok(row,u.id);
    assert.equal(row.subject,u.subject);
    assert.equal(row.ordinal,u.ordinal);
    assert.equal(row.officialUnitKey,'jm27-'+u.subject+'-'+String(u.ordinal).padStart(2,'0'));
    assert.ok(row.sourcePages.length && row.sourcePages.every(p=>Number.isInteger(p)&&p>=1&&p<=11));
    assert.ok(row.reviewNote.trim());
  }
  for(const c of historical.concepts){
    const row=concepts.get(c.id);
    assert.ok(row,c.id);
    const unit=units.get(row.historicalUnitId);
    assert.ok(unit,c.id);
    assert.equal(unit.subject,c.subject);
    assert.equal(row.currentUnitKey,unit.officialUnitKey);
    assert.ok(historical.mappings.some(m=>m.conceptId===c.id&&m.unitId===unit.unitId));
    assert.equal(row.coverageStatus,'requires-content-and-faculty-review');
  }
});

test('source evidence and publication status remain explicitly provisional',()=>{
  assert.equal(current.source.listing,'https://jeemain.nta.nic.in/document/syllabus-2027/');
  assert.match(current.source.pdf,/^https:\/\/cdnbbsr\.s3waas\.gov\.in\//);
  assert.equal(current.currentCycleVerified,false);
  assert.equal(current.facultyApproved,false);
  assert.equal(current.publicationReady,false);
  assert.equal(current.summary.units,current.units.length);
  assert.equal(current.summary.conceptCrosswalkRows,current.concepts.length);
  assert.ok(current.limitations.length);
  assert.ok(current.knownZeroQuestionConcepts.every(id=>historical.concepts.some(c=>c.id===id)));
});
