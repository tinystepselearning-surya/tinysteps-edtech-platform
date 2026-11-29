// W07.7C: differentiated public editorial experience, no third-party scripts or fabricated media.
import assert from 'node:assert/strict';
import {pages,campusContacts,heldLocations,sources,admissionsEmail} from './admissions-public-content.mjs';
import {campusMaps} from './admissions-campus-map-evidence.mjs';
const base='/sri-rama/',origin='https://admissions.tinystepslearning.com';
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const a=(url,label,cls='')=>'<a href="'+esc(url)+'"'+(cls?' class="'+cls+'"':'')+'>'+esc(label)+'</a>';
const p=x=>'<p>'+esc(x)+'</p>';
const pin='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg>';
const campusNames={'kukatpally':'Kukatpally','nizampet':'Nizampet','mehdipatnam':'Mehdipatnam','gudimalkapur':'Gudimalkapur','miyapur-ac':'Miyapur · A/C residential','miyapur-girls':'Miyapur · Girls residential','gokul-ac':'Gokul · A/C','gokul-semi-ac':'Gokul · Semi-A/C','gokul-non-ac':'Gokul · Non-A/C'};
const campusNotes={'kukatpally':'Vivek Nagar · day college','nizampet':'Mitra Hills · day and semi-residential','mehdipatnam':'Opposite Mehdipatnam Bus Depot','gudimalkapur':'SBI Colony · day college','miyapur-ac':'Mathrusree Nagar · residential','miyapur-girls':'Calvary Road · semi-A/C and non-A/C','gokul-ac':'Boys · air-conditioned accommodation','gokul-semi-ac':'Boys · semi-air-conditioned accommodation','gokul-non-ac':'Boys · non-air-conditioned accommodation'};
const order=['kukatpally','nizampet','mehdipatnam','gudimalkapur','miyapur-ac','miyapur-girls','gokul-ac','gokul-semi-ac','gokul-non-ac'];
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
const programmes=()=>'<div class="sr-pathway-grid">'+pathway('jee','ENGINEERING','JEE Main & Advanced','MPC with engineering entrance preparation. Build mathematical reasoning and apply physics and chemistry concepts to demanding problems.','MPC · JEE')+pathway('neet','MEDICINE','NEET-UG','BiPC with medical entrance preparation. Connect biology knowledge with physics and chemistry problem-solving.','BiPC · NEET')+pathway('tg-eapcet','TELANGANA','TG EAPCET','Prepare for Telangana entrance examinations through the relevant subject combination and exam-oriented practice.','Entrance preparation')+'</div><div class="sr-streams"><div><h3>Intermediate streams</h3>'+p('Choose the subject combination that supports your higher-education plans.')+'</div><div class="sr-stream-links">'+[['mpc','MPC','Mathematics · Physics · Chemistry'],['bipc','BiPC','Biology · Physics · Chemistry'],['mec','MEC','Mathematics · Economics · Commerce'],['cec','CEC','Commerce · Economics · Civics']].map(([slug,title,desc])=>'<a href="'+base+'programmes/'+slug+'/"><strong>'+title+'</strong><span>'+desc+'</span><span aria-hidden="true">↗</span></a>').join('')+'</div></div>';
const feature=(label,title,body,url,link)=>'<article class="sr-feature"><span class="sr-kicker">'+esc(label)+'</span><h3>'+esc(title)+'</h3>'+p(body)+a(url,link,'sr-text-link')+'</article>';
const faq=(q,ans)=>'<details><summary>'+esc(q)+'</summary>'+p(ans)+'</details>';
function overview(html){
 const leader=html.match(/<div class="leadership-grid w77-leadership-stack">[\s\S]*?<\/article><\/div>/)?.[0];
 assert.ok(leader,'Missing sourced leadership profiles');
 const newLeader=leader
  .replace('V. Vijay Vardhan’s educational philosophy brings academic ambition together with intellectual growth, emotional wellbeing and healthy learning habits. It recognises the importance of encouragement, individuality and the confidence to pursue ambitious goals.','Education should help students grow in understanding, confidence and character — not only prepare them for examinations. The founder’s published philosophy places intellectual growth, wellbeing and individual potential at the heart of that journey.')
  .replace('The founder’s published message values families’ sacrifices and the effort of every student. It calls for steady encouragement and meaningful communication between families and educators. The vision extends beyond examination preparation to the qualities that help young people succeed in life.','Families and educators play an essential role in helping students develop healthy study habits, perseverance and the confidence to pursue ambitious goals.')
  .replace('Sri Raama’s published profile describes K. Hari Prasad’s journey from intermediate education in Hyderabad to IIT Mumbai in 1998 and postgraduate study at IIM Lucknow, completed in 2002. It credits him with over two decades of teaching and mentoring experience across India and the United States.','From intermediate education in Hyderabad to IIT Mumbai (1998) and IIM Lucknow (2002), K. Hari Prasad brings the perspective of a learner and mentor to academic leadership. Sri Raama’s published profile credits him with over two decades of teaching and mentoring across India and the United States.')
  .replace('The institutional profile also describes mentoring across Mumbai, Delhi, Kolkata, Bengaluru, Gujarat, Hyderabad and the United States. His background provides an inspiring perspective for competitive examination aspirants. Demanding goals become more approachable through disciplined study, strong fundamentals and sustained practice. The academic mission is to cultivate both examination readiness and enduring learning skills.','His academic direction emphasises strong fundamentals, disciplined study and sustained practice. The academic mission is to cultivate examination readiness alongside enduring learning skills.');
 const body=
 section('academic-pathways','ACADEMICS','Build the foundation for your next ambition.','Intermediate subject choices and entrance preparation belong in one clear academic plan.',programmes(),'sr-programmes-section')+
 section('leadership','OUR LEADERSHIP','Purpose. Perspective. Academic direction.','Meet the people shaping Sri Raama’s educational philosophy and academic approach.',newLeader+a(base+'about-us/','Explore our leadership →','sr-text-link'),'sr-leadership-section')+
 section('campuses','HYDERABAD','Find a campus that fits your academic journey.','Nine campus profiles across day, semi-residential and residential study formats. Choose a location and confirm current arrangements directly with admissions.',campusDirectory()+a(base+'campuses/','View the complete campus directory →','sr-text-link'),'sr-campus-section')+
 section('learning','THE ACADEMIC EXPERIENCE','Understand deeply. Practise deliberately.','Explore the institution’s published approach to teaching and preparation.','<div class="sr-experience-grid">'+feature('01 · LEARNING','Concepts before shortcuts','Build a clear understanding of subject fundamentals, then put knowledge to work through structured independent practice.',base+'learning-methodology/','Learning methodology →')+feature('02 · DIGITAL','Learning beyond the classroom','Explore tablet-enabled resources, topic practice and online assessments that complement classroom instruction.',base+'digital-learning/','Digital learning →')+feature('03 · STUDENT LIFE','A routine that supports progress','Explore the day and residential study experience, and discuss academic support and wellbeing with admissions.',base+'campus-life/','Campus life →')+'</div>','sr-learning-section')+
 section('achievements','ACADEMIC JOURNEYS','Ambition becomes meaningful through progress.','Explore documented student journeys from Sri Raama’s historical brochures, including engineering, medical and intermediate outcomes.','<div class="sr-results-band"><div><span class="sr-kicker">PUBLISHED STUDENT OUTCOMES</span><h3>Engineering · Medicine · Intermediate</h3>'+p('Read the original published results in context; historical examples are not a guarantee of future outcomes.')+a(base+'achievements/','Explore achievements →','sr-result-link')+'</div><div class="sr-brochure-link"><strong>2023 / 2025</strong>'+p('Academic brochure archive')+a(base+'brochures/','Read the brochures →','sr-result-link')+'</div></div>')+
 section('admissions','ADMISSIONS','Take the next step with clarity.','Our admissions guidance helps families compare programmes, study formats and costs before deciding.','<div class="sr-admission-steps">'+[['01','Choose a pathway','Identify your subject combination and examination goals.',base+'programmes/'],['02','Visit a campus','Discuss learning routines, facilities and residential options.',base+'campuses/'],['03','Confirm fees','Request a written fee quotation and payment terms.',base+'fees/'],['04','Speak to admissions','Confirm eligibility, academic year and required documents.',base+'apply/']].map(([n,t,d,u])=>'<a href="'+u+'"><span>'+n+'</span><strong>'+t+'</strong>'+p(d)+'</a>').join('')+'</div>')+
 section('contact','GET IN TOUCH','Speak with the admissions team.','Contact the institutional office for current programmes, campus availability and admission requirements.','<div class="sr-contact-band"><div><h3>Corporate and admissions office</h3>'+p(campusContacts['miyapur-ac'].address)+'</div><div class="sr-contact-actions">'+a('tel:+918184981234','+91 81849 81234','sr-text-link')+a('tel:+918184991234','+91 81849 91234','sr-text-link')+a('mailto:'+admissionsEmail,admissionsEmail,'sr-text-link')+a(sources.contact,'Official contact page →','sr-text-link')+'</div></div>')+
 section('institution-faq','YOUR QUESTIONS','Frequently asked questions','', '<div class="w77-faq">'+faq('Which programmes can I choose?','Explore MPC, BiPC, MEC and CEC, plus JEE, NEET-UG and TG EAPCET preparation pathways. Confirm campus-specific availability with admissions.')+faq('What residential formats are available?','The published campus profiles describe day, semi-residential and residential options, including A/C and non-A/C formats. Confirm arrangements for your chosen campus.')+faq('How do I obtain the current fee structure?','Request a written quotation for your chosen programme, campus, study format and academic year.')+faq('How do I arrange a campus visit?','Choose a campus profile, use the published contact information and confirm the entrance and visiting arrangements before travelling.')+'</div>');
 const hero='<div class="hero sr-hero"><div class="wrap hero-grid"><div class="hero-copy"><p class="eyebrow">INTERMEDIATE EDUCATION · HYDERABAD</p><h1 class="w77-institution-title"><span class="w77-title-main">Sri Raama</span> <span class="w77-title-sub">Educational Institutions</span></h1><p class="sr-hero-promise">Build strong foundations. Pursue ambitious goals.</p><p>Explore intermediate education, JEE and NEET preparation, and study formats that support your next academic step.</p><div class="hero-actions">'+a(base+'apply/','Admission guidance','action')+a(base+'programmes/','Explore programmes','action secondary')+'</div><p class="partnership">In partnership with Tiny Steps Learning</p></div><aside class="sr-hero-graphic" aria-label="Academic pathways"><div class="sr-hero-orbits" aria-hidden="true"><svg viewBox="0 0 360 300" fill="none"><ellipse cx="180" cy="150" rx="148" ry="62" transform="rotate(-32 180 150)"/><ellipse cx="180" cy="150" rx="148" ry="62" transform="rotate(32 180 150)"/><circle cx="180" cy="150" r="108"/><path d="M70 150h220M180 40v220"/><circle cx="180" cy="150" r="44"/><circle cx="72" cy="150" r="5" fill="currentColor"/><circle cx="250" cy="66" r="5" fill="currentColor"/></svg></div><span class="sr-kicker">YOUR ACADEMIC DIRECTION</span><div class="sr-hero-paths">'+a(base+'programmes/jee/','JEE · Engineering ↗')+a(base+'programmes/neet/','NEET · Medicine ↗')+a(base+'programmes/tg-eapcet/','TG EAPCET ↗')+'</div><div class="sr-hero-stats"><div><strong>07</strong><span>Academic pathways</span></div><div><strong>09</strong><span>Campus profiles</span></div></div></aside></div></div>';
 const nav='<nav class="sr-journey-nav wrap" aria-label="On this page">'+[['academic-pathways','Programmes'],['leadership','Leadership'],['campuses','Campuses'],['learning','Learning'],['achievements','Achievements'],['admissions','Admissions'],['contact','Contact']].map(([id,label])=>a('#'+id,label)).join('')+'</nav>';
 return html.replace(/<main id="content">[\s\S]*?<\/main>/,()=>'<main id="content">'+hero+nav+'<div class="wrap content sr-overview-content">'+body+'</div></main>');
}
export function refineInstitutionalPage(html,page){
 if(page.kind==='institution')return overview(html);
 if(page.kind==='directory'){
  const pattern=/(<section class="content-section" id="section-1">)[\s\S]*?<\/section>/;
  assert.match(html,pattern);
  return html.replace(pattern,()=>section('section-1','CAMPUS DIRECTORY','Explore nine campus profiles','Find the study format and location that suit your needs. Confirm available programmes and visiting arrangements with admissions.',campusDirectory()));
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
const innerArt=(type)=>'<svg class="sr-inner-art" viewBox="0 0 320 180" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.5">'+({
 programmes:'<path d="M35 145H286M50 156V28M62 128Q150 10 280 106"/><path d="M180 22l47 22-16 55-48-21Z M180 22l31 77M227 44l-64 34"/><circle cx="112" cy="82" r="5" fill="currentColor"/><circle cx="255" cy="96" r="4" fill="currentColor"/>',
 directory:'<path d="M25 42l85-22 100 29 85-22v113l-85 22-100-29-85 22Z M110 20v113M210 49v113 M35 107l61-25 72 18 113-47" stroke-dasharray="5 5"/><path d="M87 62c0-25 38-25 38 0 0 18-19 36-19 36S87 80 87 62Z M218 85c0-25 38-25 38 0 0 18-19 36-19 36S218 103 218 85Z"/><circle cx="106" cy="62" r="6"/><circle cx="237" cy="85" r="6"/>',
 fees:'<rect x="100" y="15" width="126" height="150" rx="11"/><path d="M123 48h78M123 79h78M123 110h78M123 138h45"/><circle cx="216" cy="135" r="29" fill="#173d65"/><path d="m203 135 9 9 17-19" stroke-width="3"/>',
 leadership:'<path d="M65 145h190M100 145V45h120v100M82 45l78-28 78 28Z M130 145V84h60v61M115 56h90"/><circle cx="160" cy="65" r="5" fill="currentColor"/>'
}[type]||'')+'</svg>';
const innerPanel=(type,kicker,title,links)=>'<aside class="sr-inner-panel" aria-label="'+esc(kicker)+'">'+innerArt(type)+'<p class="sr-kicker">'+esc(kicker)+'</p><strong>'+esc(title)+'</strong><div class="sr-inner-panel-links">'+links.map(([url,label])=>a(url,label)).join('')+'</div></aside>';
export function refineInnerPage(html,page){
 if(page.path==='/'||page.kind==='institution')return html;
 assert.match(html,/<body class="[^"]+">/);
 html=html.replace(/<body class="([^"]+)">/,'<body class="$1 sr-inner-page sr-inner-'+page.kind+'">');
 const first=/<section class="content-section" id="section-1">[\s\S]*?<\/section>/;
 const panels={
  programmes:['ACADEMIC PATHWAYS','Choose the subjects that shape your next step.',[['#section-1','Compare seven pathways ↓'],[base+'special-programmes/','Integrated programmes →']]],
  directory:['HYDERABAD CAMPUSES','Find a study location that works for you.',[['#section-1','Compare nine campus profiles ↓'],[base+'apply/','Arrange a campus visit →']]],
  leadership:['OUR LEADERSHIP','Meet the people behind our academic direction.',[['#founder-profile','Meet the founder ↓'],['#director-profile','Meet the academic director ↓']]],
  fees:['ADMISSION PLANNING','Know what your quotation includes.',[['#fee-components','Review fee components ↓'],['#fee-contact','Request fee information ↓']]]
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
 // The original sourced content and links remain available on the remaining inner routes.
 return html;
}
