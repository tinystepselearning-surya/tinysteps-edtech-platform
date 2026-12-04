// Isolated campus web form candidate. Never embed in the public build until approved.
const origin='https://admissions.tinystepslearning.com',root='/sri-raama/',notice='sri-raama-web-callback-v1';
const programmes=[['jee','JEE Main & Advanced'],['neet','NEET UG'],['tg-eapcet','TG EAPCET'],['mpc','MPC'],['bipc','BiPC'],['mec','MEC'],['cec','CEC'],['undecided','Help me choose']];
const campuses=[['kukatpally','Kukatpally'],['nizampet','Nizampet'],['mehdipatnam','Mehdipatnam'],['miyapur-ac','Miyapur AC'],['miyapur-girls','Miyapur Girls'],['gudimalkapur','Gudimalkapur']];
const levels=[['class-10','Class 10'],['class-11','Class 11'],['class-12','Class 12'],['completed-class-12','Completed Class 12'],['other','Other']];
const paths=[root,root+'apply/',root+'campuses/',root+'programmes/',root+'fees/',...campuses.map(([k])=>root+'campuses/'+k+'/'),...programmes.filter(([k])=>k!=='undecided').map(([k])=>root+'programmes/'+k+'/')];
const options=(rows,selected)=>rows.map(([k,label])=>'<option value="'+k+'"'+(k===selected?' selected':'')+'>'+label+'</option>').join('');
export function renderCampusEnquiryCandidate({landingPath=root+'apply/',releaseCopy=false}={}){
 if(!paths.includes(landingPath))throw Error('Unsupported campus route');
 const campus=campuses.find(([k])=>landingPath===root+'campuses/'+k+'/')?.[0]??'',programme=programmes.find(([k])=>landingPath===root+'programmes/'+k+'/')?.[0]??'jee';
 return '<section id="campus-enquiry-candidate"><h2>Request an admissions callback</h2><p>'+ (releaseCopy?'Request a callback about your admissions enquiry. We use these details to respond to your request, not for marketing. You can also contact admissions directly using the options on this page.':'Review only. No live submission is enabled. Use fictional details for testing.')+'</p><form id="campus-enquiry-form" method="post" action="/api/campus-enquiry" data-landing-path="'+landingPath+'"><fieldset disabled><label>Parent or adult applicant name<input name="adultName" autocomplete="name" maxlength="80" required></label><label>Student name<input name="studentName" maxlength="80" required></label><label>Callback mobile<input name="mobile" type="tel" autocomplete="tel" maxlength="32" required></label><label>Programme<select name="programme">'+options(programme==='jee'&&!landingPath.includes('/programmes/jee/')?programmes:landingPath.includes('/programmes/')?programmes.filter(([k])=>k===programme):programmes,programme)+'</select></label><label>Preferred campus<select name="campusPreference">'+options(campus?campuses.filter(([k])=>k===campus):[['','Help me choose'],...campuses],campus)+'</select></label><label>Current class<select name="level">'+options(levels,'class-10')+'</select></label><label><input name="adultAttested" type="checkbox" required>I am the parent, guardian or adult applicant.</label><label><input name="callbackRequested" type="checkbox" required>I request an admissions callback. This is not consent to marketing.</label></fieldset><button type="submit" disabled>Submit enquiry</button><p role="status" aria-live="polite"></p></form></section>';
}
export function createCampusEnquiryTransport({getAppCheckToken,fetcher=globalThis.fetch}={}){
 if(typeof getAppCheckToken!=='function'||typeof fetcher!=='function')throw Error('Verification unavailable');
 return async data=>{const token=await getAppCheckToken();if(typeof token!=='string'||!token||token.length>4096)throw Error('Verification unavailable');const response=await fetcher(origin+'/api/campus-enquiry',{method:'POST',headers:{'Content-Type':'application/json','X-Firebase-AppCheck':token},body:JSON.stringify(data),credentials:'omit',cache:'no-store',redirect:'error'});if(!response.ok)throw Error('Enquiry not confirmed');return response.json();};
}
export function bindCampusEnquiryCandidate(form,{submit}={}){
 if(!form||!paths.includes(form.dataset.landingPath)||typeof submit!=='function')throw Error('Unapproved form');
 const fields=form.querySelector('fieldset'),button=form.querySelector('button[type=submit]'),status=form.querySelector('[role=status]');
 let pending=null,busy=false,done=false,disposed=false;
 fields.disabled=false;button.disabled=false;
 const handler=async e=>{e.preventDefault();if(busy||done||disposed)return;
 if(!pending){if(!form.reportValidity())return;const d=new FormData(form);pending={version:5,requestId:crypto.randomUUID(),landingPath:form.dataset.landingPath,programme:d.get('programme'),campusPreference:d.get('campusPreference')||null,adultName:d.get('adultName'),studentName:d.get('studentName'),mobile:d.get('mobile'),level:d.get('level'),adultAttested:d.has('adultAttested'),callbackRequested:d.has('callbackRequested'),noticeVersion:notice};}
 busy=true;fields.disabled=true;button.disabled=true;status.textContent='Submitting enquiry…';
 try{const result=await submit(pending);if(disposed)return;if(result?.state!=='received'||typeof result.receipt!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(result.receipt))throw Error('Invalid receipt');done=true;pending=null;form.reset();status.textContent='Enquiry received. Reference: '+result.receipt;}
 catch{if(!disposed){status.textContent='Submission not confirmed. Retry the same enquiry.';button.textContent='Retry enquiry';button.disabled=false;}}
 finally{busy=false;}
 };
 form.addEventListener('submit',handler);
 return ()=>{disposed=true;pending=null;form.reset();form.removeEventListener('submit',handler);fields.disabled=true;button.disabled=true;status.textContent='';};
}
