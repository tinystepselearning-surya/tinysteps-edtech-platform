import {AssessmentDiagnostics} from './AssessmentDiagnostics';
import {allDrafts,initialDrafts,openingDrafts,secondDrafts,thirdDrafts,fourthDrafts,fifthDrafts,sixthDrafts,seventhDrafts,eighthDrafts,ninthDrafts,tenthDrafts,eleventhDrafts,twelfthDrafts,thirteenthDrafts,fourteenthDrafts} from './draft-inventory';
import type {AssessmentResult} from '../../../packages/academy/assessment/performance';
import {useState,useEffect} from 'react';
import {ContentLibrary,type ContentActor} from '../../../packages/academy/content/library';
import {PracticeEngine} from '../../../packages/academy/assessment/engine';
import {validateReference,type Reference,type Subject} from '../../../packages/academy/knowledge/registry';
import historical from '../../../packages/academy/knowledge/jee-main-2026-reference.json';
import {retryQuestionIds} from '../../../packages/academy/assessment/discovery';
import {draftResources} from './resource-data';
const subjects:Subject[]=['mathematics','physics','chemistry'];
function createReviewLibrary(){const l=new ContentLibrary(historical as Reference,validateReference);const a:ContentActor={id:'practice-author',role:'author',subjects},r:ContentActor={id:'practice-reviewer',role:'reviewer',subjects};for(const x of allDrafts.filter(x=>x.body.kind==='question')){l.create(x,a);l.transition(x.id,1,'submit',a);l.transition(x.id,2,'approve',r,'Simulation only');}return l;}
// The review catalogue is fixed for this page session; attempts remain separate.
const reviewLibrary=createReviewLibrary();
export function createEngine(){return new PracticeEngine(reviewLibrary,()=>Date.now());}
// Static review inventory: discover once per page, not on every timer tick.
export const reviewQuestionCatalogue=createEngine().discover();
export const reviewQuestionRefs=reviewQuestionCatalogue.map(({id,version,revision})=>({id,version,revision}));
const learner='simulation-learner';
const secondIds=new Set(secondDrafts.filter(x=>x.body.kind==='question').map(x=>x.id));
const openingIds=new Set(openingDrafts.filter(x=>x.body.kind==='question').map(x=>x.id));
const thirdIds=new Set(thirdDrafts.filter(x=>x.body.kind==='question').map(x=>x.id));
const fourthIds=new Set(fourthDrafts.filter(x=>x.body.kind==='question').map(x=>x.id));
const fifthIds=new Set(fifthDrafts.filter(x=>x.body.kind==='question').map(x=>x.id));
const sixthIds=new Set(sixthDrafts.filter(x=>x.body.kind==='question').map(x=>x.id));
const seventhIds=new Set(seventhDrafts.filter(x=>x.body.kind==='question').map(x=>x.id));
const eighthIds=new Set(eighthDrafts.filter(x=>x.body.kind==='question').map(x=>x.id));
const fourteenthIds=new Set(fourteenthDrafts.filter(x=>x.body.kind==='question').map(x=>x.id));
const thirteenthIds=new Set(thirteenthDrafts.filter(x=>x.body.kind==='question').map(x=>x.id));
const twelfthIds=new Set(twelfthDrafts.filter(x=>x.body.kind==='question').map(x=>x.id));
const eleventhIds=new Set(eleventhDrafts.filter(x=>x.body.kind==='question').map(x=>x.id));
const tenthIds=new Set(tenthDrafts.filter(x=>x.body.kind==='question').map(x=>x.id));
const ninthIds=new Set(ninthDrafts.filter(x=>x.body.kind==='question').map(x=>x.id));
const quickIds=new Set(initialDrafts.filter(x=>x.body.kind==='question').map(x=>x.id));
export function PracticeWorkspace({initialChapterId,initialQuestionIds,onComplete,onPractice,onLesson,onActiveChange,otherAssessmentActive=false}:{initialChapterId?:string;initialQuestionIds?:string[];onComplete?:(result:AssessmentResult,title:string)=>void;onPractice?:(ids:string[])=>void;onLesson?:(id:string)=>void;onActiveChange?:(active:boolean)=>void;otherAssessmentActive?:boolean}={}){
 const [engine]=useState(createEngine);
 const [set,setSet]=useState<'quick'|'opening'|'second'|'third'|'fourth'|'fifth'|'sixth'|'seventh'|'eighth'|'ninth'|'tenth'|'eleventh'|'twelfth'|'thirteenth'|'fourteenth'|'chapter'|'custom'|'retry'>(()=>initialQuestionIds?'custom':initialChapterId?'chapter':'quick');
 const [retryIds,setRetryIds]=useState<string[]>([]);
 const customIds=new Set(initialQuestionIds||[]);
 const retrySet=new Set(retryIds);
 const [chapter,setChapter]=useState(()=>initialChapterId||draftResources.find(c=>c.questions.length>0)!.unitId);
 const chapterQuestions=new Set(draftResources.find(c=>c.unitId===chapter)?.questions.map(q=>q.id)||[]);
 const [subject,setSubject]=useState<Subject|'all'>('all'),[difficulty,setDifficulty]=useState<'all'|'foundation'|'application'|'challenge'>('all');
 const [attempt,setAttempt]=useState<ReturnType<PracticeEngine['start']>>(),[result,setResult]=useState<ReturnType<PracticeEngine['submit']>>();
 const [message,setMessage]=useState(''),[numbers,setNumbers]=useState<Record<string,string>>({}),[sequence,setSequence]=useState(0),[now,setNow]=useState(Date.now);
 const items=reviewQuestionCatalogue.filter(q=>(subject==='all'||q.subject===subject)&&(difficulty==='all'||q.difficulty===difficulty)).filter(q=>set==='quick'?quickIds.has(q.id):set==='second'?secondIds.has(q.id):set==='chapter'?chapterQuestions.has(q.id):set==='third'?thirdIds.has(q.id):set==='fourth'?fourthIds.has(q.id):set==='fifth'?fifthIds.has(q.id):set==='sixth'?sixthIds.has(q.id):set==='seventh'?seventhIds.has(q.id):set==='eighth'?eighthIds.has(q.id):set==='ninth'?ninthIds.has(q.id):set==='tenth'?tenthIds.has(q.id):set==='eleventh'?eleventhIds.has(q.id):set==='twelfth'?twelfthIds.has(q.id):set==='thirteenth'?thirteenthIds.has(q.id):set==='fourteenth'?fourteenthIds.has(q.id):set==='custom'?customIds.has(q.id):set==='retry'?retrySet.has(q.id):openingIds.has(q.id));
 useEffect(()=>{if(!attempt||result||attempt.status!=='active')return;const t=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(t);},[attempt?.id,result,attempt?.status]);
 function action(f:()=>void){try{f();setMessage('');}catch(e){setMessage(e instanceof Error?e.message:'Action rejected');}}
 function start(){action(()=>{if(otherAssessmentActive||attempt&&!result)throw Error('Finish the active assessment first');const n=sequence+1,id='practice-'+n;engine.createBlueprint({id,title:'Illustrative PCM practice',mode:'practice-simulation',durationSeconds:set==='quick'?300:items.length*150,sections:subjects.flatMap(s=>{const refs=items.filter(q=>q.subject===s).map(({id,version,revision})=>({id,version,revision}));return refs.length?[{id:'section-'+s,subject:s,items:refs,rule:{correct:4,incorrect:-1,blank:0}}]:[];})});setAttempt(engine.start(id,'attempt-'+n,learner));setSequence(n);setNumbers({});setResult(undefined);setNow(Date.now());onActiveChange?.(true);});}
 function save(id:string,value:unknown){if(attempt)action(()=>setAttempt(engine.save(attempt.id,learner,attempt.revision,id,value)));}
 const choiceFor=(id:string)=>{const a=attempt?.answers[id];return a?.type==='single-choice'?a.choiceId:undefined;};
 const numericFor=(id:string)=>{const a=attempt?.answers[id];return a?.type==='numeric'?a.value:'not answered';};
 const remaining=attempt?Math.max(0,Math.ceil((attempt.deadline-now)/1000)):0;
 const active=!!attempt&&!result&&attempt.status==='active';
 function finish(){if(attempt&&!result)action(()=>{const r=engine.submit(attempt.id,learner,attempt.revision);setResult(r);onActiveChange?.(false);onComplete?.(r,attempt.title);});}
 useEffect(()=>{if(active&&remaining===0&&attempt)finish();},[active,remaining,attempt,engine]);
 return <section className="practice-workspace" aria-label="Practice assessment lab"><h2>JEE practice assessment lab</h2><p>Local simulation only. Illustrative marking, original draft questions, no official mock test or student data.</p>
 <div className="practice-controls"><label>Practice set<select disabled={!!attempt&&!result} value={set} onChange={e=>setSet(e.target.value as typeof set)}><option value="quick">Quick demonstration (3 questions)</option><option value="opening">Opening units (18 questions)</option><option value="second">Second units (24 questions)</option><option value="third">Third units (18 questions)</option><option value="fourth">Fourth units (24 questions)</option><option value="fifth">Fifth units (18 questions)</option><option value="sixth">Sixth units (18 questions)</option><option value="seventh">Seventh units (18 questions)</option><option value="eighth">Eighth units (18 questions)</option><option value="ninth">Ninth units (18 questions)</option><option value="tenth">Tenth units (18 questions)</option><option value="eleventh">Eleventh units (18 questions)</option><option value="twelfth">Twelfth units (18 questions)</option><option value="thirteenth">Thirteenth units (18 questions)</option><option value="fourteenth">Fourteenth units (18 questions)</option>{initialQuestionIds&&<option value="custom">Selected question bank practice</option>}{retryIds.length>0&&<option value="retry">Retry missed questions</option>}<option value="chapter">Choose by chapter</option></select></label>{set==='chapter'&&<label>Practice chapter<select disabled={!!attempt&&!result} value={chapter} onChange={e=>{setChapter(e.target.value);setSubject('all');}}>{draftResources.filter(c=>c.questions.length>0).map(c=><option key={c.unitId} value={c.unitId}>{c.subject} · {c.title}</option>)}</select></label>}<label>Question subject<select disabled={!!attempt&&!result} value={subject} onChange={e=>setSubject(e.target.value as Subject|'all')}><option value="all">All subjects</option>{subjects.map(s=><option key={s}>{s}</option>)}</select></label><label>Question difficulty<select disabled={!!attempt&&!result} value={difficulty} onChange={e=>setDifficulty(e.target.value as typeof difficulty)}>{['all','foundation','application','challenge'].map(s=><option key={s}>{s}</option>)}</select></label><p>{items.length} available questions in local simulation.</p>{otherAssessmentActive&&!active&&<p>Finish your active timed test before starting practice.</p>}<button disabled={otherAssessmentActive||!items.length||!!attempt&&!result} onClick={start}>Start sample practice</button></div>
 {attempt&&!result&&<div><p>Time remaining: {Math.floor(remaining/60)}:{String(remaining%60).padStart(2,'0')} · Saved {Object.keys(attempt.answers).length} responses</p>{attempt.sections.map(s=><section key={s.id}><h3>{s.subject}</h3><p>Correct +{s.rule.correct} · Incorrect {s.rule.incorrect} · Blank 0</p>{s.items.map(q=><article key={q.id}><h4>{q.title}</h4><p>{q.stem}</p>{q.choices?q.choices.map(c=><label className="practice-choice" key={c.id}><input type="radio" name={q.id} disabled={!remaining} checked={choiceFor(q.id)===c.id} onChange={()=>save(q.id,{type:'single-choice',choiceId:c.id})}/>{c.text}</label>):<div><label>Numerical response<input inputMode="decimal" value={numbers[q.id]||''} disabled={!remaining} onChange={e=>setNumbers(old=>({...old,[q.id]:e.target.value}))}/></label><button disabled={!remaining||!numbers[q.id]} onClick={()=>save(q.id,{type:'numeric',value:numbers[q.id]})}>Save numerical response</button><p>Saved: {numericFor(q.id)}</p></div>}<button disabled={!remaining||!attempt.answers[q.id]} onClick={()=>{save(q.id,null);if(q.type==='numeric')setNumbers(old=>({...old,[q.id]:''}));}}>Clear response</button></article>)}</section>)}<button onClick={finish}>Submit sample practice</button></div>}
 {result&&<section aria-label="Practice result"><h3>Practice result</h3><p className="practice-score">Score: {result.score} / {result.maximum}</p><p>{result.reason==='deadline'?'Time expired — saved responses submitted automatically.':'Submitted'}</p><p>Correct: {result.correct} · Incorrect: {result.incorrect} · Blank: {result.blank}</p>{result.items.map(q=><article key={q.id}><h4>{allDrafts.find(d=>d.id===q.id)?.title||q.id}</h4><p>{q.outcome} · {q.points} points</p><p>Correct answer: {q.answer.type==='numeric'?q.answer.value:q.answer.choices.find(c=>q.answer.type==='single-choice'&&c.id===q.answer.correctId)?.text}</p><p>{q.solution}</p></article>)}{retryQuestionIds(result.items).length>0&&<button onClick={()=>{setRetryIds(retryQuestionIds(result.items));setSubject('all');setDifficulty('all');setSet('retry');}}>Prepare missed-question revision</button>}{attempt&&<AssessmentDiagnostics result={result} onPractice={onPractice} onLesson={onLesson}/>}<h4>Concept evidence</h4><ul>{result.conceptEvidence.map(c=><li key={c.conceptId}>{c.conceptId}: {c.correct} correct, {c.incorrect} incorrect, {c.blank} blank</li>)}</ul><p>Not a mastery rating or rank prediction.</p></section>}
 <p role="status">{message}</p></section>;
}
