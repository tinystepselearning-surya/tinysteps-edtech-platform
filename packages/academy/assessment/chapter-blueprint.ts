import {difficulties,type CatalogueItem,type Mix} from './blueprint.ts';
import type {Reference,Subject} from '../knowledge/registry';
import type {Question} from '../content/library';
type ChapterItem=CatalogueItem&{type:Question['answer']['type']};
type Level=Question['difficulty'];
type Chapter={unitId:string;subject:Subject;conceptIds:readonly string[]};
// Local authoring target, not an NTA chapter weight or calibrated difficulty blueprint.
export function planChapterAssessment<T extends ChapterItem>(items:readonly T[],chapter:Chapter,limit:number,mix:Mix='available',excludedIds:readonly string[]=[]){
 if(!Number.isSafeInteger(limit)||limit<1||limit>30||!['available','balanced',...difficulties].includes(mix)||!chapter.conceptIds.length)throw Error('Invalid chapter blueprint');
 const mapped=new Set(chapter.conceptIds),excluded=new Set(excludedIds),seen=new Set<string>();
 const pool=items.filter(q=>{if(seen.has(q.id))throw Error('Repeated question ID in catalogue');seen.add(q.id);return q.subject===chapter.subject&&!excluded.has(q.id)&&q.conceptIds.some(c=>mapped.has(c));}).slice().sort((a,b)=>a.id.localeCompare(b.id));
 const targets=Array.from({length:limit},(_,i)=>mix==='available'?'any' as const:mix==='balanced'?difficulties[i%3]:mix);
 const selected:T[]=[],used=new Set<string>(),conceptUse=new Map<string,number>(),typeUse=new Map<string,number>(),levelUse=new Map<string,number>();
 const cells:{subject:Subject;difficulty:Level|'any';requested:number;available:number;selected:number}[]=[];
 const hits=(q:T)=>[...new Set(q.conceptIds.filter(c=>mapped.has(c)))];
 const rank=(q:T)=>[hits(q).filter(c=>!conceptUse.has(c)).length,-hits(q).reduce((n,c)=>n+(conceptUse.get(c)||0),0),-(typeUse.get(q.type)||0),-(levelUse.get(q.difficulty)||0)];
 const compare=(a:T,b:T)=>{const ar=rank(a),br=rank(b);for(let i=0;i<ar.length;i++)if(ar[i]!==br[i])return br[i]-ar[i];return a.id.localeCompare(b.id);};
 for(const difficulty of new Set(targets)){
  const requested=targets.filter(x=>x===difficulty).length,candidates=pool.filter(q=>difficulty==='any'||q.difficulty===difficulty);let count=0;
  while(count<requested){const q=candidates.filter(q=>!used.has(q.id)).sort(compare)[0];if(!q)break;selected.push(q);used.add(q.id);count++;for(const c of hits(q))conceptUse.set(c,(conceptUse.get(c)||0)+1);typeUse.set(q.type,(typeUse.get(q.type)||0)+1);levelUse.set(q.difficulty,(levelUse.get(q.difficulty)||0)+1);}
  cells.push({subject:chapter.subject,difficulty,requested,available:candidates.length,selected:count});
 }
 return structuredClone({items:selected,cells,requested:limit,missing:limit-selected.length,complete:selected.length===limit,coverage:{mappedConcepts:mapped.size,coveredConcepts:conceptUse.size,uncoveredConceptIds:[...mapped].filter(c=>!conceptUse.has(c)).sort(),responseTypes:{'single-choice':typeUse.get('single-choice')||0,numeric:typeUse.get('numeric')||0}},publicationReady:false as const});
}
export function chapterBlueprintDirectory<T extends ChapterItem>(reference:Reference,items:readonly T[]){
 return reference.units.map(u=>{const conceptIds=reference.mappings.filter(m=>m.unitId===u.id).map(m=>m.conceptId);const plan=planChapterAssessment(items,{unitId:u.id,subject:u.subject,conceptIds},6,'balanced');return {unitId:u.id,subject:u.subject,title:u.title,questionIds:plan.items.map(q=>q.id),cells:plan.cells,coverage:plan.coverage,requested:plan.requested,missing:plan.missing,complete:plan.complete,publicationReady:false as const};});
}
