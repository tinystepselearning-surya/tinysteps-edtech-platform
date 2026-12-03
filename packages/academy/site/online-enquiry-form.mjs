// Isolated review renderer and explicit transport adapter. Not included in public Hosting.
import {coachingRoutes,renderCoachingGuide,enquiryHref,academyContact} from './online-coaching-routes.mjs';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const onlineChoices=coachingRoutes.filter(r=>r.id!=='bitsat-preparation');
const programmeLabels={'jee-main':'JEE Main','jee-advanced':'JEE Advanced','neet-ug':'NEET UG','tg-eapcet':'TG EAPCET','ap-eapcet':'AP EAPCET','school-stem':'School STEM'};
const levelOptions=[['completed-class-12','Completed Class 12'],['class-11','Class 11'],['class-12','Class 12'],['class-8-10','Class 8–10'],['class-6-7','Class 6–7']];
const radios=(name,choices,selected=null)=>choices.map(([value,label])=>'<label class="cf-choice-button"><input type="radio" name="'+name+'" value="'+esc(value)+'"'+(selected===value?' checked':'')+' required><span>'+esc(label)+'</span></label>').join('');
function selectionMarkup(r){
 return '<fieldset class="cf-choice-group"><legend>Choose programme</legend><div class="cf-button-grid">'+radios('programme',onlineChoices.map(x=>[x.id,programmeLabels[x.id]]),r?.id??null)+'</div></fieldset><fieldset class="cf-choice-group cf-class-choices"><legend>Choose current class</legend><div class="cf-button-grid">'+radios('level',levelOptions)+'</div></fieldset>';
}
const contactFields=disabled=>'<div class="cf-form-fields"><label>Parent name / adult learner name<input name="adultName" autocomplete="name" required minlength="2" maxlength="80"'+(disabled?' disabled':'')+'></label><label>Parent mobile / WhatsApp number<input name="mobile" type="tel" inputmode="tel" autocomplete="tel" required maxlength="32"'+(disabled?' disabled':'')+'></label></div>';
// Parent/guardian and learner have separate autocomplete sections, so browsers
// can distinguish the names. Autofill is a browser feature, never a data lookup.
const familyContactFields=()=>'<div class="cf-form-fields academy-family-fields"><label>Parent / guardian name<input name="adultName" autocomplete="section-parent name" required minlength="2" maxlength="80" placeholder="Full name"></label><label>Student name<input name="studentName" autocomplete="section-student name" required minlength="2" maxlength="80" placeholder="Full name"></label><label class="academy-family-phone">Parent mobile / WhatsApp number<input name="mobile" type="tel" inputmode="tel" autocomplete="section-parent tel" required maxlength="32" placeholder="Mobile number"></label></div>';
const familyConsentFields=()=>'<p class="cf-note">Use the parent or guardian contact details. Adult learners may enter their own name in both fields. We use these details to respond to this enquiry, not for marketing.</p><label><input type="checkbox" name="callbackRequested" required> I am the student’s parent/guardian or an adult learner, and agree to be contacted about this enquiry.</label><button type="submit" disabled>Submit enquiry</button>';
const consentFields=disabled=>'<p class="cf-note">Please provide adult contact details only. We use them to respond to this enquiry, not for marketing.</p><label><input type="checkbox" name="callbackRequested" required'+(disabled?' disabled':'')+'> I agree to be contacted about this enquiry.</label><button type="submit" disabled>Submit enquiry</button>';
export function renderOnlineEnquiryForm(r,{mode='isolated-review',canonicalEntry=false,compact=false}={}){
 if(mode!=='isolated-review'||!coachingRoutes.includes(r)&&!(r===null&&canonicalEntry)||compact&&!canonicalEntry)throw Error('Public form activation requires a separately approved intake release');
 // Legacy BITSAT guidance is never a public contact form. Test fixtures may render the generic six-choice form with no BITSAT option.
 const selected=onlineChoices.includes(r)?r:null;
 const landingPath=canonicalEntry?(selected?.entry??'/'):(selected?.path??'/online-coaching/');
 return '<section class="cf-form-panel'+(compact?' academy-compact-form':'')+'">'+(compact?'':'<h2>Online coaching enquiry</h2><p>Isolated review only — use synthetic details. No live customer submission is enabled.</p>')+'<form id="cf-enquiry-form" data-programme="'+(selected?.id??'')+'" data-landing-path="'+landingPath+'"'+(compact?' data-enquiry-version="3"':'')+' method="post"><fieldset disabled>'+ (compact?'<legend class="academy-sr-only">Online enquiry</legend>':'<legend>Online enquiry</legend>')+(compact?familyContactFields():contactFields(false))+selectionMarkup(selected)+(compact?familyConsentFields():consentFields(false))+'</fieldset><p role="status" aria-live="polite"></p>'+(compact?'<div data-enquiry-whatsapp-slot hidden></div>':'')+'</form></section>';
}
// Public CTA-only review: native selectable radio buttons, no form element,
// no contact collection, no request, no new script or CSP exception.
const ctaButton=(label='Enquire now')=>'<button type="button" class="cf-primary cf-open-enquiry" popovertarget="online-enquiry-preview" aria-haspopup="dialog">'+esc(label)+'</button>';
export function renderOnlineEnquiryCta(r=null){
 if(r!==null&&!onlineChoices.includes(r))throw Error('Unapproved public CTA programme');
 // A native radio selection chooses exactly one prebuilt, programme-specific
 // draft. No script, personal data, storage, tracking or network request is needed.
 const generic='https://wa.me/'+academyContact+'?text='+encodeURIComponent('Hello Tiny Steps Academy, please share your online programmes, class schedules and fees.');
 const waLinks='<div class="cf-modal-whatsapp-links"><a class="cf-whatsapp cf-modal-whatsapp" data-wa-programme="generic" href="'+esc(generic)+'">Continue on WhatsApp</a>'+onlineChoices.map(choice=>'<a class="cf-whatsapp cf-modal-whatsapp" data-wa-programme="'+esc(choice.id)+'" href="'+esc(enquiryHref(choice))+'">Continue on WhatsApp — '+esc(programmeLabels[choice.id])+'</a>').join('')+'</div>';
 return '<div class="cf-enquiry-invitation">'+ctaButton()+'</div><section popover="auto" role="dialog" aria-labelledby="cf-enquiry-heading" class="cf-form-panel cf-cta-preview" id="online-enquiry-preview" data-enquiry-funnel="online"><div class="cf-modal-heading"><h2 id="cf-enquiry-heading">Online coaching enquiry</h2><button type="button" class="cf-modal-close" popovertarget="online-enquiry-preview" popovertargetaction="hide" aria-label="Close enquiry">×</button></div><p class="cf-note">Online submission is not yet available. Contact us on WhatsApp to enquire now.</p>'+contactFields(true)+selectionMarkup(r)+consentFields(true)+waLinks+'</section>';
}
export function composeOnlineEnquiryCta(html,r=null){
 if(typeof html!=='string'||html.includes('id="online-enquiry-preview"'))throw Error('Unexpected CTA source');
 if(r){const start=html.indexOf('id="online-enquiry"'),end=html.indexOf('</section>',start);if(start<0||end<0)throw Error('Missing contact panel');const at=end+'</section>'.length;html=html.slice(0,at)+renderOnlineEnquiryCta(r)+html.slice(at);
  const anchor='<a href="#online-enquiry" class="cf-primary">Enquire about online coaching</a>';
  if(!html.includes(anchor))throw Error('Missing hero enquiry CTA');
  return html.replace(anchor,ctaButton('Enquire about online coaching'));
 }
 const start=html.indexOf('id="choose-programme"'),end=html.indexOf('</section>',start);if(start<0||end<0)throw Error('Missing programme hub');const at=end+'</section>'.length;
 return (html.slice(0,at)+renderOnlineEnquiryCta()+html.slice(at)).replace('<div class="cf-actions">','<div class="cf-actions">'+ctaButton());
}
export function bindOnlineEnquiryForm(form,{submit,requestId=()=>globalThis.crypto.randomUUID()}={}){
 if(typeof submit!=='function'||!form?.querySelector)throw Error('Verified intake adapter required');
 const landingPath=form.dataset.landingPath;
 if(!['/','/online-coaching/'].includes(landingPath)&&!onlineChoices.some(r=>r.path===landingPath||r.entry===landingPath))throw Error('Unregistered enquiry form');
 const button=form.querySelector('button[type="submit"]'),status=form.querySelector('[role="status"]'),fieldset=form.querySelector('fieldset');
 if(!button||!status||!fieldset)throw Error('Incomplete enquiry form');
 const family=form.dataset.enquiryVersion==='3',whatsappSlot=form.querySelector('[data-enquiry-whatsapp-slot]');
 if(family&&(!whatsappSlot||!form.querySelector('input[name="studentName"]')))throw Error('Incomplete family enquiry form');
 // No anchor or WhatsApp target exists until an accepted receipt. Clear the slot
 // on each bind/disposal so neither a previous receipt nor its link can survive.
 const clearWhatsApp=()=>{if(whatsappSlot){whatsappSlot.replaceChildren();whatsappSlot.hidden=true;}};
 clearWhatsApp();
 delete form.dataset.enquiryPending;
 let active=false,completed=false,disposed=false,last=null;
 fieldset.disabled=false;button.disabled=false;
 const onSubmit=async event=>{
  event.preventDefault();if(disposed||active||completed||!form.reportValidity())return;
  const f=new FormData(form),fields={version:2,landingPath,programme:String(f.get('programme')??''),adultName:String(f.get('adultName')??''),mobile:String(f.get('mobile')??''),level:String(f.get('level')??''),callbackRequested:f.has('callbackRequested'),noticeVersion:'academy-enquiry-response-v2'};
  if(family){fields.version=3;fields.studentName=String(f.get('studentName')??'');fields.adultAttested=f.has('callbackRequested');fields.noticeVersion='academy-enquiry-response-v3';}
  if(!onlineChoices.some(r=>r.id===fields.programme)||!levelOptions.some(([value])=>value===fields.level)||!fields.callbackRequested)return;
  const fingerprint=JSON.stringify(fields);
  if(!last||last.fingerprint!==fingerprint)last={fingerprint,requestId:requestId()};
  active=true;form.dataset.enquiryPending='true';fieldset.disabled=true;button.disabled=true;status.textContent='Submitting enquiry…';
  try{
   const result=await submit({...fields,requestId:last.requestId});
   if(result?.state!=='received'||typeof result.receipt!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(result.receipt))throw Error('No valid receipt');
   if(disposed)return;
   completed=true;form.reset();last=null;fieldset.disabled=true;status.textContent='Enquiry received. Reference: '+result.receipt;
   if(family){const choice=onlineChoices.find(r=>r.id===fields.programme),label=levelOptions.find(([v])=>v===fields.level)?.[1];const url=new URL(enquiryHref(choice));url.searchParams.set('text','Hello Tiny Steps Academy, I have submitted an online enquiry.\nReference: '+result.receipt+'\nProgramme: '+programmeLabels[fields.programme]+'\nCurrent class: '+label+'.');const link=form.ownerDocument.createElement('a');link.className='academy-enquire-chat academy-enquiry-after';link.setAttribute('data-enquiry-whatsapp-after','');link.href=url.href;link.target='_blank';link.rel='noopener noreferrer';link.referrerPolicy='no-referrer';link.textContent='Optional: chat on WhatsApp about this enquiry ↗';whatsappSlot.replaceChildren(link);whatsappSlot.hidden=false;}
  }catch{if(!disposed)status.textContent='Enquiry not confirmed. Please retry or contact us on WhatsApp.';}
  // A disposed submission may still settle; only the current binding may touch the DOM.
  finally{active=false;if(!disposed){delete form.dataset.enquiryPending;fieldset.disabled=completed;button.disabled=completed;}}
 };
 form.addEventListener('submit',onSubmit);
 return ()=>{if(disposed)return;disposed=true;form.removeEventListener('submit',onSubmit);last=null;delete form.dataset.enquiryPending;form.reset();fieldset.disabled=true;button.disabled=true;status.textContent='';clearWhatsApp();};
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
export function renderCoachingEnquiryReview(r,{canonicalEntry=false}={}){
 const html=renderCoachingGuide(r);
 const start=html.indexOf('<section class="cf-panel cf-enquiry" id="online-enquiry"'),end=html.indexOf('</section>',start);
 if(start<0||end<0)throw Error('Missing programme contact panel');
 const after=end+'</section>'.length;
 return (html.slice(0,after)+renderOnlineEnquiryForm(r,{canonicalEntry})+html.slice(after))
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
 const preview=renderOnlineEnquiryCta(r);
 if(html.includes(preview))return html.replace(preview,markup).replace(ctaButton('Enquire about online coaching'),'<a href="#cf-enquiry-form" class="cf-primary">Enquire about online coaching</a>');
 if(html.includes('id="online-enquiry-preview"'))throw Error('Unexpected CTA preview drift');
 return html.slice(0,after)+markup+html.slice(after);
}

// Explicit basic form transport; no App Check or caller authentication claim.
export function createBasicOnlineEnquiryTransport({endpoint='https://admissions.tinystepslearning.com/api/public-enquiry',fetcher=globalThis.fetch}={}){
 if(endpoint!=='https://admissions.tinystepslearning.com/api/public-enquiry'||typeof fetcher!=='function')throw Error('Unapproved intake transport');
 return async data=>{
  if(data?.version!==3)throw Error('Family enquiry required');
  const response=await fetcher(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw Error('Enquiry not confirmed');
  return response.json();
 };
}
