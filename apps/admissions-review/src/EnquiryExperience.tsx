import {useState,useEffect,useRef,useId} from 'react';
import type {Page,Partner} from './catalogue';
import {choices,parentSamples,studentSamples,mobileSamples,initial,transition,type Event,type Draft} from './enquiry-experience';
export function EnquiryExperience({page,partner}:{page:Page;partner:Partner}){
 const [state,setState]=useState(()=>initial(page,partner));
 const heading=useRef<HTMLHeadingElement>(null),errorRef=useRef<HTMLParagraphElement>(null),previous=useRef(state.completed),uid=useId();
 const {draft:d,error,completed,message,showMessage}=state;
 const dispatch=(event:Event)=>setState(s=>transition(s,event,page,partner));
 useEffect(()=>{if(previous.current!==completed){previous.current=completed;heading.current?.focus();}},[completed]);
 useEffect(()=>{if(error)errorRef.current?.focus();},[error]);
 const field=(key:keyof Draft,label:string,options:readonly (readonly [string,string])[],placeholder:string)=> <label>{label}<select aria-label={label} value={d[key]} onChange={e=>dispatch({type:'set',field:key,value:e.target.value})} aria-required="true"><option value="" disabled>{placeholder}</option>{options.map(([id,text])=><option key={id} value={id}>{text}</option>)}</select></label>;
 return <section className="enquiry-experience" aria-labelledby={uid+'-title'} data-enquiry-review="true">
 <div className="enquiry-panel">
 <p className="section-kicker">Sri Raama admissions · Internal preview</p>
 <h2 id={uid+'-title'} ref={heading} tabIndex={-1}>{completed?'Sample enquiry completed':'Admission enquiry'}</h2>
 {!completed?<><p>Share your academic preferences and contact details with the admissions team. Use sample selections only in this preview.</p>
 <div className="enquiry-fields">
 {field('parentName','Parent name',parentSamples,'Select sample parent name')}
 {field('studentName','Student name',studentSamples,'Select sample student name')}
 {field('mobile','Parent mobile number',mobileSamples,'Select sample mobile number')}
 {field('programme','Academic programme',choices,'Choose programme')}
 <label className="enquiry-campus">Preferred campus <span>(optional)</span><select value={d.campus} onChange={e=>dispatch({type:'set',field:'campus',value:e.target.value})}><option value="">Help me choose</option>{partner.campuses.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
 </div>
 <p className="enquiry-hint">For parents or legal guardians. In the live experience, submitting will request an admissions response by phone or WhatsApp. No marketing permission is requested. A production privacy notice and child-data safeguards must be approved before real collection.</p>
 {error&&<p role="alert" tabIndex={-1} ref={errorRef} className="enquiry-error">{error}</p>}
 <button type="button" className="enquiry-primary" onClick={()=>dispatch({type:'submit'})}>Submit</button>
 <p className="enquiry-hint">Internal sample only. No information is transmitted or saved.</p>
 </>:<>
 <p role="status">Your sample enquiry is complete. No request was transmitted or stored in Firestore. In the live form, confirmation will appear only after the enquiry is saved successfully.</p>
 <p>For an optional follow-up, the live WhatsApp button will prepare a message using the same enquiry details after submission.</p>
 <button type="button" className="enquiry-whatsapp" aria-expanded={showMessage} aria-controls={uid+'-message'} onClick={()=>dispatch({type:'preview-message'})}>{showMessage?'Hide WhatsApp preview':'Preview WhatsApp message'}</button>
 <div id={uid+'-message'} hidden={!showMessage}><pre className="enquiry-message">{message}</pre><p className="enquiry-hint">Sample message only. No WhatsApp link or recipient is active.</p></div>
 <div className="enquiry-controls"><button type="button" className="enquiry-secondary" onClick={()=>dispatch({type:'reset'})}>Start another sample</button></div>
 </>}
 </div></section>;
}
