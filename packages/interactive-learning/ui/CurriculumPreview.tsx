import * as React from 'react';
import {useMemo,useState} from 'react';
import {buildCurriculum,curriculumScope} from '../curriculum/bridge.ts';
import {assessmentPathways,type BankFilter} from '../assessment/bank.ts';
import type {Pathway} from '../activities/academic-practice.ts';
import type {ExamLab} from '../activities/exam-practice.ts';
export function CurriculumPreview({pathway,initialUnit,onPathway,onBack,onLab,onAssessment,labNames,publicLearning=false}:{publicLearning?:boolean;pathway:Pathway;initialUnit?:string;onPathway:(p:Pathway)=>void;onBack:()=>void;onLab:(lab:ExamLab,view:'experiment'|'practice',unitId:string)=>void;onAssessment:(filter:BankFilter)=>void;labNames:Readonly<Partial<Record<ExamLab,string>>>}){
 const curriculum=useMemo(()=>buildCurriculum(pathway),[pathway]),first=curriculum.units.find(u=>u.id===initialUnit)??curriculum.units[0];
 const [subject,S]=useState(first.subject),[id,I]=useState(first.id),[supplementary,U]=useState(false);
 const units=curriculum.units.filter(u=>u.subject===subject),unit=units.find(u=>u.id===id)??units[0],eligible=unit.labs.filter(l=>supplementary||l.mapping==='topic-linked'),slots=eligible.reduce((n,l)=>n+l.slots,0);
 return <section className="ilp-assessment ilp-curriculum" aria-label="Curriculum explorer">
 <header className="ilp-assessment-heading"><div><p className="exam-kicker">{publicLearning?'TINY STEPS ACADEMY · CURRICULUM EXPLORER':'TINY STEPS ACADEMY · CURRICULUM REVIEW'}</p><h1>Curriculum explorer</h1></div><button onClick={onBack}>Return to laboratories</button></header>
 <p className="ilp-assessment-note">{publicLearning?'Explore available topic links and supplementary learning. Historical syllabus associations have not been independently verified and do not represent full syllabus coverage. No student records are saved.':'Isolated learning preview · academic review pending. Existing syllabus registry associations await independent source verification and are not full curriculum coverage. No public route or student record changes.'}</p>
 <div className="ilp-assessment-card"><div className="ilp-assessment-form">
 <label>Curriculum programme<select aria-label="Curriculum programme" value={pathway} onChange={e=>onPathway(e.target.value as Pathway)}>{assessmentPathways.map(p=><option key={p}>{p}</option>)}</select></label>
 <label>Curriculum subject<select aria-label="Curriculum subject" value={subject} onChange={e=>{const u=curriculum.units.find(u=>u.subject===e.target.value)!;S(u.subject);I(u.id);}}>{[...new Set(curriculum.units.map(u=>u.subject))].map(s=><option key={s}>{s}</option>)}</select></label>
 <label>Curriculum unit<select aria-label="Curriculum unit" value={unit.id} onChange={e=>I(e.target.value)}>{units.map(u=><option key={u.id} value={u.id}>{u.unit===u.title?u.title:u.unit+' · '+u.title}</option>)}</select></label></div>
 <p>{pathway} · Registry reference {curriculum.referenceYear}{curriculum.provisional?' · Provisional':''}</p>
 <h2>{unit.title}</h2>{unit.historicalChapter?<><p>{unit.historicalChapter.summary}</p><p className="ilp-assessment-note">Academy chapter reference: {unit.historicalChapter.id} · historical {unit.historicalChapter.cycle}. Chapter path: {unit.historicalChapter.path}</p><details><summary>Existing chapter formula reference</summary>{unit.historicalChapter.formulas.map(f=><div key={f.title}><h4>{f.title}</h4><p>{f.expression}</p><p>{f.condition}</p></div>)}</details></>:<p>Programme-specific unit or heading association only. No Academy lesson crosswalk is asserted.</p>}
 <label className="ilp-check"><input type="checkbox" checked={supplementary} onChange={e=>U(e.target.checked)}/>Include supplementary learning</label>
 <p role="status">{eligible.length} linked {eligible.length===1?'laboratory':'laboratories'} · {slots} {publicLearning?'practice slots':'draft practice slots'}</p>
 {!eligible.length&&<p>No eligible ILP laboratory currently linked to this unit. No substitute chapter or question set will be generated.</p>}
 <button className="exam-primary" disabled={!slots} onClick={()=>onAssessment(curriculumScope(pathway,unit.id,undefined,supplementary))}>Start unit assessment</button>
 {eligible.map(l=><article className="ilp-curriculum-lab" key={l.lab}><h3>{labNames[l.lab]??l.lab}</h3><p>{l.slots} {publicLearning?'practice slots':'draft slots'} · {l.mapping==='supplementary'?'Supplementary':'Topic-linked'}</p>{l.concept?<><p><strong>Historical concept:</strong> {l.concept.title}</p><p>{l.concept.objective}</p>{l.concept.prerequisites.length>0&&<p>Historical prerequisite references: {l.concept.prerequisites.map(p=>p.title).join(', ')}</p>}<p className="ilp-assessment-note">Explicit concept crosswalk · faculty review pending</p></>:<p className="ilp-assessment-note">Unit association only; exact concept/lesson alignment pending.</p>}
 <div className="ilp-assessment-actions"><button onClick={()=>onLab(l.lab,'experiment',unit.id)}>Open linked experiment</button><button onClick={()=>onLab(l.lab,'practice',unit.id)}>Open linked practice</button><button onClick={()=>onAssessment(curriculumScope(pathway,unit.id,l.lab,supplementary))}>Start concept assessment</button></div></article>)}
 </div></section>;
}
