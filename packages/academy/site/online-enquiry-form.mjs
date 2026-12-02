// Isolated review renderer and explicit transport adapter. Not included in public Hosting.
import {coachingRoutes,preparationOptions,renderCoachingGuide} from './online-coaching-routes.mjs';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const option=(value,label)=>'<option value="'+esc(value)+'">'+esc(label)+'</option>';
const levelOptions=[['class-6-7','Class 6–7'],['class-8-10','Class 8–10'],['class-11','Class 11 / Intermediate first year'],['class-12','Class 12 / Intermediate second year'],['completed-class-12','Completed Class 12'],['other','Other'],['unsure','Not sure']];
export function renderOnlineEnquiryForm(r,{mode='isolated-review'}={}){
 if(mode!=='isolated-review'||!coachingRoutes.includes(r))throw Error('Public form activation requires a separately approved intake release');
 const stream=['tg-eapcet','ap-eapcet'].includes(r.id)?'<label>Preferred stream<select name="stream" required>'+option('undecided','Help me choose')+option('mpc','MPC · Engineering')+option('bipc','BiPC · Agriculture and pharmacy')+'</select></label>':'';
 return '<section class="cf-form-panel"><h2>Enquire about '+esc(r.name)+' online coaching</h2><p>Isolated review only — use synthetic details. No live customer submission is enabled.</p><form id="cf-enquiry-form" data-programme="'+r.id+'" data-landing-path="'+r.path+'" method="post"><fieldset disabled><legend>Your contact and preparation details</legend><div class="cf-form-fields"><label>Parent, guardian or adult learner name<input name="adultName" autocomplete="name" required minlength="2" maxlength="80"></label><label>Mobile / WhatsApp number<input name="mobile" type="tel" autocomplete="tel" required maxlength="32"></label><label>Current class or level<select name="level" required>'+option('unsure','Not sure')+levelOptions.filter(x=>x[0]!=='unsure').map(x=>option(...x)).join('')+'</select></label>'+stream+'<label>Preparation preference<select name="preparationNeed" required>'+option('undecided','Help me choose')+preparationOptions(r).map(o=>option(o.id,o.title)).join('')+'</select></label></div><p>Use adult contact details only. This enquiry requests a response about coaching; it does not enrol a student or authorise marketing. Do not include documents or sensitive student data.</p><label><input type="checkbox" name="adultAttested" required> I am a parent, guardian or adult learner.</label><label><input type="checkbox" name="callbackRequested" required> I agree to be contacted about this enquiry.</label><button type="submit" disabled>Submit enquiry</button></fieldset><p role="status" aria-live="polite"></p></form></section>';
}
export function bindOnlineEnquiryForm(form,{submit,requestId=()=>globalThis.crypto.randomUUID()}={}){
 if(typeof submit!=='function'||!form?.querySelector)throw Error('Verified intake adapter required');
 const programme=form.dataset.programme,landingPath=form.dataset.landingPath;
 if(!coachingRoutes.some(r=>r.id===programme&&r.path===landingPath))throw Error('Unregistered enquiry form');
 const button=form.querySelector('button[type="submit"]'),status=form.querySelector('[role="status"]'),fieldset=form.querySelector('fieldset');
 if(!button||!status||!fieldset)throw Error('Incomplete enquiry form');
 let active=false,completed=false,disposed=false,last=null;
 fieldset.disabled=false;button.disabled=false;
 const onSubmit=async event=>{
  event.preventDefault();if(disposed||active||completed||!form.reportValidity())return;
  const f=new FormData(form),fields={version:1,landingPath,programme,adultName:String(f.get('adultName')??''),mobile:String(f.get('mobile')??''),level:String(f.get('level')??''),stream:f.has('stream')?String(f.get('stream')):null,preparationNeed:String(f.get('preparationNeed')??''),adultAttested:f.has('adultAttested'),callbackRequested:f.has('callbackRequested'),noticeVersion:'academy-enquiry-response-v1'};
  const fingerprint=JSON.stringify(fields);
  if(!last||last.fingerprint!==fingerprint)last={fingerprint,requestId:requestId()};
  active=true;fieldset.disabled=true;button.disabled=true;status.textContent='Submitting enquiry…';
  try{
   const result=await submit({...fields,requestId:last.requestId});
   if(result?.state!=='received'||typeof result.receipt!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(result.receipt))throw Error('No valid receipt');
   if(disposed)return;
   completed=true;form.reset();last=null;fieldset.disabled=true;status.textContent='Enquiry received. Reference: '+result.receipt;
  }catch{if(!disposed)status.textContent='Enquiry not confirmed. Please retry or contact us on WhatsApp.';}
  finally{active=false;fieldset.disabled=disposed||completed;button.disabled=disposed||completed;}
 };
 form.addEventListener('submit',onSubmit);
 return ()=>{disposed=true;form.removeEventListener('submit',onSubmit);last=null;form.reset();fieldset.disabled=true;button.disabled=true;status.textContent='';};
}
// Real transport for a separately configured Firebase App Check provider and approved HTTPS endpoint.
export function createOnlineEnquiryTransport({endpoint,getAppCheckToken,fetcher=globalThis.fetch}={}){
 const u=new URL(endpoint);
 if(u.origin!=='https://admissions.tinystepslearning.com'||u.pathname!=='/api/public-enquiry'||u.username||u.password||u.search||u.hash||typeof getAppCheckToken!=='function'||typeof fetcher!=='function')throw Error('Unapproved intake transport');
 return async data=>{
  const token=await getAppCheckToken();
  if(typeof token!=='string'||!token)throw Error('Verification unavailable');
  const response=await fetcher(u.href,{method:'POST',headers:{'Content-Type':'application/json','X-Firebase-AppCheck':token},body:JSON.stringify(data),credentials:'omit',cache:'no-store',redirect:'error'});
  if(!response.ok)throw Error('Enquiry not confirmed');
  return response.json();
 };
}

// The future approved browser bundle supplies Firebase's modular getLimitedUseToken.
// The app registration must belong to Admissions, not the unrelated learning project.
// Tokens are obtained fresh for every attempt; never persist or log them here.
export function createLimitedUseEnquiryTokenProvider({appCheck,allowedAppId,getLimitedUseToken}={}){
 if(typeof getLimitedUseToken!=='function'||typeof allowedAppId!=='string'||!/^1:\d+:web:[a-f0-9]+$/.test(allowedAppId)||appCheck?.app?.options?.projectId!=='tiny-steps-admissions'||appCheck.app.options.appId!==allowedAppId)throw Error('Unapproved enquiry App Check configuration');
 return async()=>{
  const result=await getLimitedUseToken(appCheck);
  if(typeof result?.token!=='string'||!result.token||result.token.length>4096)throw Error('Verification unavailable');
  return result.token;
 };
}

 // Compose only an isolated, noindex full-page review. Public publication still uses renderCoachingGuide alone.
export function renderCoachingEnquiryReview(r){
 const html=renderCoachingGuide(r);
 const start=html.indexOf('<section class="cf-panel cf-enquiry" id="online-enquiry"'),end=html.indexOf('</section>',start);
 if(start<0||end<0)throw Error('Missing programme contact panel');
 const after=end+'</section>'.length;
 return (html.slice(0,after)+renderOnlineEnquiryForm(r)+html.slice(after))
 .replace('<html lang="en">','<html lang="en" data-academy-shell="true">')
 .replace('</head>','<meta name="robots" content="noindex,nofollow"><link rel="stylesheet" href="/review.css"><script type="module" src="/review.mjs"></script></head>');
}

// Render the future form copy on the exact final public guide for release
// review only. No activation script, network adapter, or deployable config.
export function composeHeldAcademyEnquiryForm(html,r){
 if(!coachingRoutes.includes(r)||r.id==='bitsat-preparation')throw Error('No approved coaching enquiry candidate');
 if(typeof html!=='string'||!html.includes('id="online-enquiry"')||html.includes('id="cf-enquiry-form"'))throw Error('Unexpected guide source');
 const start=html.indexOf('id="online-enquiry"'),end=html.indexOf('</section>',start);
 if(end<0)throw Error('Missing enquiry section boundary');
 const markup=renderOnlineEnquiryForm(r).replace('Isolated review only — use synthetic details. No live customer submission is enabled.','Online enquiry form is not yet accepting submissions. Please contact us on WhatsApp for now.');
 if(!markup.includes('<fieldset disabled>')||!markup.includes('type="submit" disabled'))throw Error('Form must remain disabled');
 const after=end+'</section>'.length;
 return html.slice(0,after)+markup+html.slice(after);
}
