import {useState} from 'react';
import {usePublicAudience} from './PublicAudience';
import {DirectAnswer,AcademicEvidence} from './AcademicEvidence';
import {solvedAnswerUnits} from '../../../packages/academy/site/academic-answers';
import {conceptPages,solvedPages,academicReference} from '../../../packages/academy/site/academic-pages';
import {chapterPages,subjectPages} from '../../../packages/academy/site/knowledge-pages';
import type {ReviewView} from '../../../packages/academy/site/review-routes';
import {SiteLink} from './InstitutionalPages';
import {AcademicVisual} from './AcademicVisuals';
import {CapacitorSolutionSteps} from './CapacitorSolutionSteps';
const labels={explanation:'Understand the concept','worked-example':'Worked example', 'independent-practice':'Try independently',misconception:'Avoid this mistake',retrieval:'Recall and explain'};
function answerText(answer:typeof solvedPages[number]['question']['body']['answer']){return answer.type==='numeric'?answer.value:answer.choices.find(c=>c.id===answer.correctId)?.text;}
function WorkedProblem({solved,linked,go,interactive}:{solved:typeof solvedPages[number];linked:typeof conceptPages[number]|undefined;go:(id:ReviewView)=>void;interactive:boolean}){
 const [tryFirst,setTryFirst]=useState(false),[revealed,setRevealed]=useState(false);
 const hidden=interactive&&tryFirst&&!revealed;
 return <section className="inst-section worked-problem"><h2>Problem</h2><p>{solved.question.body.stem}</p>{interactive&&<div className="solution-controls"><button type="button" aria-pressed={tryFirst} onClick={()=>{setTryFirst(v=>!v);setRevealed(false);}}>Try independently</button>{tryFirst&&<button type="button" aria-expanded={revealed} aria-controls="worked-answer" onClick={()=>setRevealed(v=>!v)}>{revealed?'Hide answer and solution':'Reveal answer and solution'}</button>}{hidden&&<p>Work through the problem on paper before revealing the original explanation.</p>}</div>}<div id={interactive?'worked-answer':undefined} hidden={hidden}><div data-academic-answer="true"><h2>Answer</h2><p>{solvedAnswerUnits[solved.question.id]||answerText(solved.question.body.answer)}</p></div><h2>Worked solution</h2><p>{solved.question.body.solution}</p>{interactive&&solved.question.id==='q-capacitor-series-energy'&&<CapacitorSolutionSteps/>}</div>{linked&&<p><SiteLink to={linked.id} go={go}>Understand {linked.concept.title}</SiteLink></p>}</section>;
}
export function AcademicResourcePage({view,go,onPractice}:{view:ReviewView;go:(id:ReviewView)=>void;onPractice:(ids:string[])=>void}){
 const pub=usePublicAudience();
 const concept=conceptPages.find(p=>p.id===view),solved=solvedPages.find(p=>p.id===view),page=concept||solved;
 if(!page)return null;
 const subject=subjectPages.find(s=>s.subject===page.concept.subject)!;
 const linked=conceptPages.find(p=>p.concept.id===page.concept.id);
 const related=solvedPages.filter(p=>p.concept.id===page.concept.id&&p.id!==view);
 const neighbours=conceptPages.filter(p=>p.chapter.unitId===page.chapter.unitId&&p.concept.id!==page.concept.id);
 const nextConcepts=conceptPages.filter(p=>p.concept.prerequisites.includes(page.concept.id));
 return <section className="inst-page"><nav aria-label="Academic breadcrumb" className="knowledge-links"><SiteLink to="resources" go={go}>Study materials</SiteLink><SiteLink to={subject.id} go={go}>{subject.title}</SiteLink><SiteLink to={page.chapter.id} go={go}>{page.chapter.title}</SiteLink><span aria-current="page">{concept?concept.concept.title:solved!.question.title}</span></nav>
 <div className="inst-page-heading"><p className="eyebrow">{pub?'JEE MAIN · ORIGINAL LEARNING MATERIAL':'JEE MAIN · ORIGINAL HISTORICAL 2026 DRAFT'}</p><h1>{concept?concept.concept.title:solved!.question.title}</h1><p>{concept?concept.concept.objective:'Original worked problem · '+page.chapter.title}</p></div>
 {concept&&<><DirectAnswer id={concept.concept.id}/><section className="inst-section"><h2>Concept explanation and worked examples</h2>{concept.lessons.map(l=><article key={l.id}><h3>{l.title}</h3>{l.body.blocks.map((b,i)=><div key={i}><h4>{labels[b.kind]}</h4><p>{b.text}</p></div>)}<AcademicVisual lessonId={l.id}/></article>)}</section><section className="inst-section"><h2>Practise this concept</h2><p>{concept.questionIds.length} linked original {pub?'':'draft '}questions.</p><button className="inst-primary" onClick={()=>onPractice(concept.questionIds.slice(0,30))}>Practise this concept</button></section></>}
 {solved&&<WorkedProblem key={solved.id} solved={solved} linked={linked} go={go} interactive={pub}/>}
 <section className="inst-section"><h2>Prerequisite concepts</h2>{page.concept.prerequisites.length?<ul>{page.concept.prerequisites.map(id=>{const p=conceptPages.find(c=>c.concept.id===id),c=academicReference.concepts.find(c=>c.id===id),unit=academicReference.mappings.find(m=>m.conceptId===id),chapter=chapterPages.find(ch=>ch.unitId===unit?.unitId);return <li key={id}>{p?<SiteLink to={p.id} go={go}>{p.concept.title}</SiteLink>:pub&&chapter?<>{c?.title||id} — <SiteLink to={chapter.id} go={go}>study in {chapter.title}</SiteLink></>:c?.title||id}</li>;})}</ul>:<p>No direct prerequisites indexed.</p>}<h2>Continue learning</h2><p><SiteLink to={page.chapter.id} go={go}>Return to {page.chapter.title}</SiteLink></p>{related.map(p=><p key={p.id}><SiteLink to={p.id} go={go}>{p.question.title}</SiteLink></p>)}{neighbours.length>0&&<><h3>Related concepts in this chapter</h3><ul>{neighbours.map(p=><li key={p.id}><SiteLink to={p.id} go={go}>{p.concept.title}</SiteLink></li>)}</ul></>}{pub&&nextConcepts.length>0&&<><h3>Concepts that build on this foundation</h3><ul>{nextConcepts.map(p=><li key={p.id}><SiteLink to={p.id} go={go}>{p.concept.title}</SiteLink></li>)}</ul></>}<p><SiteLink to="revision" go={go}>Explore formula revision</SiteLink></p></section>
 <AcademicEvidence unitId={page.chapter.unitId}/><p className="inst-note">{pub?'Original learning material mapped to the historical 2026 reference. Not an official examination question or a complete current syllabus guide.':'Original academic draft. Historical 2026 reference. Independent faculty review and current-cycle reconciliation pending. Not an official examination question or certified syllabus guide.'}</p></section>;
}
