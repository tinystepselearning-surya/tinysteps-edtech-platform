import {useState} from 'react';
import {buildChapterPathways,chapterPracticeBatch} from '../../../packages/academy/resources/chapter-pathways';
import {academicReference,conceptPages} from '../../../packages/academy/site/academic-pages';
import {allDrafts} from './draft-inventory';
import type {DraftInput} from '../../../packages/academy/content/library';
import type {ReviewView} from '../../../packages/academy/site/review-routes';
import {SiteLink} from './InstitutionalPages';
const pathways=buildChapterPathways(academicReference,allDrafts as DraftInput[]);
const labels={foundation:'Foundation',application:'Application',challenge:'Challenge'};
function PracticeGroup({ids,label,onPractice}:{ids:string[];label:string;onPractice:(ids:string[])=>void}){
 const [batch,setBatch]=useState(0),total=Math.ceil(ids.length/30),index=Math.min(batch,Math.max(0,total-1)),selected=chapterPracticeBatch(ids,index*30);
 return <div><strong>{label}: {ids.length} questions</strong>{ids.length>0?<>{total>1&&<label>Question batch<select value={index} onChange={e=>setBatch(Number(e.target.value))}>{Array.from({length:total},(_,i)=><option key={i} value={i}>{i+1} of {total}</option>)}</select></label>} <button type="button" onClick={()=>onPractice(selected)}>Practise {label.toLowerCase()} ({selected.length})</button></>:<p>More questions to be added at this level.</p>}</div>;
}
export function ChapterPathway({unitId,go,onLesson,onPractice}:{unitId:string;go:(id:ReviewView)=>void;onLesson:(id:string)=>void;onPractice:(ids:string[])=>void}){
 const plan=pathways.find(p=>p.unitId===unitId);if(!plan)return null;
 return <section className="inst-section" aria-label="Chapter learning pathway"><h2>Chapter learning pathway</h2><p>Study in the suggested prerequisite-first order. Start at the concepts you need, rather than repeating material you already understand.</p><p>{plan.steps.length} indexed concepts · {plan.lessonCount} linked lessons · {plan.questionCount} unique chapter questions.</p>
 {plan.foundations.length>0&&<details><summary>Before you begin: prerequisite concepts ({plan.foundations.length})</summary><p>Review these directly linked foundations from other chapters if needed.</p><ul>{plan.foundations.map(c=>{const page=conceptPages.find(p=>p.concept.id===c.conceptId);return <li key={c.conceptId}><strong>{c.title}</strong> · {c.subject}{page?<p><SiteLink to={page.id} go={go}>Read prerequisite explanation</SiteLink></p>:c.lessons.map(l=><button key={l.id} onClick={()=>onLesson(l.id)}>{l.title}</button>)}{!page&&!c.lessons.length&&<p>No linked lesson yet.</p>}</li>;})}</ul></details>}
 <h3>Learn and apply each concept</h3><ol>{plan.steps.map((step,i)=>{const page=conceptPages.find(p=>p.concept.id===step.conceptId);return <li key={step.conceptId}><article className="chapter-note"><h4>{step.title}</h4><p>{step.objective}</p>{page&&<p><SiteLink to={page.id} go={go}>Read concept explanation</SiteLink></p>}{step.lessons.map(l=><button key={l.id} onClick={()=>onLesson(l.id)}>{l.title}{l.conceptIds.length>1?' (shared lesson)':''}</button>)}{!step.lessons.length&&<p>No linked lesson yet.</p>}<details><summary>Concept practice by difficulty</summary>{step.practice.map(g=><PracticeGroup key={g.difficulty} ids={g.questionIds} label={labels[g.difficulty]} onPractice={onPractice}/>)}</details></article></li>;})}</ol>
 <h3>Consolidate the chapter</h3><p>Try foundation questions first if needed, then application and challenge questions. A challenge set is not a calibrated JEE Advanced assessment.</p>{plan.practice.map(g=><PracticeGroup key={g.difficulty} ids={g.questionIds} label={labels[g.difficulty]} onPractice={onPractice}/>)}<p>After practising, review the chapter formulas and use <SiteLink to="performance" go={go}>My learning</SiteLink> for session-based revision. Shared questions can appear under several concepts; the chapter totals count them once.</p></section>;
}
