import type {AssessmentResult} from './performance';
type Counts={correct:number;incorrect:number;blank:number;points:number;maximum:number};
const zero=():Counts=>({correct:0,incorrect:0,blank:0,points:0,maximum:0});
const measures=(c:Counts)=>{const total=c.correct+c.incorrect+c.blank,attempted=c.correct+c.incorrect;return {...c,total,attempted,accuracy:attempted?100*c.correct/attempted:null,completion:total?100*attempted/total:null};};
const levels=['foundation','application','challenge'] as const;
const subjects=['mathematics','physics','chemistry'] as const;
export function assessDiagnostics(result:AssessmentResult){
 if(new Set(result.items.map(r=>r.id)).size!==result.items.length)throw Error('Diagnostic evidence mismatch');
 const total=zero(),byDifficulty=new Map(levels.map(d=>[d,zero()])),bySubject=new Map(subjects.map(s=>[s,zero()]));
 const concepts=new Map<string,{conceptId:string;correct:number;incorrect:number;blank:number;questionIds:string[]}>();
 const incorrect:string[]=[],blank:string[]=[];
 for(const r of result.items){
  const q=r;
  if(!Number.isSafeInteger(q.version)||q.version<1||!Number.isSafeInteger(q.revision)||q.revision<1||!byDifficulty.has(q.difficulty)||!bySubject.has(q.subject)||!['correct','incorrect','blank'].includes(r.outcome)||!Number.isSafeInteger(q.rule.correct)||q.rule.correct<1||!Number.isSafeInteger(q.rule.incorrect)||q.rule.incorrect>0||q.rule.blank!==0||r.points!==q.rule[r.outcome])throw Error('Invalid diagnostic evidence');
  for(const c of [total,byDifficulty.get(q.difficulty)!,bySubject.get(q.subject)!]){c[r.outcome]++;c.points+=r.points;c.maximum+=q.rule.correct;}
  if(r.outcome==='incorrect')incorrect.push(q.id);else if(r.outcome==='blank')blank.push(q.id);
  for(const id of new Set(q.conceptIds)){const c=concepts.get(id)||{conceptId:id,correct:0,incorrect:0,blank:0,questionIds:[]};c[r.outcome]++;if(r.outcome!=='correct')c.questionIds.push(q.id);concepts.set(id,c);}
 }
 if(total.points!==result.score||total.maximum!==result.maximum||total.correct!==result.correct||total.incorrect!==result.incorrect||total.blank!==result.blank)throw Error('Diagnostic totals do not reconcile');
 return structuredClone({overview:measures(total),difficulty:levels.map(d=>({difficulty:d,...measures(byDifficulty.get(d)!)})),subjects:subjects.map(s=>({subject:s,...measures(bySubject.get(s)!)})),concepts:[...concepts.values()].map(c=>({...c,attempted:c.correct+c.incorrect,accuracy:c.correct+c.incorrect?100*c.correct/(c.correct+c.incorrect):null})).sort((a,b)=>b.incorrect-a.incorrect||b.blank-a.blank||a.conceptId.localeCompare(b.conceptId)),incorrect,blank,masteryEstablished:false as const});
}
