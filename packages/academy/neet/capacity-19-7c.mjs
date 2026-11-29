import registry from './registry.json' with {type:'json'};
import p from './depth-physics-19-7c.json' with {type:'json'};
import c from './depth-chemistry-19-7c.json' with {type:'json'};
import b1 from './depth-biology-19-7c-a.json' with {type:'json'};
import b2 from './depth-biology-19-7c-b.json' with {type:'json'};
import b3 from './depth-biology-19-7c-c.json' with {type:'json'};
import {gapBatches,gapInventory,depthDiagram,unitRevision} from './gap-closure.mjs';
import {newDepthInventory,validateNewDepth,mockReadinessAudit,allocateOfflineBlueprints} from './mock-readiness.mjs';
export {depthDiagram,unitRevision};
const old=[...newDepthInventory(),...gapInventory()],batches=[...gapBatches(),p,c,b1,b2,b3];
const all=validateNewDepth([{schemaVersion:1,referenceCycle:2026,questions:old},p,c,b1,b2,b3]),added=all.slice(old.length);
const units=new Map(registry.units.map(u=>[u.id,u])),chapters=new Map(registry.chapters.map(c=>[c.id,c]));
const require=(ok,msg)=>{if(!ok)throw Error(msg)};
export function capacityInventory(){return structuredClone(added)}
export function capacityBatches(){return structuredClone(batches)}
export function cumulativeDepthCount(){return all.length}
export function capacityQuestions(subject,unitId,chapterId){
 require(['physics','chemistry','biology'].includes(subject),'Unknown subject');
 if(unitId!==undefined)require(units.get(unitId)?.subject===subject,'Invalid unit');
 if(chapterId!==undefined)require(subject==='biology'&&chapters.has(chapterId)&&(!unitId||chapters.get(chapterId).unitId===unitId),'Invalid chapter');
 return all.filter(q=>q.subject===subject&&(!unitId||q.unitId===unitId)&&(!chapterId||q.chapterId===chapterId)).map(({correct,choices,...q})=>({...structuredClone(q),choices:choices.map(c=>c.text)}));
}
export function capacityFeedback(id,index){
 const q=all.find(x=>x.id===id);require(q&&Number.isInteger(index)&&index>=0&&index<4,'Invalid response');return {correct:index===q.correct,correctIndex:q.correct,choices:structuredClone(q.choices),publicationReady:false}
}
export function capacityAudit(sharedRecords){
 const a=mockReadinessAudit(sharedRecords,batches),concepts=new Set(all.map(q=>q.conceptId));
 const coverage=registry.units.map(u=>{const keys=u.reuse?.conceptIds??registry.chapters.filter(c=>c.unitId===u.id).flatMap(c=>c.concepts.map(k=>k.id));return {unitId:u.id,subject:u.subject,represented:keys.filter(k=>concepts.has(k)).length,total:keys.length,missing:keys.filter(k=>!concepts.has(k))}});
 return {...a,increment:{newQuestions:added.length,optionRationales:4*added.length,diagramQuestions:16,revisionCards:50},coverage,academicApprovalRequired:true,allTargetQuotasMet:Object.values(a.subjects).every(s=>s.targetGap===0),fivePaperStructuralCapacity:a.structuralPaperCeiling>=5};
}
export function allocateCapacityBlueprints(records,count){return allocateOfflineBlueprints(records,count,batches)}
// Lexical review hints only. Never mark an item as a semantic duplicate automatically.
const stop=new Set(['the','a','an','of','in','to','is','are','for','and','which','what','with','does','how','at','by','as','from','its','it','on','this','that','be','can','would']);
const words=s=>new Set(s.normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]+/gu)?.filter(w=>!stop.has(w))??[]);
export function lexicalReviewHints(threshold=.72){
 require(Number.isFinite(threshold)&&threshold>=.5&&threshold<=1,'Invalid lexical threshold');
 const index=new Map(),hints=[],newIds=new Set(added.map(q=>q.id));
 for(const q of all){
  const tokens=words(q.stem),group=index.get(q.conceptId)??[];
  for(const prev of group){const common=[...tokens].filter(w=>prev.tokens.has(w)).length,union=new Set([...tokens,...prev.tokens]).size;const score=union?common/union:0;if(common>=4&&score>=threshold&&(newIds.has(q.id)||newIds.has(prev.id)))hints.push({left:prev.id,right:q.id,conceptId:q.conceptId,score:Number(score.toFixed(3)),status:'manual-semantic-review-required'})}
  group.push({id:q.id,tokens});index.set(q.conceptId,group);
 }
 return hints.sort((a,b)=>b.score-a.score||a.left.localeCompare(b.left)||a.right.localeCompare(b.right))
}
