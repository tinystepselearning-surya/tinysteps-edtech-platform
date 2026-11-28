import {useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Registry,type Actor,type Entry,type RecordData,type Division} from '../../../packages/master-data/registry';
import '../../../packages/design-system/academy-tokens.css';
import './lab.css';
import {AcademyHome} from './AcademyHome';
import {AcademyWorkspace} from './AcademyWorkspace';
import {ContentWorkspace} from './ContentWorkspace';
import {PracticeWorkspace} from './PracticeWorkspace';
import {LearningWorkspace} from './LearningWorkspace';
import {ResourceWorkspace} from './ResourceWorkspace';
import {SiteReviewWorkspace} from './SiteReviewWorkspace';
const registry=new Registry();
const editor=(owner:Division):Actor=>({id:'sample-editor',owner,role:'editor'});
const reviewer=(owner:Division):Actor=>({id:'sample-reviewer',owner,role:'reviewer'});
function seed(x:RecordData,approved=false){registry.create(x,editor(x.owner));if(approved){registry.transition(x.id,1,'submit',editor(x.owner));registry.transition(x.id,2,'approve',reviewer(x.owner));}}
seed({kind:'partner',id:'sample-partner',name:'Example Institution (fictional)',owner:'admissions',category:'both',evidenceRef:'sample-evidence'},true);
seed({kind:'campus',id:'sample-campus',name:'Example Campus (fictional)',owner:'admissions',category:'coeducational',partnerId:'sample-partner',evidenceRef:'sample-evidence'});
seed({kind:'faculty',id:'sample-faculty',name:'Example Faculty (fictional)',owner:'academy',category:'teaching',subjects:['mathematics'],evidenceRef:'sample-evidence'});
seed({kind:'programme',id:'sample-programme',name:'Example STEM Programme (fictional)',owner:'academy',category:'school-stem',subjects:['mathematics','science'],partnerId:'sample-partner',evidenceRef:'sample-evidence'});
type View='home'|'learn'|'practice'|'academic'|'content'|'resources'|'site-plan';
function Lab(){
 const [view,setView]=useState<View>('home');
 const [lessonRequest,setLessonRequest]=useState<{id:string;sequence:number}>();
 function openLesson(id:string){setLessonRequest(prev=>({id,sequence:(prev?.sequence||0)+1}));navigate('learn');}
 function navigate(v:View){setView(v);window.scrollTo({top:0,behavior:'instant'});}
 const [division,setDivision]=useState<Division>('academy');
 const [version,setVersion]=useState(0),[message,setMessage]=useState('');
 const rows=registry.list(division);
 function act(x:Entry,action:'submit'|'approve'|'retire'){try{registry.transition(x.id,x.revision,action,action==='submit'?editor(x.owner):reviewer(x.owner));setMessage('Local simulation: '+action+' successful.');setVersion(v=>v+1);}catch(e){setMessage(e instanceof Error?e.message:'Action rejected');}}
 const tabs:{id:View;label:string}[]=[{id:'home',label:'Academy'},{id:'site-plan',label:'Website structure'},{id:'resources',label:'Study materials'},{id:'learn',label:'Learn'},{id:'practice',label:'Practice'},{id:'academic',label:'Academic workspace'},{id:'content',label:'Content studio'}];
 return <><a className="skip-link" href="#academy-main">Skip to content</a><header className="academy-header"><div className="header-inner"><button className="brand" onClick={()=>navigate('home')}><span className="brand-mark" aria-hidden="true">TS</span><span><strong>Tiny Steps</strong><small>ACADEMY</small></span></button><nav aria-label="Main navigation">{tabs.map(t=><button key={t.id} aria-current={view===t.id?'page':undefined} onClick={()=>navigate(t.id)}>{t.label}</button>)}</nav><span className="preview-label">Development preview</span></div></header>
 <main id="academy-main" className={view==='home'?'home-main':'workspace-main'}>
 <div hidden={view!=='home'}><AcademyHome navigate={navigate}/></div>
 <div hidden={view!=='academic'}><div className="workspace-heading"><p className="eyebrow">ACADEMIC OPERATIONS · SIMULATION</p><h1>Master data management</h1><p>Optional engineering review. Fictional records and simulated roles only; no configuration is needed from you.</p></div><nav aria-label="Division">{(['admissions','academy'] as const).map(d=><button key={d} aria-pressed={d===division} onClick={()=>{setDivision(d);setMessage('');}}>{d}</button>)}</nav><section aria-label="Registry records" data-version={version}><h2>{division==='academy'?'Faculty and programmes':'Partners and campuses'}</h2><div className="records">{rows.map(x=><article key={x.id}><span>{x.kind} · {x.status}</span><h3>{x.name}</h3><p>{x.category} · Revision {x.revision}</p>{x.partnerId&&<p>Partner: {x.partnerId}</p>}{x.subjects&&<p>{x.subjects.join(', ')}</p>}{x.status==='draft'&&<button onClick={()=>act(x,'submit')}>Submit for review</button>}{x.status==='in_review'&&<button onClick={()=>act(x,'approve')}>Simulate approval</button>}{x.status==='approved'&&<button onClick={()=>act(x,'retire')}>Simulate retirement</button>}</article>)}</div></section><p role="status">{message}</p><div hidden={division!=='academy'}><AcademyWorkspace registry={registry}/></div><details className="audit-details"><summary>Local audit trail</summary><ol>{registry.audit().map((a,i)=><li key={i}>{a.id} · {a.action} · revision {a.revision}</li>)}</ol></details></div>
 <div hidden={view!=='content'}><div className="workspace-heading"><p className="eyebrow">FACULTY AUTHORING · SIMULATION</p><h1>Content studio</h1><p>Engineering review only. Raw draft editing is not the final faculty experience.</p></div><ContentWorkspace/></div>
 <div hidden={view!=='learn'}><div className="workspace-heading"><p className="eyebrow">STUDENT EXPERIENCE · SAMPLE</p><h1>Learn with understanding.</h1><p>Explore a short original lesson in Mathematics, Physics or Chemistry.</p></div><LearningWorkspace key={lessonRequest?.sequence||0} initialLessonId={lessonRequest?.id}/></div>
 <div hidden={view!=='resources'}><div className="workspace-heading"><p className="eyebrow">ACADEMIC RESOURCE DIRECTORY · DRAFT</p><h1>JEE Main study materials</h1><p>Explore Mathematics, Physics and Chemistry by chapter and concept.</p></div><ResourceWorkspace onLesson={openLesson}/></div>
 <div hidden={view!=='site-plan'}><div className="workspace-heading"><p className="eyebrow">WEBSITE DEVELOPMENT REVIEW</p><h1>Academy website structure</h1></div><SiteReviewWorkspace onResources={()=>navigate('resources')} onPractice={()=>navigate('practice')}/></div>
 <div hidden={view!=='practice'}><div className="workspace-heading"><p className="eyebrow">STUDENT EXPERIENCE · SAMPLE</p><h1>Put your understanding to work.</h1><p>Try a short concept-linked practice session and inspect your feedback.</p></div><PracticeWorkspace/></div>
 </main><footer className="academy-footer"><div><strong>Tiny Steps Academy</strong><p>Online STEM and entrance preparation · development preview.</p></div><p>Original draft content and fictional records only. No login or database. Refresh resets the session. Do not enter personal information.</p></footer></>;
}
createRoot(document.getElementById('root')!).render(<Lab/>);
