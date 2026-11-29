import {pages,type Page} from './catalogue';
import {seoPlan} from './seo';
export function Breadcrumbs({page}:{page:Page}){
 const trail=seoPlan(page,pages).breadcrumbs;
 if(trail.length===1)return null;
 return <nav className="breadcrumbs" aria-label="Breadcrumb"><ol>{trail.map((c,i)=><li key={c.path}>{i===trail.length-1?<span aria-current="page">{c.name}</span>:<a href={c.path}>{c.name}</a>}</li>)}</ol></nav>;
}
export function SeoReview({page}:{page:Page}){
 const plan=seoPlan(page,pages);
 return <section className="detail seo-review"><h2>Search visibility plan</h2><p className="warning">Internal planning only. This page is not eligible for indexing or structured-data publication.</p><dl><dt>Proposed canonical URL (not active)</dt><dd>{plan.canonicalCandidate}</dd><dt>Page title</dt><dd>{plan.title}</dd><dt>Meta description</dt><dd>{plan.description}</dd><dt>Search intent</dt><dd>{plan.searchIntent}</dd><dt>Robots directive</dt><dd>{plan.robots}</dd></dl><h3>Content to verify before publication</h3><ul>{plan.contentRequirements.map(v=><li key={v}>{v}</li>)}</ul><h3>Structured-data templates (not emitted)</h3><ul>{plan.schemaTemplates.map(t=><li key={t.type}>{t.type}: {t.requiredFields.join(', ')}</li>)}</ul><p>Provide accurate, visible, sourced answers to real admissions questions. No AI-search placement or rankings are guaranteed.</p></section>;
}
