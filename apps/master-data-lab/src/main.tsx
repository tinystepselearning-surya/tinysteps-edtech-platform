import {useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Registry,type Actor,type Entry,type RecordData,type Division} from '../../../packages/master-data/registry';
import './lab.css';
import {AcademyWorkspace} from './AcademyWorkspace';
import {ContentWorkspace} from './ContentWorkspace';
import {PracticeWorkspace} from './PracticeWorkspace';
import {LearningWorkspace} from './LearningWorkspace';
const registry=new Registry();
const editor=(owner:Division):Actor=>({id:'sample-editor',owner,role:'editor'});
const reviewer=(owner:Division):Actor=>({id:'sample-reviewer',owner,role:'reviewer'});
function seed(x:RecordData,approved=false){registry.create(x,editor(x.owner));if(approved){registry.transition(x.id,1,'submit',editor(x.owner));registry.transition(x.id,2,'approve',reviewer(x.owner));}}
seed({kind:'partner',id:'sample-partner',name:'Example Institution (fictional)',owner:'admissions',category:'both',evidenceRef:'sample-evidence'},true);
seed({kind:'campus',id:'sample-campus',name:'Example Campus (fictional)',owner:'admissions',category:'coeducational',partnerId:'sample-partner',evidenceRef:'sample-evidence'});
seed({kind:'faculty',id:'sample-faculty',name:'Example Faculty (fictional)',owner:'academy',category:'teaching',subjects:['mathematics'],evidenceRef:'sample-evidence'});
seed({kind:'programme',id:'sample-programme',name:'Example STEM Programme (fictional)',owner:'academy',category:'school-stem',subjects:['mathematics','science'],partnerId:'sample-partner',evidenceRef:'sample-evidence'});
function Lab(){
 const [division,setDivision]=useState<Division>('academy');
 const [version,setVersion]=useState(0),[message,setMessage]=useState('');
 const rows=registry.list(division);
 function act(x:Entry,action:'submit'|'approve'|'retire'){try{registry.transition(x.id,x.revision,action,action==='submit'?editor(x.owner):reviewer(x.owner));setMessage('Local simulation: '+action+' successful.');setVersion(v=>v+1);}catch(e){setMessage(e instanceof Error?e.message:'Action rejected');}}
 return <main><header><span>Tiny Steps Academy · Development review</span><h1>Master data management</h1><p>Public-safe demonstration: fictional records and original draft content only. Simulated roles, local memory, no login or database. Refresh resets the session. Do not enter personal information.</p></header><nav aria-label="Division">{(['admissions','academy'] as const).map(d=><button key={d} aria-pressed={d===division} onClick={()=>{setDivision(d);setMessage('');}}>{d}</button>)}</nav><section aria-label="Registry records" data-version={version}><h2>{division==='academy'?'Faculty and programmes':'Partners and campuses'}</h2><div className="records">{rows.map(x=><article key={x.id}><span>{x.kind} · {x.status}</span><h3>{x.name}</h3><p>{x.category} · Revision {x.revision}</p>{x.partnerId&&<p>Partner: {x.partnerId}</p>}{x.subjects&&<p>{x.subjects.join(', ')}</p>}{x.status==='draft'&&<button onClick={()=>act(x,'submit')}>Submit for review</button>}{x.status==='in_review'&&<button onClick={()=>act(x,'approve')}>Simulate approval</button>}{x.status==='approved'&&<button onClick={()=>act(x,'retire')}>Simulate retirement</button>}</article>)}</div></section><p role="status">{message}</p><div hidden={division!=='academy'}><AcademyWorkspace registry={registry}/><ContentWorkspace/><LearningWorkspace/><PracticeWorkspace/></div><section><h2>Local audit trail</h2><ol>{registry.audit().map((a,i)=><li key={i}>{a.id} · {a.action} · revision {a.revision}</li>)}</ol></section></main>;
}
createRoot(document.getElementById('root')!).render(<Lab/>);
