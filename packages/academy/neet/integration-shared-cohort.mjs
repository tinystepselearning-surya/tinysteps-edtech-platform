import b0 from './integration-historical-shared/sample-drafts.json' with {type:'json'};
import b1 from './integration-historical-shared/jee-opening-units-drafts.json' with {type:'json'};
import b2 from './integration-historical-shared/jee-second-units-drafts.json' with {type:'json'};
import b3 from './integration-historical-shared/jee-third-units-drafts.json' with {type:'json'};
import b4 from './integration-historical-shared/jee-fourth-units-drafts.json' with {type:'json'};
import b5 from './integration-historical-shared/jee-fifth-units-drafts.json' with {type:'json'};
import b6 from './integration-historical-shared/jee-sixth-units-drafts.json' with {type:'json'};
import b7 from './integration-historical-shared/jee-seventh-units-drafts.json' with {type:'json'};
import b8 from './integration-historical-shared/jee-eighth-units-drafts.json' with {type:'json'};
import b9 from './integration-historical-shared/jee-ninth-units-drafts.json' with {type:'json'};
import b10 from './integration-historical-shared/jee-tenth-units-drafts.json' with {type:'json'};
import b11 from './integration-historical-shared/jee-eleventh-units-drafts.json' with {type:'json'};
import b12 from './integration-historical-shared/jee-twelfth-units-drafts.json' with {type:'json'};
import b13 from './integration-historical-shared/jee-thirteenth-units-drafts.json' with {type:'json'};
import b14 from './integration-historical-shared/jee-fourteenth-units-drafts.json' with {type:'json'};
import b15 from './integration-historical-shared/jee-fifteenth-units-drafts.json' with {type:'json'};
import b16 from './integration-historical-shared/jee-sixteenth-units-drafts.json' with {type:'json'};
import b17 from './integration-historical-shared/jee-seventeenth-units-drafts.json' with {type:'json'};
import b18 from './integration-historical-shared/jee-eighteenth-units-drafts.json' with {type:'json'};
import b19 from './integration-historical-shared/jee-nineteenth-units-drafts.json' with {type:'json'};
import b20 from './integration-historical-shared/jee-twentieth-units-drafts.json' with {type:'json'};
import b21 from './integration-historical-shared/jee-targeted-gap-drafts.json' with {type:'json'};
import b22 from './integration-historical-shared/jee-assessment-depth-drafts.json' with {type:'json'};
import {auditSharedCandidates} from './shared-candidate-audit.mjs';
// Immutable source blobs from NEET 19.8E; 19.9A.2 retains these exact 23 blobs.
// Historical evidence is not re-bound to newer shared questions or promoted to student-facing content.
const sourceSha='3e7273533498f4554ce3880fe02ecf80b5a5cdc8';
const historical=[b0,b1,b2,b3,b4,b5,b6,b7,b8,b9,b10,b11,b12,b13,b14,b15,b16,b17,b18,b19,b20,b21,b22].flat().filter(r=>r?.body?.kind==='question');
const prior=auditSharedCandidates(historical);
const ids=new Set(prior.candidates.map(q=>q.id));
if(ids.size!==151||prior.counts.physics.mappedSingleChoice!==69||prior.counts.chemistry.mappedSingleChoice!==82)throw Error('Historical NEET cohort mismatch');
// Exact serialized comparison for detecting source changes; no browser-incompatible crypto dependency.
const serialized=x=>JSON.stringify(x);
const payload=r=>({id:r.id,conceptIds:r.conceptIds,body:r.body,provenance:r.provenance});
export function historicalNeetSharedRecords(records){
 if(!Array.isArray(records))throw Error('Expected shared draft records');
 const currentIds=new Set(records.filter(r=>r?.body?.kind==='question').map(r=>r.id));
 if([...ids].some(id=>!currentIds.has(id)))throw Error('Incomplete historical shared catalogue');
 return structuredClone(historical);
}
export function integratedSharedCohortReport(records){
 historicalNeetSharedRecords(records);
 const latest=auditSharedCandidates(records),byId=new Map(latest.candidates.map(q=>[q.id,q]));
 const before=new Map(historical.map(q=>[q.id,q])),after=new Map(records.filter(r=>r?.body?.kind==='question').map(q=>[q.id,q]));
 const missing=[...ids].filter(id=>!byId.has(id));
 const changed=[...ids].filter(id=>after.has(id)&&serialized(payload(before.get(id)))!==serialized(payload(after.get(id))));
 const additional=latest.candidates.filter(r=>!ids.has(r.id)).map(r=>({...r,review:'pending-neet-scope-and-faculty-review',eligibleForPublication:false}));
 return {mode:'HISTORICAL_NEET_COHORT_RECONCILIATION',sourceSha,historical:{physics:69,chemistry:82,total:151},currentStructural:{physics:latest.counts.physics.mappedSingleChoice,chemistry:latest.counts.chemistry.mappedSingleChoice,total:latest.candidates.length},missing,changed,additional,facultyApproved:0,publicationAuthorized:false};
}
