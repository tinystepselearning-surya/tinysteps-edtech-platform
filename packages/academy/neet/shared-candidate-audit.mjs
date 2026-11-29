import registry from './registry.json' with {type:'json'};
// Structural candidate screening only: this does not grant academic or publication approval.
export function auditSharedCandidates(records){
 if(!Array.isArray(records))throw Error('Expected shared draft records');
 const maps=new Map();
 for(const u of registry.units.filter(u=>u.reuse))for(const c of u.reuse.conceptIds){const list=maps.get(c)??[];list.push(u.id);maps.set(c,list)}
 const counts={physics:{mappedSingleChoice:0,numericExcluded:0,invalid:0},chemistry:{mappedSingleChoice:0,numericExcluded:0,invalid:0},unmappedOrOther:0,duplicateIds:0};
 const ids=new Set(),candidates=[];const norm=s=>s.trim().normalize('NFC').toLowerCase().replace(/\s+/g,' ');
 for(const row of records){
  if(row?.body?.kind!=='question')continue;
  if(typeof row.id!=='string'||ids.has(row.id)){counts.duplicateIds++;continue}ids.add(row.id);
  const concepts=row.conceptIds;
  if(!Array.isArray(concepts)||!concepts.length||new Set(concepts).size!==concepts.length||!concepts.every(c=>maps.has(c))){counts.unmappedOrOther++;continue}
  const mapped=[...new Set(concepts.flatMap(c=>maps.get(c)))],subjects=new Set(mapped.map(id=>id.split('-')[1]));
  if(subjects.size!==1){counts.unmappedOrOther++;continue}
  const subject=[...subjects][0],bucket=counts[subject];if(!bucket){counts.unmappedOrOther++;continue}
  const a=row.body.answer;
  if(a?.type==='numeric'){bucket.numericExcluded++;continue}
  if(a?.type!=='single-choice'||!Array.isArray(a.choices)||a.choices.length!==4||!a.choices.every(c=>typeof c?.id==='string'&&typeof c.text==='string'&&c.text.trim()&&typeof c.rationale==='string'&&c.rationale.trim())||new Set(a.choices.map(c=>c.id)).size!==4||new Set(a.choices.map(c=>norm(c.text))).size!==4||!a.choices.some(c=>c.id===a.correctId)||typeof row.body.stem!=='string'||!row.body.stem.trim()||typeof row.body.solution!=='string'||!row.body.solution.trim()||row.provenance?.kind!=='original-draft'||row.provenance.referenceCycle!==2026){bucket.invalid++;continue}
  bucket.mappedSingleChoice++;candidates.push({id:row.id,subject,unitIds:mapped,conceptIds:concepts.slice(),review:'pending-neet-scope-and-faculty-review',eligibleForPublication:false});
 }
 return {counts,candidates,approved:{physics:0,chemistry:0},publicationReady:false};
}
