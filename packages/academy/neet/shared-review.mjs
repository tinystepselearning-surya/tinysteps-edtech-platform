import {auditSharedCandidates} from './shared-candidate-audit.mjs';
import scope from './pcm-unit-scope.json' with {type:'json'};
export function createSharedReview(records){
 const audit=auditSharedCandidates(records),source=new Map();
 for(const r of records)if(r?.body?.kind==='question'&&!source.has(r.id))source.set(r.id,r);
 const rows=audit.candidates.map(c=>{const r=source.get(c.id);return {...c,title:r.title,difficulty:r.body.difficulty,stem:r.body.stem,choices:r.body.answer.choices.map(({id,text})=>({id,text}))}});
 return Object.freeze({
  summary(){return structuredClone({counts:audit.counts,approved:audit.approved,publicationReady:false})},
  units(subject){return structuredClone(scope.units.filter(u=>u.unitId.includes('-'+subject+'-')).map(u=>({...u,candidates:rows.filter(r=>r.unitIds.includes(u.unitId)).length})))},
  questions(unitId){if(!scope.units.some(u=>u.unitId===unitId))throw Error('Unknown unit');return structuredClone(rows.filter(r=>r.unitIds.includes(unitId)))},
  feedback(id,choiceId){const row=rows.find(r=>r.id===id);if(!row||!row.choices.some(c=>c.id===choiceId))throw Error('Invalid shared review response');const q=source.get(id).body;return {correct:q.answer.correctId===choiceId,solution:q.solution,choices:structuredClone(q.answer.choices),correctId:q.answer.correctId,publicationReady:false}}
 });
}
