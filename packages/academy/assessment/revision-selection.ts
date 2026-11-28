import type {Reference,Subject} from '../knowledge/registry';
import type {DraftInput,Question} from '../content/library';
import type {SessionRecord} from './performance';
import {prerequisitePath} from './prerequisite-diagnostic.ts';
export const revisionModes=['mixed','retry','reinforce','foundations','extend'] as const;
type Mode=typeof revisionModes[number];
type Difficulty=Question['difficulty'];
type Outcome='correct'|'incorrect'|'blank';
type Item={id:string;title:string;subject:Subject;difficulty:Difficulty;conceptIds:string[]};
type Reason='retry-incorrect'|'attempt-blank'|'unseen-related'|'unseen-prerequisite'|'unseen-higher-difficulty';
const rank={foundation:0,application:1,challenge:2};
function require(ok:unknown,message:string):asserts ok{if(!ok)throw Error(message);}
export function planRevision(reference:Reference,drafts:readonly DraftInput[],history:readonly SessionRecord[],options:{mode:Mode;limit:number;subject?:Subject;difficulty?:Difficulty}){
 require(revisionModes.includes(options.mode)&&Number.isSafeInteger(options.limit)&&options.limit>=1&&options.limit<=30&&(!options.subject||['mathematics','physics','chemistry'].includes(options.subject))&&(!options.difficulty||Object.hasOwn(rank,options.difficulty)),'Invalid revision configuration');
 const concepts=new Map(reference.concepts.map(c=>[c.id,c])),seen=new Set<string>(),items:Item[]=[];
 for(const d of drafts){require(!seen.has(d.id)&&d.conceptIds.length>0,'Invalid or duplicate draft');seen.add(d.id);const subject=concepts.get(d.conceptIds[0])?.subject;require(subject&&d.conceptIds.every(id=>concepts.get(id)?.subject===subject),'Invalid revision concept');if(d.body.kind==='question'){require(Object.hasOwn(rank,d.body.difficulty),'Invalid difficulty');items.push({id:d.id,title:d.title,subject,difficulty:d.body.difficulty,conceptIds:[...new Set(d.conceptIds)].sort()});}}
 const latest=new Map<string,Outcome>();
 for(const s of history)for(const r of s.result.items){require(['correct','incorrect','blank'].includes(r.outcome),'Invalid response evidence');if(r.version===1)latest.set(r.id,r.outcome);else latest.delete(r.id);}
 const unresolved=new Map<string,{incorrect:number;blank:number}>(),correctLevel=new Map<string,number>();
 for(const q of items){const outcome=latest.get(q.id);for(const id of q.conceptIds){if(outcome==='incorrect'||outcome==='blank'){const n=unresolved.get(id)||{incorrect:0,blank:0};n[outcome]++;unresolved.set(id,n);}else if(outcome==='correct')correctLevel.set(id,Math.max(correctLevel.get(id)??-1,rank[q.difficulty]));}}
 const prerequisites=new Map<string,Set<string>>();
 for(const id of unresolved.keys())for(const c of prerequisitePath(reference,id))if(c.id!==id){const links=prerequisites.get(c.id)||new Set<string>();links.add(id);prerequisites.set(c.id,links);}
 type Suggestion=Item&{reason:Reason;relatedConceptIds:string[];targetConceptIds:string[];priority:number};
 const buckets:Record<Reason,Suggestion[]>={'retry-incorrect':[],'attempt-blank':[],'unseen-related':[],'unseen-prerequisite':[],'unseen-higher-difficulty':[]};
 const weight=(ids:string[])=>ids.reduce((n,id)=>{const x=unresolved.get(id);return n+(x?2*x.incorrect+x.blank:0);},0);
 for(const q of items){
  if(options.subject&&q.subject!==options.subject||options.difficulty&&q.difficulty!==options.difficulty)continue;
  const outcome=latest.get(q.id),related=q.conceptIds.filter(id=>unresolved.has(id)),foundations=q.conceptIds.filter(id=>prerequisites.has(id)),targets=[...new Set(foundations.flatMap(id=>[...prerequisites.get(id)!]))].sort(),extension=q.conceptIds.filter(id=>!unresolved.has(id)&&correctLevel.has(id)&&rank[q.difficulty]===correctLevel.get(id)!+1);
  function add(reason:Reason,relatedConceptIds:string[],targetConceptIds=relatedConceptIds){buckets[reason].push({...q,reason,relatedConceptIds,targetConceptIds,priority:weight(targetConceptIds)});}
  if(outcome==='incorrect')add('retry-incorrect',related);else if(outcome==='blank')add('attempt-blank',related);else if(!outcome){if(related.length)add('unseen-related',related);if(foundations.length)add('unseen-prerequisite',foundations,targets);if(extension.length&&related.length===0)add('unseen-higher-difficulty',extension);}
 }
 for(const b of Object.values(buckets))b.sort((a,b)=>b.priority-a.priority||rank[a.difficulty]-rank[b.difficulty]||a.id.localeCompare(b.id));
 const sequences:Record<Mode,Reason[]>={mixed:['retry-incorrect','unseen-related','attempt-blank','unseen-prerequisite'],retry:['retry-incorrect','attempt-blank'],reinforce:['unseen-related'],foundations:['unseen-prerequisite'],extend:['unseen-higher-difficulty']};
 const order=sequences[options.mode],selected:Suggestion[]=[],used=new Set<string>();
 while(selected.length<options.limit){let added=false;for(const reason of order){if(selected.length===options.limit)break;const q=buckets[reason].find(x=>!used.has(x.id));if(q){selected.push(q);used.add(q.id);added=true;}}if(!added)break;}
 const available=new Set(order.flatMap(r=>buckets[r].map(q=>q.id))).size;
 return structuredClone({items:selected,available,requested:options.limit,shortfall:Math.max(0,options.limit-selected.length),unresolvedConcepts:unresolved.size,masteryEstablished:false as const,publicationReady:false as const});
}
