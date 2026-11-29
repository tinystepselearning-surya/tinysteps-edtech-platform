import {usePublicAudience} from './PublicAudience';
import {allDrafts} from './draft-inventory';
import type {DraftInput,Lesson} from '../../../packages/academy/content/library';
import type {ResourceChapter} from '../../../packages/academy/resources/directory';
import {chapterPages} from '../../../packages/academy/site/knowledge-pages';
type Chapter=typeof chapterPages[number];
const lessons=(allDrafts as DraftInput[]).filter((x):x is DraftInput&{body:Lesson}=>x.body.kind==='lesson');
export function ChapterNotes({chapter,resource,onLesson}:{chapter:Chapter;resource:ResourceChapter;onLesson:(id:string)=>void}){
 const rows=resource.lessons.flatMap(r=>{const l=lessons.find(x=>x.id===r.id);return l?[l]:[];});
 const pub=usePublicAudience();
 return <><section className="inst-section chapter-textbook"><h2>Chapter notes and worked reasoning</h2><p>Read an explanation and worked example before opening the complete interactive lesson.</p>{rows.map(l=><details key={l.id} className="chapter-note"><summary>{l.title}</summary>{l.body.blocks.filter(b=>b.kind==='explanation'||b.kind==='worked-example'||b.kind==='misconception').map((b,i)=><div key={i}><h3>{b.kind==='explanation'?'Concept':b.kind==='worked-example'?'Worked example':'Avoid this mistake'}</h3><p>{b.text}</p></div>)}<button onClick={()=>onLesson(l.id)}>Open complete lesson</button></details>)}</section>
 <section className="inst-section"><h2>Revision sheet</h2><p>Print the chapter summary, key concepts, formulae with conditions and one worked example per lesson. Use your browser's Save as PDF option for an offline copy.</p><button className="inst-primary" onClick={()=>window.print()}>Print / save revision sheet</button></section>
 <section className="chapter-print-sheet" aria-label="Printable chapter revision sheet"><header><p>TINY STEPS ACADEMY · JEE MAIN</p><h2>{chapter.title}</h2><p>{chapter.summary}</p><p>{pub?'Original revision aid · Historical 2026 reference':'Original draft · Historical 2026 reference · Faculty approval and current syllabus reconciliation pending'}</p></header><h2>Key concepts</h2><ul>{resource.conceptTitles.map((t,i)=><li key={resource.conceptIds[i]}>{t}</li>)}</ul><h2>Formulae and conditions</h2>{chapter.formulas.map(f=><article key={f.title}><h3>{f.title}</h3><p className="print-formula">{f.expression}</p><p>{f.condition}</p></article>)}<h2>Worked examples</h2>{rows.map(l=><article key={l.id}><h3>{l.title}</h3><p>{l.body.blocks.find(b=>b.kind==='worked-example')?.text}</p></article>)}<p>Revision aid only; does not certify complete examination coverage.</p></section></>;
}
