import { partners, pathways, resolvePage, type Partner } from './catalogue';
import './review.css';
import {CampusEvidence,InstitutionEvidence} from './EvidenceReview';
import {Breadcrumbs,SeoReview} from './SeoReview';
import {InquiryReview} from './InquiryReview';
import {EnquiryExperience} from './EnquiryExperience';
import {StaffAdministrationReview} from './StaffAdministrationReview';
import {AcademicConsiderations,ProgrammeExperience} from './AcademicExperience';
import {CampusDirectory,InstitutionOverview,CampusProfile,LocalContentReview} from './CampusExperience';
const base=(p:Partner)=>'/'+p.slug+'/';
function ProgrammeCards({partner}:{partner:Partner}){return <div className="cards">{pathways.map(p=><article key={p.slug}><h3><a href={base(partner)+'programmes/'+p.slug+'/'}>{p.name}</a></h3><p>{p.description}</p></article>)}</div>}
export function App({path}:{path:string}){
 const page=resolvePage(path);const p=page?.partner;const c=page?.campus;
 return <main><header className="top"><a className="brand" href="/">Tiny Steps <strong>Admissions</strong></a><span className="notice">Internal design review · Not open for admissions</span></header>
 {p&&<nav aria-label="Institution navigation"><a href={base(p)}>{p.name}</a><a href={base(p)+'campuses/'}>Campuses</a><a href={base(p)+'programmes/'}>Programmes</a><a href={base(p)+'apply/'}>Admission guidance</a></nav>}
 {page&&<Breadcrumbs page={page}/>}
 <section className={"hero"+(p&&["institution","campus","directory"].includes(page?.kind??"")?" hero-institution":"")}><div className="wrap"><p className="eyebrow">{p?'Institutional admissions · Draft profile':'Institutional discovery'}</p><h1>{page?.title??'Page not found'}</h1><p>{page?.description??'Choose an institution from the admissions review home.'}</p>{p&&page?.kind==='institution'&&<div className="hero-actions"><a className="action" href={base(p)+'campuses/'}>Explore campuses</a><a className="hero-secondary" href={base(p)+'programmes/'}>Academic pathways</a></div>}{p&&c&&<div className="hero-actions"><a className="action" href={base(p)+'apply/'}>Admission guidance</a><a className="hero-secondary" href={base(p)+'campuses/'}>All campuses</a></div>}</div></section>
 <div className="wrap content">
 {!page&&<a href="/">Return to admissions home</a>}
 {page?.kind==='home'&&<section><h2>Institutional partners under review</h2><div className="cards">{partners.map(partner=><article key={partner.id}><span className="tag">Draft partnership profile</span><h3><a href={base(partner)}>{partner.name}</a></h3><p>{partner.campuses.length} draft campus records</p><a className="more" href={base(partner)}>Explore institution →</a></article>)}</div></section>}
 {p&&page?.kind==='institution'&&<><InstitutionOverview partner={p}/><CampusDirectory partner={p}/><section><p className="section-kicker">Academic direction</p><h2>Explore academic pathways</h2><ProgrammeCards partner={p}/><p className="card-note">Pathways are for orientation; actual campus offerings are not yet confirmed.</p></section><AcademicConsiderations/></>}
 {p&&page?.kind==='directory'&&<CampusDirectory partner={p}/>}
 {p&&page?.kind==='directory'&&<details className="review-disclosure"><summary>Internal campus evidence review</summary><InstitutionEvidence partner={p}/></details>}
 {p&&page?.kind==='campus'&&c&&<><CampusProfile partner={p} campus={c}/><details className="review-disclosure"><summary>Internal campus evidence and local SEO review</summary><CampusEvidence partner={p} campus={c}/><LocalContentReview partner={p} campus={c}/></details></>}
 {p&&page?.kind==='programmes'&&<section><h2>Pathway directory</h2><ProgrammeCards partner={p}/><p>Programme availability and fees have not been approved.</p></section>}
 {p&&page?.kind==='programme'&&page.programme&&<ProgrammeExperience partner={p} programme={page.programme}/>}
 {p&&page?.kind==='guidance'&&<section><h2>Prepare for counselling</h2><ol><li>Identify your current class and preferred academic pathway.</li><li>Compare campus and study format options.</li><li>Confirm eligibility, fees and application dates with authorized staff.</li></ol><p className="warning">This preview does not collect personal information, accept applications or take payments.</p></section>}
 {p&&page&&['guidance','campus','programme'].includes(page.kind)&&<EnquiryExperience key={page.path} partner={p} page={page}/>}
 {p&&page&&['guidance','campus','programme'].includes(page.kind)&&<details className="review-disclosure"><summary>Internal inquiry and counsellor CRM simulation</summary><InquiryReview partner={p} page={page}/></details>}
 {p&&page?.kind==='institution'&&<details className="review-disclosure"><summary>Internal staff administration workspace</summary><StaffAdministrationReview partner={p}/></details>}
 {page&&<details className="review-disclosure"><summary>Internal technical SEO plan</summary><SeoReview page={page}/></details>}
 </div><footer><div className="wrap">Tiny Steps EdTech · Development review only. Institutional branding, campus facts and programme availability require approval before publication.</div></footer></main>
}
