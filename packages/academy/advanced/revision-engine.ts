import registry from './syllabus-registry-2026.json' with {type:'json'};
import type {Item,Outcome,Subject} from './assessment-types.ts';
import type {Result} from './assessment-engine.ts';
export type Entry={id:string;at:number;score:number;maximum:number;rows:{id:string;outcome:Outcome;points:number;maximum:number;seconds:number}[]};
export type CardState={id:string;stage:number;due:number};
export type History={version:1;attempts:Entry[];cards:CardState[]};
export const emptyHistory=():History=>({version:1,attempts:[],cards:[]});
export const STORAGE_KEY='tinysteps-advanced-revision-preview-v1';
const DAY=86400000,intervals=[1,3,7,14,30];
const outcomes:Outcome[]=['correct','partial','incorrect','blank'];
const int=(v:unknown,lo:number,hi:number):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=lo&&v<=hi;
const timestamp=(v:unknown)=>int(v,0,Number.MAX_SAFE_INTEGER-31*DAY);
export function recordAttempt(h:History,id:string,at:number,results:Result[],bank:Item[]):History{
 if(h.attempts.some(a=>a.id===id))return h;
 if(!id||!timestamp(at)||!results.length)throw Error('Invalid attempt');
 const rows=results.flatMap(p=>p.rows.map(q=>({id:q.id,outcome:q.outcome,points:q.points,maximum:q.maximum,seconds:q.seconds})));
 const e={id,at,rows,score:rows.reduce((n,q)=>n+q.points,0),maximum:rows.reduce((n,q)=>n+q.maximum,0)};
 if(!validEntry(e,new Set(bank.map(q=>q.id))))throw Error('Invalid result');
 return {...h,attempts:[...h.attempts,e].sort((a,b)=>a.at-b.at).slice(-30)};
}
function validEntry(e:Entry,ids:Set<string>){
 return !!e&&typeof e.id==='string'&&e.id.length>0&&e.id.length<=100&&timestamp(e.at)&&Array.isArray(e.rows)&&e.rows.length>0&&e.rows.length<=180&&new Set(e.rows.map(q=>q.id)).size===e.rows.length&&e.rows.every(q=>q&&ids.has(q.id)&&outcomes.includes(q.outcome)&&int(q.maximum,1,100)&&int(q.points,-100,q.maximum)&&int(q.seconds,0,14400)&&(q.outcome==='correct'?q.points===q.maximum:q.outcome==='blank'?q.points===0:q.outcome==='partial'?q.points>0&&q.points<q.maximum:q.points<=0))&&e.score===e.rows.reduce((n,q)=>n+q.points,0)&&e.maximum===e.rows.reduce((n,q)=>n+q.maximum,0);
}
export function readHistory(raw:string|null,bank:Item[],cardIds:string[]):History{
 if(!raw||raw.length>1000000)return emptyHistory();
 try{const h=JSON.parse(raw) as History,ids=new Set(bank.map(q=>q.id)),allowed=new Set(cardIds);
 if(h.version!==1||!Array.isArray(h.attempts)||h.attempts.length>30||!Array.isArray(h.cards)||h.cards.length>allowed.size||new Set(h.attempts.map(a=>a.id)).size!==h.attempts.length||new Set(h.cards.map(c=>c.id)).size!==h.cards.length||!h.attempts.every(e=>validEntry(e,ids))||!h.cards.every(c=>c&&allowed.has(c.id)&&int(c.stage,0,5)&&timestamp(c.due)))return emptyHistory();
 // Whitelist fields; never preserve unknown fields or raw response/identity data.
 return {version:1,attempts:h.attempts.map(a=>({id:a.id,at:a.at,score:a.score,maximum:a.maximum,rows:a.rows.map(q=>({id:q.id,outcome:q.outcome,points:q.points,maximum:q.maximum,seconds:q.seconds}))})).sort((a,b)=>a.at-b.at),cards:h.cards.map(c=>({id:c.id,stage:c.stage,due:c.due}))};
 }catch{return emptyHistory();}
}
export function rateCard(h:History,id:string,grade:'again'|'good',now:number,cardIds:string[]):History{
 if(!cardIds.includes(id)||!timestamp(now)||!['again','good'].includes(grade))throw Error('Invalid card review');
 const old=h.cards.find(c=>c.id===id),stage=grade==='again'?0:Math.min(5,(old?.stage??0)+1),due=now+(grade==='again'?10*60000:intervals[stage-1]*DAY);
 return {...h,cards:[...h.cards.filter(c=>c.id!==id),{id,stage,due}]};
}
export function dueCards<T extends {id:string}>(h:History,cards:T[],now:number){const by=new Map(h.cards.map(c=>[c.id,c]));return cards.filter(c=>(by.get(c.id)?.due??0)<=now).sort((a,b)=>(by.get(a.id)?.due??0)-(by.get(b.id)?.due??0)||a.id.localeCompare(b.id));}
export function analyse(h:History,bank:Item[]){
 const items=new Map(bank.map(q=>[q.id,q])),latest=new Map<string,Entry['rows'][number]>(),events=h.attempts.flatMap(a=>a.rows);
 for(const a of h.attempts)for(const q of a.rows)latest.set(q.id,q);
 const make=(id:string,rows:Entry['rows'])=>{const correct=rows.filter(q=>q.outcome==='correct').length,partial=rows.filter(q=>q.outcome==='partial').length,incorrect=rows.filter(q=>q.outcome==='incorrect').length,blank=rows.filter(q=>q.outcome==='blank').length;return {id,correct,partial,incorrect,blank,distinct:rows.length,attempted:correct+partial+incorrect,strictAccuracy:correct+partial+incorrect?correct/(correct+partial+incorrect):null,score:rows.reduce((n,q)=>n+q.points,0),maximum:rows.reduce((n,q)=>n+q.maximum,0),seconds:rows.reduce((n,q)=>n+q.seconds,0)};};
 const latestRows=[...latest.values()],conceptIds=registry.chapters.flatMap(c=>c.objectives.map(o=>o.id)),chapterIds=registry.chapters.map(c=>c.id);
 const subjects=(['physics','chemistry','mathematics'] as Subject[]).map(s=>make(s,latestRows.filter(q=>items.get(q.id)?.subject===s)));
 const chapters=chapterIds.map(id=>make(id,latestRows.filter(q=>items.get(q.id)?.chapterId===id)));
 const concepts=conceptIds.map(id=>{const q=make(id,latestRows.filter(q=>items.get(q.id)?.conceptIds.includes(id))),missed=q.incorrect+q.partial;return {...q,priority:missed>=2?'recurring-review':missed?'review':q.blank?'unanswered':q.distinct?'observed-correct':'unassessed',weight:3*q.incorrect+2*q.partial+q.blank};}).sort((a,b)=>b.weight-a.weight||a.id.localeCompare(b.id));
 const mistakes=latestRows.filter(q=>q.outcome!=='correct').map(q=>({...q,occurrences:events.filter(e=>e.id===q.id&&e.outcome!=='correct').length}));
 return {evidenceWindowSessions:30,subjects,chapters,concepts,mistakes,attemptCount:h.attempts.length,distinctQuestions:latest.size,totalEvents:events.length,trend:h.attempts.map(a=>({id:a.id,at:a.at,score:a.score,maximum:a.maximum,ratio:a.score/a.maximum})),masteryEstablished:false as const};
}
export function targeted(h:History,bank:Item[],limit=12){
 if(!int(limit,1,30))throw Error('Invalid targeted limit');
 const a=analyse(h,bank),seen=new Set(h.attempts.flatMap(e=>e.rows.map(q=>q.id))),missed=new Set(a.mistakes.map(q=>q.id)),weights=new Map(a.concepts.filter(c=>c.weight>0).map(c=>[c.id,c.weight])),chapters=new Set(bank.filter(q=>missed.has(q.id)).map(q=>q.chapterId).filter(Boolean));
 const ranked=bank.map(q=>{const weight=q.conceptIds.reduce((n,id)=>n+(weights.get(id)??0),0),same=!!q.chapterId&&chapters.has(q.chapterId),fresh=!seen.has(q.id);
 const reason=fresh&&weight>0?'Unseen in retained window · matching concept':fresh&&same?'Unseen in retained window · same chapter':missed.has(q.id)?'Repeat missed question':null;
 const tier=fresh&&weight>0?3:fresh&&same?2:missed.has(q.id)?1:0;return {id:q.id,reason,tier,weight};}).filter(q=>q.tier>0).sort((a,b)=>b.tier-a.tier||b.weight-a.weight||a.id.localeCompare(b.id));
 // Preserve fresh practice first, but reserve one slot for a missed-item retry when possible.
 const selected=ranked.slice(0,limit), retry=ranked.find(q=>q.tier===1);
 if(limit>=2&&retry&&!selected.some(q=>q.tier===1)){selected[selected.length-1]=retry;}
 return selected;
}
