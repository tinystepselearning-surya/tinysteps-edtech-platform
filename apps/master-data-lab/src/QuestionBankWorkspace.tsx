import {usePublicAudience} from './PublicAudience';
import {useState} from 'react';
import type {DraftInput,Question} from '../../../packages/academy/content/library';
import type {Subject} from '../../../packages/academy/knowledge/registry';
import {filterQuestionBank,dailyPractice,type QuestionMetadata} from '../../../packages/academy/assessment/discovery';
import historical from '../../../packages/academy/knowledge/jee-main-2026-reference.json';
import {allDrafts} from './draft-inventory';
import {draftResources} from './resource-data';
import {SiteLink} from './InstitutionalPages';
import type {ReviewView} from '../../../packages/academy/site/review-routes';
const concepts=new Map(historical.concepts.map(c=>[c.id,c]));
const items=(allDrafts as DraftInput[]).filter((d):d is DraftInput&{body:Question}=>d.body.kind==='question').map(d=>({id:d.id,title:d.title,conceptIds:d.conceptIds,subject:concepts.get(d.conceptIds[0])!.subject as Subject,difficulty:d.body.difficulty,type:d.body.answer.type}));
type Props={daily?:boolean;go:(v:ReviewView)=>void;onPractice:(ids:string[])=>void};
export function QuestionBankWorkspace({daily=false,go,onPractice}:Props){
 const [subject,setSubject]=useState<Subject|'all'>('all'),[difficulty,setDifficulty]=useState<QuestionMetadata['difficulty']|'all'>('all'),[type,setType]=useState<QuestionMetadata['type']|'all'>('all'),[chapter,setChapter]=useState('all'),[query,setQuery]=useState(''),[count,setCount]=useState(10);
 const [day]=useState(Date.now);
 const pool=daily?dailyPractice(items,day,3):filterQuestionBank(items,{subject:subject==='all'?undefined:subject,difficulty:difficulty==='all'?undefined:difficulty,type:type==='all'?undefined:type,query,ids:chapter==='all'?undefined:draftResources.find(c=>c.unitId===chapter)?.questions.map(q=>q.id)||[]});
 const selected=daily?pool:pool.slice(0,count);
 const pub=usePublicAudience();
 return <section aria-label={daily?'Daily practice centre':'Question bank'} className={'inst-page '+(pub?'student-bank':'')}>
 <div className="inst-page-heading"><p className="eyebrow">{pub?'JEE MAIN · ORIGINAL PRACTICE QUESTIONS':'JEE MAIN · ORIGINAL DRAFT QUESTIONS'}</p><h1>{daily?'Daily practice problems':'JEE Main question bank'}</h1><p>{daily?'A rotating set of up to three questions per subject for the India calendar day. An updated question inventory may change the selection.':'Build a practice set from actual available questions by subject, chapter, difficulty and response type.'}</p></div>
 <nav className="knowledge-links" aria-label="Practice resources"><SiteLink to="question-bank" go={go}>Question bank</SiteLink><SiteLink to="daily-practice" go={go}>Daily practice</SiteLink><SiteLink to="practice" go={go}>Existing practice sets</SiteLink><SiteLink to="resources" go={go}>Study materials</SiteLink></nav>
 {daily?<p>Daily selection date: {new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'long'}).format(day)}. Open this page again for a new calendar day.</p>:<div className="practice-controls">
 <label>Search question titles or concepts<input value={query} onChange={e=>setQuery(e.target.value)}/></label>
 <label>Bank subject<select value={subject} onChange={e=>{setSubject(e.target.value as typeof subject);setChapter('all');}}><option value="all">All subjects</option>{['mathematics','physics','chemistry'].map(x=><option key={x}>{x}</option>)}</select></label>
 <label>Bank chapter<select value={chapter} onChange={e=>setChapter(e.target.value)}><option value="all">All chapters</option>{draftResources.filter(c=>c.questions.length&&(subject==='all'||subject===c.subject)).map(c=><option key={c.unitId} value={c.unitId}>{c.title}</option>)}</select></label>
 <label>Bank difficulty<select value={difficulty} onChange={e=>setDifficulty(e.target.value as typeof difficulty)}>{['all','foundation','application','challenge'].map(x=><option key={x}>{x}</option>)}</select></label>
 <label>Response type<select value={type} onChange={e=>setType(e.target.value as typeof type)}>{['all','single-choice','numeric'].map(x=><option key={x}>{x}</option>)}</select></label>
 <label>Maximum questions<select value={count} onChange={e=>setCount(Number(e.target.value))}>{[5,10,15,20,30].map(x=><option key={x}>{x}</option>)}</select></label></div>}
 <div className={pub?'bank-selection-summary':''}><p role="status">{pool.length} matching questions · {selected.length} selected</p>{pub&&!daily&&(subject!=='all'||difficulty!=='all'||type!=='all'||chapter!=='all'||query||count!==10)&&<button type="button" onClick={()=>{setSubject('all');setDifficulty('all');setType('all');setChapter('all');setQuery('');setCount(10);}}>Reset filters</button>}</div>
 <p>Starting a new set replaces the previous local practice session. No saved account, official mock or exam prediction.</p>
 <button className="inst-primary" disabled={!selected.length} onClick={()=>onPractice(selected.map(q=>q.id))}>Prepare selected practice</button>
 <div className="records">{selected.map(q=><article key={q.id} className={pub?'bank-card bank-'+q.subject:undefined}><span>{q.subject} · {q.difficulty} · {q.type}</span><h2>{q.title}</h2><p>{q.conceptIds.map(c=>concepts.get(c)?.title||c).join(' · ')}</p></article>)}</div>
 {!selected.length&&<p>No questions match. Change the filters.</p>}</section>;
}
