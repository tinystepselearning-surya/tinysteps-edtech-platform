import {useState} from 'react';
import samples from '../../../packages/academy/content/sample-drafts.json';
import secondUnits from '../../../packages/academy/content/jee-second-units-drafts.json';
import openingUnits from '../../../packages/academy/content/jee-opening-units-drafts.json';
import historical from '../../../packages/academy/knowledge/jee-main-2026-reference.json';
import type {DraftInput,Lesson} from '../../../packages/academy/content/library';
const lessons=([...samples,...openingUnits,...secondUnits] as DraftInput[]).filter((x):x is DraftInput&{body:Lesson}=>x.body.kind==='lesson');
const subjectOf=(l:DraftInput)=>historical.concepts.find(c=>c.id===l.conceptIds[0])?.subject;
const subjects=['mathematics','physics','chemistry'] as const;
const headings={'explanation':'Understand the concept','worked-example':'Study a worked example','independent-practice':'Try independently','retrieval':'Recall and explain','misconception':'Check your reasoning'};
export function LearningWorkspace({initialLessonId}:{initialLessonId?:string}={}){
 const [selected,setSelected]=useState(()=>Math.max(0,lessons.findIndex(l=>l.id===initialLessonId))),[step,setStep]=useState(0),[reflection,setReflection]=useState('');
 const lesson=lessons[selected],block=lesson.body.blocks[step];
 return <section className="learning-workspace" aria-label="Learning experience lab"><h2>JEE digital learning experience</h2><p>JEE draft learning library · historical syllabus reference · not faculty-certified.</p>
 <nav aria-label="Sample lessons">{subjects.map(s=><button key={s} aria-pressed={subjectOf(lesson)===s} onClick={()=>{setSelected(lessons.findIndex(l=>subjectOf(l)===s));setStep(0);setReflection('');}}>{s}</button>)}</nav>
 <label>Choose a lesson<select value={selected} onChange={e=>{setSelected(Number(e.target.value));setStep(0);setReflection('');}}>{lessons.map((l,i)=>subjectOf(l)===subjectOf(lesson)?<option key={l.id} value={i}>{l.title}</option>:null)}</select></label>
 <article><span>Draft learning pathway · {step+1} of {lesson.body.blocks.length}</span><h3>{lesson.title}</h3><p><strong>Learning objective:</strong> {lesson.conceptIds.map(id=>historical.concepts.find(c=>c.id===id)?.objective).filter(Boolean).join(' ')}</p>
 <progress aria-label="Lesson steps" value={step+1} max={lesson.body.blocks.length}/><h4>{headings[block.kind]}</h4><p className="learning-text">{block.text}</p>
 {block.kind==='retrieval'&&<label>Try explaining in your own words (fictional response only)<textarea rows={3} value={reflection} onChange={e=>setReflection(e.target.value)}/></label>}
 <div className="learning-actions"><button disabled={step===0} onClick={()=>setStep(s=>s-1)}>Previous step</button><button disabled={step===lesson.body.blocks.length-1} onClick={()=>setStep(s=>s+1)}>Next step</button></div>
 <p>Progress here means steps viewed, not verified mastery.</p></article></section>;
}
