import registry from './registry.json' with {type:'json'};
import blueprint from './exam-blueprint.json' with {type:'json'};
import {biologyDraft} from './biology-inventory.mjs';
const require=(ok,message)=>{if(!ok)throw Error(message)};
const unique=a=>new Set(a).size===a.length;
const chapters=new Map(registry.chapters.map(c=>[c.id,c]));
const units=new Set(registry.units.filter(u=>u.subject==='biology').map(u=>u.id));
const difficulties=['all','foundation','application','challenge'];
const tracks=['all','botany','zoology'];
const pool=structuredClone(biologyDraft.questions);
const keys=new Map(pool.map(q=>[q.id,q]));
const project=({correct,solution,...q})=>structuredClone(q);
export function examBlueprint(){return structuredClone(blueprint)}
export function fullMockReadiness(){return {enabled:false,referenceCycle:2026,currentCycleVerified:false,required:{physics:45,chemistry:45,biology:90},draftBiology:pool.length,approved:{physics:0,chemistry:0,biology:0},reason:'Current-cycle reconciliation, independent faculty approval and eligible Physics, Chemistry and Biology pools required.'}}
function eligible(scope,excluded=[]){
 require(scope&&['chapter','part','track','biology'].includes(scope.mode),'Invalid or unavailable practice mode');
 require(Array.isArray(excluded)&&unique(excluded)&&excluded.every(id=>keys.has(id)),'Invalid exclusion list');
 const difficulty=scope.difficulty??'all';require(difficulties.includes(difficulty),'Invalid difficulty');
 const chapterIds=scope.chapterIds??[],unitIds=scope.unitIds??[],track=scope.track??'all';
 require(Array.isArray(chapterIds)&&unique(chapterIds)&&chapterIds.every(id=>chapters.has(id)),'Invalid chapters');
 require(Array.isArray(unitIds)&&unique(unitIds)&&unitIds.every(id=>units.has(id)),'Invalid units');
 require(tracks.includes(track),'Invalid track');
 if(scope.mode==='chapter')require(chapterIds.length===1&&!unitIds.length&&track==='all','Select exactly one chapter');
 if(scope.mode==='part')require(chapterIds.length+unitIds.length>0&&track==='all','Select chapters or units');
 if(scope.mode==='track')require(!chapterIds.length&&!unitIds.length&&track!=='all','Select a track');
 if(scope.mode==='biology')require(!chapterIds.length&&!unitIds.length&&track==='all','Biology uses the whole registry');
 const omitted=new Set(excluded);
 return pool.filter(q=>{const c=chapters.get(q.chapter);return !omitted.has(q.id)&&(difficulty==='all'||q.difficulty===difficulty)&&(scope.mode==='chapter'||scope.mode==='part'?chapterIds.includes(c.id)||unitIds.includes(c.unitId):scope.mode==='track'?c.track===track||c.track==='shared':true)});
}
export function capacity(scope,excluded=[]){const p=eligible(scope,excluded);return {questions:p.length,chapters:new Set(p.map(q=>q.chapter)).size,concepts:new Set(p.map(q=>q.concept)).size}}
function shuffled(a,random){const v=a.slice();for(let i=v.length-1;i>0;i--){const x=random();require(Number.isFinite(x)&&x>=0&&x<1,'Invalid random value');const j=Math.floor(x*(i+1));[v[i],v[j]]=[v[j],v[i]]}return v}
export function generatePractice(scope,count,excluded=[],random=Math.random){
 require(Number.isInteger(count)&&count>=1&&count<=90,'Choose 1–90 questions');
 const available=eligible(scope,excluded);require(available.length>=count,'Insufficient unused questions in selected scope');
 // Round-robin chapters with preference for unseen concepts. No implicit fallback.
 const groups=new Map();for(const q of shuffled(available,random)){if(!groups.has(q.chapter))groups.set(q.chapter,[]);groups.get(q.chapter).push(q)}
 const order=shuffled([...groups.keys()],random),selected=[],concepts=new Set();
 while(selected.length<count){for(const chapter of order){const items=groups.get(chapter);if(!items.length)continue;let idx=items.findIndex(q=>!concepts.has(q.concept));if(idx<0)idx=0;const [q]=items.splice(idx,1);selected.push(q);concepts.add(q.concept);if(selected.length===count)break}}
 return {referenceCycle:2026,publicationReady:false,scope:structuredClone(scope),questions:selected.map(project),maximumMarks:count*4,fee:0};
}
export function createAttempt(plan,{durationSeconds,now=()=>Date.now()}={}){
 require(plan&&Array.isArray(plan.questions)&&plan.questions.length>=1&&plan.questions.length<=90,'Invalid plan');
 const ids=plan.questions.map(q=>q.id);require(unique(ids)&&ids.every(id=>keys.has(id)),'Invalid question IDs');
 require(durationSeconds===null||Number.isInteger(durationSeconds)&&durationSeconds>=60&&durationSeconds<=14400,'Invalid timer');
 const start=now();require(Number.isFinite(start),'Invalid clock');
 const deadline=durationSeconds===null?null:start+durationSeconds*1000;
 const answers=new Map(),flags=new Set(),spent=new Map();let active=ids[0],last=start,result=null;
 function time(){const n=now();require(Number.isFinite(n),'Invalid clock');return Math.max(last,n)}
 function tick(){const n=time(),end=deadline===null?n:Math.min(n,deadline);if(!result&&end>last){spent.set(active,(spent.get(active)??0)+end-last);last=end}return n}
 function finish(reason='submitted'){
  if(result)return structuredClone(result);
  const n=tick();if(deadline!==null&&n>=deadline)reason='expired';
  const rows=ids.map(id=>{const q=keys.get(id),answer=answers.get(id)??null,status=answer===null?'unanswered':answer===q.correct?'correct':'incorrect';return {...project(q),answer,correctIndex:q.correct,solution:q.solution,status,marks:status==='correct'?4:status==='incorrect'?-1:0,seconds:Math.round((spent.get(id)??0)/1000)}});
  const correct=rows.filter(q=>q.status==='correct').length,incorrect=rows.filter(q=>q.status==='incorrect').length,unanswered=rows.length-correct-incorrect;
  const byConcept=new Map();for(const row of rows){const c=byConcept.get(row.concept)??{concept:row.concept,chapter:row.chapter,attempted:0,correct:0,incorrect:0,unanswered:0};c[row.status]++;if(row.status!=='unanswered')c.attempted++;byConcept.set(row.concept,c)}
  result={reason,referenceCycle:2026,correct,incorrect,unanswered,score:correct*4-incorrect,maximumMarks:ids.length*4,accuracy:correct+incorrect?correct/(correct+incorrect):null,elapsedSeconds:Math.round((last-start)/1000),rows,concepts:[...byConcept.values()],revision:[...byConcept.values()].filter(c=>c.incorrect||c.unanswered),publicationReady:false};return structuredClone(result);
 }
 function open(){if(result)return false;const n=tick();if(deadline!==null&&n>=deadline){finish('expired');return false}return true}
 function valid(id){require(keys.has(id)&&ids.includes(id),'Question not in attempt')}
 return Object.freeze({
  snapshot(){open();return {active,answers:Object.fromEntries(answers),flagged:[...flags],remainingSeconds:deadline===null?null:Math.max(0,Math.ceil((deadline-time())/1000)),finished:!!result}},
  navigate(id){valid(id);require(open(),'Attempt closed');active=id},
  answer(id,choice){valid(id);require(open(),'Attempt closed');require(choice===null||Number.isInteger(choice)&&choice>=0&&choice<4,'Invalid choice');if(choice===null)answers.delete(id);else answers.set(id,choice)},
  flag(id){valid(id);require(open(),'Attempt closed');if(flags.has(id))flags.delete(id);else flags.add(id)},
  submit(){return finish()},result(){open();return result?structuredClone(result):null}
 });
}
