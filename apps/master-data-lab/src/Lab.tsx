import type {RecallRatings} from '../../../packages/academy/resources/recall';
import {useCallback,useEffect,useState} from 'react';
import {Registry,type Actor,type Entry,type RecordData,type Division} from '../../../packages/master-data/registry';
import '../../../packages/design-system/academy-tokens.css';
import './lab.css';
import {InstitutionalPage,SiteLink} from './InstitutionalPages';
import {routeFor,resolveReviewRoute,type ReviewView} from '../../../packages/academy/site/review-routes';
import './institutional.css';
import {AcademyWorkspace} from './AcademyWorkspace';
import {ContentWorkspace} from './ContentWorkspace';
import {PracticeWorkspace} from './PracticeWorkspace';
import {LearningWorkspace} from './LearningWorkspace';
import {ResourceWorkspace} from './ResourceWorkspace';
import {reviewMetadata} from '../../../packages/academy/site/metadata';
import {structuredDataText} from '../../../packages/academy/site/structured-data';
import {RevisionWorkspace} from './RevisionWorkspace';
import {AcademicResourcePage} from './AcademicResourcePage';
import {KnowledgeWorkspace,KnowledgeLinks} from './KnowledgeWorkspace';
import {PerformanceWorkspace} from './PerformanceWorkspace';
import {recordSession,recordLessonView,type AssessmentResult,type SessionRecord,type LessonView} from '../../../packages/academy/assessment/performance';
import {TestCentreWorkspace} from './TestCentreWorkspace';
import {completedTimedQuestionIds} from '../../../packages/academy/assessment/blueprint';
import {QuestionBankWorkspace} from './QuestionBankWorkspace';
import {SiteReviewWorkspace} from './SiteReviewWorkspace';
const registry=new Registry();
const editor=(owner:Division):Actor=>({id:'sample-editor',owner,role:'editor'});
const reviewer=(owner:Division):Actor=>({id:'sample-reviewer',owner,role:'reviewer'});
function seed(x:RecordData,approved=false){registry.create(x,editor(x.owner));if(approved){registry.transition(x.id,1,'submit',editor(x.owner));registry.transition(x.id,2,'approve',reviewer(x.owner));}}
seed({kind:'partner',id:'sample-partner',name:'Example Institution (fictional)',owner:'admissions',category:'both',evidenceRef:'sample-evidence'},true);
seed({kind:'campus',id:'sample-campus',name:'Example Campus (fictional)',owner:'admissions',category:'coeducational',partnerId:'sample-partner',evidenceRef:'sample-evidence'});
seed({kind:'faculty',id:'sample-faculty',name:'Example Faculty (fictional)',owner:'academy',category:'teaching',subjects:['mathematics'],evidenceRef:'sample-evidence'});
seed({kind:'programme',id:'sample-programme',name:'Example STEM Programme (fictional)',owner:'academy',category:'school-stem',subjects:['mathematics','science'],partnerId:'sample-partner',evidenceRef:'sample-evidence'});
type View=ReviewView;
export function Lab({initialView,prerendered=false}:{initialView:View;prerendered?:boolean}){
 const [view,setView]=useState<View>(initialView),[ready,setReady]=useState(!prerendered);
 // Server and first client render match exactly; mount retained workspaces after hydration.
 useEffect(()=>{setReady(true);},[]);
 const [history,setHistory]=useState<SessionRecord[]>([]),[lessonViews,setLessonViews]=useState<LessonView[]>([]);
 const [recallRatings,setRecallRatings]=useState<RecallRatings>({});
 const trackLesson=useCallback((entry:LessonView)=>setLessonViews(old=>old.some(x=>x.lessonId===entry.lessonId&&x.step===entry.step&&x.total===entry.total)?old:recordLessonView(old,entry)),[]);
 function trackResult(source:SessionRecord['source'],scope:number,result:AssessmentResult,title:string){setHistory(old=>recordSession(old,{key:source+':'+scope+':'+result.attemptId,source,title,result}));}
 const [practiceRequest,setPracticeRequest]=useState<{id?:string;questionIds?:string[];sequence:number}>();
 const [practiceActive,setPracticeActive]=useState(false),[timedActive,setTimedActive]=useState(false),[practiceNotice,setPracticeNotice]=useState('');
 const trackPracticeActive=useCallback((active:boolean)=>{setPracticeActive(active);if(!active)setPracticeNotice('');},[]);
 function requestPractice(request:{id?:string;questionIds?:string[]}){
  if(practiceActive){setPracticeNotice('Your current practice attempt is still active. Finish it before preparing a different set. Your saved responses have been preserved.');navigate('practice');return;}
  setPracticeNotice('');setPracticeRequest(prev=>({...request,sequence:(prev?.sequence||0)+1}));navigate('practice');
 }
 function openSelectedPractice(questionIds:string[]){requestPractice({questionIds:questionIds.slice()});}
 function openChapterPractice(id:string){requestPractice({id});}
 const [lessonRequest,setLessonRequest]=useState<{id:string;sequence:number}>();
 function openLesson(id:string){setLessonRequest(prev=>({id,sequence:(prev?.sequence||0)+1}));navigate('learn');}
 function navigate(v:View){const r=routeFor(v);if(window.location.pathname!==r.path)window.history.pushState(null,'',r.path);setView(v);window.scrollTo(0,0);}
 useEffect(()=>{const back=()=>setView(resolveReviewRoute(window.location.pathname)?.id||'home');window.addEventListener('popstate',back);return()=>window.removeEventListener('popstate',back);},[]);
 useEffect(()=>{const m=reviewMetadata(view);document.title=m.title;let description=document.head.querySelector<HTMLMetaElement>('meta[name="description"]');if(!description){description=document.createElement('meta');description.name='description';document.head.append(description);}description.content=m.description;let canonical=document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');if(!canonical){canonical=document.createElement('link');canonical.rel='canonical';document.head.append(canonical);}canonical.href=m.canonical;const json=structuredDataText(view);let script=document.head.querySelector<HTMLScriptElement>('script[data-academy-schema]');if(json){if(!script){script=document.createElement('script');script.type='application/ld+json';script.dataset.academySchema='true';document.head.append(script);}script.textContent=json;}else script?.remove();},[view]);
 const [division,setDivision]=useState<Division>('academy');
 const [version,setVersion]=useState(0),[message,setMessage]=useState('');
 const rows=registry.list(division);
 function act(x:Entry,action:'submit'|'approve'|'retire'){try{registry.transition(x.id,x.revision,action,action==='submit'?editor(x.owner):reviewer(x.owner));setMessage('Local simulation: '+action+' successful.');setVersion(v=>v+1);}catch(e){setMessage(e instanceof Error?e.message:'Action rejected');}}
 const tabs:{id:View;label:string}[]=[{id:'home',label:'Academy'},{id:'site-plan',label:'Website structure'},{id:'resources',label:'Study materials'},{id:'learn',label:'Learn'},{id:'practice',label:'Practice'},{id:'academic',label:'Academic workspace'},{id:'content',label:'Content studio'}];
 const publicNav:{id:View;label:string}[]=[{id:'live',label:'Online courses'},{id:'jee',label:'JEE'},{id:'neet',label:'NEET'},{id:'foundation',label:'Classes 6–10'},{id:'resources',label:'Study materials'},{id:'exam-guide',label:'Exam guide'},{id:'revision',label:'Revision'},{id:'question-bank',label:'Question bank'},{id:'test-centre',label:'Test centre'},{id:'performance',label:'My learning'},{id:'practice',label:'Practice & tests'},{id:'results',label:'Results'},{id:'blog',label:'Articles'},{id:'about',label:'About'}];
 return <><a className="skip-link" href="#academy-main">Skip to content</a><header className="academy-header inst-header"><div className="inst-header-top"><SiteLink to="home" go={navigate} className="inst-brand"><span className="brand-mark" aria-hidden="true">TS</span><span><strong>Tiny Steps</strong><small>ACADEMY</small></span></SiteLink><div className="inst-header-actions"><span className="preview-label">Development review</span><SiteLink to="counselling" go={navigate} className="inst-primary">Find your course</SiteLink></div></div><nav aria-label="Academy website navigation" className="inst-nav">{publicNav.map(t=><span key={t.id} className={view===t.id?'active-link':''}><SiteLink to={t.id} go={navigate}>{t.label}</SiteLink></span>)}</nav></header>
 <details className="inst-review-tools"><summary>Development review tools</summary><nav aria-label="Main navigation">{tabs.map(t=><button key={t.id} aria-current={view===t.id?'page':undefined} onClick={()=>navigate(t.id)}>{t.label}</button>)}</nav></details>
 <main id="academy-main" data-review-ready={ready?"true":"false"} className={['home','live','jee','neet','foundation','blog','about','results','counselling'].includes(view)?'inst-main':'workspace-main'}>
 {['home','live','jee','neet','foundation','blog','about','results','counselling'].includes(view)&&<InstitutionalPage key={view} view={view} go={navigate}/>}
 {(ready||view==='academic')&&<div hidden={view!=='academic'}><div className="workspace-heading"><p className="eyebrow">ACADEMIC OPERATIONS · SIMULATION</p><h1>Master data management</h1><p>Optional engineering review. Fictional records and simulated roles only; no configuration is needed from you.</p></div><nav aria-label="Division">{(['admissions','academy'] as const).map(d=><button key={d} aria-pressed={d===division} onClick={()=>{setDivision(d);setMessage('');}}>{d}</button>)}</nav><section aria-label="Registry records" data-version={version}><h2>{division==='academy'?'Faculty and programmes':'Partners and campuses'}</h2><div className="records">{rows.map(x=><article key={x.id}><span>{x.kind} · {x.status}</span><h3>{x.name}</h3><p>{x.category} · Revision {x.revision}</p>{x.partnerId&&<p>Partner: {x.partnerId}</p>}{x.subjects&&<p>{x.subjects.join(', ')}</p>}{x.status==='draft'&&<button onClick={()=>act(x,'submit')}>Submit for review</button>}{x.status==='in_review'&&<button onClick={()=>act(x,'approve')}>Simulate approval</button>}{x.status==='approved'&&<button onClick={()=>act(x,'retire')}>Simulate retirement</button>}</article>)}</div></section><p role="status">{message}</p><div hidden={division!=='academy'}><AcademyWorkspace registry={registry}/></div><details className="audit-details"><summary>Local audit trail</summary><ol>{registry.audit().map((a,i)=><li key={i}>{a.id} · {a.action} · revision {a.revision}</li>)}</ol></details></div>}
 {(ready||view==='content')&&<div hidden={view!=='content'}><div className="workspace-heading"><p className="eyebrow">FACULTY AUTHORING · SIMULATION</p><h1>Content studio</h1><p>Engineering review only. Raw draft editing is not the final faculty experience.</p></div><ContentWorkspace/></div>}
 {(ready||view==='learn')&&<div hidden={view!=='learn'}><div className="workspace-heading"><p className="eyebrow">STUDENT EXPERIENCE · SAMPLE</p><h1>Learn with understanding.</h1><p>Explore a short original lesson in Mathematics, Physics or Chemistry.</p></div><LearningWorkspace key={lessonRequest?.sequence||0} initialLessonId={lessonRequest?.id} visible={view==='learn'} onView={trackLesson} onPractice={openSelectedPractice}/></div>}
 {(ready||view==='resources')&&<div hidden={view!=='resources'}><div className="workspace-heading"><p className="eyebrow">ACADEMIC RESOURCE DIRECTORY · DRAFT</p><h1>JEE Main study materials</h1><p>Explore Mathematics, Physics and Chemistry by chapter and concept.</p></div><KnowledgeLinks go={navigate}/><ResourceWorkspace onLesson={openLesson} go={navigate}/></div>}
 {(ready||view==='site-plan')&&<div hidden={view!=='site-plan'}><div className="workspace-heading"><p className="eyebrow">WEBSITE DEVELOPMENT REVIEW</p><h1>Academy website structure</h1></div><SiteReviewWorkspace onResources={()=>navigate('resources')} onPractice={()=>navigate('practice')}/></div>}
 {(view==='exam-guide'||view.startsWith('subject-')||view.startsWith('chapter-'))&&<KnowledgeWorkspace view={view} go={navigate} onLesson={openLesson} onPractice={openChapterPractice} onConceptPractice={openSelectedPractice}/>}
 {(view.startsWith('concept-')||view.startsWith('solved-'))&&<AcademicResourcePage view={view} go={navigate} onPractice={openSelectedPractice}/>}
 {(view==='revision'||view==='concepts'||view==='coverage')&&<RevisionWorkspace history={history} ratings={recallRatings} onRate={(id,rating)=>setRecallRatings(old=>({...old,[id]:rating}))} key={view} view={view} go={navigate} onLesson={openLesson} onPractice={openSelectedPractice}/>}
 {(view==='question-bank'||view==='daily-practice')&&<QuestionBankWorkspace key={view} daily={view==='daily-practice'} go={navigate} onPractice={openSelectedPractice}/>}
 {(ready||view==='test-centre')&&<div hidden={view!=='test-centre'}><TestCentreWorkspace onActiveChange={setTimedActive} otherAssessmentActive={practiceActive} onPractice={openSelectedPractice} onLesson={openLesson} completedQuestionIds={completedTimedQuestionIds(history)} onComplete={(r,title)=>trackResult('timed-test',0,r,title)}/></div>}
 {view==='performance'&&<PerformanceWorkspace history={history} views={lessonViews} go={navigate} onPractice={openSelectedPractice} onLesson={openLesson}/>}
 {(ready||view==='practice')&&<div hidden={view!=='practice'}><div className="workspace-heading"><p className="eyebrow">STUDENT EXPERIENCE · SAMPLE</p><h1>Put your understanding to work.</h1><p>Try a short concept-linked practice session and inspect your feedback.</p></div><nav className="knowledge-links" aria-label="Practice discovery"><SiteLink to="question-bank" go={navigate}>Question bank</SiteLink><SiteLink to="daily-practice" go={navigate}>Daily practice</SiteLink><SiteLink to="test-centre" go={navigate}>Timed tests</SiteLink></nav>{practiceNotice&&<p role="alert" className="inst-notice">{practiceNotice}</p>}<PracticeWorkspace onActiveChange={trackPracticeActive} otherAssessmentActive={timedActive} onPractice={openSelectedPractice} onLesson={openLesson} key={practiceRequest?.sequence||0} initialChapterId={practiceRequest?.id} initialQuestionIds={practiceRequest?.questionIds} onComplete={(r,title)=>trackResult('practice',practiceRequest?.sequence||0,r,title)}/></div>}
 </main><footer className="inst-footer"><div className="inst-footer-grid"><div><strong>Tiny Steps Academy</strong><p>Online STEM and entrance preparation.</p><p>Development review. Enrolment not open.</p></div>{[{title:'Programmes',ids:['jee','neet','foundation','live']},{title:'Study & practice',ids:['resources','learn','practice','question-bank','daily-practice','test-centre','performance','revision','concepts','coverage','blog']},{title:'Academy',ids:['about','results','counselling']}].map(g=><div key={g.title}><h3>{g.title}</h3>{g.ids.map(id=><SiteLink key={id} to={id as View} go={navigate}>{routeFor(id as View).title}</SiteLink>)}</div>)}</div><p className="inst-footer-note">Original draft content and simulated records only. No database, registration or real student information. Review state resets on reload.</p></footer></>;
}
