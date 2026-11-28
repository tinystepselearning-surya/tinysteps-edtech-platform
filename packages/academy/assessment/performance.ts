import type {PracticeEngine} from './engine';
import type {Subject} from '../knowledge/registry';
export type AssessmentResult=ReturnType<PracticeEngine['submit']>;
export type SessionRecord={key:string;source:'practice'|'timed-test';title:string;result:AssessmentResult};
export type LessonView={lessonId:string;step:number;total:number};
export type QuestionInfo={id:string;subject:Subject;title:string;conceptIds:readonly string[]};
export function recordSession(history:readonly SessionRecord[],entry:SessionRecord):SessionRecord[]{
 if(history.some(x=>x.key===entry.key))return history.slice();
 return [...history,structuredClone(entry)];
}
export function recordLessonView(history:readonly LessonView[],entry:LessonView):LessonView[]{
 if(!Number.isSafeInteger(entry.step)||!Number.isSafeInteger(entry.total)||entry.total<1||entry.step<1||entry.step>entry.total)throw Error('Invalid lesson step');
 return history.some(x=>x.lessonId===entry.lessonId&&x.step===entry.step&&x.total===entry.total)?history.slice():[...history,{...entry}];
}
type Counts={correct:number;incorrect:number;blank:number};
const zero=():Counts=>({correct:0,incorrect:0,blank:0});
const accuracy=(c:Counts)=>c.correct+c.incorrect?100*c.correct/(c.correct+c.incorrect):null;
export function summarizePerformance(history:readonly SessionRecord[],metadata:readonly QuestionInfo[],views:readonly LessonView[]){
 const info=new Map(metadata.map(q=>[q.id,q])),subjects=(['mathematics','physics','chemistry'] as const).map(subject=>({subject,...zero(),score:0}));
 const concepts=new Map<string,Counts>(),latest=new Map<string,{item:AssessmentResult['items'][number];sessionKey:string}>();
 let score=0,maximum=0;const total=zero();
 for(const s of history){const r=s.result;score+=r.score;maximum+=r.maximum;for(const row of r.items){total[row.outcome]++;const q=info.get(row.id);const subject=subjects.find(x=>x.subject===q?.subject);if(subject){subject[row.outcome]++;subject.score+=row.points;}latest.set(row.id,{item:row,sessionKey:s.key});}for(const x of r.conceptEvidence){const v=concepts.get(x.conceptId)||zero();v.correct+=x.correct;v.incorrect+=x.incorrect;v.blank+=x.blank;concepts.set(x.conceptId,v);}}
 const missed=[...latest.values()].filter(x=>x.item.outcome!=='correct').map(x=>({...x,metadata:info.get(x.item.id)}));
 const revisionCounts=new Map<string,{incorrect:number;blank:number}>();
 for(const x of missed)for(const id of x.metadata?.conceptIds||[]){const v=revisionCounts.get(id)||{incorrect:0,blank:0};if(x.item.outcome==='incorrect')v.incorrect++;else v.blank++;revisionCounts.set(id,v);}
 const lessonIds=new Set(views.map(v=>v.lessonId));
 const lessonProgress=[...lessonIds].map(lessonId=>{const rows=views.filter(v=>v.lessonId===lessonId),total=rows[rows.length-1].total,seen=new Set(rows.filter(r=>r.total===total).map(r=>r.step)).size;return {lessonId,seen,total,allViewed:seen===total};});
 return structuredClone({sessions:history.length,...total,score,maximum,accuracy:accuracy(total),subjects:subjects.map(s=>({...s,accuracy:accuracy(s)})),concepts:[...concepts].map(([conceptId,c])=>({conceptId,...c,accuracy:accuracy(c)})),missed,revision:[...revisionCounts].map(([conceptId,c])=>({conceptId,...c})).sort((a,b)=>b.incorrect-a.incorrect||b.blank-a.blank||a.conceptId.localeCompare(b.conceptId)),lessonProgress});
}
