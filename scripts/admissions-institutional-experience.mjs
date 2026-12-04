// W07.7C: differentiated public editorial experience, no third-party scripts or fabricated media.
import assert from 'node:assert/strict';
import {publicPartner,pages,campusContacts,heldLocations,sources,admissionsEmail,guide} from './admissions-public-content.mjs';
import {campusMaps} from './admissions-campus-map-evidence.mjs';
import {refineEditorialPage} from './admissions-editorial-experience.mjs';
const base='/sri-rama/',origin='https://admissions.tinystepslearning.com';
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const a=(url,label,cls='')=>'<a href="'+esc(url)+'"'+(cls?' class="'+cls+'"':'')+'>'+esc(label)+'</a>';
const p=x=>'<p>'+esc(x)+'</p>';
const pin='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg>';
const campusNames={'kukatpally':'Kukatpally','nizampet':'Nizampet','mehdipatnam':'Mehdipatnam','gudimalkapur':'Gudimalkapur','miyapur-ac':'Miyapur · A/C residential','miyapur-girls':'Miyapur · Girls residential'};
const campusNotes={'kukatpally':'Vivek Nagar · day college','nizampet':'Mitra Hills · day and semi-residential','mehdipatnam':'Opposite Mehdipatnam Bus Depot','gudimalkapur':'SBI Colony · day college','miyapur-ac':'Mathrusree Nagar · residential','miyapur-girls':'Calvary Road · semi-A/C and non-A/C'};
const order=['kukatpally','nizampet','mehdipatnam','gudimalkapur','miyapur-ac','miyapur-girls'];
function campusTile(slug){
 const page=pages.find(x=>x.campus?.slug===slug),contact=campusContacts[slug],m=campusMaps[slug];
 assert.ok(page&&contact&&m);
 return '<article class="sr-campus-tile" data-campus="'+slug+'"><div class="sr-campus-top"><span class="sr-pin">'+pin+'</span><span class="sr-campus-mode">'+esc(page.campus.mode)+'</span></div><h3>'+esc(campusNames[slug])+'</h3>'+p(campusNotes[slug])+'<div class="sr-campus-actions">'+a(page.path,'Campus profile →','sr-campus-primary')+a(m.publicMapLink,m.publicLabel,'sr-map-action')+'</div>'+(m.held?'<small>Confirm the entrance with admissions before visiting.</small>':'')+'</article>';
}
export function campusDirectory(){
 return '<div class="sr-campus-directory"><div class="sr-campus-group"><h3>Day and semi-residential study</h3><div class="sr-campus-grid">'+order.slice(0,4).map(campusTile).join('')+'</div></div><div class="sr-campus-group"><h3>Residential study</h3><div class="sr-campus-grid">'+order.slice(4).map(campusTile).join('')+'</div></div></div>';
}
const section=(id,kicker,title,description,content,cls='')=>'<section id="'+id+'" class="content-section sr-editorial-section '+cls+'"><div class="sr-editorial-heading"><p class="sr-kicker">'+esc(kicker)+'</p><h2>'+esc(title)+'</h2>'+(description?p(description):'')+'</div>'+content+'</section>';
const pathway=(slug,label,title,desc,tag)=>'<a class="sr-pathway sr-pathway-'+slug+'" href="'+base+'programmes/'+slug+'/"><span class="sr-pathway-label">'+esc(label)+'</span><strong>'+esc(title)+'</strong>'+p(desc)+'<span class="sr-pathway-footer">'+esc(tag)+' <span aria-hidden="true">↗</span></span></a>';
const programmes=()=>'<div class="sr-pathway-grid">'+pathway('jee','ENGINEERING','JEE Main & Advanced','MPC with engineering entrance preparation. Build mathematical reasoning and apply physics and chemistry concepts to demanding problems.','MPC · JEE')+pathway('neet','MEDICINE','NEET-UG','BiPC with medical entrance preparation. Connect biology knowledge with physics and chemistry problem-solving.','BiPC · NEET')+pathway('tg-eapcet','TELANGANA & ANDHRA PRADESH','EAPCET (TG & AP)','Explore subject-focused entrance preparation for TG EAPCET and ask our admissions team about AP EAPCET options.','Explore TG preparation')+'</div><div class="sr-streams"><div><h3>Intermediate streams</h3>'+p('Choose the subject combination that supports your higher-education plans.')+'</div><div class="sr-stream-links">'+[['mpc','MPC','Mathematics · Physics · Chemistry'],['bipc','BiPC','Biology · Physics · Chemistry'],['mec','MEC','Mathematics · Economics · Commerce'],['cec','CEC','Commerce · Economics · Civics']].map(([slug,title,desc])=>'<a href="'+base+'programmes/'+slug+'/"><strong>'+title+'</strong><span>'+desc+'</span><span aria-hidden="true">↗</span></a>').join('')+'</div></div>';
const feature=(label,title,body,url,link)=>'<article class="sr-feature"><span class="sr-kicker">'+esc(label)+'</span><h3>'+esc(title)+'</h3>'+p(body)+a(url,link,'sr-text-link')+'</article>';
const faq=(q,ans)=>'<details><summary>'+esc(q)+'</summary>'+p(ans)+'</details>';
// Whole-student values: institutional direction confirmed by the project owner.
// Activities vary by campus; do not imply uniform schedules or guaranteed outcomes.
const wholeStudentLife=()=>section('whole-student-life','BEYOND THE CLASSROOM','Strong minds. Healthy bodies. Bright futures.','Our aim is to help every student grow academically, physically and personally, whether studying as a day scholar or living on campus. Competitive exam preparation should be supported by a positive, balanced student life.','<div class="sr-experience-grid">'+[
 ['01 · ACADEMIC EXCELLENCE','Understand before memorising','Build conceptual clarity through thoughtful teaching, mathematical reasoning, worked examples and independent problem-solving.',base+'learning-methodology/','Our learning approach'],
 ['02 · WELLBEING','Make time for the mind','Yoga, meditation and motivational activities encourage reflection, focus and healthy study habits.',base+'campus-life/','Explore student life'],
 ['03 · PHYSICAL DEVELOPMENT','Move, play and grow','Sports days, sports meets and physical activities create opportunities for fitness, teamwork and healthy competition.',base+'campus-life/','Explore campus activities'],
 ['04 · VALUES & CHARACTER','Respect and personal responsibility','Cultural celebrations and spiritual reflection, including events such as Hanuman Chalisa, are part of our broader emphasis on motivation, discipline and respect for different beliefs.',base+'campus-life/','Our campus culture'],
 ['05 · DIGITAL LEARNING','Digitally equipped classrooms','Our classrooms are well equipped for digital teaching. Faculty integrate digital learning materials into live lessons to explain concepts, demonstrate problem-solving and support understanding, with resources for independent revision as well.',base+'digital-learning/','Explore digital learning'],
 ['06 · PERSONAL GROWTH','Build confidence for life','Encourage curiosity, communication, collaboration, independence and leadership through academic and non-academic experiences.',base+'about-us/','Meet our institution']
 ].map(args=>feature(...args)).join('')+'</div>'+p('Activities and schedules vary by campus and study format. Speak with our campus team about current arrangements.'),'sr-learning-section');
const academicLeadership=()=>section('curriculum-leadership','ACADEMIC LEADERSHIP','An IIT-informed approach to curriculum and learning.','Our academic director, K. Hari Prasad, brings an IIT Mumbai and IIM Lucknow background and a particular emphasis on mathematics and analytical thinking. Our curriculum philosophy connects clear explanations with progressive practice, assessment and feedback.','<div class="sr-experience-grid">'+feature('CONCEPT CLARITY','From foundations to application','Understand why a method works, then apply it to increasingly challenging questions.',base+'learning-methodology/','Learning methodology')+feature('CURRICULUM','Purposeful academic progression','Connect subject fundamentals, problem-solving, revision and doubt resolution with examination preparation.',base+'programmes/','Academic programmes')+feature('DIGITAL CLASSROOMS','Technology integrated into teaching','Faculty use digital teaching materials during classroom instruction to explain concepts and guide problem-solving, with independent practice reinforcing what students learn.',base+'digital-learning/','Digital resources')+'</div>','sr-leadership-section');
// These two public institution-published videos are introductions, not verified alumni testimonials.
// Use ordinary links: no third-party player loads or tracking on page render.
const institutionalVideos=()=>section('voices-of-sri-raama','VOICES OF SRI RAAMA','Explore Sri Raama on video.','Get to know our academic approach through videos published by Sri Raama Educational Institutions.','<div class="sr-experience-grid">'+feature('INSTITUTION VIDEO','JEE preparation at Sri Raama','Explore our engineering entrance preparation and academic purpose.','https://www.youtube.com/watch?v=4UbnfQrZCCo','Watch on YouTube')+feature('INSTITUTION VIDEO','Discover Sri Raama Academy','An introduction to our intermediate, JEE and NEET educational approach.','https://www.youtube.com/watch?v=kdQp5HEaKQI','Watch on YouTube')+feature('STUDENT JOURNEYS','Celebrate student achievements','Explore our students’ historical academic milestones and higher-education journeys.',base+'achievements/','Student achievements')+'</div>','sr-learning-section');
const homepageValues=(context='',gallery=false)=>section('whole-student-life','THE SRI RAAMA EXPERIENCE','More than marks. More than a classroom.',context||'Six commitments for academic success and a balanced student life, for day scholar and residential students.',(gallery?'<nav class="sr-value-jumps" aria-label="Explore our six values">'+['Academics','Well-being','Sports','Character','Digital','Confidence'].map((label,i)=>a('#sr-value-'+(i+1),label)).join('')+'</nav><div class="sr-values-hint">Swipe or use the value links to explore <span aria-hidden="true">→</span></div>':'')+'<div class="sr-experience-grid sr-values-grid'+(gallery?' sr-values-gallery':'')+'"'+(gallery?' tabindex="0" role="region" aria-label="Six values, scroll horizontally"':'')+'>'+[
 ['ACADEMIC EXCELLENCE','Think deeply. Learn independently.','Concept-led teaching, mathematical reasoning and guided problem-solving.',base+'learning-methodology/','Our learning approach'],
 ['MENTAL WELL-BEING','Calm, focused minds.','Yoga, meditation and motivational activities for focus and healthy learning habits.',base+'campus-life/','Explore student life'],
 ['PHYSICAL DEVELOPMENT','Active, resilient lives.','Sports days, sports meets, fitness and teamwork.',base+'campus-life/','Explore campus activities'],
 ['VALUES & CHARACTER','Grounded in respect.','Cultural and spiritual activities, including Hanuman Chalisa, with respect for different beliefs.',base+'campus-life/','Our campus culture'],
 ['DIGITAL CLASSROOMS','Digitally equipped classrooms','Faculty integrate digital learning materials into live lessons to explain concepts and demonstrate solutions.',base+'digital-learning/','Explore digital learning'],
 ['PERSONAL DEVELOPMENT','Confidence to lead.','Communication, collaboration, independent thinking and leadership.',base+'about-us/','Meet our institution']
 ].map((args,i)=>feature(...args).replace('<article class="sr-feature">','<article class="sr-feature sr-value-card sr-value-'+(i+1)+'" id="sr-value-'+(i+1)+'">'+(gallery?'<div class="sr-value-visual" data-value-photo="'+['academic','wellbeing','sports','character','digital','confidence'][i]+'" aria-hidden="true"><span>0'+(i+1)+'</span><svg viewBox="0 0 100 100" focusable="false"><circle cx="50" cy="50" r="33"/><circle cx="50" cy="50" r="23"/><path d="M15 50h70M50 15v70"/></svg></div>':'<span class="sr-value-number" aria-hidden="true">0'+(i+1)+'</span>'))).join('')+'</div>'+p('Activities and schedules vary by campus and study format. Speak with our campus team about current arrangements.'),'sr-learning-section sr-values-section');
const institutionAtGlance=()=>section('institution-at-a-glance','ABOUT SRI RAAMA','What is Sri Raama Educational Institutions?','', '<ul class="sr-glance-list">'+[
 'Intermediate education in Hyderabad: MPC, BiPC, MEC and CEC.',
 'Integrated preparation for engineering and medical entrance examinations.',
 'Concept-led learning and a culture of well-being, sports, character and confidence.',
 'Historical Intermediate results and higher-education destinations, including IITs and NITs.',
 'Vision: independent thinkers and responsible, future-ready young people.'
 ].map(item=>'<li>'+esc(item)+'</li>').join('')+'</ul><div class="w77-actions">'+a(base+'about-us/','Meet our institution','sr-text-link')+a(base+'achievements/','Explore historical results','sr-text-link')+'</div>','sr-glance-section');
const campusFinder=()=>'<div class="sr-campus-finder" aria-label="Choose a campus locality">'+[
 ['Kukatpally',['kukatpally']],['Nizampet',['nizampet']],['Mehdipatnam',['mehdipatnam']],['Gudimalkapur',['gudimalkapur']],['Miyapur',['miyapur-ac','miyapur-girls']]
 ].map(([locality,slugs])=>'<details class="sr-finder-locality"><summary>'+esc(locality)+'<span>'+slugs.length+' campus'+(slugs.length===1?'':'es')+'</span></summary><div>'+slugs.map(slug=>{const page=pages.find(x=>x.campus?.slug===slug),m=campusMaps[slug];return '<div class="sr-finder-campus"><strong>'+esc(campusNames[slug])+'</strong>'+p(campusNotes[slug])+'<div class="w77-actions">'+a(page.path,'View campus','sr-text-link')+a(m.publicMapLink,m.publicLabel,'sr-text-link')+'</div>'+(m.held?p('Confirm the correct entrance before travelling.'):'')+'</div>';}).join('')+'</div></details>').join('')+'</div>';
// Student and parent entry paths support independent exploration without collecting personal data.
const audienceChoices=()=>'<section class="sr-audience-choices" aria-label="Choose how to explore Sri Raama">'+[
 ['FOR STUDENTS','Your interests. Your next step.','Explore subjects, future options and what college life could look like.',[['#academic-pathways','Find your stream'],['#whole-student-life','Explore student life']]],
 ['FOR PARENTS','A decision you can feel confident about.','Compare teaching, results, campus arrangements and costs together.',[['#parent-checklist','What to check'],[base+'fees/','Understand fees']]]
 ].map(([k,t,d,links])=>'<article class="sr-audience-card"><p class="sr-kicker">'+esc(k)+'</p><h2>'+esc(t)+'</h2>'+p(d)+'<div class="sr-audience-links">'+links.map(([url,label])=>a(url,label,'sr-text-link')).join('')+'</div></article>').join('')+'</section>';
const parentChecklist=()=>section('parent-checklist','PLAN TOGETHER','Make an informed choice, together.','Bring these questions to your campus visit. Confirm arrangements for your chosen programme, campus and academic year.','<div class="sr-family-grid">'+[
 ['Teaching & progress','Ask how concepts, doubts, revision, assessments and progress feedback are handled.',base+'learning-methodology/','Learning approach'],
 ['A typical college day','Ask about class hours, study time, breaks, sports and opportunities for rest.',base+'campus-life/','Campus life'],
 ['Residential or day scholar','Discuss supervision, meals, hygiene, emergency contacts, parent communication and travel before deciding.',base+'campuses/','Compare campuses'],
 ['The full cost','Request a written breakdown of tuition, integrated coaching, residential charges and any additional fees.',base+'fees/','Understand fees']
 ].map(([t,d,url,label])=>'<article class="sr-family-card"><h3>'+esc(t)+'</h3>'+p(d)+a(url,label,'sr-text-link')+'</article>').join('')+'</div><div class="w77-actions">'+a(base+'apply/','Discuss your options with admissions','action')+'</div>','sr-family-section');
function overview(html){
 const body=
 section('academic-pathways','ACADEMICS','What future are you working towards?','After Class 10, choose a stream around your interests and future possibilities, not pressure or marks alone.','<div class="sr-experience-grid">'+feature('ENGINEERING','MPC & JEE','Love solving problems and building things? Explore your engineering pathway.',base+'programmes/jee/','Explore JEE')+feature('MEDICINE','BiPC & NEET-UG','Curious about life sciences and medicine? Start with BiPC.',base+'programmes/neet/','Explore NEET')+feature('MORE CHOICES','EAPCET (TG & AP), MEC & CEC','Explore technology, commerce, business and other subject pathways.',base+'programmes/','Compare all programmes')+'</div><div class="sr-undecided"><div><strong>Still deciding?</strong>'+p('Compare subject combinations, career options and entrance pathways. You do not need to have everything figured out today.')+'</div>'+a(base+'programmes/','Compare streams','sr-text-link')+'</div>','sr-programmes-section')+
 section('achievements','ACADEMIC JOURNEYS','See where our students have gone.','Explore documented historical results, examination years and higher-education destinations. Ask about the support available for your own learning needs.','<div class="sr-results-band"><div><span class="sr-kicker">STUDENT OUTCOMES</span><h3>Engineering · Medicine · Intermediate</h3>'+p('Historical outcomes are not guarantees. Compare academic support as well as results.')+a(base+'achievements/','Explore achievements →','sr-result-link')+'</div><div class="sr-brochure-link"><strong>2024 IPE</strong>'+p('Explore selected examination scores and higher-education destinations.')+a(base+'achievements/','View student results →','sr-result-link')+'</div></div>')+
 homepageValues('',true)+
 section('leadership','OUR LEADERSHIP','Who shapes your learning?','Meet founder V. Vijay Vardhan and academic director K. Hari Prasad.',a(base+'about-us/','Meet our leadership →','sr-text-link'),'sr-leadership-section')+
 section('curriculum-leadership','ACADEMIC DIRECTION','Built on understanding, not shortcuts.','Academic director K. Hari Prasad brings an IIT Mumbai and IIM Lucknow background. Our learning approach connects mathematics, concept clarity, guided practice and feedback.',a(base+'learning-methodology/','Discover how we teach','sr-text-link'),'sr-leadership-section')+
 section('campuses','HYDERABAD','Find a campus near you.','Choose a locality and study format that works for your family.',campusFinder()+'<div class="w77-actions">'+a(base+'campuses/','Compare all campuses','sr-text-link')+a(base+'campus-life/','Explore campus life','sr-text-link')+'</div>','sr-campus-section')+
 parentChecklist()+
 institutionalVideos()+
 institutionAtGlance()+
 section('admissions','ADMISSIONS','Ready to explore your next two years?','Take the next step at your own pace.','<div class="sr-admission-steps">'+[['01','Choose a pathway','Identify your subject combination and examination goals.',base+'programmes/'],['02','Visit a campus','Discuss learning routines, facilities and residential options.',base+'campuses/'],['03','Confirm fees','Request a written fee quotation and payment terms.',base+'fees/'],['04','Speak to admissions','Confirm eligibility, academic year and required documents.',base+'apply/']].map(([n,t,d,u])=>'<a href="'+u+'"><span>'+n+'</span><strong>'+t+'</strong>'+p(d)+'</a>').join('')+'</div>')+
 section('contact','GET IN TOUCH','Speak with the admissions team.','Contact the institutional office for current programmes, campus availability and admission requirements.','<div class="sr-contact-band"><div><h3>Corporate and admissions office</h3>'+p(campusContacts['miyapur-ac'].address)+'</div><div class="sr-contact-actions">'+a('tel:+918184981234','+91 81849 81234','sr-text-link')+a('tel:+918184991234','+91 81849 91234','sr-text-link')+a('mailto:'+admissionsEmail,admissionsEmail,'sr-text-link')+a(sources.contact,'Official contact page →','sr-text-link')+'</div></div>')+
 section('institution-faq','YOUR QUESTIONS','Not sure where to start?','', '<div class="w77-faq">'+faq('Can I discuss the right intermediate stream before choosing a campus?','Yes. Contact admissions to discuss your interests, subject combination and entrance goals before confirming a campus.')+faq('Can students from CBSE, ICSE or other boards explore Intermediate admission?','Families can discuss the transition to Intermediate with admissions. Confirm the applicable board eligibility and required documents for the intended academic year.')+faq('Is entrance preparation part of the Intermediate programme?','Explore the integrated JEE, NEET and EAPCET pathways. Confirm the teaching timetable, included coaching and assessment arrangements for the chosen programme and campus.')+faq('Can parents compare residential and day-scholar options before applying?','Yes. Review the campus profiles and ask about the daily routine, supervision, meals, safety arrangements and current residential availability during a visit.')+faq('How can I find out the total fees?','Request a written quotation for the programme and campus, including tuition, coaching, hostel charges where applicable and other fees. Review payment and refund terms before committing.')+'</div>');
 const hero='<div class="hero sr-hero"><div class="wrap hero-grid"><div class="hero-copy"><p class="eyebrow">INTERMEDIATE EDUCATION · HYDERABAD</p><h1 class="w77-institution-title"><span class="w77-title-main">Sri Raama</span> <span class="w77-title-sub">Educational Institutions</span></h1><p class="sr-hero-promise">Empowered Minds. Enriched Lives. Extraordinary Futures.</p><p>Choosing college after Class 10? Explore Intermediate, IIT-JEE, NEET and EAPCET (TG &amp; AP) pathways in Hyderabad, with day-scholar and residential options.</p><div class="hero-actions">'+a(base+'apply/','Plan your admission','action')+a('#academic-pathways','Explore your future','action secondary')+'</div><p class="partnership">Powered by Tiny Steps Academy · Learning without limits</p></div><aside class="sr-hero-graphic" aria-label="Academic pathways"><div class="sr-hero-orbits" aria-hidden="true"><svg viewBox="0 0 292 234" fill="none" focusable="false"><defs><radialGradient id="sr-nucleus-halo"><stop offset="0" stop-color="#ffffff" stop-opacity=".92"/><stop offset=".25" stop-color="#e7f5ff" stop-opacity=".55"/><stop offset=".6" stop-color="#c0e3ff" stop-opacity=".16"/><stop offset="1" stop-color="#a5d9ff" stop-opacity="0"/></radialGradient></defs><g transform="translate(-34 -33)"><g class="sr-orbit-track sr-orbit-jee"><ellipse class="sr-orbit-line" cx="180" cy="150" rx="148" ry="62" transform="rotate(-32 180 150)"/><g transform="translate(180 150) rotate(-32) scale(1 .418918919)"><g class="sr-orbit-traveller sr-orbit-traveller-jee"><g transform="translate(148 0)"><g class="sr-orbit-round sr-orbit-round-jee"><g transform="scale(1 2.387096774)"><circle class="sr-orbit-particle" r="5" fill="currentColor" stroke="none"/></g></g></g></g></g></g><g class="sr-orbit-track sr-orbit-neet"><ellipse class="sr-orbit-line" cx="180" cy="150" rx="148" ry="62" transform="rotate(32 180 150)"/><g transform="translate(180 150) rotate(32) scale(1 .418918919)"><g class="sr-orbit-traveller sr-orbit-traveller-neet"><g transform="translate(148 0)"><g class="sr-orbit-round sr-orbit-round-neet"><g transform="scale(1 2.387096774)"><circle class="sr-orbit-particle" r="5" fill="currentColor" stroke="none"/></g></g></g></g></g></g><g class="sr-orbit-track sr-orbit-eapcet"><circle class="sr-orbit-line" cx="180" cy="150" r="108"/><g transform="translate(180 150)"><g class="sr-orbit-traveller sr-orbit-traveller-eapcet"><circle class="sr-orbit-particle" cx="108" cy="0" r="5" fill="currentColor" stroke="none"/></g></g></g><circle class="sr-orbit-halo" cx="180" cy="150" r="39" fill="url(#sr-nucleus-halo)" stroke="none"/><circle class="sr-orbit-core" cx="180" cy="150" r="13" fill="currentColor" stroke="none"/><g transform="translate(277.180772 150)"><g class="sr-orbit-spark sr-orbit-spark-right" opacity="0"><path d="M-10 0H10M0 -10V10M-5 -5L5 5M-5 5L5 -5" stroke-linecap="round" stroke-width="1.4"/><circle r="2.5" fill="currentColor" stroke="none"/></g></g><g transform="translate(82.819228 150)"><g class="sr-orbit-spark sr-orbit-spark-left" opacity="0"><path d="M-10 0H10M0 -10V10M-5 -5L5 5M-5 5L5 -5" stroke-linecap="round" stroke-width="1.4"/><circle r="2.5" fill="currentColor" stroke="none"/></g></g></g></svg></div><div class="sr-hero-paths" aria-label="Academic direction">'+a(base+'programmes/jee/','JEE')+a(base+'programmes/neet/','NEET')+'<a href="'+base+'programmes/tg-eapcet/" aria-label="Explore EAPCET (TG &amp; AP) preparation">EAPCET <span>(TG &amp; AP)</span></a></div><div class="sr-hero-stats"><a class="sr-hero-campus-link" href="'+base+'campuses/"><strong>'+publicPartner.campuses.length+'</strong><span>Campuses across Hyderabad</span></a></div></aside></div></div>';
 const nav='<nav class="sr-journey-nav wrap" aria-label="On this page">'+[['academic-pathways','Your future'],['achievements','Results'],['whole-student-life','Student life'],['leadership','Leadership'],['campuses','Find a campus'],['parent-checklist','For parents'],['voices-of-sri-raama','Videos'],['institution-at-a-glance','About us'],['admissions','Admissions']].map(([id,label])=>a('#'+id,label)).join('')+'</nav>';
 return html.replace(/<main id="content">[\s\S]*?<\/main>/,()=>'<main id="content">'+hero+nav+'<div class="wrap content sr-overview-content">'+audienceChoices()+body+'</div></main>');
}
export function refineInstitutionalPage(html,page){
 if(page.kind==='institution')return overview(html);
 if(page.kind==='directory'){
  const pattern=/(<section class="content-section" id="section-1">)[\s\S]*?<\/section>/;
  assert.match(html,pattern);
  return html.replace(pattern,()=>section('section-1','CAMPUS DIRECTORY','Explore six campus profiles','Find the study format and location that suit your needs. Confirm available programmes and visiting arrangements with admissions.',campusDirectory()));
 }
 if(page.campus){
  const m=campusMaps[page.campus.slug],c=campusContacts[page.campus.slug];
  const location=section('visit-campus','CAMPUS LOCATION','Plan your campus visit',m.held?'The institution’s contact page contains a shared or conflicting Maps listing. Use the published address as a search, and confirm the correct entrance by phone.':'Open the Google Maps listing linked by the institution. Confirm current visitor arrangements with the campus before travelling.','<div class="sr-location-panel"><span class="sr-pin">'+pin+'</span><div><h3>'+esc(page.campus.name)+'</h3>'+p(c.address)+'<div class="w77-actions">'+a(m.publicMapLink,m.publicLabel,'action')+a('tel:'+c.phones[0],'Call campus','sr-text-link')+'</div></div></div>');
  html=html.replace('</main>',()=>'<div class="wrap content w77-extra">'+location+'</div></main>');
  if(!m.held){
   html=html.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/,(_,raw)=>{
    const graph=JSON.parse(raw);
    graph['@graph'].push({'@type':'EducationalOrganization','@id':origin+page.path+'#campus',name:page.campus.name,url:origin+page.path,parentOrganization:{'@id':origin+base+'#institution',name:'Sri Raama Educational Institutions'},address:{'@type':'PostalAddress',streetAddress:c.address,addressLocality:'Hyderabad',addressRegion:'Telangana',addressCountry:'IN'},telephone:c.phones[0],hasMap:m.sourceLink});
    return '<script type="application/ld+json">'+JSON.stringify(graph).replaceAll('<','\\u003c')+'</script>';
   });
  }
 }
 return html;
}

/* W07.8A: inner-page design system. Homepage output is deliberately unchanged. */
const motionControl=kind=>'<details class="sr-motion-control" id="sr-motion-'+kind+'"><summary><span class="sr-motion-pause">Pause illustration motion</span><span class="sr-motion-resume">Resume illustration motion</span></summary></details>';
const innerArt=(type)=>'<svg class="sr-inner-art"'+(type==='programmes'?' data-motion-art="pathways"':'')+' viewBox="0 0 320 180" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.5">'+({
 programmes:'<g class="sr-pathways-grid" stroke="#b5d9f6" opacity=".18"><path d="M30 45H290M30 90H290M30 135H290M65 20V160M160 20V160M255 20V160"/></g><g stroke="#b5d9f6" stroke-linecap="round"><path d="M44 90H108C145 90 151 42 194 42H266M108 90H266M108 90C145 90 151 138 194 138H266" opacity=".52"/><path class="sr-pathways-flow sr-pathways-flow-top" d="M44 90H108C145 90 151 42 194 42H266" stroke="#f7d69a" stroke-width="2.5" pathLength="100"/><path class="sr-pathways-flow sr-pathways-flow-mid" d="M44 90H266" stroke="#b6e5ff" stroke-width="2.5" pathLength="100"/><path class="sr-pathways-flow sr-pathways-flow-bottom" d="M44 90H108C145 90 151 138 194 138H266" stroke="#a4f0d6" stroke-width="2.5" pathLength="100"/></g><g fill="#173d65" stroke="#b6dcff"><circle cx="44" cy="90" r="12"/><circle cx="108" cy="90" r="5"/><circle cx="266" cy="42" r="10"/><circle cx="266" cy="90" r="10"/><circle cx="266" cy="138" r="10"/></g><g stroke="none"><circle cx="44" cy="90" r="4" fill="#f7d69a"/><circle class="sr-pathways-node sr-pathways-node-top" cx="266" cy="42" r="4" fill="#f7d69a"/><circle class="sr-pathways-node sr-pathways-node-mid" cx="266" cy="90" r="4" fill="#b6e5ff"/><circle class="sr-pathways-node sr-pathways-node-bottom" cx="266" cy="138" r="4" fill="#a4f0d6"/></g>',
 directory:'<path d="M25 42l85-22 100 29 85-22v113l-85 22-100-29-85 22Z M110 20v113M210 49v113 M35 107l61-25 72 18 113-47" stroke-dasharray="5 5"/><path d="M87 62c0-25 38-25 38 0 0 18-19 36-19 36S87 80 87 62Z M218 85c0-25 38-25 38 0 0 18-19 36-19 36S218 103 218 85Z"/><circle cx="106" cy="62" r="6"/><circle cx="237" cy="85" r="6"/>',
 fees:'<rect x="100" y="15" width="126" height="150" rx="11"/><path d="M123 48h78M123 79h78M123 110h78M123 138h45"/><circle cx="216" cy="135" r="29" fill="#173d65"/><path d="m203 135 9 9 17-19" stroke-width="3"/>',
 leadership:'<path d="M65 145h190M100 145V45h120v100M82 45l78-28 78 28Z M130 145V84h60v61M115 56h90"/><circle cx="160" cy="65" r="5" fill="currentColor"/>'
}[type]||'')+'</svg>';
const innerPanel=(type,kicker,title,links)=>'<aside class="sr-inner-panel" aria-label="'+esc(kicker)+'">'+(type==='programmes'?motionControl('pathways'):'')+innerArt(type)+'<p class="sr-kicker">'+esc(kicker)+'</p><strong>'+esc(title)+'</strong><div class="sr-inner-panel-links">'+links.map(([url,label])=>a(url,label)).join('')+'</div></aside>';
export function refineInnerPage(html,page){
 if(page.path==='/'||page.kind==='institution')return html;
 assert.match(html,/<body class="[^"]+">/);
 html=html.replace(/<body class="([^"]+)">/,'<body class="$1 sr-inner-page sr-inner-'+page.kind+'">');
 const first=/<section class="content-section" id="section-1">[\s\S]*?<\/section>/;
 const panels={
  programmes:['ACADEMIC PATHWAYS','Choose the subjects that shape your next step.',[['#section-1','Compare subject and exam pathways ↓'],[base+'special-programmes/','Integrated programmes →']]],
  directory:['HYDERABAD CAMPUSES','Find a study location that works for you.',[['#section-1','Compare six campus profiles ↓'],[base+'apply/','Arrange a campus visit →']]],
  leadership:['OUR LEADERSHIP','Meet the people behind our academic direction.',[['#founder-profile','Meet the founder ↓'],['#director-profile','Meet the academic director ↓']]],
  fees:['ADMISSION PLANNING','Get a quotation for your chosen programme.',[['#fee-components','What affects your fees ↓'],['#admissions-enquiry','Request fee information ↓']]]
 };
 if(panels[page.kind]){
  const pattern=/<aside class="hero-visual[^"]*"[^>]*>[\s\S]*?<\/aside>/;
  assert.match(html,pattern,'Missing hero panel '+page.path);
  html=html.replace(pattern,()=>innerPanel(page.kind,...panels[page.kind]));
 }
 if(page.kind==='programmes'){
  assert.match(html,first);
  html=html.replace(first,()=>section('section-1','CHOOSE YOUR PATHWAY','Engineering, medicine and intermediate education','Compare the entrance preparation pathways and the four intermediate subject combinations.',programmes(),'sr-inner-programmes-grid'));
 }
 if(page.kind==='leadership'){
  html=html.replace('data-leader="founder"','id="founder-profile" data-leader="founder"').replace('data-leader="academic-director"','id="director-profile" data-leader="academic-director"');
  assert.ok(html.includes('id="founder-profile"')&&html.includes('id="director-profile"'));
 }
 if(page.campus)html=campusExperience(html,page);
 else if(page.programme)html=programmeExperience(html,page);
 else html=refineEditorialPage(html,page,{campusDirectory,programmes});
 if(page.kind==='leadership'||page.kind==='campus-life'){
  const marker='<div class="wrap content">';
  assert.ok(html.includes(marker),'Missing editorial content '+page.path);
  html=html.replace(marker,()=>marker+wholeStudentLife()+(page.kind==='leadership'?academicLeadership()+institutionalVideos():''));
 }else if(page.campus||page.programme||['directory','programmes','guidance','fees','special-programmes'].includes(page.kind)){
  const context=page.campus?'Consider academic support, student wellbeing and personal development alongside the study format at your chosen campus.':page.programme?'Explore '+page.programme.name+' alongside the six commitments that support independent learning and a balanced student life.':page.kind==='fees'?'When comparing fees, consider teaching, student support and campus life together. Confirm current inclusions and charges with admissions.':page.kind==='guidance'?'Choose a college experience that supports your academic goals, healthy learning habits and personal development.':'Explore academic pathways and campus options through the six commitments that guide our institutional experience.';
  assert.ok(!html.includes('id="whole-student-life"'),'Duplicate institutional values '+page.path);
  assert.equal(html.split('</main>').length,2,'Missing main content '+page.path);
  html=html.replace('</main>',()=>'<div class="wrap content w77-extra">'+homepageValues(context,false)+'</div></main>');
 }
 return html;
}

/* W07.8B/C: page-specific campus and programme editorial compositions. */
const profileHero=/<aside class="hero-visual[^"]*"[^>]*>[\s\S]*?<\/aside>/;
function replaceHero(html,body){assert.match(html,profileHero);return html.replace(profileHero,()=>body);}
function replaceSectionList(html,title,tag,body){
 const needle='<h2>'+esc(title)+'</h2></div><'+tag+'>';
 assert.ok(html.includes(needle),'Missing section list: '+title);
 const start=html.indexOf(needle)+needle.length-('<'+tag+'>').length;
 const end=html.indexOf('</'+tag+'>',start)+('</'+tag+'>').length;
 assert.ok(end>start);
 return html.slice(0,start)+body+html.slice(end);
}
const illustrations={
 mpc:'<path d="M30 172H306M58 190V20M66 153Q150 4 290 91" stroke="#b9dcff"/><path d="M75 142L164 47L254 142Z M164 47V142" stroke="#f7d69a"/><circle cx="164" cy="47" r="5" fill="#f7d69a"/><path d="M215 63l24-18 24 18-9 28h-30Z" opacity=".65"/>',
 bipc:'<path d="M106 18C238 62 82 124 214 190M214 18C82 62 238 124 106 190" stroke="#9ae9db"/><path d="M121 29h78M145 50h30M136 80h48M135 127h50M145 156h30M121 179h78" stroke="#b9e4f5"/><circle cx="64" cy="105" r="30" stroke="#f7d69a"/><circle cx="64" cy="105" r="10"/>',
 jee:'<g stroke="#b6dcff" opacity=".18"><path d="M35 40H285M35 80H285M35 120H285M35 160H285M80 16V188M160 16V188M240 16V188"/></g><ellipse cx="160" cy="163" rx="100" ry="20" stroke="#b6dcff" opacity=".36" stroke-dasharray="4 5"/><path class="sr-jee-cube" d="M99.94 51.13L169.51 25.27 M169.51 25.27L220.06 60.87 M220.06 60.87L150.49 86.73 M150.49 86.73L99.94 51.13 M99.94 137.13L169.51 111.27 M169.51 111.27L220.06 146.87 M220.06 146.87L150.49 172.73 M150.49 172.73L99.94 137.13 M99.94 51.13L99.94 137.13 M169.51 25.27L169.51 111.27 M220.06 60.87L220.06 146.87 M150.49 86.73L150.49 172.73" stroke="#c3e6ff" stroke-width="1.8"/><path d="M26 180H294M43 188V32" stroke="#f7d69a" opacity=".68"/><path class="sr-jee-curve" d="M45 151Q93 48 145 77" stroke="#f7d69a" stroke-width="2.2" pathLength="100"/><circle class="sr-jee-origin" cx="160" cy="99" r="4" fill="#f7d69a" stroke="none"/>',
 neet:'<defs><clipPath id="sr-neet-wave-clip"><rect x="18" y="63" width="284" height="110" rx="8"/></clipPath></defs><g stroke="#b5e8ee" opacity=".16"><path d="M22 85H298M22 105H298M22 125H298M22 145H298M22 165H298M40 70V170M80 70V170M120 70V170M160 70V170M200 70V170M240 70V170M280 70V170"/></g><g class="sr-neet-heart" stroke="#f7d69a" stroke-width="2.2" transform="translate(160 40)"><path d="M0 15C-7 9-22 0-22-11C-22-24-7-28 0-17C7-28 22-24 22-11C22 0 7 9 0 15Z" fill="#f7d69a" fill-opacity=".12"/></g><g clip-path="url(#sr-neet-wave-clip)"><g class="sr-neet-wave" stroke="#a4f0d6" stroke-width="2.4"><path d="M0 125H35L44 116L53 125H66L74 137L86 72L101 157L113 116L124 125H150L160 111L170 125H200"/><path d="M0 125H35L44 116L53 125H66L74 137L86 72L101 157L113 116L124 125H150L160 111L170 125H200" transform="translate(200 0)"/><path d="M0 125H35L44 116L53 125H66L74 137L86 72L101 157L113 116L124 125H150L160 111L170 125H200" transform="translate(400 0)"/></g></g><path d="M22 180H298" stroke="#a4f0d6" opacity=".2"/>',
 'tg-eapcet':'<g stroke="#b9ddff" stroke-width="1.5"><circle cx="148" cy="110" r="74" opacity=".55"/><circle cx="148" cy="110" r="50" opacity=".7"/><circle cx="148" cy="110" r="25"/><path d="M148 24V12M148 208V196M62 110H50M234 110H246" opacity=".5"/></g><circle class="sr-eapcet-ripple sr-eapcet-ripple-a" cx="148" cy="110" r="25" stroke="#b9ddff" opacity="0"/><circle class="sr-eapcet-ripple sr-eapcet-ripple-b" cx="148" cy="110" r="25" stroke="#b9ddff" opacity="0"/><circle cx="148" cy="110" r="4" fill="#f7d69a" stroke="none"/><path d="M148 110L278 18M246 18H278V50" stroke="#f7d69a" stroke-width="2.8" opacity=".3"/><path class="sr-eapcet-arrow" d="M148 110L278 18M246 18H278V50" stroke="#f7d69a" stroke-width="2.8" pathLength="100"/>',
 mec:'<path d="M38 170H290M55 182V24M83 150v-38h38v38M143 150V83h38v67M203 150V47h38v103" stroke="#b9dcff"/><path d="M76 98L137 66L185 76L271 23M251 23h20v20" stroke="#f7d69a" stroke-width="2.5"/>',
 cec:'<path d="M60 171H260M80 158V76M120 158V76M200 158V76M240 158V76M62 66L160 20L258 66ZM62 76H258M60 158H260" stroke="#c6ddff"/><path d="M160 90v56M133 104h54M137 104l-16 29h32ZM183 104l-16 29h32Z" stroke="#f7d69a"/>'
};
const courseStory={
 mpc:['MATHEMATICS · PHYSICAL SCIENCES','Build the reasoning behind science and engineering.','Quantitative thinking','Scientific models','Problem solving'],
 bipc:['BIOLOGY · PHYSICAL SCIENCES','Understand life through observation and scientific reasoning.','Living systems','Scientific explanation','Numerical application'],
 jee:['ENGINEERING ENTRANCE','Connect rigorous fundamentals with multi-step problems.','Conceptual depth','Mixed-topic practice','Error analysis'],
 neet:['MEDICAL ENTRANCE','Build a strong foundation for medical entrance preparation.','Biology','Chemistry','Physics'],
 'tg-eapcet':['TELANGANA ENTRANCE','Choose the appropriate stream and build examination fluency.','Stream selection','Subject fluency','Timed practice'],
 mec:['MATHEMATICS · ECONOMICS · COMMERCE','Connect numbers, economic decisions and business concepts.','Quantitative reasoning','Economic thinking','Business foundations'],
 cec:['COMMERCE · ECONOMICS · CIVICS','Understand business, markets and public institutions.','Commercial literacy','Economic decisions','Civic understanding']
};
const svg=(kind,draw)=>'<svg class="sr-profile-art" data-art="'+esc(kind)+'"'+(['jee','neet','tg-eapcet'].includes(kind)?' data-motion-art="'+esc(kind)+'"':'')+' viewBox="0 0 320 210" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+draw+'</svg>';
const contactRow=(label,value)=>'<div class="sr-profile-fact"><span>'+esc(label)+'</span><strong>'+esc(value)+'</strong></div>';
// R06: useful answers grounded in the existing subject guides and published pathway
// coverage. Do not invent campus schedules, staffing, class sizes or eligibility.
const programmeAnswers=Object.freeze({
 mpc:[
  'MPC combines Mathematics, Physics and Chemistry. Confirm the applicable board and subject requirements with admissions for the intended academic year.',
  'Intermediate subject study builds the foundations used in engineering entrance preparation. Families can discuss how the chosen campus schedules coursework alongside JEE or EAPCET practice.',
  'Worked examples, independent problems and review of misconceptions help students strengthen mathematics and science. Ask the campus about its available doubt-resolution arrangements.'
 ],
 bipc:[
  'BiPC combines Biology, Physics and Chemistry. Biology includes the study of living systems; confirm the applicable practical and board requirements with admissions.',
  'BiPC provides subject foundations relevant to NEET UG. Effective preparation combines Biology revision with numerical and conceptual practice in Physics and Chemistry.',
  'Diagram interpretation, scientific explanations and error review are useful study methods. Confirm laboratory access and individual feedback arrangements at the chosen campus.'
 ],
 jee:[
  'Sri Raama offers integrated MPC with JEE Main and Advanced preparation. They are distinct examinations with separate requirements; confirm the intended course duration and current official eligibility.',
  'Mathematics, Physics and Chemistry are common foundations for intermediate and JEE study. Progress from concept explanations to independent problems, then more demanding mixed-topic practice.',
  'Timed practice and analysis of incorrect answers help identify learning gaps. Ask admissions about the current mock-test schedule, feedback and faculty doubt-resolution arrangements.'
 ],
 neet:[
  'NEET UG preparation involves Physics, Chemistry and Biology. The applicable syllabus and eligibility should be checked against the current official examination documents before selecting a course.',
  'Botany and Zoology require careful conceptual recall and diagram interpretation, while Physics and Chemistry combine understanding with numerical application. A balanced study plan should include all three subjects.',
  'Mixed practice, spaced revision and reviewing incorrect answers can help students identify gaps. Confirm the campus-specific assessment schedule and feedback arrangements with admissions.'
 ],
 'tg-eapcet':[
  'TG EAPCET and AP EAPCET are separate state examinations. Choose the relevant engineering or agriculture and pharmacy pathway, then check the official notification for the intended year.',
  'The engineering pathway draws on Mathematics, Physics and Chemistry; agriculture and pharmacy pathways can involve Biology, Physics and Chemistry. Confirm the specific eligibility for the intended course.',
  'Build subject fluency through topic practice and timed mixed questions. Review errors against the applicable state examination syllabus and confirm the campus assessment schedule.'
 ],
 mec:[
  'MEC combines Mathematics, Economics and Commerce. Confirm the applicable board syllabus and the selected campus timetable for the intended year.',
  'Mathematical reasoning, interpreting numerical information and real-world examples support understanding in economics and commerce. Ask the campus about available academic support.',
  'MEC can support exploration of economics, business, finance and quantitative study. Check the admission requirements of the intended higher-education course before making a decision.'
 ],
 cec:[
  'CEC combines Commerce, Economics and Civics. Confirm the applicable board requirements, subjects and timetable with the selected campus.',
  'Students can develop written explanations, compare economic decisions and connect commerce and civics concepts to familiar examples. Confirm the board assessment format for the intended year.',
  'CEC can support exploration of commerce, economics and social science pathways. Check the eligibility requirements for the specific higher-education course of interest.'
 ]
});
function programmeExperience(html,page){
 const slug=page.programme.slug,g=guide(slug),story=courseStory[slug];
 assert.ok(g&&story&&illustrations[slug],'Unknown programme '+slug);
 html=html.replace('sr-inner-programme"','sr-inner-programme sr-course-'+slug+'"');
 html=replaceHero(html,'<aside class="sr-profile-panel sr-course-panel" aria-label="Programme focus"><span class="sr-kicker">'+esc(story[0])+'</span>'+(['jee','neet','tg-eapcet'].includes(slug)?motionControl(slug):'')+svg(slug,illustrations[slug])+'<strong class="sr-profile-statement">'+esc(story[1])+'</strong><div class="sr-focus-tags">'+story.slice(2).map(t=>'<span>'+esc(t)+'</span>').join('')+'</div></aside>');
 const subjectCards='<div class="sr-subject-grid">'+g.subjects.map((s,i)=>{
  const split=s.indexOf(' — '),label=split<0?s:s.slice(0,split),description=split<0?'':s.slice(split+3);
  return '<article class="sr-subject-card"><span class="sr-subject-number">0'+(i+1)+'</span><h3>'+esc(label)+'</h3>'+p(description)+'</article>';
 }).join('')+'</div>';
 html=replaceSectionList(html,'Subject foundations','ul',subjectCards);
 html=replaceSectionList(html,'Suggested study approach','ol','<ol class="sr-study-roadmap">'+g.approach.map((s,i)=>'<li><span aria-hidden="true">0'+(i+1)+'</span><div><strong>'+['Establish the foundations','Apply and practise','Review and improve'][i]+'</strong>'+p(s)+'</div></li>').join('')+'</ol>');
 const answers=programmeAnswers[slug];assert.equal(answers?.length,g.questions.length,'Programme FAQ answer coverage '+slug);
 html=replaceSectionList(html,'Questions to confirm before enrolment','ul','<div class="sr-question-list">'+g.questions.map((question,i)=>faq(question,answers[i])).join('')+'</div>');
 return html;
}
function campusExperience(html,page){
 const c=page.campus,m=campusMaps[c.slug],contact=campusContacts[c.slug];
 assert.ok(m&&contact);
 const residential=!['kukatpally','nizampet','mehdipatnam','gudimalkapur'].includes(c.slug);
 html=html.replace('sr-inner-campus"','sr-inner-campus sr-campus-'+(residential?'residential':'day')+'"');
 const mapArt='<path d="M5 40l94 24 57-39 77 32 82-18M8 120l85-30 65 42 78-29 79 34M32 3l18 201M119 4l-13 202M239 4l-7 202M5 183l89-20 62 23 80-31 79 18" stroke="#92b9db" opacity=".48"/><circle cx="160" cy="98" r="68" fill="#183d5e" stroke="#9cd7ff" stroke-dasharray="5 8"/><circle cx="160" cy="98" r="47" fill="#204d76" stroke="#9cd7ff"/><path d="M160 49c-23 0-40 18-40 40 0 29 40 64 40 64s40-35 40-64c0-22-17-40-40-40Z" fill="#be2343" stroke="#ffc6ce"/><circle cx="160" cy="89" r="13" stroke="#fff" stroke-width="3"/>';
 html=replaceHero(html,'<aside class="sr-profile-panel sr-campus-panel" aria-label="Campus location and study format"><span class="sr-kicker">HYDERABAD · CAMPUS PROFILE</span>'+svg('campus',mapArt)+'<span class="sr-schematic-label">Illustrative location graphic</span><div class="sr-profile-facts">'+contactRow('Locality',c.area)+contactRow('Study format',c.mode)+'</div><div class="sr-profile-actions">'+a(m.publicMapLink,m.publicLabel,'sr-profile-map')+a('tel:'+contact.phones[0],'Call campus','sr-profile-call')+'</div>'+(m.held?'<p class="sr-profile-note">Confirm the correct entrance before travelling.</p>':'')+'</aside>');
 const photoPattern=/<figure class="photo-placeholder [^"]*" data-photo-slot="campus-[^"]+">[\s\S]*?<\/figure>/;
 assert.match(html,photoPattern,'Expected campus placeholder '+c.slug);
 html=html.replace(photoPattern,'');
 html=replaceSectionList(html,'Questions to ask the admissions team','ul',(()=>{
  const marker='<h2>Questions to ask the admissions team</h2></div><ul>';
  assert.ok(html.includes(marker));
  const body=html.slice(html.indexOf(marker)+marker.length).split('</ul>')[0];
  return '<div class="sr-campus-checklist"><ul>'+body+'</ul></div>';
 })());
 // Move the existing location section to the top of the content flow so visitors
 // can reach directions and both study-format details without scrolling past unrelated cards.
 const location=/<section id="visit-campus" class="content-section sr-editorial-section ">[\s\S]*?<\/section>/;
 assert.match(html,location);
 const block=html.match(location)[0];
 html=html.replace(block,'').replace('<div class="wrap content">','<div class="wrap content">'+block);
 return html;
}
