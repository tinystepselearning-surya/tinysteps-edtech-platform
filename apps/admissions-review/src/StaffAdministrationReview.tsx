import {useState,useRef} from 'react';
import type {Partner} from './catalogue';
import {StaffAdministrationExperiment,type Person} from '../../../scripts/admissions-review/staff-administration.mjs';
import {roleDefinitions,commandMatrix,isBranchRole,validRoleFunnel,type Role,type Funnel} from '../../../scripts/admissions-review/staff-role-policy.mjs';
const now='2026-11-29T00:00:00.000Z';
const admin={id:'sample-admin-a',tenant:'sample-tenant-a',organisation:'sample-org-a',active:true,revision:1};
const names=['Sample Staff Alpha','Sample Staff Beta','Sample Staff Gamma','Sample Staff Delta'];
const label=(role:Role)=>roleDefinitions.find(x=>x.id===role)?.label??role;
export function StaffAdministrationReview({partner}:{partner:Partner}){
 const campuses=partner.campuses.map((c,i)=>({id:'sample-campus-'+(i+1),name:c.name}));
 const makeLab=()=>new StaffAdministrationExperiment([admin],campuses.map(c=>({id:c.id,tenant:admin.tenant,organisation:admin.organisation})),now);
 const [lab,setLab]=useState(makeLab),[snapshot,setSnapshot]=useState(()=>lab.list(admin.id,1)),[selected,setSelected]=useState('');
 const [name,setName]=useState(names[0]),[role,setRole]=useState<Role>('branch-counsellor'),[funnel,setFunnel]=useState<Funnel>('physical'),[campus,setCampus]=useState(campuses[0]?.id??''),[message,setMessage]=useState(''),[error,setError]=useState(false),[confirmArchive,setConfirmArchive]=useState(false);
 const sequence=useRef(0);
 const person=snapshot.people.find(p=>p.personId===selected);
 const login=snapshot.loginPlans.find(p=>p.personId===selected);
 const active=snapshot.assignments.filter(x=>x.personId===selected&&x.endAt===null);
 const effective=person?lab.accessForReview(admin.id,1,person.personId):[];
 function selectPerson(p:Person){setSelected(p.personId);setName(p.displayName);setConfirmArchive(false);setMessage('');}
 function run(action:'create'|'rename'|'map'|'unmap'|'activate'|'suspend'|'restore'|'archive',assignmentId?:string){
  try{
   const base={version:1 as const,key:'sample-request-'+(++sequence.current)};
   const target=person?{personId:person.personId,expectedRevision:person.revision}:null;
   if(action!=='create'&&!target)throw Error('Select a sample staff member.');
   let result;
   if(action==='create')result=lab.execute(admin.id,1,now,{...base,action,displayName:name});
   else if(action==='rename')result=lab.execute(admin.id,1,now,{...base,action,...target!,displayName:name});
   else if(action==='map')result=lab.execute(admin.id,1,now,{...base,action,...target!,role,funnel,campus:isBranchRole(role)?campus:null});
   else if(action==='unmap')result=lab.execute(admin.id,1,now,{...base,action,...target!,assignmentId:assignmentId??''});
   else{if(action==='archive'&&!confirmArchive)throw Error('Confirm archive first.');result=lab.execute(admin.id,1,now,{...base,action,...target!});}
   setSnapshot(lab.list(admin.id,1));setSelected(result.personId);setConfirmArchive(false);setError(false);setMessage('Sample '+action+' completed. No live account changed.');
  }catch(e){setError(true);setMessage(e instanceof Error?e.message:'Sample operation rejected');}
 }
 const changeRole=(next:Role)=>{setRole(next);if(!validRoleFunnel(next,funnel))setFunnel(next==='academy-counsellor'?'online':'physical');};
 function reset(){const next=makeLab();setLab(next);setSnapshot(next.list(admin.id,1));setSelected('');setName(names[0]);setRole('branch-counsellor');setFunnel('physical');setCampus(campuses[0]?.id??'');setMessage('Sample workspace reset.');setError(false);setConfirmArchive(false);sequence.current=0;}
 return <section className="staff-review" data-staff-review="true">
 <p className="section-kicker">Identity and access · W06d.2</p><h2>Staff administration</h2><p>Internal sample workspace for {partner.name}. Fictional accounts only. No Firebase Authentication, real credentials or production permissions.</p>
 <div className="staff-layout"><section><h3>Staff directory</h3><p>{snapshot.people.length} sample records · {snapshot.people.filter(p=>p.status==='active').length} active profiles</p><div className="staff-directory">{snapshot.people.length===0?<p>No sample staff yet.</p>:snapshot.people.map(p=><button type="button" key={p.personId} aria-pressed={selected===p.personId} onClick={()=>selectPerson(p)}>{p.displayName} — {p.status}</button>)}</div><label>Sample staff name<select aria-label="Sample staff name" value={name} onChange={e=>setName(e.target.value)}>{names.map(n=><option key={n}>{n}</option>)}</select></label><div className="staff-actions"><button type="button" onClick={()=>run('create')}>Create sample user</button><button type="button" disabled={!person||person.status==='archived'} onClick={()=>run('rename')}>Save sample name</button></div></section>
 <section><h3>Selected account</h3>{!person?<p>Select or create a sample user.</p>:<><dl className="staff-summary"><dt>Staff</dt><dd>{person.displayName}</dd><dt>Profile</dt><dd>{person.status}</dd><dt>Login plan</dt><dd>{login?.state}</dd><dt>Effective mappings</dt><dd data-effective-mappings="true">{effective.length}</dd></dl>
 {person.status!=='archived'&&<><div className="staff-actions"><button type="button" disabled={person.status!=='active'||login?.state!=='invite-pending'||!active.length} onClick={()=>run('activate')}>Activate sample login</button><button type="button" disabled={person.status!=='active'} onClick={()=>run('suspend')}>Suspend</button><button type="button" disabled={person.status!=='suspended'} onClick={()=>run('restore')}>Restore</button><button type="button" onClick={()=>setConfirmArchive(true)}>Archive user</button></div>{confirmArchive&&<div className="staff-confirm"><p>Archive this sample user and end all current mappings?</p><button type="button" onClick={()=>run('archive')}>Confirm archive</button> <button type="button" onClick={()=>setConfirmArchive(false)}>Cancel archive</button></div>}</>}</>}</section></div>
 <section><h3>Role and campus mapping</h3><p>Assign only within this sample institution. Multiple campus mappings are separate records.</p><div className="staff-map-fields"><label>Business role<select aria-label="Business role" value={role} onChange={e=>changeRole(e.target.value as Role)}>{roleDefinitions.map(r=><option key={r.id} value={r.id}>{r.label}</option>)}</select></label><label>Admissions funnel<select aria-label="Admissions funnel" value={funnel} onChange={e=>setFunnel(e.target.value as Funnel)}>{(['physical','online'] as const).filter(f=>validRoleFunnel(role,f)).map(f=><option key={f} value={f}>{f==='physical'?'Campus admissions':'Online academy'}</option>)}</select></label>{isBranchRole(role)&&<label>Campus mapping<select aria-label="Campus mapping" value={campus} onChange={e=>setCampus(e.target.value)}>{campuses.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>}</div><div className="staff-actions"><button type="button" disabled={!person||person.status!=='active'} onClick={()=>run('map')}>Add mapping</button></div>
 <p>{active.length} current mappings</p><div className="staff-directory">{snapshot.assignments.filter(a=>a.personId===selected).map(a=><div className="staff-mapping" key={a.id}><span>{label(a.role)} · {campuses.find(c=>c.id===a.campus)?.name??'Institution scope'} · {a.funnel} · {a.endAt?'Ended':'Current'}</span>{!a.endAt&&person?.status!=='archived'&&<button type="button" onClick={()=>run('unmap',a.id)}>Remove mapping</button>}</div>)}</div></section>
 <p role={error?'alert':'status'}>{message}</p>
 <details className="staff-matrix"><summary>Business role permission matrix — review only</summary><p>Command eligibility from the G1c contract. All operations remain held for production. Additional resource and assignment checks are required. No business role grants staff administration.</p><div className="staff-table-scroll"><table><caption>Candidate command eligibility</caption><thead><tr><th scope="col">Command</th>{roleDefinitions.map(r=><th key={r.id} scope="col">{r.label}</th>)}</tr></thead><tbody>{commandMatrix.map(c=><tr key={c.name}><th scope="row">{c.name}</th>{roleDefinitions.map(r=><td key={r.id}>{c.roleIds.includes(r.id)?'Eligible · held':'Denied'}</td>)}</tr>)}</tbody></table></div></details>
 <details className="staff-matrix"><summary>Sample audit history ({snapshot.audit.length})</summary><ol>{snapshot.audit.map((a,i)=><li key={i}>{a.action} · {a.entityReference} · revision {a.revision}</li>)}</ol></details>
 <button type="button" onClick={reset}>Reset sample workspace</button>
 </section>;
}
