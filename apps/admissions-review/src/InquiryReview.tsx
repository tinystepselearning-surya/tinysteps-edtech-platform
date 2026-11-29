import {useState} from 'react';
import {CrmLab} from './crm';
import {CrmReview} from './CrmReview';
import {pages,pathways,type Partner,type Page} from './catalogue';
import {InquiryLab,contactTokens,requestTokens,sources,campaigns,cycles,onlineCourses,exams,noticeVersion,inquiryContext,type Request,type Lead} from './inquiry';
export function InquiryReview({partner,page}:{partner:Partner;page:Page}){
 const context=inquiryContext(pages,page.path);
 const [lab]=useState(()=>new InquiryLab(pages));
 const [crm]=useState(()=>new CrmLab([partner]));
 const [crmGeneration,setCrmGeneration]=useState(0);
 const [funnel,setFunnel]=useState<Request['funnel']>('campus');
 const [campus,setCampus]=useState(context.campusId??'');
 const [pathway,setPathway]=useState(context.pathway??'undecided');
 const [course,setCourse]=useState<Request['courseKind']>('annual');
 const [intent,setIntent]=useState<Request['intent']>('counselling');
 const [cycle,setCycle]=useState<Request['cycle']>(cycles[0]);
 const [contact,setContact]=useState<Request['contactToken']>(contactTokens[0]);
 const [token,setToken]=useState<Request['requestToken']>(requestTokens[0]);
 const [source,setSource]=useState<Request['source']>('direct');
 const [campaign,setCampaign]=useState<Request['campaign']>('none');
 const [consent,setConsent]=useState(false);
 const [rows,setRows]=useState<Lead[]>([]);
 const [message,setMessage]=useState('');
 function switchFunnel(next:Request['funnel']){
  setFunnel(next);setCampus(context.campusId??'');setIntent('counselling');setSource('direct');setCampaign('none');setConsent(false);
  setPathway(next==='campus'?(context.pathway??'undecided'):(context.pathway??'jee'));setCourse('annual');setMessage('');
 }
 function simulate(){
  try{
   const r=lab.submit(page.path,{funnel,campusId:funnel==='campus'?campus||null:null,pathway,courseKind:funnel==='online'?course:null,intent,cycle,contactToken:contact,requestToken:token,source,campaign,consent,noticeVersion});
   crm.intake(r.lead);
   setRows(lab.list());setMessage(r.outcome==='created'?'Synthetic inquiry created: '+r.lead.id:r.outcome==='duplicate'?'Duplicate candidate: '+r.lead.id:'Same request replayed: '+r.lead.id);
  }catch(e){setMessage(e instanceof Error?e.message:'Simulation rejected');}
 }
 return <section className="detail inquiry-review"><h2>Admissions inquiry simulator</h2><p className="warning">Internal review only. Use fictional selections. No names, telephone numbers, email addresses, actual consent, booking or network submission. Refresh resets the simulation.</p><p>Institution: <strong>{partner.name}</strong> · Origin: {page.path}</p>
 <div className="inquiry-grid">
 <label>Admissions funnel<select value={funnel} onChange={e=>switchFunnel(e.target.value as Request['funnel'])}><option value="campus">Physical college</option>{!context.campusId&&(!context.pathway||exams.some(x=>x===context.pathway))&&<option value="online">Online coaching</option>}</select></label>
 {funnel==='campus'&&<label>Preferred campus<select value={campus} disabled={!!context.campusId} onChange={e=>{setCampus(e.target.value);if(!e.target.value)setIntent('counselling')}}><option value="">Help me choose</option>{partner.campuses.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>}
 <label>Academic pathway<select value={pathway} disabled={!!context.pathway} onChange={e=>{setPathway(e.target.value);if(funnel==='online')setCourse(e.target.value==='school-stem'?'foundation':'annual')}}>{funnel==='campus'?<><option value="undecided">Help me choose</option>{pathways.map(p=><option key={p.slug} value={p.slug}>{p.name}</option>)}</>:exams.map(x=><option key={x} value={x}>{x==='school-stem'?'School STEM foundation':x.toUpperCase()}</option>)}</select></label>
 {funnel==='online'&&<label>Course format<select value={course??''} onChange={e=>setCourse(e.target.value as Request['courseKind'])}>{onlineCourses.filter(x=>pathway==='school-stem'?x==='foundation':x!=='foundation').map(x=><option key={x} value={x}>{x}</option>)}</select></label>}
 <label>Request type<select value={intent} onChange={e=>setIntent(e.target.value as Request['intent'])}><option value="counselling">Counselling request</option>{funnel==='campus'&&campus&&<option value="campus-visit">Campus visit request</option>}</select></label>
 <label>Academic cycle<select value={cycle} onChange={e=>setCycle(e.target.value as Request['cycle'])}>{cycles.map(x=><option key={x}>{x}</option>)}</select></label>
 <label>Fictional household<select value={contact} onChange={e=>setContact(e.target.value as Request['contactToken'])}>{contactTokens.map(x=><option key={x}>{x}</option>)}</select></label>
 <label>Simulated traffic source<select value={source} onChange={e=>setSource(e.target.value as Request['source'])}>{sources.filter(x=>funnel==='campus'||(x!=='walk-in'&&x!=='google-maps')).map(x=><option key={x}>{x}</option>)}</select></label>
 <label>Simulated campaign<select value={campaign} onChange={e=>setCampaign(e.target.value as Request['campaign'])}>{campaigns.filter(x=>x==='none'||x===(funnel==='campus'?'sample-campus-campaign':'sample-academy-campaign')).map(x=><option key={x}>{x}</option>)}</select></label>
 <label>Test request token<select value={token} onChange={e=>setToken(e.target.value as Request['requestToken'])}>{requestTokens.map(x=><option key={x}>{x}</option>)}</select></label>
 <label>Simulate consent<select value={consent?'yes':'no'} onChange={e=>setConsent(e.target.value==='yes')}><option value="no">Not granted</option><option value="yes">Simulate current notice acknowledgement</option></select></label>
 </div><p>Notice version: {noticeVersion}. This acknowledgement has no legal or operational effect.</p><div className="inquiry-actions"><button type="button" onClick={simulate}>Simulate inquiry</button><button type="button" onClick={()=>{lab.reset();crm.reset();setCrmGeneration(n=>n+1);setRows([]);setConsent(false);setMessage('Simulation reset')}}>Reset sample queue</button></div><p role="status">{message}</p>
 <h3>Session-only routing result · {rows.length} sample inquiries</h3>{rows.length===0?<p>No simulated inquiries yet.</p>:<div className="evidence-rows">{rows.map(r=><article key={r.id}><h3>{r.id}</h3><p>{r.funnel==='campus'?'College admissions':'Online coaching'} · {r.pathway} · {r.cycle}</p><p>Queue: {r.queue}</p><p>First-touch source: {r.source} · {r.campaign}</p><p>Request: {r.intent} · New (sample)</p></article>)}</div>}
 <CrmReview key={crmGeneration} lab={crm} partner={partner}/>
 </section>;
}
