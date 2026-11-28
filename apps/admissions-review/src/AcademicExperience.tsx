import type {Page,Partner,Campus} from './catalogue';
import {pathways} from './catalogue';
import {pathwayGuide,decisionTopics,studyFormatGuide} from './academic-guidance';
const base=(p:Partner)=>'/'+p.slug+'/';
export function AcademicConsiderations({campus}:{campus?:Campus}){
 const format=campus?studyFormatGuide(campus.mode):null;
 return <section className="academic-considerations"><p className="section-kicker">Academic and practical considerations</p><h2>What matters beyond choosing a course</h2><p>Use these decision criteria to compare the actual arrangements. They are guidance, not verified features of this institution.</p><div className="academic-grid">{decisionTopics.map(t=><article key={t.title}><h3>{t.title}</h3><p>{t.text}</p></article>)}{format&&<article className="format-consideration"><h3>{format.title}</h3><p>{format.text}</p></article>}</div></section>
}
export function ProgrammeExperience({partner,programme}:{partner:Partner;programme:NonNullable<Page['programme']>}){
 const guide=pathwayGuide(programme.slug);
 if(!guide)return null;
 return <><section className="programme-intro"><p className="section-kicker">Understand the pathway</p><h2>{programme.name}: what to consider</h2><p className="lead-copy">{guide.summary}</p><p className="card-note">General academic orientation. This does not confirm an offering, syllabus, eligibility, faculty or admission at {partner.name}.</p></section>
 <section><p className="section-kicker">Subject foundations</p><h2>What students typically study</h2><div className="academic-grid">{guide.subjects.map(s=><article key={s}><p>{s}</p></article>)}</div></section>
 <section><p className="section-kicker">Effective preparation</p><h2>A suggested learning approach</h2><div className="decision-grid">{guide.approach.map((s,i)=><article key={s}><span className="step-number">{String(i+1).padStart(2,'0')}</span><p>{s}</p></article>)}</div><p className="card-note">Suggested study practices, not a claim about the institution's teaching model.</p></section>
 <section className="campus-questions"><p className="section-kicker">Before enrolling</p><h2>Questions to confirm with admissions</h2><div className="question-grid">{guide.questions.map((q,i)=><article key={q}><span className="step-number">{String(i+1).padStart(2,'0')}</span><h3>{q}</h3><p>Confirm the current approved offering and terms.</p></article>)}</div></section>
 <AcademicConsiderations/><section><h2>Related academic pathways</h2><div className="pathway-links">{guide.related.map(s=><a key={s} href={base(partner)+'programmes/'+s+'/'}>{pathways.find(p=>p.slug===s)?.name} <span aria-hidden="true">→</span></a>)}</div></section>
 <section className="campus-cta"><div><p className="section-kicker">Your next step</p><h2>Find the right campus and programme</h2><p>Compare study formats and prepare your questions. Availability and admission dates are not confirmed.</p></div><a className="action" href={base(partner)+'campuses/'}>Review campus options</a></section></>
}
