import {useState} from 'react';
import {pagePlan,validatePagePlan,evidenceRequirements} from '../../../packages/academy/site/page-plan';
const pages=validatePagePlan(pagePlan);
export function SiteReviewWorkspace({onResources,onPractice}:{onResources:()=>void;onPractice:()=>void}){
 const [id,setId]=useState('jee');const p=pages.find(x=>x.id===id)!;
 return <section aria-label="Academy website structure"><p>Proposed page families. Not published routes or course offers.</p>
 <nav aria-label="Proposed website pages">{pages.map(x=><button key={x.id} aria-pressed={id===x.id} onClick={()=>setId(x.id)}>{x.title}</button>)}</nav>
 <h2>{p.title}</h2><p>Planned path: <code>{p.path}</code></p><div className="records">{p.sections.map(x=><article key={x.title}><span>{x.status==='evidence-required'?'Evidence pending':x.status==='draft-resources'?'Draft resources available':'Planned section'}</span><h3>{x.title}</h3><p>{x.detail}</p>{x.title==='Study materials'||x.title==='Study resources'?<button onClick={onResources}>Explore draft study materials</button>:x.title==='Practice and tests'?<button onClick={onPractice}>Explore draft practice</button>:null}</article>)}</div>
 <details className="audit-details"><summary>Institutional evidence requirements</summary>{evidenceRequirements.map(e=><article key={e.id}><h3>{e.id}</h3><p>Awaiting evidence and approval.</p><p>{e.fields.join(' · ')}</p></article>)}</details></section>;
}
