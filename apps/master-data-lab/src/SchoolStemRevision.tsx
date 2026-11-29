import {useState} from 'react';
import {chapters,books} from '../../../packages/academy/content/school-stem-curriculum';
import {buildRevisionPlan,recallQueue,referencesFor,revisionLessonTitle,type RecallRating,type RevisionPlan} from '../../../packages/academy/content/school-stem-revision';
type Props={grade:6|7;recommended:readonly string[];openChapter:(id:string)=>void};
export function SchoolStemRevision({grade,recommended,openChapter}:Props){
 const [choice,setChoice]=useState(''),[selected,setSelected]=useState<string[]>([]),[plan,setPlan]=useState<RevisionPlan|null>(null);
 const [ratings,setRatings]=useState<Record<string,RecallRating>>({}),[revealed,setRevealed]=useState(false),[activeId,setActiveId]=useState(''),[referenceChapter,setReferenceChapter]=useState('all');
 const available=chapters.filter(c=>c.grade===grade);
 const title=(id:string)=>available.find(c=>c.id===id)?.topic??id;
 const queue=plan?recallQueue(plan,ratings):[];
 const card=queue.find(c=>c.id===activeId)??queue[0];
 const remembered=plan?.cards.filter(c=>ratings[c.id]==='remembered').length??0;
 function start(ids:readonly string[]){const p=buildRevisionPlan(grade,ids);setPlan(p);setSelected([...ids]);setChoice('');setRatings({});setRevealed(false);setActiveId(p.cards[0]?.id??'');}
 function rate(rating:RecallRating){if(!plan||!card||!revealed)return;const next={...ratings,[card.id]:rating};const q=recallQueue(plan,next);setRatings(next);setActiveId((q.find(c=>c.id!==card.id)??q[0])?.id??'');setRevealed(false);}
 return <section className="inst-section" aria-label="STEM revision centre"><h2>Intelligent revision centre</h2><p>Choose concepts to revisit, recall an answer before revealing it, and practise cards you want to see again. Recommendations use the current session only, not a mastery score.</p>
 {recommended.length>0&&<div><h3>Revision from your last mixed assessment</h3><p>{recommended.map(title).join(' · ')}. Includes missed, unanswered or written self-review items.</p><button type="button" onClick={()=>start(recommended)}>Start recommended revision</button></div>}
 <details open={plan!==null||undefined}><summary>Build a chapter revision session</summary><label className="inst-field">Revision chapter<select aria-label="Revision chapter" value={choice} onChange={e=>setChoice(e.target.value)}><option value="">Choose a chapter</option>{available.map(c=><option value={c.id} key={c.id} disabled={selected.includes(c.id)}>{books.find(b=>b.id===c.bookId)?.title} · {c.topic}</option>)}</select></label>
 <button type="button" disabled={!choice||selected.length>=3||selected.includes(choice)} onClick={()=>{setSelected(s=>[...s,choice]);setChoice('');}}>Add revision chapter</button>
 <ul>{selected.map(id=><li key={id}>{title(id)} <button type="button" aria-label={'Remove revision '+title(id)} onClick={()=>setSelected(s=>s.filter(x=>x!==id))}>Remove</button></li>)}</ul><button type="button" disabled={!selected.length} onClick={()=>start(selected)}>Start recall session</button>
 {plan&&<div aria-label="Recall session" role="region"><h3>Recall before revealing</h3><p aria-live="polite">{remembered} of {plan.cards.length} cards marked remembered · {queue.length} remaining.</p>
 <p>{plan.lessonIds.length} selected lessons · {plan.prerequisiteIds.length} earlier prerequisite lessons. Earlier grades may appear as prerequisites.</p>
 {card?<><p><strong>Class {card.grade} · {revisionLessonTitle(card.lessonId)?.title}</strong></p><p>{card.prompt}</p>{revealed?<><p><strong>Answer:</strong> {card.answer}</p><p>{card.explanation}</p><button type="button" onClick={()=>rate('again')}>Practise again</button> <button type="button" onClick={()=>rate('remembered')}>I remembered</button></>:<button type="button" onClick={()=>setRevealed(true)}>Reveal recall answer</button>}</>:<p>Session complete. Your self-ratings are not a verified measure of mastery.</p>}
 <details><summary>Inspect prerequisite learning order</summary><ol>{plan.cards.map(c=><li key={c.id}>Class {c.grade} · {revisionLessonTitle(c.lessonId)?.title}{c.grade===grade&&<> <button type="button" onClick={()=>openChapter(c.chapterId)}>Show chapter lessons</button></>}</li>)}</ol></details>
 <button type="button" onClick={()=>start(plan.chapterIds)}>Restart recall session</button> <button type="button" onClick={()=>{setPlan(null);setRatings({});setRevealed(false);setActiveId('');}}>End recall session</button></div>}
 </details>
 <details><summary>Formula and scientific concept references</summary><label className="inst-field">Reference chapter<select aria-label="Reference chapter" value={referenceChapter} onChange={e=>setReferenceChapter(e.target.value)}><option value="all">All reference topics</option>{available.filter(c=>referencesFor(grade,c.id).length>0).map(c=><option key={c.id} value={c.id}>{c.topic}</option>)}</select></label>
 {referencesFor(grade,referenceChapter).map((r,i)=><article key={i} className="stem-revision-reference"><h3>{r.title}</h3><p>{r.rule}</p><p>Example: {r.example}</p><p>When to use: {r.condition}</p></article>)}</details>
 <p>Recall cards reuse existing lesson questions without multiple-choice cues. No additional original assessment questions are counted. Ratings and recommendations are not saved after reload or class change.</p></section>;
}
