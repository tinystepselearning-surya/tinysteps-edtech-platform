import registry from './registry.json' with {type:'json'};
import jee from '../knowledge/jee-main-2026-reference.json' with {type:'json'};
import {allDrafts} from '../content/draft-inventory.ts';
import {chapters as pilot} from './programme.ts';
const expected={mathematics:38,physics:30,chemistry:26,botany:13,zoology:16} as const;
export function validateRegistry(input=registry){
 if(input.referenceCycle!==2026||input.targetCycle!==2027||input.currentCycleVerified!==false||input.publicationReady!==false)throw Error('Historical draft only');
 const ids=new Set<string>(),topics=new Set<string>();
 for(const [subject,count] of Object.entries(expected)){
 const rows=input.chapters.filter(c=>c.subject===subject);
 if(rows.length!==count||new Set(rows.map(c=>c.ordinal)).size!==count||rows.some(c=>c.ordinal<1||c.ordinal>count))throw Error('Invalid subject inventory');
 }
 if(input.chapters.length!==123)throw Error('Unexpected registry size');
 for(const c of input.chapters){
 if(ids.has(c.id)||!c.title.trim()||!c.topics.length||c.review!=='pending-clause-comparison'||c.currentCycle!=='not-verified'||c.publicationReady!==false)throw Error('Invalid chapter');
 ids.add(c.id);
 const streams=c.sourceSections.map(s=>s.stream);
 const required=c.subject==='mathematics'?['engineering']:['botany','zoology'].includes(c.subject)?['agriculture-pharmacy']:['engineering','agriculture-pharmacy'];
 if(streams.length!==required.length||!required.every(s=>streams.includes(s)))throw Error('Wrong stream anchors');
 for(const t of c.topics){if(topics.has(t.id)||!t.id.startsWith(c.id+'-c')||!t.title.trim()||t.review!=='draft')throw Error('Invalid concept');topics.add(t.id);}
 for(const r of c.reuseCandidates){
 if(r.programme==='jee-main'&&'conceptId' in r){const concept=jee.concepts.find(x=>x.id===r.conceptId);if(!concept||concept.subject!==c.subject||!r.unitIds?.length||r.unitIds.some(u=>!jee.mappings.some(m=>m.unitId===u&&m.conceptId===r.conceptId)))throw Error('Unknown JEE mapping');}
 else if(r.programme==='neet-ug'&&'chapterId' in r){if(!['botany','zoology'].includes(c.subject)||!r.chapterId||!r.conceptIds?.length||r.commit!=='ef13a482e197836dc2397a0455214cc42144d4c4')throw Error('Invalid pinned NEET candidate');}
 else throw Error('Unknown reuse source');
 }
 }
 for(const p of pilot)if(!input.chapters.some(c=>c.id===p.id&&c.subject===p.subject))throw Error('Pilot linkage missing');
 return structuredClone(input);
}
export function reuseInventory(){
 const data=validateRegistry();
 return data.chapters.map(c=>{
 const ids=new Set(c.reuseCandidates.flatMap(r=>r.programme==='jee-main'&&'conceptId' in r?[r.conceptId]:[]));
 const drafts=allDrafts.filter(d=>d.conceptIds.some(id=>ids.has(id)));
 const neetIds=[...new Set(c.reuseCandidates.flatMap(r=>r.programme==='neet-ug'&&'resourceIds' in r?r.resourceIds:[]))].sort();
 return {chapterId:c.id,subject:c.subject,jeeLessonIds:drafts.filter(d=>d.body.kind==='lesson').map(d=>d.id).sort(),jeeQuestionIds:drafts.filter(d=>d.body.kind==='question'&&d.body.answer?.type==='single-choice').map(d=>d.id).sort(),neetDraftResourceIds:neetIds,status:c.reuseCandidates.length?'candidate-only':'new-authoring-required',review:'pending',publicationReady:false};
 });
}
export function reconciliationQueue(){return validateRegistry().chapters.map(c=>({chapterId:c.id,referenceCycle:2026,targetCycle:2027,status:'awaiting-official-2027-document',clauseReview:'pending',facultyReview:'pending',publicationReady:false}));}
