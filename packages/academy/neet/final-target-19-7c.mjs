import {historicalNeetSharedRecords} from './integration-shared-cohort.mjs';
import registry from './registry.json' with {type:'json'};
import p from './depth-physics-19-7c-target.json' with {type:'json'};
import c from './depth-chemistry-19-7c-target.json' with {type:'json'};
import b1 from './depth-biology-19-7c-target-a.json' with {type:'json'};
import b2 from './depth-biology-19-7c-target-b.json' with {type:'json'};
import {newDepthInventory,validateNewDepth,mockReadinessAudit,allocateOfflineBlueprints} from './mock-readiness.mjs';
import {gapInventory} from './gap-closure.mjs';
import {capacityBatches,capacityInventory,depthDiagram,unitRevision} from './capacity-19-7c.mjs';
import {biologyDraft} from './biology-inventory.mjs';
import {depthInventory} from './depth-review.mjs';
import {auditSharedCandidates} from './shared-candidate-audit.mjs';
export {depthDiagram,unitRevision};
const prior=[...newDepthInventory(),...gapInventory(),...capacityInventory()],newBatches=[p,c,b1,b2],batches=[...capacityBatches(),...newBatches];
const all=validateNewDepth([{schemaVersion:1,referenceCycle:2026,questions:prior},...newBatches]),extra=all.slice(prior.length);
const phase=[...capacityInventory(),...extra],units=new Map(registry.units.map(u=>[u.id,u])),chapters=new Map(registry.chapters.map(c=>[c.id,c]));
const require=(ok,msg)=>{if(!ok)throw Error(msg)};
export function finalTargetInventory(){return structuredClone(phase)}
export function finalDepthCount(){return all.length}
export function finalDepthQuestions(subject,unitId,chapterId){
 require(['physics','chemistry','biology'].includes(subject),'Unknown subject');
 if(unitId!==undefined)require(units.get(unitId)?.subject===subject,'Invalid unit');
 if(chapterId!==undefined)require(subject==='biology'&&chapters.has(chapterId)&&(!unitId||chapters.get(chapterId).unitId===unitId),'Invalid chapter');
 return all.filter(q=>q.subject===subject&&(!unitId||q.unitId===unitId)&&(!chapterId||q.chapterId===chapterId)).map(({correct,choices,...q})=>({...structuredClone(q),choices:choices.map(c=>c.text)}));
}
export function finalDepthFeedback(id,index){
 const q=all.find(x=>x.id===id);require(q&&Number.isInteger(index)&&index>=0&&index<4,'Invalid response');return {correct:index===q.correct,correctIndex:q.correct,choices:structuredClone(q.choices),publicationReady:false}
}
export function finalTargetAudit(sharedRecords){
 const a=mockReadinessAudit(sharedRecords,batches),concepts=new Set(all.map(q=>q.conceptId));
 const coverage=registry.units.map(u=>{const keys=u.reuse?.conceptIds??registry.chapters.filter(c=>c.unitId===u.id).flatMap(c=>c.concepts.map(k=>k.id));return {unitId:u.id,subject:u.subject,represented:keys.filter(k=>concepts.has(k)).length,total:keys.length,missing:keys.filter(k=>!concepts.has(k))}});
 return {...a,increment:{newQuestions:phase.length,optionRationales:4*phase.length,diagramQuestions:16,revisionCards:50},coverage,academicApprovalRequired:true,allTargetQuotasMet:Object.values(a.subjects).every(s=>s.targetGap===0),fivePaperStructuralCapacity:a.structuralPaperCeiling>=5};
}
export function allocateFinalBlueprints(records,count){return allocateOfflineBlueprints(records,count,batches)}
// Cross-source lexical review suggestions, not semantic validation or automatic rejection.
const stop=new Set(['the','a','an','of','in','to','is','are','for','and','which','what','with','does','how','at','by','as','from','its','it','on','this','that','be','can','would']);
const words=s=>new Set(s.normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]+/gu)?.filter(w=>!stop.has(w))??[]);
export function finalLexicalReview(sharedRecords,threshold=.72){
 sharedRecords=historicalNeetSharedRecords(sharedRecords);
 require(Number.isFinite(threshold)&&threshold>=.5&&threshold<=1,'Invalid lexical threshold');
 const audit=finalTargetAudit(sharedRecords),eligible=new Set(audit.rows.map(q=>q.id));
 const sharedAudit=auditSharedCandidates(sharedRecords),source=new Map();for(const r of sharedRecords)if(r?.body?.kind==='question'&&!source.has(r.id))source.set(r.id,r);
 const rows=[
 ...biologyDraft.questions.map(q=>({id:q.id,subject:'biology',stem:q.stem})),
 ...depthInventory().map(q=>({id:q.id,subject:'biology',stem:q.stem})),
 ...all,
 ...sharedAudit.candidates.map(q=>({id:q.id,subject:q.subject,stem:source.get(q.id).body.stem}))
 ].filter(q=>eligible.has(q.id));
 const index=new Map(),hints=[],newIds=new Set(phase.map(q=>q.id));
 for(const q of rows){
  const tokens=words(q.stem),group=index.get(q.subject)??[];
  for(const prev of group){if(!newIds.has(q.id)&&!newIds.has(prev.id))continue;const common=[...tokens].filter(w=>prev.tokens.has(w)).length,union=tokens.size+prev.tokens.size-common,score=union?common/union:0;if(common>=4&&score>=threshold)hints.push({left:prev.id,right:q.id,subject:q.subject,score:Number(score.toFixed(3)),status:'manual-semantic-review-required'})}
  group.push({id:q.id,tokens});index.set(q.subject,group);
 }
 return hints.sort((a,b)=>b.score-a.score||a.left.localeCompare(b.left)||a.right.localeCompare(b.right))
}
