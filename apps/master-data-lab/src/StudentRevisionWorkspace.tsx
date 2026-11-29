import {RecallWorkspace,type RecallProps} from './RecallWorkspace';
import {conceptPages} from '../../../packages/academy/site/academic-pages';
import {PrerequisiteDiagnostic} from './PrerequisiteDiagnostic';
import type {SessionRecord} from '../../../packages/academy/assessment/performance';
import {useState} from 'react';
import {chapterPages} from '../../../packages/academy/site/knowledge-pages';
import {formulaDirectory,searchFormulas,revisionCoverage} from '../../../packages/academy/resources/revision';
import historical from '../../../packages/academy/knowledge/jee-main-2026-reference.json';
import {validateReference,type Reference,type Subject} from '../../../packages/academy/knowledge/registry';
import {draftResources} from './resource-data';
import {AcademicFormula} from './AcademicVisuals';
import {SiteLink} from './InstitutionalPages';
import type {ReviewView} from '../../../packages/academy/site/review-routes';
const formulas=formulaDirectory(chapterPages);
const coverage=revisionCoverage(validateReference(historical as Reference),draftResources);
const byConcept=new Map(coverage.concepts.map(c=>[c.id,c]));
type Props={view:'revision'|'concepts';go:(v:ReviewView)=>void;onLesson:(id:string)=>void;onPractice:(ids:string[])=>void;history?:SessionRecord[]}&RecallProps;
export function StudentRevisionWorkspace({view,go,onLesson,onPractice,history=[],ratings,onRate}:Props){
 const [subject,setSubject]=useState<Subject|'all'>('all'),[unit,setUnit]=useState('all'),[query,setQuery]=useState(''),[selected,setSelected]=useState('math-antiderivatives');
 const [missingOnly,setMissingOnly]=useState(false);
 const rows=searchFormulas(formulas,{subject:subject==='all'?undefined:subject,unitId:unit==='all'?undefined:unit,query});
 const conceptRows=coverage.concepts.filter(c=>(subject==='all'||c.subject===subject)&&(!missingOnly||!c.lesson||!c.question)&&[c.title,c.id,c.objective].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
 const current=byConcept.get(selected);
 const chapters=chapterPages.filter(c=>subject==='all'||c.subject===subject);
 const heading=view==='revision'?'Formula and revision centre':'Concept and prerequisite explorer';
 return <section aria-label={heading} className={'inst-page '+(view==='revision'?'revision-resource':'')}><div className="inst-page-heading"><p className="eyebrow">JEE MAIN · REVISION</p><h1>{heading}</h1><p>Original learning resources mapped to the historical 2026 syllabus. Check official NTA documents for current scope.</p></div>
 <nav className="knowledge-links" aria-label="Revision navigation"><SiteLink to="revision" go={go}>Formula library</SiteLink><SiteLink to="concepts" go={go}>Concept explorer</SiteLink><SiteLink to="resources" go={go}>Study materials</SiteLink></nav>
 <label className="inst-field">Revision subject<select value={subject} onChange={e=>{setSubject(e.target.value as Subject|'all');setUnit('all');}}><option value="all">All subjects</option><option value="mathematics">Mathematics</option><option value="physics">Physics</option><option value="chemistry">Chemistry</option></select></label>
 {<label className="inst-field">{view==='revision'?'Search formulas':'Search concepts'}<input value={query} onChange={e=>setQuery(e.target.value)}/></label>}
 {view==='revision'?<><label className="inst-field">Revision chapter<select value={unit} onChange={e=>setUnit(e.target.value)}><option value="all">All chapters</option>{chapters.map(c=><option key={c.unitId} value={c.unitId}>{c.title}</option>)}</select></label><RecallWorkspace key={subject+":"+unit} subject={subject} unit={unit} history={history} ratings={ratings} onRate={onRate} go={go} onLesson={onLesson} onPractice={onPractice}/><p role="status">{rows.length} matching revision entries</p><button className="inst-primary" disabled={!rows.length} onClick={()=>window.print()}>Print / save selected formulas</button><div className="records">{rows.map(f=><article key={f.id}><p className="eyebrow">{f.subject} · {f.chapter}</p><h2>{f.title}</h2><AcademicFormula unitId={f.unitId} title={f.title} fallback={f.expression}/><p>{f.condition}</p><SiteLink to={f.chapterId as ReviewView} go={go}>Open chapter</SiteLink></article>)}</div>{!rows.length&&<p>No matching entries. Change your filters.</p>}
 <section className="revision-print-sheet" aria-label="Printable formula selection"><h2>Tiny Steps Academy — Formula and revision sheet</h2><p>{subject==='all'?'All subjects':subject} · {rows.length} entries · {unit==='all'?'All matching chapters':chapterPages.find(c=>c.unitId===unit)?.title} {query?' · Search: '+query:''}</p><p>Original revision aid · Historical 2026 reference.</p>{rows.map(f=><article key={f.id}><h3>{f.chapter} — {f.title}</h3><p>{f.expression}</p><p>{f.condition}</p></article>)}</section></>:
 <><label><input type="checkbox" checked={missingOnly} onChange={e=>setMissingOnly(e.target.checked)}/> Show concepts missing a lesson or question</label><p role="status">{conceptRows.length} matching indexed concepts</p><div className="revision-concept-layout"><div className="revision-concept-list">{conceptRows.map(c=><button key={c.id} aria-pressed={selected===c.id} onClick={()=>setSelected(c.id)}>{c.title} · {c.subject}</button>)}</div>{current&&<article aria-label="Selected concept"><h2>{current.title}</h2><p>{current.subject} · {current.objective}</p><p>{current.lesson?'Linked lesson':'No linked lesson'} · {current.question?'Linked question':'No linked question'}</p>{(()=>{const p=conceptPages.find(c=>c.concept.id===current.id);return p?<p><SiteLink to={p.id} go={go}>Read full concept explanation</SiteLink></p>:null;})()}<h3>Direct prerequisites</h3>{current.prerequisites.length?current.prerequisites.map(id=><button key={id} onClick={()=>setSelected(id)}>{byConcept.get(id)?.title||id}</button>):<p>No direct prerequisites indexed.</p>}<h3>Related chapters</h3>{current.unitIds.map(id=>{const p=chapterPages.find(c=>c.unitId===id);return p?<p key={id}><SiteLink to={p.id} go={go}>{p.title}</SiteLink></p>:<p key={id}>{coverage.rows.find(r=>r.unitId===id)?.title} · chapter not developed</p>;})}<h3>Linked learning</h3>{[...new Map(draftResources.flatMap(r=>r.lessons).filter(l=>l.conceptIds.includes(current.id)).map(l=>[l.id,l])).values()].map(l=><button key={l.id} onClick={()=>onLesson(l.id)}>{l.title}</button>)}{current.question&&<button className="inst-primary" onClick={()=>onPractice([...new Set(draftResources.flatMap(r=>r.questions).filter(q=>q.conceptIds.includes(current.id)).map(q=>q.id))].slice(0,30))}>Practise this concept</button>}<PrerequisiteDiagnostic key={current.id} targetId={current.id} history={history} onPractice={onPractice} onLesson={onLesson}/></article>}</div></>}
 </section>;
}
