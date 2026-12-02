// Isolated institutional enquiry form; no public route, customer capture or CRM grant.
import assert from 'node:assert/strict';
import {pages,pathways,heldLocations} from './admissions-public-content.mjs';
import {migrateUrl,legacyPath} from './admissions-sri-raama-public-migration.mjs';
import {contactContext} from './admissions-enquiry-handoff.mjs';
import {validateReviewEnquiry,noticeVersion} from './admissions-public-intake-review.mjs';
const origin='https://admissions.tinystepslearning.com',canonical='/sri-raama/apply/';
const routes=new Map(pages.filter(p=>p.partner&&(p.campus||p.programme||migrateUrl(p.path)===canonical)).map(p=>[migrateUrl(p.path),p]));
const campuses=pages.filter(p=>p.campus).map(p=>p.campus);
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const option=(value,label,selected=false)=>'<option value="'+esc(value)+'"'+(selected?' selected':'')+'>'+esc(label)+'</option>';
export const campusReviewPaths=Object.freeze([...routes.keys()]);
export function campusEnquiryReviewContext(path){
 const p=routes.get(path);assert.ok(p,'Unknown canonical form route');
 return Object.freeze({landingPath:path,origin,campus:p.campus?.slug??null,programme:p.programme?.slug??null,campusChoices:campuses.map(c=>({slug:c.slug,name:c.name,locationHeld:heldLocations.includes(c.slug)})),programmeChoices:pathways.map(x=>({slug:x.slug,name:x.slug==='tg-eapcet'?'EAPCET (TG & AP)':x.name})),productionAuthorized:false});
}
export function renderCampusEnquiryFormReview(path,{mode='isolated-review'}={}){
 assert.equal(mode,'isolated-review');const c=campusEnquiryReviewContext(path),lockedCampus=c.campus!==null,lockedProgramme=c.programme!==null;
 const campusOptions=(lockedCampus?c.campusChoices.filter(x=>x.slug===c.campus):c.campusChoices).map(x=>option(x.slug,x.name+(x.locationHeld?' (confirm location with admissions)':''),x.slug===c.campus)).join('');
 const programmes=(lockedProgramme?c.programmeChoices.filter(x=>x.slug===c.programme):c.programmeChoices).map(x=>option(x.slug,x.name,x.slug===c.programme)).join('');
 return '<section class="cf-form-panel"><h2>Request admission counselling</h2><p>Isolated review only. Use the supplied fictional contact details. No live customer submission.</p><form id="campus-enquiry-review" data-landing-path="'+esc(path)+'" method="post"><fieldset disabled><legend>Contact and admission preferences</legend><div class="cf-form-fields"><label>Parent, guardian or adult applicant name<input name="adultName" required maxlength="80" autocomplete="off" value="Synthetic Review" readonly></label><label>Mobile / WhatsApp number<input name="mobile" type="tel" required maxlength="32" autocomplete="off" value="9999999999" readonly></label><label>Preferred programme<select name="programme" required>'+(lockedProgramme?'':option('undecided','Help me choose',true))+programmes+'</select></label><label>Preferred campus<select name="campus" required>'+(lockedCampus?'':option('undecided','Help me choose',true))+campusOptions+'</select></label><label>How can we help?<select name="intent" required>'+option('counselling','Admission counselling',true)+option('campus-visit','Campus visit enquiry')+option('fee-guidance','Fee information')+'</select></label></div><p>Preferences are not an admission or availability confirmation. Do not enter student records or identity documents. Response consent is separate from marketing.</p><label><input name="adultAttested" type="checkbox" required> I am a parent, guardian or adult applicant.</label><label><input name="callbackRequested" type="checkbox" required> I agree to be contacted about this enquiry.</label><button type="submit" disabled>Submit review enquiry</button></fieldset><p role="status" aria-live="polite"></p></form></section>';
}
// Translate a strict fictional browser envelope into the EXISTING protected
// synthetic queue. Ticket and organisation scope are trusted fixture inputs only.
export function campusReviewEnvelope(input,fixtureTicket){
 const keys=['version','requestId','landingPath','adultName','mobile','programme','campus','intent','adultAttested','callbackRequested'];
 assert.ok(input&&Object.getPrototypeOf(input)===Object.prototype&&Reflect.ownKeys(input).length===keys.length&&keys.every(k=>Object.hasOwn(input,k)&&'value' in Object.getOwnPropertyDescriptor(input,k)));
 assert.equal(input.version,1);assert.equal(input.adultName,'Synthetic Review');assert.equal(input.mobile,'9999999999');assert.equal(input.adultAttested,true);assert.equal(input.callbackRequested,true);
 const c=campusEnquiryReviewContext(input.landingPath);
 assert.ok(input.programme==='undecided'||c.programmeChoices.some(x=>x.slug===input.programme));
 assert.ok(input.campus==='undecided'||c.campusChoices.some(x=>x.slug===input.campus));
 assert.ok(c.programme===null||input.programme===c.programme);assert.ok(c.campus===null||input.campus===c.campus);
 const selection={programme:input.programme==='undecided'?null:input.programme,campus:input.campus==='undecided'?null:input.campus,intent:input.intent};
 assert.ok(['counselling','campus-visit','fee-guidance'].includes(selection.intent));
 contactContext(legacyPath(c.landingPath),selection);
 const envelope={version:1,requestId:input.requestId,fixtureTicket,landingPath:legacyPath(c.landingPath),...selection,adultAttested:true,noticeVersion,callbackRequested:true,marketingOptIn:false};
 validateReviewEnquiry(envelope);
 return Object.freeze(envelope);
}
// Standalone browser function, embedded only in loopback acceptance fixture.
// A supplied synthetic adapter is mandatory; no real transport or browser persistence.
export function bindCampusEnquiryReview(form,{submit,requestId=()=>crypto.randomUUID()}={}){
 if(typeof submit!=='function'||!form||form.id!=='campus-enquiry-review')throw Error('Synthetic review adapter required');
 const fieldset=form.querySelector('fieldset'),button=form.querySelector('button[type=submit]'),status=form.querySelector('[role=status]');if(!fieldset||!button||!status)throw Error('Incomplete review form');
 let busy=false,complete=false,last=null;fieldset.disabled=false;button.disabled=false;
 form.addEventListener('submit',async event=>{
  event.preventDefault();if(busy||complete||!form.reportValidity())return;
  const f=new FormData(form),fields={version:1,landingPath:form.dataset.landingPath,adultName:f.get('adultName'),mobile:f.get('mobile'),programme:f.get('programme'),campus:f.get('campus'),intent:f.get('intent'),adultAttested:f.has('adultAttested'),callbackRequested:f.has('callbackRequested')};
  const fingerprint=JSON.stringify(fields);if(!last||last.fingerprint!==fingerprint)last={fingerprint,requestId:requestId()};
  busy=true;fieldset.disabled=true;button.disabled=true;status.textContent='Submitting fictional enquiry…';
  try{const result=await submit({...fields,requestId:last.requestId});if(result?.state!=='RECEIVED_FOR_SYNTHETIC_REVIEW'||result.productionAuthorized!==false||!(/^[0-9a-f-]{36}$/).test(result.reviewReference??''))throw Error('No review receipt');complete=true;last=null;form.reset();status.textContent='Fictional enquiry received. Reference: '+result.reviewReference;}catch{status.textContent='Review not confirmed. Check preferences or retry.';}finally{busy=false;fieldset.disabled=complete;button.disabled=complete;}
 });
}
