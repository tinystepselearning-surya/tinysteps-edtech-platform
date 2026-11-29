import {usePublicAudience} from './PublicAudience';
import {chapterPages} from '../../../packages/academy/site/knowledge-pages';
import type {ReviewView} from '../../../packages/academy/site/review-routes';
import {SiteLink} from './InstitutionalPages';
import {useState} from 'react';
import type {Subject} from '../../../packages/academy/knowledge/registry';
import {searchResourceDirectory} from '../../../packages/academy/resources/directory';
import {draftResources} from './resource-data';
export function ResourceWorkspace({onLesson,go}:{onLesson:(id:string)=>void;go:(id:ReviewView)=>void}){
 const pub=usePublicAudience();
 const [subject,setSubject]=useState<Subject|'all'>('all'),[query,setQuery]=useState(''),[available,setAvailable]=useState(true);
 const rows=searchResourceDirectory(draftResources,{subject:subject==='all'?undefined:subject,query,withMaterial:available});
 return <section aria-label="Study material directory" className={pub?'student-directory':''}><p>JEE Main Paper 1 · historical 2026 reference · {pub?'original resources; check current official syllabus.':'draft resources, not current-cycle certified.'}</p>
 <div className="practice-controls"><label>Search chapters or concepts<input value={query} onChange={e=>setQuery(e.target.value)} placeholder="e.g. projectile, quadratic"/></label><label>Study subject<select value={subject} onChange={e=>setSubject(e.target.value as Subject|'all')}><option value="all">All subjects</option>{['mathematics','physics','chemistry'].map(s=><option key={s}>{s}</option>)}</select></label><label><input type="checkbox" checked={available} onChange={e=>setAvailable(e.target.checked)}/> Show chapters with {pub?'':'draft '}materials only</label></div>
 <div className={pub?'directory-results':''}><p role="status">{rows.length} matching chapters</p>{pub&&(query||subject!=='all'||!available)&&<button type="button" onClick={()=>{setQuery('');setSubject('all');setAvailable(true);}}>Reset filters</button>}</div>
 <div className="records">{rows.map(r=><article key={r.unitId} className={pub?'directory-card directory-'+r.subject:undefined}><span>{r.subject} · Unit {r.ordinal}</span><h2>{r.title}</h2><p>{r.conceptIds.length} indexed concepts · {r.lessons.length} {pub?'':'draft '}lessons · {r.questions.length} {pub?'':'draft '}questions</p>{r.status==='indexed-only'?<p>Content not yet developed.</p>:<>{(()=>{const chapter=chapterPages.find(c=>c.unitId===r.unitId);return chapter?<p><SiteLink to={chapter.id} go={go} className={pub?'inst-primary':undefined}>Open {chapter.title} chapter</SiteLink></p>:null;})()}{pub?<details className="directory-lessons"><summary>Explore {r.lessons.length} lessons</summary><div>{r.lessons.map(l=><button key={l.id} onClick={()=>onLesson(l.id)}>{l.title}</button>)}</div></details>:<><h3>Lessons</h3>{r.lessons.map(l=><button key={l.id} onClick={()=>onLesson(l.id)}>{l.title}</button>)}</>}<p>Questions are available in Practice using the chapter filter.</p></>}<details><summary>Indexed concepts</summary><ul>{r.conceptTitles.map((t,i)=><li key={r.conceptIds[i]}>{t}</li>)}</ul></details></article>)}</div>
 {!rows.length&&<p>No matching chapters. Try a different search or include indexed-only chapters.</p>}</section>;
}
