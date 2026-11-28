import type {Reference} from '../knowledge/registry';
import type {DraftInput,Question} from '../content/library';
import type {SessionRecord} from './performance';
type Outcome='correct'|'incorrect'|'blank';
type EvidenceStatus='not-assessed'|'unanswered-only'|'correct-evidence'|'incorrect-evidence'|'mixed-evidence';
type Candidate={id:string;difficulty:Question['difficulty'];conceptIds:readonly string[]};
const rank={foundation:0,application:1,challenge:2};
function require(ok:unknown,message:string):asserts ok{if(!ok)throw Error(message);}
export function prerequisitePath(reference:Reference,targetId:string){
 const concepts=new Map(reference.concepts.map(c=>[c.id,c]));require(concepts.size===reference.concepts.length&&concepts.has(targetId),'Unknown or duplicate concept');
 const visited=new Set<string>(),visiting=new Set<string>(),out:Reference['concepts']=[];
 function visit(id:string){require(!visiting.has(id),'Prerequisite cycle');if(visited.has(id))return;const c=concepts.get(id);require(c,'Unknown prerequisite');visiting.add(id);for(const p of [...c.prerequisites].sort())visit(p);visiting.delete(id);visited.add(id);out.push(c);}
 visit(targetId);return structuredClone(out);
}
export function prerequisiteDiagnostic(reference:Reference,drafts:readonly DraftInput[],history:readonly SessionRecord[],targetId:string){
 const path=prerequisitePath(reference,targetId),known=new Map(reference.concepts.map(c=>[c.id,c])),ids=new Set<string>(),questions:Candidate[]=[],lessons:{id:string;conceptIds:readonly string[]}[]=[];
 for(const d of drafts){require(!ids.has(d.id)&&d.conceptIds.length>0&&d.conceptIds.every(id=>known.has(id)),'Invalid diagnostic inventory');ids.add(d.id);if(d.body.kind==='question')questions.push({id:d.id,difficulty:d.body.difficulty,conceptIds:d.conceptIds});else lessons.push({id:d.id,conceptIds:d.conceptIds});}
 // Latest submitted response per item; classification uses the unchanged local bundle.
 const latest=new Map<string,Outcome>();for(const s of history)for(const q of s.result.items){require(['correct','incorrect','blank'].includes(q.outcome),'Invalid outcome');if(q.version===1)latest.set(q.id,q.outcome);else latest.delete(q.id);}
 const selected=new Set<string>(),rows=path.map(c=>{
  const pool=questions.filter(q=>q.conceptIds.includes(c.id)),counts={correct:0,incorrect:0,blank:0,unseen:0};for(const q of pool){const o=latest.get(q.id);if(o)counts[o]++;else counts.unseen++;}
  const status:EvidenceStatus=counts.correct&&counts.incorrect?'mixed-evidence':counts.incorrect?'incorrect-evidence':counts.correct?'correct-evidence':counts.blank?'unanswered-only':'not-assessed';
  // Prefer fresh evidence, then unresolved responses, then previously correct answers.
  // An already selected multi-tag item may cover multiple rows; do not allocate it twice.
  const novelty=(q:Candidate)=>!latest.has(q.id)?0:latest.get(q.id)==='blank'?1:latest.get(q.id)==='incorrect'?2:3;
  const ordered=pool.slice().sort((a,b)=>novelty(a)-novelty(b)||rank[a.difficulty]-rank[b.difficulty]||a.conceptIds.length-b.conceptIds.length||a.id.localeCompare(b.id));
  const existing=ordered.find(q=>selected.has(q.id));
  const candidate=ordered.find(q=>!selected.has(q.id));
  const chosen=existing&&(!candidate||novelty(existing)<=novelty(candidate))?existing:candidate;
  if(chosen)selected.add(chosen.id);
  return {conceptId:c.id,title:c.title,subject:c.subject,isTarget:c.id===targetId,direct:known.get(targetId)!.prerequisites.includes(c.id),...counts,status,questionCount:pool.length,lessonIds:lessons.filter(l=>l.conceptIds.includes(c.id)).map(l=>l.id).sort(),selectedQuestionId:chosen?.id??null};
 });
 return structuredClone({targetId,rows,questionIds:[...selected],uncovered:rows.filter(r=>!r.questionCount).map(r=>r.conceptId),masteryEstablished:false as const,publicationReady:false as const});
}
