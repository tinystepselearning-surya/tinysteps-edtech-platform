import type {AssessmentResult} from './performance';
import type {PracticeEngine} from './engine';
import type {Subject} from '../knowledge/registry';
import type {Question} from '../content/library';
type Attempt=ReturnType<PracticeEngine['start']>;
type Counts={correct:number;incorrect:number;blank:number;points:number;maximum:number};
const zero=():Counts=>({correct:0,incorrect:0,blank:0,points:0,maximum:0});
const measures=(c:Counts)=>{const total=c.correct+c.incorrect+c.blank,attempted=c.correct+c.incorrect;return {...c,total,attempted,accuracy:attempted?100*c.correct/attempted:null,completion:total?100*attempted/total:null};};
const levels=['foundation','application','challenge'] as const;
const subjects=['mathematics','physics','chemistry'] as const;
type Evidence={id:string;title:string;subject:Subject;difficulty:Question['difficulty'];conceptIds:readonly string[];version:number;revision:number;maximum:number};
export function attemptEvidence(attempt:Attempt):Evidence[]{return attempt.sections.flatMap(s=>s.items.map(q=>({id:q.id,title:q.title,subject:q.subject,difficulty:q.difficulty,conceptIds:q.conceptIds.slice(),version:q.version,revision:q.revision,maximum:s.rule.correct})));}
export function assessDiagnostics(result:AssessmentResult,evidence:readonly Evidence[]){
 const byId=new Map(evidence.map(q=>[q.id,q]));
 if(byId.size!==evidence.length||result.items.length!==evidence.length||new Set(result.items.map(r=>r.id)).size!==result.items.length)throw Error('Diagnostic evidence mismatch');
 const total=zero(),byDifficulty=new Map(levels.map(d=>[d,zero()])),bySubject=new Map(subjects.map(s=>[s,zero()]));
 const concepts=new Map<string,{conceptId:string;correct:number;incorrect:number;blank:number;questionIds:string[]}>();
 const incorrect:string[]=[],blank:string[]=[];
 for(const r of result.items){
  const q=byId.get(r.id);
  if(!q||q.version!==r.version||!byDifficulty.has(q.difficulty)||!bySubject.has(q.subject)||!['correct','incorrect','blank'].includes(r.outcome)||!Number.isFinite(r.points)||!Number.isSafeInteger(q.maximum)||q.maximum<1)throw Error('Invalid diagnostic evidence');
  for(const c of [total,byDifficulty.get(q.difficulty)!,bySubject.get(q.subject)!]){c[r.outcome]++;c.points+=r.points;c.maximum+=q.maximum;}
  if(r.outcome==='incorrect')incorrect.push(q.id);else if(r.outcome==='blank')blank.push(q.id);
  for(const id of new Set(q.conceptIds)){const c=concepts.get(id)||{conceptId:id,correct:0,incorrect:0,blank:0,questionIds:[]};c[r.outcome]++;if(r.outcome!=='correct')c.questionIds.push(q.id);concepts.set(id,c);}
 }
 if(total.points!==result.score||total.maximum!==result.maximum||total.correct!==result.correct||total.incorrect!==result.incorrect||total.blank!==result.blank)throw Error('Diagnostic totals do not reconcile');
 return structuredClone({overview:measures(total),difficulty:levels.map(d=>({difficulty:d,...measures(byDifficulty.get(d)!)})),subjects:subjects.map(s=>({subject:s,...measures(bySubject.get(s)!)})),concepts:[...concepts.values()].map(c=>({...c,attempted:c.correct+c.incorrect,accuracy:c.correct+c.incorrect?100*c.correct/(c.correct+c.incorrect):null})).sort((a,b)=>b.incorrect-a.incorrect||b.blank-a.blank||a.conceptId.localeCompare(b.conceptId)),incorrect,blank,masteryEstablished:false as const});
}
