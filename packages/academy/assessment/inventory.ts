import type {Reference,Subject} from '../knowledge/registry';
import type {DraftInput,Question} from '../content/library';
import {difficulties} from './blueprint.ts';
const subjects=['mathematics','physics','chemistry'] as const;
const types=['single-choice','numeric'] as const;
type Item={id:string;subject:Subject;conceptIds:readonly string[];difficulty:Question['difficulty'];type:Question['answer']['type']};
function require(ok:unknown,message:string):asserts ok{if(!ok)throw Error(message);}
function counts(items:readonly Item[]){return {total:items.length,difficulty:Object.fromEntries(difficulties.map(d=>[d,items.filter(q=>q.difficulty===d).length])) as Record<Question['difficulty'],number>,types:Object.fromEntries(types.map(t=>[t,items.filter(q=>q.type===t).length])) as Record<Question['answer']['type'],number>};}
export function inventoryCoverage(reference:Reference,drafts:readonly DraftInput[]){
 const concepts=new Map(reference.concepts.map(c=>[c.id,c])),unitIds=new Set(reference.units.map(u=>u.id)),seen=new Set<string>(),items:Item[]=[];
 const byUnit=new Map<string,Set<string>>();
 for(const m of reference.mappings){require(unitIds.has(m.unitId)&&concepts.has(m.conceptId),'Invalid inventory mapping');const ids=byUnit.get(m.unitId)||new Set<string>();ids.add(m.conceptId);byUnit.set(m.unitId,ids);}
 for(const d of drafts){require(!seen.has(d.id),'Duplicate draft ID');seen.add(d.id);if(d.body.kind!=='question')continue;const subject=concepts.get(d.conceptIds[0])?.subject;require(subject&&d.conceptIds.every(id=>concepts.get(id)?.subject===subject),'Invalid question concept linkage');require(difficulties.includes(d.body.difficulty)&&types.includes(d.body.answer.type),'Invalid question classification');items.push({id:d.id,subject,conceptIds:[...new Set(d.conceptIds)],difficulty:d.body.difficulty,type:d.body.answer.type});}
 const units=reference.units.map(u=>{const ids=byUnit.get(u.id)||new Set<string>(),pool=items.filter(q=>q.subject===u.subject&&q.conceptIds.some(id=>ids.has(id)));const rows=[...ids].map(id=>({id,title:concepts.get(id)!.title,...counts(pool.filter(q=>q.conceptIds.includes(id)))}));return {id:u.id,title:u.title,subject:u.subject,...counts(pool),concepts:rows,covered:rows.filter(c=>c.total>0).length};});
 const conceptRows=reference.concepts.map(c=>({id:c.id,title:c.title,subject:c.subject,...counts(items.filter(q=>q.conceptIds.includes(c.id)))}));
 return {cycle:reference.cycle,items,total:counts(items),subjects:subjects.map(subject=>({subject,...counts(items.filter(q=>q.subject===subject))})),units,concepts:conceptRows,publicationReady:false as const};
}
export function inventoryTargets(report:ReturnType<typeof inventoryCoverage>,chapterMinimum:number,conceptMinimum:number){
 require(Number.isSafeInteger(chapterMinimum)&&chapterMinimum>=1&&chapterMinimum<=30&&Number.isSafeInteger(conceptMinimum)&&conceptMinimum>=1&&conceptMinimum<=10,'Invalid planning targets');
 return {units:report.units.map(u=>({...u,shortfall:Math.max(0,chapterMinimum-u.total),missingDifficulty:difficulties.filter(d=>!u.difficulty[d]),missingTypes:types.filter(t=>!u.types[t]),underTargetConcepts:u.concepts.filter(c=>c.total<conceptMinimum).map(c=>({...c,shortfall:conceptMinimum-c.total}))})),concepts:report.concepts.map(c=>({...c,shortfall:Math.max(0,conceptMinimum-c.total)}))};
}
// Count feasibility only, not a test blueprint, publication decision or claim of exam equivalence.
export function responseMixCapacity(report:ReturnType<typeof inventoryCoverage>,mcqPerSubject:number,numericPerSubject:number){
 require([mcqPerSubject,numericPerSubject].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=100)&&mcqPerSubject+numericPerSubject>0,'Invalid response mix');
 const rows=report.subjects.map(s=>({subject:s.subject,mcqAvailable:s.types['single-choice'],numericAvailable:s.types.numeric,mcqShortfall:Math.max(0,mcqPerSubject-s.types['single-choice']),numericShortfall:Math.max(0,numericPerSubject-s.types.numeric)}));
 return {requested:3*(mcqPerSubject+numericPerSubject),rows,feasible:rows.every(r=>!r.mcqShortfall&&!r.numericShortfall),disjointForms:Math.min(...rows.map(r=>Math.min(mcqPerSubject?Math.floor(r.mcqAvailable/mcqPerSubject):Infinity,numericPerSubject?Math.floor(r.numericAvailable/numericPerSubject):Infinity))),publicationReady:false as const};
}
