import registry from './registry.json' with {type:'json'};
import p from './depth-physics-19-7b.json' with {type:'json'};
import c from './depth-chemistry-19-7b.json' with {type:'json'};
import b1 from './depth-biology-19-7b-a.json' with {type:'json'};
import b2 from './depth-biology-19-7b-b.json' with {type:'json'};
import visual from './depth-diagrams-19-7b.json' with {type:'json'};
import revision from './unit-revision-19-7b.json' with {type:'json'};
import {newDepthInventory,validateNewDepth,mockReadinessAudit,allocateOfflineBlueprints} from './mock-readiness.mjs';
const batches=[p,c,b1,b2,visual],prior=newDepthInventory();
const all=validateNewDepth([{schemaVersion:1,referenceCycle:2026,questions:prior},...batches]);
const added=all.slice(prior.length),units=new Map(registry.units.map(u=>[u.id,u])),chapters=new Map(registry.chapters.map(c=>[c.id,c]));
const require=(ok,msg)=>{if(!ok)throw Error(msg)};
export function validateDiagrams(diagrams,questions){
 require(Array.isArray(diagrams),'Invalid diagrams');const ids=new Set(questions.map(q=>q.id)),seen=new Set();
 const fields={line:['x1','y1','x2','y2'],rect:['x','y','width','height'],circle:['cx','cy','r'],text:['x','y'],path:[]};
 for(const d of diagrams){
  require(ids.has(d.questionId)&&!seen.has(d.questionId),'Invalid diagram question link');seen.add(d.questionId);
  require(typeof d.title==='string'&&d.title.trim()&&typeof d.alt==='string'&&d.alt.trim()&&Array.isArray(d.elements)&&d.elements.length>0&&d.elements.length<=80,'Missing diagram content');
  for(const e of d.elements){
   require(Object.hasOwn(fields,e.kind),'Invalid diagram element');
   const extra=e.kind==='text'?['text']:e.kind==='path'?['d']:[];
   require(Object.keys(e).every(k=>['kind',...fields[e.kind],...extra].includes(k)),'Unexpected diagram attribute');
   require(fields[e.kind].every(k=>Number.isFinite(e[k])&&e[k]>=0&&e[k]<=320),'Invalid diagram coordinates');
   if(e.kind==='text')require(typeof e.text==='string'&&e.text.length>0&&e.text.length<=100,'Invalid diagram label');
   if(e.kind==='path')require(typeof e.d==='string'&&e.d.length<=500&&/^[MmLlHhVvCcSsQqTtAaZz0-9.,\s+\-]+$/.test(e.d),'Invalid path');
  }
 }return structuredClone(diagrams)
}
const diagrams=validateDiagrams(visual.diagrams,visual.questions);
require(revision.schemaVersion===1&&revision.referenceCycle===2026&&revision.cards.length===units.size&&new Set(revision.cards.map(c=>c.unitId)).size===units.size&&revision.cards.every(c=>units.has(c.unitId)&&['title','rule','example','trap'].every(k=>typeof c[k]==='string'&&c[k].trim())&&c.status==='draft'&&c.publicationReady===false),'Invalid unit revision catalogue');
export function unitRevision(unitId){require(units.has(unitId),'Unknown unit');return structuredClone(revision.cards.find(c=>c.unitId===unitId))}
export function gapInventory(){return structuredClone(added)}
export function gapBatches(){return structuredClone(batches)}
export function expandedDepthQuestions(subject,unitId,chapterId){
 require(['physics','chemistry','biology'].includes(subject),'Unknown subject');
 if(unitId!==undefined)require(units.get(unitId)?.subject===subject,'Invalid unit');
 if(chapterId!==undefined)require(subject==='biology'&&chapters.has(chapterId)&&(!unitId||chapters.get(chapterId).unitId===unitId),'Invalid chapter');
 return all.filter(q=>q.subject===subject&&(!unitId||q.unitId===unitId)&&(!chapterId||q.chapterId===chapterId)).map(({correct,choices,...q})=>({...structuredClone(q),choices:choices.map(c=>c.text)}))
}
export function expandedDepthFeedback(id,index){
 const q=all.find(x=>x.id===id);require(q&&Number.isInteger(index)&&index>=0&&index<4,'Invalid response');return {correct:index===q.correct,correctIndex:q.correct,choices:structuredClone(q.choices),publicationReady:false}
}
export function depthDiagram(id){const d=diagrams.find(x=>x.questionId===id);return d?structuredClone(d):null}
export function gapReadinessAudit(sharedRecords){
 const a=mockReadinessAudit(sharedRecords,batches);
 const originalConcepts=new Set(all.map(q=>q.conceptId));
 return {...a,increment:{newQuestions:added.length,diagramQuestions:diagrams.length,optionRationales:added.length*4,revisionCards:revision.cards.length},unitCoverage:registry.units.map(u=>{const rows=all.filter(q=>q.unitId===u.id),concepts=u.reuse?.conceptIds??registry.chapters.filter(c=>c.unitId===u.id).flatMap(c=>c.concepts.map(k=>k.id));return {unitId:u.id,subject:u.subject,originalDepthQuestions:rows.length,representedConcepts:concepts.filter(k=>originalConcepts.has(k)).length,totalConcepts:concepts.length,missingOriginalDepthConceptIds:concepts.filter(k=>!originalConcepts.has(k))}})}
}
export function allocateGapBlueprints(records,count){return allocateOfflineBlueprints(records,count,batches)}
