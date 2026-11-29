// Internal offline session. Clock ticks/actions are caller-driven, not a background timer.
// Not a secure exam delivery service: the local caller still owns the draft paper and key.
function need(ok,msg){if(!ok)throw Error(msg);}
const profiles={engineering:{mathematics:80,physics:40,chemistry:40},'agriculture-pharmacy':{botany:40,zoology:40,physics:40,chemistry:40}};
export function createApMockSession(paper,startMs){
 const quota=profiles[paper.stream];
 need(Object.hasOwn(profiles,paper.stream)&&paper.mode==='internal-draft'&&paper.publicationReady===false&&paper.durationSeconds===10800&&Array.isArray(paper.items)&&paper.items.length===160,'Invalid internal paper');
 need(Number.isSafeInteger(startMs)&&startMs>=0&&startMs<=Number.MAX_SAFE_INTEGER-10800000,'Invalid start time');
 const items=structuredClone(paper.items);
 need(new Set(items.map(q=>q.id)).size===160&&Object.entries(quota).every(([s,n])=>items.filter(q=>q.subject===s).length===n),'Invalid paper quotas');
 for(const q of items)need(q.id&&q.chapterId&&q.type==='single-correct-mcq'&&q.review==='pending'&&q.stem.trim()&&q.solution.trim()&&q.options.length===4&&new Set(q.options).size===4&&Number.isInteger(q.answer)&&q.answer>=0&&q.answer<4,'Malformed item');
 const responses=Array(160).fill(null),flags=Array(160).fill(false),visited=Array(160).fill(false),dwell=Array(160).fill(0);
 let index=0,last=startMs,status='active',submittedAt=null,reason=null;
 const deadline=startMs+10800000;visited[0]=true;
 function finalize(at,why){status='submitted';submittedAt=at;reason=why;}
 function advance(now){
  need(Number.isSafeInteger(now)&&now>=last,'Nonmonotonic or invalid clock');
  if(status==='active'){
   const clamped=Math.min(now,deadline);dwell[index]+=clamped-last;last=clamped;
   if(now>=deadline)finalize(deadline,'deadline');
  }
 }
 function aggregate(indices){
  const count=indices.length,attempted=indices.filter(i=>responses[i]!==null).length,correct=indices.filter(i=>responses[i]===items[i].answer).length,incorrect=attempted-correct,unanswered=count-attempted;
  const seconds=indices.reduce((n,i)=>n+dwell[i],0)/1000;
  return {count,attempted,correct,incorrect,unanswered,marks:correct,maxMarks:count,accuracy:attempted?correct/attempted:null,completion:count?attempted/count:null,seconds,meanDwellSeconds:count?seconds/count:null};
 }
 function view(){
  const q=items[index];
  return {paperId:paper.id,stream:paper.stream,status,index,remainingSeconds:status==='active'?Math.ceil((deadline-last)/1000):Math.max(0,Math.ceil((deadline-submittedAt)/1000)),question:{id:q.id,subject:q.subject,stem:q.stem,options:q.options.slice(),response:responses[index],flagged:flags[index]},palette:items.map((item,i)=>({index:i,subject:item.subject,visited:visited[i],answered:responses[i]!==null,flagged:flags[i]})),publicationReady:false};
 }
 function action(event,now){
  advance(now);
  if(status!=='active')return view();
  need(event&&typeof event.type==='string','Invalid action');
  if(event.type==='navigate'){
   need(Number.isInteger(event.index)&&event.index>=0&&event.index<items.length,'Invalid question position');
   index=event.index;visited[index]=true;
  }else if(event.type==='answer'){
   need(Number.isInteger(event.option)&&event.option>=0&&event.option<4,'Invalid answer');
   responses[index]=event.option;
  }else if(event.type==='clear')responses[index]=null;
  else if(event.type==='flag'){need(typeof event.value==='boolean','Invalid review flag');flags[index]=event.value;}
  else if(event.type==='submit')finalize(last,'manual');
  else if(event.type!=='tick')throw Error('Unknown action');
  return view();
 }
 function result(){
  need(status==='submitted','Results unavailable before submission');
  const indices=items.map((_,i)=>i),groups=key=>{
   const map=new Map();for(const i of indices){const k=key(items[i]);if(!map.has(k))map.set(k,[]);map.get(k).push(i);}
   return [...map.entries()].map(([id,ix])=>({id,...aggregate(ix)}));
  };
  const total=aggregate(indices),subjects=groups(q=>q.subject),chapters=groups(q=>q.chapterId),concepts=groups(q=>q.conceptId??'untagged'),difficulty=groups(q=>q.difficulty??'unclassified');
  const review=items.map((q,i)=>({id:q.id,chapterId:q.chapterId,conceptId:q.conceptId??null,subject:q.subject,stem:q.stem,options:q.options.slice(),answer:q.answer,response:responses[i],solution:q.solution,flagged:flags[i],outcome:responses[i]===null?'unanswered':responses[i]===q.answer?'correct':'incorrect',seconds:dwell[i]/1000}));
  const revisionPriorities=chapters.filter(c=>c.incorrect+c.unanswered>0).sort((a,b)=>(b.incorrect+b.unanswered)-(a.incorrect+a.unanswered)||a.id.localeCompare(b.id)).map(c=>({unitId:c.id,incorrect:c.incorrect,unanswered:c.unanswered}));
  return {paperId:paper.id,stream:paper.stream,submittedAt,reason,elapsedSeconds:(submittedAt-startMs)/1000,total,subjects,chapters,concepts,difficulty,review,revisionPriorities,publicationReady:false};
 }
 return Object.freeze({view,action,result});
}
