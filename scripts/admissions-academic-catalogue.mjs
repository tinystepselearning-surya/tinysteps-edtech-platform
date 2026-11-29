// Versioned public facts only. Never put the raw historical register in this public repo.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {plan} from './admissions-academic-knowledge.mjs';
const read=name=>JSON.parse(readFileSync(new URL('../content/admissions/'+name,import.meta.url),'utf8'));
const exact=(obj,keys)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k));
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const freeze=v=>{if(v&&typeof v==='object'){Object.values(v).forEach(freeze);Object.freeze(v);}return v;};
const maxFor=stream=>stream.startsWith('Senior ')?1000:stream==='Junior MPC'?470:stream==='Junior BiPC'?440:['Junior MEC','Junior CEC'].includes(stream)?500:null;
export function validateBrochure(v){
 assert.ok(exact(v,['schemaVersion','organization','sourceKind','sources','resultPanels','repeatedPanelEntries','panelNote','iitDestinations','nitDestinations','ipeResults','destinationExamples','displayedScores']));
 assert.equal(v.schemaVersion,1);assert.equal(v.organization,'Sri Raama Educational Institutions');
 assert.deepEqual(v.sources.map(s=>s.edition),[2023,2025]);assert.ok(v.sources.every(s=>exact(s,['edition','url'])&&s.url.startsWith('https://www.sriraama.in/')));
 for(const panel of v.resultPanels){assert.ok(exact(panel,['edition','engineering','medicalRelated','ipe','engineeringPage','medicalPage','ipePage']));assert.ok([2023,2025].includes(panel.edition));for(const k of ['engineering','medicalRelated','ipe'])assert.ok(Number.isSafeInteger(panel[k])&&panel[k]>=0);for(const k of ['engineeringPage','medicalPage','ipePage'])assert.ok([1,2].includes(panel[k]));}
 for(const group of v.ipeResults)for(const [stream,score,max] of group.rows){assert.equal(max,maxFor(stream));assert.ok(Number.isSafeInteger(score)&&score>=0&&score<=max);}
 for(const group of v.displayedScores)for(const [stream,values] of group.rows){const max=maxFor(stream);assert.ok(max);for(const part of values.split('; ')){const m=part.match(/^(\d+)(?: × (\d+))?$/);assert.ok(m&&Number(m[1])<=max&&(!m[2]||Number(m[2])>0));}}
 assert.match(v.panelNote,/not counts of independently confirmed admissions, unique students or success rates/);
 return freeze(v);
}
export const brochureFacts=validateBrochure(read('academic-brochure-facts.v1.json'));
const keys=['record_id','student_name','category_key','exam_year','stream','score','maximum_marks','reported_rank','rank_type','institution','course_attended','course_duration','course_paid_or_free','source'];
// The review reference and digest bind a human-reviewed *public* snapshot, not private evidence.
export function approvedPacket(v){
 assert.ok(exact(v,['schemaVersion','organization','release','records'])&&v.schemaVersion===1&&v.organization==='Sri Raama Educational Institutions'&&Array.isArray(v.records));
 if(v.records.length===0){assert.equal(v.release,null);return {schema_version:1,organization_key:'sri-raama',records:[]};}
 assert.ok(exact(v.release,['reviewReference','recordsSha256'])&&typeof v.release.reviewReference==='string'&&/^[A-Z0-9-]{3,80}$/.test(v.release.reviewReference)&&v.release.recordsSha256===hash(v.records),'Version-bound public approval reference required');
 const records=v.records.map(r=>{
  assert.ok(exact(r,keys),'Only approved public fields may enter this catalogue');
  return {...r,organization_key:'sri-raama',import_batch_id:'sri-raama-historical-v1',schema_version:1,score_inconsistent:false,publication_approved:true,publication_status:'approved',verification_status:'verified',consent_verified:true,academic_evidence_verified:true,duplicate_review_completed:true,course_disclosure_verified:true,post_result_written_consent_verified:true,rank_classification_verified:true};
 });
 const packet={schema_version:1,organization_key:'sri-raama',records};
 const p=plan(packet);assert.equal(p.approvedCount,records.length,'Rejected record in reviewed catalogue; fix source, do not silently omit');
 return packet;
}
export const readApprovedCatalogue=()=>approvedPacket(read('academic-approved-results.v1.json'));
export function publicBrochureDataset(){
 return {schemaVersion:1,organization:brochureFacts.organization,canonicalPage:'https://admissions.tinystepslearning.com/sri-rama/achievements/',attribution:'Institution-published historical brochure facts; not independently verified student totals or current programme outcomes.',sources:brochureFacts.sources,resultPanels:brochureFacts.resultPanels,repeatedPanelEntries:brochureFacts.repeatedPanelEntries,panelNote:brochureFacts.panelNote,ipeResults:brochureFacts.ipeResults,displayedScores:brochureFacts.displayedScores,iitDestinations:brochureFacts.iitDestinations,nitDestinations:brochureFacts.nitDestinations,destinationExamples:brochureFacts.destinationExamples};
}
