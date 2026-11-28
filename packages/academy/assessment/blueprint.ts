import {testSubjects,type TestItem} from './test-centre.ts';
import type {Question} from '../content/library';
import type {Subject} from '../knowledge/registry';
export const difficulties=['foundation','application','challenge'] as const;
type Difficulty=Question['difficulty'];
export type CatalogueItem=TestItem&{difficulty:Difficulty;conceptIds:readonly string[]};
export type Mix='available'|'balanced'|'foundation'|'application'|'challenge';
export type Cell={subject:Subject;difficulty:Difficulty|'any';requested:number;available:number;selected:number};
export function planPartSyllabus<T extends CatalogueItem>(items:readonly T[],allowedIds:readonly string[],limit:number,mix:Mix,excludedIds:readonly string[]=[]){
 if(!Number.isSafeInteger(limit)||limit<3||limit>30||!['available','balanced',...difficulties].includes(mix))throw Error('Invalid assessment configuration');
 const allowed=new Set(allowedIds),excluded=new Set(excludedIds),seen=new Set<string>();
 const pool=items.filter(q=>{if(!allowed.has(q.id)||excluded.has(q.id))return false;if(seen.has(q.id))throw Error('Repeated question ID in catalogue');seen.add(q.id);return true;}).slice().sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
 const quotas=new Map<string,number>();const targets:{subject:Subject;difficulty:Difficulty|'any'}[]=[];
 // Rotate the difficulty offset across successive rounds so each subject sees all three levels.
 for(let i=0;i<limit;i++){const subject=testSubjects[i%3],difficulty=mix==='available'?'any':mix==='balanced'?difficulties[(Math.floor(i/3)+i%3)%3]:mix;targets.push({subject,difficulty});const key=subject+':'+difficulty;quotas.set(key,(quotas.get(key)||0)+1);}
 const selected:T[]=[],used=new Set<string>(),conceptUse=new Map<string,number>();
 const cells:Cell[]=[];
 for(const {subject,difficulty} of targets){
  if(cells.some(c=>c.subject===subject&&c.difficulty===difficulty))continue;
  const requested=quotas.get(subject+':'+difficulty)!;
  const candidates=pool.filter(q=>q.subject===subject&&(difficulty==='any'||q.difficulty===difficulty));
  let count=0;
  for(let i=0;i<requested;i++){
   const score=(q:T)=>q.conceptIds.reduce((n,id)=>n+(conceptUse.get(id)||0),0)/Math.max(1,q.conceptIds.length);
   const q=candidates.filter(q=>!used.has(q.id)).sort((a,b)=>score(a)-score(b)||(a.id<b.id?-1:a.id>b.id?1:0))[0];
   if(!q)break;selected.push(q);used.add(q.id);count++;for(const id of new Set(q.conceptIds))conceptUse.set(id,(conceptUse.get(id)||0)+1);
  }
  cells.push({subject,difficulty,requested,available:candidates.length,selected:count});
 }
 return structuredClone({items:selected,cells,requested:limit,complete:selected.length===limit,missing:limit-selected.length,publicationReady:false as const});
}

// Concept-targeted tests are exact, not padded with questions from unrelated concepts.
// A selected question can carry additional concept tags; it must include the requested concept.
export function planConceptAssessment<T extends CatalogueItem>(items:readonly T[],allowedIds:readonly string[],subject:Subject,conceptId:string,limit:number,mix:Mix,excludedIds:readonly string[]=[]){
 if(!testSubjects.includes(subject)||typeof conceptId!=='string'||!conceptId.trim()||conceptId.trim()!==conceptId||!Number.isSafeInteger(limit)||limit<1||limit>30||!['available','balanced',...difficulties].includes(mix))throw Error('Invalid concept assessment configuration');
 const allowed=new Set(allowedIds),excluded=new Set(excludedIds),seen=new Set<string>();
 const pool=items.filter(q=>{if(!allowed.has(q.id)||excluded.has(q.id)||q.subject!==subject||!q.conceptIds.includes(conceptId))return false;if(seen.has(q.id))throw Error('Repeated question ID in catalogue');seen.add(q.id);return true;}).slice().sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
 const targets=Array.from({length:limit},(_,i)=>mix==='available'?'any' as const:mix==='balanced'?difficulties[i%3]:mix);
 const cells:Cell[]=[],selected:T[]=[];
 for(const difficulty of new Set(targets)){
  const requested=targets.filter(d=>d===difficulty).length;
  const candidates=pool.filter(q=>difficulty==='any'||q.difficulty===difficulty);
  const chosen=candidates.slice(0,requested);
  selected.push(...chosen);cells.push({subject,difficulty,requested,available:candidates.length,selected:chosen.length});
 }
 return structuredClone({items:selected,cells,requested:limit,complete:selected.length===limit,missing:limit-selected.length,publicationReady:false as const});
}
// Exclusion is session-local and explicit: all completed timed tests, not just the latest.
export function completedTimedQuestionIds(history:readonly {source:'practice'|'timed-test';result:{items:readonly {id:string}[]}}[]){
 return [...new Set(history.filter(s=>s.source==='timed-test').flatMap(s=>s.result.items.map(q=>q.id)))].sort();
}
