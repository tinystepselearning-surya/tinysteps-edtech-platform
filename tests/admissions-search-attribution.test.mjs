import test from 'node:test';
import assert from 'node:assert/strict';
import {validateAttributionSnapshot,allowedDimensions} from '../scripts/admissions-search-attribution.mjs';
const row={key:'google-organic',state:'OBSERVED',enquiries:20,visits:10,enrolments:5};
const value={version:1,kind:'CONSENTED_ENQUIRY_COHORT',dimension:'source',from:'2026-09-01',to:'2026-09-30',asOf:'2026-11-01',followupDays:30,rows:[row]};
test('one mature cohort dimension, rates are distinct outcomes divided by enquiries',()=>{
 const r=validateAttributionSnapshot(value);assert.equal(r.rows[0].visitRate,.5);assert.equal(r.rows[0].enrolmentRate,.25);assert.ok(r.omittedGroups.includes('unknown'));assert.ok(!('totals' in r));
 assert.equal(allowedDimensions.origin.length,36);assert.equal(allowedDimensions.campus.length,8);
 assert.ok(!allowedDimensions.campus.some(x=>x.startsWith('gokul')));
 // Enrolment can occur without an in-person visit.
 assert.doesNotThrow(()=>validateAttributionSnapshot({...value,rows:[{...row,visits:0,enrolments:5}]}));
});
test('suppression and unavailable groups are null, not zero',()=>{
 for(const state of ['SUPPRESSED','UNAVAILABLE']){
  const r=validateAttributionSnapshot({...value,rows:[{key:'unknown',state,enquiries:null,visits:null,enrolments:null}]}).rows[0];assert.equal(r.enrolmentRate,null);
  assert.throws(()=>validateAttributionSnapshot({...value,rows:[{...row,state}]}));
 }
});
test('rejects small groups, small outcomes/complements, overlaps, personal fields and immature cohorts',()=>{
 for(const v of [{...value,asOf:'2026-10-15'},{...value,rows:[row,row]},{...value,rows:[{...row,key:'unrecognised'}]},{...value,rows:[{...row,enquiries:4,visits:0,enrolments:0}]},{...value,rows:[{...row,enrolments:2}]},{...value,rows:[{...row,visits:18}]},{...value,rows:[{...row,visits:21}]},{...value,rows:[{...row,leadId:'private'}]},{...value,dimension:'campus',rows:[{...row,key:'gokul-ac'}]},{...value,total:20}])assert.throws(()=>validateAttributionSnapshot(v));
});
