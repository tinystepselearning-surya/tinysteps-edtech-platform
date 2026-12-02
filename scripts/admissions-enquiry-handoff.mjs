// W07.8E: contact handoff only, never an intake endpoint or an actual CRM receipt.
import assert from 'node:assert/strict';
import {pages,pathways,campusContacts,heldLocations,admissionsEmail,sources} from './admissions-public-content.mjs';
import {corporateOffice} from './admissions-brochure-content.mjs';
const base='/sri-rama/',apply=base+'apply/',fees=base+'fees/';
const campusPages=pages.filter(p=>p.campus),programmePages=pages.filter(p=>p.programme);
const phone=corporateOffice.phones[0];
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const a=(href,label,cls='')=>'<a href="'+esc(href)+'"'+(cls?' class="'+cls+'"':'')+'>'+esc(label)+'</a>';
const p=x=>'<p>'+esc(x)+'</p>';
const allowedIntents=new Set(['counselling','campus-visit','fee-guidance']);
const labels={counselling:'Admission counselling','campus-visit':'Campus visit enquiry','fee-guidance':'Written fee quotation request'};
const allowedRoutes=new Map([...pages.filter(x=>x.path!=='/'),{path:fees,kind:'fees'}].map(x=>[x.path,x]));
export function contactContext(path,selection={}){
 const route=allowedRoutes.get(path);assert.ok(route,'Unknown institutional route');
 assert.ok(selection&&typeof selection==='object'&&!Array.isArray(selection)&&Object.keys(selection).every(k=>['campus','programme','intent'].includes(k)),'Unknown contact preference');
 const campus=selection.campus??route.campus?.slug??null,programme=selection.programme??route.programme?.slug??null,intent=selection.intent??(route.kind==='fees'?'fee-guidance':'counselling');
 assert.ok(campus===null||campusPages.some(x=>x.campus.slug===campus),'Unknown campus');
 assert.ok(programme===null||pathways.some(x=>x.slug===programme),'Unknown programme');
 assert.ok(!route.campus||campus===route.campus.slug,'Campus context mismatch');
 assert.ok(!route.programme||programme===route.programme.slug,'Programme context mismatch');
 assert.ok(allowedIntents.has(intent),'Unknown contact intent');
 assert.ok(intent!=='campus-visit'||campus!==null,'Campus selection required for visit enquiry');
 const campusRecord=campusPages.find(x=>x.campus.slug===campus)?.campus,programmeRecord=pathways.find(x=>x.slug===programme);
 // Conflicting campus identities use central admissions for clarification, not inferred location or queue authority.
 const central=!campus||heldLocations.includes(campus);
 return Object.freeze({partnerId:pages.find(x=>x.path===base).partner.id,funnel:'campus',landingPath:path,campusId:campusRecord?.id??null,campusSlug:campus,programmeSlug:programme??'undecided',courseKind:null,intent,phone:central?phone:campusContacts[campus].phones[0],phoneScope:central?'central-admissions':'published-campus-contact',campusLabel:campusRecord?.name??'Help me choose',programmeLabel:programmeRecord?.name??'Help me choose'});
}
export function contactEmail(context){
 const subject='Sri Raama | '+labels[context.intent];
 const lines=['Hello Sri Raama admissions,','I would like to discuss '+labels[context.intent].toLowerCase()+'.','Programme preference: '+context.programmeLabel,'Campus preference: '+context.campusLabel,'Intended academic year: ','Please confirm current availability, eligibility, fee information and next steps.','Thank you.'];
 return 'mailto:'+admissionsEmail+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(lines.join('\r\n'));
}
const actions=(context)=>'<div class="sr-enquiry-actions">'+a('tel:'+context.phone,context.phoneScope==='central-admissions'?'Call admissions':'Call campus','sr-enquiry-primary')+a(contactEmail(context),'Prepare email enquiry','sr-enquiry-secondary')+'</div>';
const onlineGuidance='https://academy.tinystepslearning.com/online-coaching/';
const onlineProgrammeLinks={jee:[['jee-main/','JEE Main online guidance'],['jee-advanced/','JEE Advanced online guidance']],neet:[['neet-ug/','NEET UG online guidance']], 'tg-eapcet':[['tg-eapcet/','TG EAPCET online guidance'],['ap-eapcet/','AP EAPCET online guidance']]};
function onlineReferral(page){const links=page.programme?onlineProgrammeLinks[page.programme.slug]:page.kind==='guidance'?[['','Online coaching guidance']]:null;if(!links)return '';return '<div class="sr-enquiry-online"><strong>Looking for online preparation instead?</strong>'+p('Explore free learning and guided online preparation through Tiny Steps Academy. Online support is separate from campus admissions.')+links.map(([suffix,label])=>a(onlineGuidance+suffix,label,'sr-enquiry-text')).join(' · ')+'</div>';}
const note='<p class="sr-enquiry-note">The email opens your mail app with a draft; nothing is submitted by this website. Please have a parent, guardian or adult applicant contact admissions. Do not send identity documents, payment details or sensitive student information in an initial enquiry. A request for counselling does not mean consent to marketing.</p>';
const choose=(heading,description,links)=>'<details class="sr-enquiry-choice"><summary>'+esc(heading)+'</summary>'+p(description)+'<div class="sr-choice-grid">'+links.join('')+'</div></details>';
const emailChoice=(context,label)=>a(contactEmail(context),label,'sr-choice-link');
function preferencePanel(page,context){
 if(page.campus)return choose('Select a preferred programme','These are enquiry preferences, not a list of programmes confirmed at this campus.',[...pathways.map(x=>emailChoice(contactContext(page.path,{programme:x.slug}),x.name)),emailChoice(context,'Help me choose')]);
 if(page.programme)return choose('Select a preferred campus','Ask admissions to confirm whether this programme is available at the selected location.',[...campusPages.map(x=>emailChoice(contactContext(page.path,{campus:x.campus.slug}),x.campus.name)),emailChoice(context,'Help me choose a campus')]);
 return choose('Explore programmes before contacting us','Choose a subject or entrance pathway. The relevant programme page offers a contextual enquiry.',programmePages.map(x=>a(x.path+'#admissions-enquiry',x.programme.name,'sr-choice-link')))+choose('Explore campus options before contacting us','Choose a location or study format. Campus availability must be confirmed.',campusPages.map(x=>a(x.path+'#admissions-enquiry',x.campus.name,'sr-choice-link')));
}
export function enrichEnquiry(html,page){
 const context=contactContext(page.path),detail=Boolean(page.campus||page.programme||page.kind==='guidance'||page.kind==='fees');
 const headline=page.campus?'Discuss admission at '+context.campusLabel:page.programme?'Explore admission for '+context.programmeLabel:page.kind==='fees'?'Request current fee information':page.kind==='guidance'?'Speak with admissions':'Ready to explore your next step?';
 const extra=page.campus?a(contactEmail(contactContext(page.path,{intent:'campus-visit'})),'Ask about a campus visit','sr-enquiry-text'):page.kind!=='fees'?a(fees,'Understand fee components','sr-enquiry-text'):a(apply,'Admission guidance','sr-enquiry-text');
 const panel='<section id="admissions-enquiry" class="sr-enquiry-section" data-enquiry-kind="'+esc(page.kind)+'"><div class="sr-enquiry-main"><div><p class="sr-kicker">ADMISSIONS COUNSELLING</p><h2>'+esc(headline)+'</h2>'+p('Confirm the right academic pathway, campus, current eligibility and costs with the institution.')+(page.campus&&heldLocations.includes(page.campus.slug)?p('This campus has a location verification hold. Central admissions can clarify the correct campus and entrance.'):'')+(page.campus||page.programme?'<div class="sr-enquiry-context">'+(page.campus?'<span>'+esc(context.campusLabel)+'</span>':'')+(page.programme?'<span>'+esc(context.programmeLabel)+'</span>':'')+'</div>':'')+'</div><div class="sr-enquiry-contact"><span class="sr-enquiry-contact-label">'+(context.phoneScope==='central-admissions'?'CENTRAL ADMISSIONS':'PUBLISHED CAMPUS CONTACT')+'</span><strong>'+esc(context.phone)+'</strong>'+actions(context)+'<div class="sr-enquiry-extra">'+extra+'</div></div></div>'+(detail?'<div class="sr-enquiry-preferences">'+preferencePanel(page,context)+'</div>':'<div class="sr-enquiry-extra">'+a(apply+'#admissions-enquiry','Explore admission guidance','sr-enquiry-text')+'</div>')+note+onlineReferral(page)+'</section>';
 assert.equal(html.split('</main>').length,2);
 // A compact contact band sits after the main content; approved hero and navigation unchanged.
 return html.replace('</main>',()=>'<div class="wrap sr-enquiry-wrap">'+panel+'</div></main>');
}
// Public conversion uses real, native contact routes; never intercept with a sample form.
export function enrichPublicContactNavigation(html,page){
 const c=contactContext(page.path);
 assert.equal((html.match(/id="admissions-enquiry"/g)||[]).length,1,'Missing public contact section');
 assert.ok(html.includes('href="tel:'+c.phone+'"'),'Missing published phone link');
 assert.ok(html.includes('href="'+esc(contactEmail(c))+'"'),'Missing contextual email link');
 assert.doesNotMatch(html,/<(?:form|input|textarea)\b|sr-smart-admission-demo|data-sr-demo-open/i);
 return html.replace(/<div class="hero-actions">([\s\S]*?)<\/div>/, (all,inside)=>{
  if(/href="(?:\/sri-raa?ma\/apply\/|#admissions-enquiry|tel:|mailto:)/.test(inside))return all;
  return '<div class="hero-actions">'+inside+a('#admissions-enquiry',page.kind==='fees'?'Request fee information':'Discuss admissions','action secondary')+'</div>';
 });
}
export function enquiryEvidence(){
 const routes=[...allowedRoutes.values()].map(p=>{const c=contactContext(p.path);return {path:p.path,partnerId:c.partnerId,funnel:c.funnel,campusId:c.campusId,campusSourceKey:c.campusId,canonicalCampusId:null,canonicalProgrammeId:null,canonicalCourseId:null,programmeSlug:c.programmeSlug,courseKind:null,intent:c.intent,phoneScope:c.phoneScope};});
 assert.equal(routes.length,25);
 return {mode:'CONTACT_HANDOFF_ONLY',identifierSemantics:'partnerId and campusId are legacy editorial source keys, not canonical record identifiers',sourcePage:sources.contact,sourceCheckedOn:'2026-11-29',whatsapp:{enabled:false,reason:'No institution-authorised WhatsApp destination established by inspected contact page'},crm:{enabled:false,reason:'Canonical adult-contact, consent, trusted intake and delivery contracts require approval and verification'},routes};
}
