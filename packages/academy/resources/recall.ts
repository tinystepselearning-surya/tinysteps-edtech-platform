import type {FormulaEntry} from './revision.ts';
import type {Reference,Subject} from '../knowledge/registry';
import type {DraftInput} from '../content/library';
import type {SessionRecord} from '../assessment/performance';
import {latestCompatibleResponses,type QuestionReference} from '../assessment/response-evidence.ts';
export type RecallRating='revisit'|'recalled';
export type RecallRatings=Readonly<Record<string,RecallRating>>;
export type RecallCard={id:string;unitId:string;subject:Subject;kind:'formula'|'concept';front:string;back:string;condition:string;conceptId?:string};
type ConceptCard={id:string;conceptId:string;unitId:string;front:string;back:string;condition:string};
export function buildRecallDeck(formulas:readonly FormulaEntry[],conceptCards:readonly ConceptCard[],reference:Reference):RecallCard[]{
 const units=new Map(reference.units.map(u=>[u.id,u])),concepts=new Map(reference.concepts.map(c=>[c.id,c]));
 const cards:RecallCard[]=[...formulas.map(f=>({id:'formula:'+f.id,unitId:f.unitId,subject:f.subject,kind:'formula' as const,front:'Recall: '+f.title,back:f.expression,condition:f.condition})),...conceptCards.map(c=>{
 const subject=concepts.get(c.conceptId)?.subject;if(!subject||!reference.mappings.some(m=>m.unitId===c.unitId&&m.conceptId===c.conceptId))throw Error('Invalid concept recall mapping');
 return {...c,id:'concept:'+c.id,subject,kind:'concept' as const};
 })];
 if(new Set(cards.map(c=>c.id)).size!==cards.length||cards.some(c=>units.get(c.unitId)?.subject!==c.subject||![c.front,c.back,c.condition].every(s=>s.trim().length>0)))throw Error('Invalid recall catalogue');
 return cards;
}
export function recallPriorities(reference:Reference,drafts:readonly DraftInput[],history:readonly SessionRecord[],current:readonly QuestionReference[]){
 const latest=latestCompatibleResponses(history,current),concepts=new Set<string>(),units=new Set<string>();
 for(const d of drafts)if(d.body.kind==='question'&&latest.get(d.id)==='incorrect')for(const id of d.conceptIds){concepts.add(id);for(const m of reference.mappings)if(m.conceptId===id)units.add(m.unitId);}
 return {concepts,units};
}
export function recallQueue(cards:readonly RecallCard[],ratings:RecallRatings,priority:ReturnType<typeof recallPriorities>,filter:{subject?:Subject;unitId?:string;kind?:RecallCard['kind'];mode:'all'|'unreviewed'|'revisit'}){
 const reason=(c:RecallCard)=>c.conceptId&&priority.concepts.has(c.conceptId)?'concept-error':priority.units.has(c.unitId)?'chapter-error':'none';
 const weight=(c:RecallCard)=> (ratings[c.id]==='revisit'?8:ratings[c.id]==='recalled'?0:4)+(reason(c)==='concept-error'?2:reason(c)==='chapter-error'?1:0);
 return cards.filter(c=>(!filter.subject||c.subject===filter.subject)&&(!filter.unitId||c.unitId===filter.unitId)&&(!filter.kind||c.kind===filter.kind)&&(filter.mode==='all'||(filter.mode==='unreviewed'?!ratings[c.id]:ratings[c.id]==='revisit'))).map(c=>({...c,priorityReason:reason(c)})).sort((a,b)=>weight(b)-weight(a)||a.id.localeCompare(b.id));
}
export function rateRecall(cards:readonly RecallCard[],ratings:RecallRatings,id:string,rating:RecallRating):RecallRatings{
 if(!cards.some(c=>c.id===id)||!['recalled','revisit'].includes(rating))throw Error('Invalid recall rating');
 return {...ratings,[id]:rating};
}
