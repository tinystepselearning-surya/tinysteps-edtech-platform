// Offline aggregate attribution contract; no data access, persistence, identity or intake.
import assert from 'node:assert/strict';
import {districts} from './admissions-geographic-keywords.mjs';
import {publicPartner} from './admissions-public-content.mjs';
export const sources=Object.freeze(['google-organic','bing-organic','google-maps','ai-referral','other-referral','paid','direct','unknown']);
export const cohortDimensions=Object.freeze(['source','origin','campus']);
export const allowedDimensions=Object.freeze({
 source:sources,
 origin:Object.freeze([...districts,'Andhra Pradesh','Other','Unknown']),
 campus:Object.freeze([...publicPartner.campuses.map(c=>c.slug),'undecided','unknown'])
});
export const minimumCohortSize=5;
const exact=(value,keys)=>value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===keys.length&&keys.every(k=>Object.hasOwn(value,k));
const validDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
const stages=['enquiries','visits','enrolments'];
// Counts represent distinct, deduplicated enquiries in an acquisition cohort. Visits and
// enrolments are independent outcomes, not necessarily sequential; the denominator is enquiries.
export function validateAttributionSnapshot(value){
 assert.ok(exact(value,['version','kind','dimension','from','to','asOf','followupDays','rows']),'Invalid aggregate attribution shape');
 assert.equal(value.version,1);assert.equal(value.kind,'CONSENTED_ENQUIRY_COHORT');assert.ok(cohortDimensions.includes(value.dimension));
 assert.ok(validDate(value.from)&&validDate(value.to)&&validDate(value.asOf)&&value.from<=value.to&&value.to<=value.asOf,'Invalid cohort dates');
 assert.equal(value.followupDays,30);
 assert.ok(Date.parse(value.asOf)-Date.parse(value.to)>=30*86400000,'Cohort not mature');
 assert.ok(value.asOf<=new Date().toISOString().slice(0,10),'Future observation');
 assert.ok(Array.isArray(value.rows)&&value.rows.length<=allowedDimensions[value.dimension].length,'Invalid rows');
 const seen=new Set();
 const rows=value.rows.map(row=>{
  assert.ok(exact(row,['key','state',...stages]),'Unexpected aggregate or personal field');
  assert.ok(allowedDimensions[value.dimension].includes(row.key)&&!seen.has(row.key),'Unknown or duplicate group');seen.add(row.key);
  assert.ok(['OBSERVED','SUPPRESSED','UNAVAILABLE'].includes(row.state),'Unknown state');
  if(row.state!=='OBSERVED'){
   assert.ok(stages.every(s=>row[s]===null),'Suppressed or unavailable counts must be null');return {...row,visitRate:null,enrolmentRate:null};
  }
  assert.ok(stages.every(s=>Number.isSafeInteger(row[s])&&row[s]>=0),'Invalid count');
  assert.ok(row.enquiries>=minimumCohortSize,'Suppress small cohorts');
  assert.ok(row.visits<=row.enquiries&&row.enrolments<=row.enquiries,'Outcomes exceed cohort');
  // Suppress small nonzero outcome counts as a whole row; no inferable count from rates.
  assert.ok(['visits','enrolments'].every(s=>row[s]===0||row[s]>=minimumCohortSize),'Suppress small outcome counts');
  // Suppress small positive complements too, to avoid inference from the denominator.
  assert.ok(['visits','enrolments'].every(s=>row.enquiries-row[s]===0||row.enquiries-row[s]>=minimumCohortSize),'Suppress small outcome complements');
  return {...row,visitRate:row.visits/row.enquiries,enrolmentRate:row.enrolments/row.enquiries};
 });
 // Never aggregate across dimension views, or reconstruct suppressed groups via totals.
 return {dimension:value.dimension,from:value.from,to:value.to,asOf:value.asOf,followupDays:value.followupDays,rows,omittedGroups:allowedDimensions[value.dimension].filter(k=>!seen.has(k)),classification:'OWNER_SUPPLIED_AGGREGATE_NOT_VERIFIED'};
}
