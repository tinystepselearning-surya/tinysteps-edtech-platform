import { partners, pathways, resolvePage, type Partner, type Campus } from './catalogue';
import './review.css';
import {CampusEvidence,InstitutionEvidence} from './EvidenceReview';
import {Breadcrumbs,SeoReview} from './SeoReview';
import {InquiryReview} from './InquiryReview';
const base=(p:Partner)=>'/'+p.slug+'/';
const campusLink=(p:Partner,c:Campus)=>base(p)+'campuses/'+c.slug+'/';
function CampusCards({partner}:{partner:Partner}){return <div className="cards">{partner.campuses.map(c=><article key={c.id}><span className="tag">{c.mode}</span><h3><a href={campusLink(partner,c)}>{c.name}</a></h3><p>{c.area}</p><a className="more" href={campusLink(partner,c)}>Review campus details →</a></article>)}</div>}
function ProgrammeCards({partner}:{partner:Partner}){return <div className="cards">{pathways.map(p=><article key={p.slug}><h3><a href={base(partner)+'programmes/'+p.slug+'/'}>{p.name}</a></h3><p>{p.description}</p></article>)}</div>}
export function App({path}:{path:string}){
 const page=resolvePage(path);const p=page?.partner;const c=page?.campus;
 return <main><header className="top"><a className="brand" href="/">Tiny Steps <strong>Admissions</strong></a><span className="notice">Internal design review · Not open for admissions</span></header>
 {p&&<nav aria-label="Institution navigation"><a href={base(p)}>{p.name}</a><a href={base(p)+'campuses/'}>Campuses</a><a href={base(p)+'programmes/'}>Programmes</a><a href={base(p)+'apply/'}>Admission guidance</a></nav>}
 {page&&<Breadcrumbs page={page}/>}
 <section className="hero"><div className="wrap"><p className="eyebrow">{p?'Institutional admissions · Draft profile':'Institutional discovery'}</p><h1>{page?.title??'Page not found'}</h1><p>{page?.description??'Choose an institution from the admissions review home.'}</p>{p&&page?.kind==='institution'&&<a className="action" href={base(p)+'campuses/'}>Explore campuses</a>}</div></section>
 <div className="wrap content">
 {!page&&<a href="/">Return to admissions home</a>}
 {page?.kind==='home'&&<section><h2>Institutional partners under review</h2><div className="cards">{partners.map(partner=><article key={partner.id}><span className="tag">Draft partnership profile</span><h3><a href={base(partner)}>{partner.name}</a></h3><p>{partner.campuses.length} draft campus records</p><a className="more" href={base(partner)}>Explore institution →</a></article>)}</div></section>}
 {p&&page?.kind==='institution'&&<><section><h2>Find a campus that suits your study routine</h2><CampusCards partner={p}/></section><section><h2>Explore academic pathways</h2><ProgrammeCards partner={p}/></section></>}
 {p&&page?.kind==='directory'&&<section><h2>Campus directory</h2><p>Names, locations and formats below are carried over from the showcase and await verification.</p><CampusCards partner={p}/></section>}
 {p&&page?.kind==='directory'&&<InstitutionEvidence partner={p}/>}
 {p&&page?.kind==='campus'&&c&&<><section className="detail"><h2>Campus profile</h2><dl><dt>Locality (draft)</dt><dd>{c.area}</dd><dt>Address (draft)</dt><dd>{c.address}</dd><dt>Study format (draft)</dt><dd>{c.mode}</dd></dl><p>Do not rely on this information for travel or enrolment until it is verified by the institution.</p></section><section><h2>Questions to discuss before choosing this campus</h2><ul><li>Which streams and entrance preparation programmes are available for my academic year?</li><li>What are the confirmed class timings and study arrangements?</li><li>What are the current eligibility, fees and campus visit options?</li></ul><a className="action" href={base(p)+'apply/'}>Review admission guidance</a></section><CampusEvidence partner={p} campus={c}/><section><h2>Other campus options</h2><ul>{p.campuses.filter(v=>v.id!==c.id).map(v=><li key={v.id}><a href={campusLink(p,v)}>{v.name}</a></li>)}</ul></section></>}
 {p&&page?.kind==='programmes'&&<section><h2>Pathway directory</h2><ProgrammeCards partner={p}/><p>Programme availability and fees have not been approved.</p></section>}
 {p&&page?.kind==='programme'&&<section><h2>Before choosing a programme</h2><p>Discuss eligibility, academic goals, study format, faculty, assessment schedule and fees with authorized admissions staff. This page does not confirm a Sri Rama offering.</p><a className="action" href={base(p)+'campuses/'}>Review campus options</a></section>}
 {p&&page?.kind==='guidance'&&<section><h2>Prepare for counselling</h2><ol><li>Identify your current class and preferred academic pathway.</li><li>Compare campus and study format options.</li><li>Confirm eligibility, fees and application dates with authorized staff.</li></ol><p className="warning">This preview does not collect personal information, accept applications or take payments.</p></section>}
 {p&&page&&['guidance','campus','programme'].includes(page.kind)&&<InquiryReview partner={p} page={page}/>}
 {page&&<SeoReview page={page}/>}
 </div><footer><div className="wrap">Tiny Steps EdTech · Development review only. Institutional branding, campus facts and programme availability require approval before publication.</div></footer></main>
}
