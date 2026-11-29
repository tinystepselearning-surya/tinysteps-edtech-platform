import {useState} from 'react';
import {assessmentLevels,banksFor,prepareStemAssessment,evaluateStemAssessment,prepareStemReview,type AssessmentPlan,type AssessmentFilter} from '../../../packages/academy/content/school-stem-assessment';
const labels={understand:'Understand',apply:'Apply',reason:'Reason'} as const;
export function SchoolStemAssessment({grade}:{grade:6|7}){
 const banks=banksFor(grade);
 const [selected,setSelected]=useState<string[]>([]),[choice,setChoice]=useState(''),[level,setLevel]=useState<AssessmentFilter>('all');
 const [plan,setPlan]=useState<AssessmentPlan|null>(null),[answers,setAnswers]=useState<Record<string,number>>({}),[submitted,setSubmitted]=useState(false),[confirm,setConfirm]=useState(false);
 const result=plan&&submitted?evaluateStemAssessment(plan,answers):null;
 const title=(id:string)=>banks.find(b=>b.chapterId===id)?.title??id;
 function start(p:AssessmentPlan){setPlan(p);setAnswers({});setSubmitted(false);setConfirm(false);}
 function reset(){setPlan(null);setAnswers({});setSubmitted(false);setConfirm(false);}
 function add(){if(choice&&selected.length<3&&!selected.includes(choice)){setSelected(s=>[...s,choice]);setChoice('');}}
 return <section className="inst-section" aria-label="School STEM assessment engine">
 <h2>Explore free chapter assessments</h2>
 <p>Choose one to three chapters and practise independently. These starter banks assess selected concepts only. No timer, marks deduction, ranking, account or saved personal record. Switching class resets this workspace.</p>
 {!plan?<><p>{banks.length} chapter banks available · three independent items per bank.</p><label className="inst-field">Assessment chapter<select aria-label="Assessment chapter" value={choice} onChange={e=>setChoice(e.target.value)}><option value="">Choose a chapter</option>{banks.map(b=><option key={b.chapterId} value={b.chapterId} disabled={selected.includes(b.chapterId)}>{b.title}{b.sourceStatus==='catalogue-provisional'?' (provisional reference)':''}</option>)}</select></label>
 <button type="button" disabled={!choice||selected.length>=3} onClick={add}>Add chapter</button>
 <p aria-live="polite">{selected.length} of 3 chapters selected</p>
 {selected.length>0&&<ul>{selected.map(id=><li key={id}>{title(id)} <button type="button" aria-label={'Remove '+title(id)} onClick={()=>setSelected(s=>s.filter(x=>x!==id))}>Remove</button></li>)}</ul>}
 <label className="inst-field">Thinking focus<select aria-label="Thinking focus" value={level} onChange={e=>setLevel(e.target.value as AssessmentFilter)}><option value="all">All three levels</option>{assessmentLevels.map(l=><option key={l} value={l}>{labels[l]}</option>)}</select></label>
 <p>{selected.length*(level==='all'?3:1)} questions in this assessment.</p><button type="button" disabled={!selected.length} onClick={()=>start(prepareStemAssessment(grade,selected,level))}>Start chapter assessment</button></>:<>
 <p>{plan.chapterIds.map(title).join(' · ')} · {plan.items.length} questions</p><p aria-live="polite">{plan.items.filter(q=>answers[q.id]!==undefined).length} of {plan.items.length} answered</p>
 {plan.items.map((q,i)=><fieldset key={q.id} style={{minWidth:0,marginBlock:'1rem'}}><legend>{i+1}. {q.prompt}</legend><p className="inst-muted">{title(q.chapterId)} · {labels[q.level]}</p>{q.choices.map((c,n)=><label key={n} style={{display:'block',padding:'.35rem'}}><input type="radio" name={q.id} disabled={submitted||confirm} checked={answers[q.id]===n} onChange={()=>setAnswers(a=>({...a,[q.id]:n}))}/> {c}</label>)}{submitted&&<p><strong>{answers[q.id]===undefined?'Not attempted.':answers[q.id]===q.correct?'Correct.':'Review this idea.'}</strong> Correct answer: {q.choices[q.correct]}. {q.explanation}</p>}</fieldset>)}
 {!submitted&&!confirm&&<button type="button" onClick={()=>setConfirm(true)}>Review submission</button>}
 {confirm&&!submitted&&<div aria-label="Confirm assessment submission"><p>{plan.items.filter(q=>answers[q.id]===undefined).length} unanswered. You may return to your questions or submit now.</p><button type="button" onClick={()=>setConfirm(false)}>Continue answering</button> <button type="button" onClick={()=>{setSubmitted(true);setConfirm(false);}}>Submit assessment</button></div>}
 {result&&<div aria-label="Assessment results" role="region"><h3>Review your understanding</h3><p role="status">{result.correct} correct · {result.incorrect} to review · {result.unanswered} unanswered · {result.total} total</p><h4>Thinking levels</h4><ul>{result.byLevel.map(x=><li key={x.level}>{labels[x.level]}: {x.correct} of {x.total} correct; {x.incorrect} to review, {x.unanswered} unanswered</li>)}</ul><h4>Chapter feedback</h4><ul>{result.byChapter.map(x=><li key={x.chapterId}>{title(x.chapterId)}: {x.correct} of {x.total} correct; {x.incorrect} to review, {x.unanswered} unanswered</li>)}</ul><p>Revisit the selected concepts before trying again. This small practice sample does not measure chapter mastery.</p><button type="button" disabled={!result.reviewItemIds.length} onClick={()=>{const next=prepareStemReview(plan,answers);if(next)start(next);}}>Retry missed and unanswered questions</button> <button type="button" onClick={reset}>Choose chapters again</button></div>}
 {!submitted&&<details><summary>Leave this assessment</summary><p>Leaving clears this attempt without saving your answers.</p><button type="button" onClick={reset}>Discard attempt</button></details>}
 </>}
 </section>;
}
