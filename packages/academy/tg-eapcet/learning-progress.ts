import registry from './registry.json' with {type:'json'};
import {historicalBank} from './historical-bank.ts';
import {restoreAttempt,testResult,TEST_REVISION,type SavedAttempt,type TestPlan,type Attempt,type TestConfig} from './test-centre.ts';
import {examProfile,subjects,type Stream} from './programme.ts';
export const PROGRESS_SCHEMA=1;
export const MAX_HISTORY=20;
export type Progress={schema:1;revision:string;attempts:SavedAttempt[];bookmarks:string[]};
export const emptyProgress=():Progress=>({schema:1,revision:TEST_REVISION,attempts:[],bookmarks:[]});
const key=(s:SavedAttempt)=>JSON.stringify([s.startedAt,s.config.stream,s.config]);
let validIds:Set<string>|undefined;
const ids=()=>validIds??=new Set(historicalBank().items.map(q=>q.id));
function completed(s:SavedAttempt){
 const end=s.events?.at(-1)?.at;
 if(typeof end!=='number')throw Error('Missing terminal event');
 const r=restoreAttempt(s,end);
 if(r.attempt.submittedAt===null)throw Error('Incomplete history record');
 return {...r,result:testResult(r.plan,r.attempt)};
}
export function readProgress(raw:string|null){
 if(raw===null)return {progress:emptyProgress(),discarded:0};
 let d:Progress;
 try{d=JSON.parse(raw);if(!d||d.schema!==PROGRESS_SCHEMA||d.revision!==TEST_REVISION||!Array.isArray(d.attempts)||!Array.isArray(d.bookmarks)||d.attempts.length>MAX_HISTORY||d.bookmarks.length>944)throw Error('Invalid history schema');}catch{return {progress:emptyProgress(),discarded:1};}
 const seen=new Set<string>(),attempts:SavedAttempt[]=[];let discarded=0;
 for(const s of d.attempts){try{completed(s);const k=key(s);if(seen.has(k))throw Error('Duplicate attempt');seen.add(k);attempts.push(s);}catch{discarded++;}}
 const bookmarks=[...new Set(d.bookmarks.filter(id=>typeof id==='string'&&ids().has(id)))];discarded+=d.bookmarks.length-bookmarks.length;
 return {progress:{...emptyProgress(),attempts:attempts.sort((a,b)=>b.startedAt-a.startedAt),bookmarks},discarded};
}
export function archiveAttempt(progress:Progress,saved:SavedAttempt,plan:TestPlan,attempt:Attempt){
 if(attempt.submittedAt===null||saved.revision!==TEST_REVISION||plan.revision!==TEST_REVISION)throw Error('Cannot archive active or stale attempt');
 // Expired attempts restored after a reload may not yet have a terminal event.
 let s=structuredClone(saved);
 const lastAt=s.events.at(-1)?.at??s.startedAt;
 const prior=restoreAttempt(s,lastAt);
 if(prior.attempt.submittedAt===null){if(attempt.reason!=='expired')throw Error('Missing manual submission');s.events.push({at:attempt.submittedAt,action:{type:'tick'}});}
 const replay=completed(s);
 if(replay.plan.questions.map(q=>q.id).join(',')!==plan.questions.map(q=>q.id).join(',')||JSON.stringify(replay.attempt.answers)!==JSON.stringify(attempt.answers)||replay.attempt.submittedAt!==attempt.submittedAt||replay.attempt.reason!==attempt.reason)throw Error('Archive replay mismatch');
 const k=key(s);if(progress.attempts.some(x=>key(x)===k))return progress;
 return {...progress,attempts:[s,...progress.attempts].sort((a,b)=>b.startedAt-a.startedAt).slice(0,MAX_HISTORY)};
}
export function toggleBookmark(p:Progress,id:string){
 if(!ids().has(id))throw Error('Unknown question');
 return {...p,bookmarks:p.bookmarks.includes(id)?p.bookmarks.filter(x=>x!==id):[...p.bookmarks,id]};
}
export function progressReport(progress:Progress,stream:Stream){
 const profile=examProfile(stream),attempts=progress.attempts.filter(s=>s.config.stream===stream).map(s=>({saved:s,...completed(s)})).sort((a,b)=>a.saved.startedAt-b.saved.startedAt);
 const rows=attempts.flatMap(a=>a.result.items),seenIds=[...new Set(rows.map(q=>q.id))],latest=new Map(rows.map(q=>[q.id,q]));
 const stats=(qs:typeof rows)=>{const correct=qs.filter(q=>q.status==='correct').length,incorrect=qs.filter(q=>q.status==='incorrect').length,unanswered=qs.length-correct-incorrect,attempted=correct+incorrect,timeMs=qs.reduce((n,q)=>n+q.timeMs,0);return {total:qs.length,correct,incorrect,unanswered,attempted,accuracy:attempted?correct/attempted:null,timeMs,averageSeconds:qs.length?timeMs/qs.length/1000:null,overTarget:qs.filter(q=>q.timeMs>q.targetSeconds*1000).length};};
 const chapters=[...new Set(rows.map(q=>q.chapterId))].map(id=>({id,title:registry.chapters.find(c=>c.id===id)?.title??id,...stats(rows.filter(q=>q.chapterId===id))})).sort((a,b)=>(b.incorrect+b.unanswered)-(a.incorrect+a.unanswered)||a.id.localeCompare(b.id));
 const mistakes=[...latest.values()].filter(q=>q.status!=='correct').map(q=>({...q,misses:rows.filter(r=>r.id===q.id&&r.status!=='correct').length,bookmarked:progress.bookmarks.includes(q.id)})).sort((a,b)=>b.misses-a.misses||a.id.localeCompare(b.id));
 const b=historicalBank(),bookmarks=b.items.filter(q=>progress.bookmarks.includes(q.id)&&profile.quotas[q.subject]>0).map(q=>({id:q.id,subject:q.subject,stem:q.stem}));
 return {summary:stats(rows),uniqueQuestions:seenIds.length,seenIds,chapters,mistakes,bookmarks,subjects:subjects.filter(s=>rows.some(q=>q.subject===s)).map(subject=>({subject,...stats(rows.filter(q=>q.subject===subject))})),trend:attempts.map(a=>({id:key(a.saved),startedAt:a.saved.startedAt,mode:a.saved.config.mode,marks:a.result.summary.marks,total:a.result.summary.total,accuracy:a.result.summary.accuracy,elapsedMs:a.result.elapsedMs,averageSeconds:a.result.summary.averageMsPerQuestion===null?null:a.result.summary.averageMsPerQuestion/1000})),publicationReady:false as const};
}
export function revisionTest(progress:Progress,stream:Stream,kind:'mistakes'|'bookmarks',limit=10):TestConfig|null{
 if(!Number.isSafeInteger(limit)||limit<1||limit>40||!['mistakes','bookmarks'].includes(kind))throw Error('Invalid revision request');
 const r=progressReport(progress,stream),includeIds=(kind==='mistakes'?r.mistakes:r.bookmarks).slice(0,limit).map(q=>q.id);
 return includeIds.length?{stream,mode:'mixed',count:includeIds.length,includeIds,seed:0}:null;
}
