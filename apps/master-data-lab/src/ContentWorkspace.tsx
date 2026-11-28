import {useState} from 'react';
import {ContentLibrary,type ContentActor,type Revision} from '../../../packages/academy/content/library';
import {validateReference,type Reference,type Subject} from '../../../packages/academy/knowledge/registry';
import historical from '../../../packages/academy/knowledge/jee-main-2026-reference.json';
import initial from '../../../packages/academy/content/sample-drafts.json';
import opening from '../../../packages/academy/content/jee-opening-units-drafts.json';
import second from '../../../packages/academy/content/jee-second-units-drafts.json';
const samples=[...initial,...opening,...second];
const subjects:Subject[]=['mathematics','physics','chemistry'];
const author:ContentActor={id:'sample-author',role:'author',subjects};
const reviewer:ContentActor={id:'sample-reviewer',role:'reviewer',subjects};
function inputOf(r:Revision){return {id:r.id,title:r.title,conceptIds:r.conceptIds,provenance:r.provenance,body:r.body};}
export function ContentWorkspace(){
 const [library]=useState(()=>new ContentLibrary(historical as Reference,validateReference));
 const [subject,setSubject]=useState<Subject>('mathematics');
 const [draft,setDraft]=useState(JSON.stringify(samples[0],null,2));
 const [note,setNote]=useState('Simulated academic review only.');
 const [message,setMessage]=useState(''),[,refresh]=useState(0);
 const snapshot=library.snapshot();
 const selected=snapshot.latest.filter(r=>r.subject===subject);
 function action(f:()=>unknown){try{f();refresh(n=>n+1);setMessage('Local simulation saved; publication remains blocked.');}catch(e){setMessage(e instanceof Error?e.message:'Action rejected');}}
 function load(i:number){setDraft(JSON.stringify(samples[i],null,2));const id=samples[i].conceptIds[0];setSubject(id.startsWith('math-')?'mathematics':id.startsWith('physics-')?'physics':'chemistry');}
 function save(){action(()=>{const value=JSON.parse(draft);const prior=snapshot.latest.find(r=>r.id===value?.id);return prior?library.amend(value,prior.revision,author):library.create(value,author);});}
 return <section className="content-workspace" aria-label="Academic content lab">
  <h2>JEE academic content lab</h2><p>Historical 2026 reference only. Draft content, simulated roles and local memory; never published to students.</p>
  <div className="content-layout"><article><h3>Structured draft authoring</h3><label>Load original example<select defaultValue="0" onChange={e=>load(Number(e.target.value))}>{samples.map((s,i)=><option key={s.id} value={i}>{s.title}</option>)}</select></label>
   <label>Draft JSON<textarea rows={12} value={draft} onChange={e=>setDraft(e.target.value)} spellCheck={false}/></label><button onClick={save}>Save content draft</button><p>Save a new ID, or a new version of an approved, rejected or withdrawn record. No personal data.</p>
  </article><article><h3>Subject review queue</h3><label>Review subject<select value={subject} onChange={e=>setSubject(e.target.value as Subject)}>{subjects.map(s=><option key={s}>{s}</option>)}</select></label>
   <label>Review note<textarea rows={3} value={note} onChange={e=>setNote(e.target.value)}/></label><p>{selected.length} local records in this subject.</p><div className="content-queue">{selected.map(r=><article key={r.id}><span>{r.body.kind} · {r.status}</span><h4>{r.title}</h4><p>Version {r.version} · Revision {r.revision}</p><p>{r.conceptIds.join(', ')}</p>
   {r.status==='draft'&&<button onClick={()=>action(()=>library.transition(r.id,r.revision,'submit',author))}>Submit content</button>}
   {r.status==='in_review'&&<div className="content-actions"><button onClick={()=>action(()=>library.transition(r.id,r.revision,'approve',reviewer,note))}>Simulate approval</button><button onClick={()=>action(()=>library.transition(r.id,r.revision,'reject',reviewer,note))}>Reject content</button></div>}
   {r.status==='approved'&&<button onClick={()=>action(()=>library.transition(r.id,r.revision,'withdraw',reviewer,note))}>Withdraw content</button>}
   {['approved','rejected','withdrawn'].includes(r.status)&&<button onClick={()=>setDraft(JSON.stringify(inputOf(r),null,2))}>Load for amendment</button>}
   <p>Publication blocked</p></article>)}</div>
  </article></div><p role="status">{message}</p><h3>Content audit history</h3><ol>{snapshot.events.map((e,i)=><li key={i}>{e.id} · v{e.version} · r{e.revision} · {e.action}</li>)}</ol>
 </section>;
}
