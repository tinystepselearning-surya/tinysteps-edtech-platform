// Canonical Academy commercial experience; no duplicate learning pages.
import {coachingHub,coachingRoutes,enquiryHref,academyContact,academyCourseCatalogue} from './online-coaching-routes.mjs';
import {renderOnlineEnquiryForm} from './online-enquiry-form.mjs';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const names={'jee-main':'JEE Main','jee-advanced':'JEE Advanced','neet-ug':'NEET UG','tg-eapcet':'TG EAPCET','ap-eapcet':'AP EAPCET','school-stem':'School STEM'};
const descriptions={'jee-main':'Mathematics · Physics · Chemistry','jee-advanced':'Advanced problem solving','neet-ug':'Biology · Physics · Chemistry','tg-eapcet':'Telangana · MPC / BiPC','ap-eapcet':'Andhra Pradesh · MPC / BiPC','school-stem':'Maths & science foundations'};
const programmes=coachingRoutes.filter(r=>r.id!=='bitsat-preparation');
export const canonicalEnquiryEntries=Object.freeze(['/',...programmes.map(r=>r.entry)]);
export const retiredCoachingRoutes=Object.freeze([coachingHub,...programmes.map(r=>r.path)]);
export const retiredBitsatPath=coachingRoutes.find(r=>r.id==='bitsat-preparation').path;
export const coachingRedirects=Object.freeze([[coachingHub,'/'],...programmes.map(r=>[r.path,r.entry])].flatMap(([old,destination])=>[old,old.slice(0,-1)].map(source=>Object.freeze({source,destination,type:301}))));
const choices=[['completed-class-12','Completed Class 12'],['class-11','Class 11'],['class-12','Class 12'],['class-8-10','Class 8–10'],['class-6-7','Class 6–7']];
const CTA=label=>'<button type="button" class="academy-enquire-cta" data-academy-enquiry-open aria-haspopup="dialog">'+esc(label)+' <span aria-hidden="true">↗</span></button>';
function courseCards(programme){
 return academyCourseCatalogue.filter(x=>x.programme===programme).map(x=>{
 const offer=x.offer;
 const fee=offer?new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(offer.feeInr)+' '+offer.feeUnit:'Fees on request';
 return '<article class="academy-course-card" data-course-id="'+esc(x.id)+'"><p class="academy-enquire-eyebrow">'+esc(names[programme])+'</p><h3>'+esc(x.title)+'</h3><p>'+esc(x.subjects)+'</p><div class="academy-course-fee"><strong>'+esc(fee)+'</strong><span>'+ (offer?'Approved course details':'Availability and schedule to be confirmed')+'</span></div>'+(offer?'<dl><dt>Duration</dt><dd>'+esc(offer.duration)+'</dd><dt>Format</dt><dd>'+esc(offer.format)+'</dd><dt>Batch size</dt><dd>'+esc(offer.batchSize)+'</dd><dt>Schedule</dt><dd>'+esc(offer.schedule)+'</dd></dl>':'')+'<button type="button" class="academy-enquire-cta" data-academy-enquiry-open data-course-programme="'+esc(programme)+'" data-course-title="'+esc(x.title)+'" aria-haspopup="dialog">Ask about this course <span aria-hidden="true">↗</span></button></article>';
 }).join('');
}
export function renderCanonicalCourses(path){
 if(!canonicalEnquiryEntries.includes(path))throw Error('Unknown course entry');
 const programme=programmes.find(x=>x.entry===path);
 const directory='<div data-course-view="home"'+(path==='/'?'':' hidden')+'><div class="academy-course-grid">'+programmes.map(p=>'<article class="academy-course-card academy-course-directory"><h3>'+esc(names[p.id])+'</h3><p>'+esc(descriptions[p.id])+'</p><a href="'+esc(p.entry)+'#online-courses" class="academy-enquire-chat">Explore courses &amp; fees ↗</a></article>').join('')+'</div></div>';
 const panel=p=>'<div data-course-view="'+esc(p.id)+'"'+(path===p.entry?'':' hidden')+'><div class="academy-course-grid">'+courseCards(p.id)+'</div></div>';
 // Home and JEE share an existing React router. Keep both views in their shared
 // shell, and switch visibility on routechange; other entries need only one.
 const body=path==='/'||path==='/jee/'?directory+panel(programmes.find(p=>p.id==='jee-main')):panel(programme);
 return '<section id="online-courses" class="academy-course-catalogue" aria-labelledby="academy-course-title"><div class="academy-course-heading"><p class="academy-enquire-eyebrow">GUIDED ONLINE LEARNING</p><h2 id="academy-course-title">Courses &amp; fees</h2><p>Explore teacher-led learning options separately from our free self-study resources. Course availability, schedules and fees are confirmed by our team.</p></div>'+body+'</section>';
}
const generic='https://wa.me/'+academyContact+'?text='+encodeURIComponent('Hello Tiny Steps Academy, please share your online programmes, class schedules and fees.');
export function renderCanonicalEnquiry(path,{familyIntakeCandidate=false}={}){
 if(!canonicalEnquiryEntries.includes(path))throw Error('Unknown canonical enquiry entry');
 const r=programmes.find(x=>x.entry===path),home=path==='/';
 // React owns the home and JEE hero buttons. Other workspaces retain their
 // existing content and get a compact commercial action band before the main.
 const band=home||path==='/jee/'?'':'<aside class="academy-enquire-band" aria-label="Guided online learning"><div><span class="academy-enquire-eyebrow">TINY STEPS ACADEMY · ONLINE</span><strong>'+esc(names[r.id])+' online coaching</strong><span>Courses, class schedules and fees on request.</span></div><div class="academy-enquire-actions">'+CTA('Enquire now')+'<a class="academy-enquire-chat" href="#online-courses">Courses &amp; fees</a><a class="academy-enquire-chat" href="'+esc(enquiryHref(r))+'">WhatsApp</a></div></aside>';
 // Public fallback has no personal-data entry fields. The real single-screen
 // form is composed only into the held review, using the existing intake adapter.
 const modePanel='<section data-enquiry-step="mode" hidden><p class="academy-enquiry-step-heading">What are you looking for?</p><div class="academy-enquiry-mode-grid"><button type="button" data-enquiry-online class="academy-enquiry-option"><span class="academy-enquiry-option-icon" aria-hidden="true">◈</span><strong>Online coaching</strong><small>Learn with Tiny Steps Academy</small><span aria-hidden="true">↗</span></button><a class="academy-enquiry-option" href="https://admissions.tinystepslearning.com/sri-raama/"><span class="academy-enquiry-option-icon" aria-hidden="true">⌂</span><strong>Campus admissions</strong><small>Explore Sri Raama colleges</small><span aria-hidden="true">↗</span></a></div></section>';
 const selection='<section data-enquiry-step="online" hidden><p class="academy-enquiry-selected" data-enquiry-course hidden></p><div class="academy-enquiry-single"><div role="group" aria-label="Choose programme"><p class="academy-enquiry-step-heading">Choose programme</p><div class="academy-enquiry-choice-grid">'+programmes.map(p=>'<button type="button" class="academy-enquiry-class" data-enquiry-programme="'+p.id+'" data-enquiry-name="'+esc(names[p.id])+'" data-enquiry-whatsapp="'+esc(enquiryHref(p))+'" aria-pressed="false">'+esc(names[p.id])+'</button>').join('')+'</div></div><div role="group" aria-label="Choose current class"><p class="academy-enquiry-step-heading">Current class</p><div class="academy-enquiry-class-grid">'+choices.map(([id,label])=>'<button type="button" class="academy-enquiry-class" data-enquiry-class="'+id+'" aria-pressed="false">'+esc(label)+'</button>').join('')+'</div></div><p class="academy-enquiry-helper">Contact our team on WhatsApp for courses, schedules and fees. Share your adult contact details there.</p><a class="academy-enquire-cta academy-enquiry-send" data-enquiry-send aria-disabled="true" href="'+esc(generic)+'" referrerpolicy="no-referrer">Continue on WhatsApp ↗</a></div></section>';
 const secureSelection=()=>'<section data-enquiry-step="online" hidden><p class="academy-enquiry-selected" data-enquiry-course hidden></p>'+renderOnlineEnquiryForm(r??null,{canonicalEntry:true,compact:true})+'</section>';
 const dialog=dialogFrame(modePanel+(familyIntakeCandidate?secureSelection():selection),false,familyIntakeCandidate);
 return {band,dialog};
}
function dialogFrame(content,review,familyIntakeCandidate=false){
 return '<dialog id="academy-enquiry-dialog" class="academy-enquiry-dialog'+(review?' academy-enquiry-review':'')+'" aria-labelledby="academy-enquiry-title" aria-describedby="academy-enquiry-note"'+(review?' open':'')+'><div class="academy-enquiry-inner"><header class="academy-enquiry-heading"><div class="academy-enquiry-brand"><span class="academy-enquiry-mark" aria-hidden="true">◈</span><span>TINY STEPS ACADEMY</span></div><h2 id="academy-enquiry-title">'+(review||familyIntakeCandidate?'Online coaching enquiry':'Enquire about learning')+'</h2>'+(review?'':'<button type="button" class="academy-enquiry-close" data-enquiry-close aria-label="Close enquiry">×</button>')+'</header><p id="academy-enquiry-note" class="academy-enquiry-note">'+(review?'Isolated review only — use synthetic details. No live customer submission is enabled.':familyIntakeCandidate?'Enquire about courses, schedules and fees.':'Courses, schedules and fees · Speak to our team')+'</p>'+content+'</div></dialog>';
}
// Same modal frame, real name/tel autofill fields, native consent and existing
// transaction/receipt adapter. Only isolated review or held staging uses this.
export function renderCanonicalEnquiryReview(path,{script=false}={}){
 if(!canonicalEnquiryEntries.includes(path))throw Error('Unknown canonical enquiry entry');
 const r=programmes.find(x=>x.entry===path)??null;
 const form=renderOnlineEnquiryForm(r,{canonicalEntry:true,compact:true});
 return '<!doctype html><html lang="en" data-academy-shell="true"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Held enquiry review</title><link rel="stylesheet" href="'+(script?'/review.css':'review.css')+'">'+(script?'<script type="module" src="/review.mjs"></script>':'')+'</head><body>'+dialogFrame(form,true)+'</body></html>';
}
