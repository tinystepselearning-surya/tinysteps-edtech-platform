// W07.7C: differentiated public editorial experience, no third-party scripts or fabricated media.
import assert from 'node:assert/strict';
import {pages,campusContacts,heldLocations,sources,admissionsEmail,guide} from './admissions-public-content.mjs';
import {campusMaps} from './admissions-campus-map-evidence.mjs';
import {refineEditorialPage} from './admissions-editorial-experience.mjs';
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
const programmes=()=>'<div class="sr-pathway-grid">'+pathway('jee','ENGINEERING','JEE Main & Advanced','MPC with engineering entrance preparation. Build mathematical reasoning and apply physics and chemistry concepts to demanding problems.','MPC · JEE')+pathway('neet','MEDICINE','NEET-UG','BiPC with medical entrance preparation. Connect biology knowledge with physics and chemistry problem-solving.','BiPC · NEET')+pathway('tg-eapcet','TELANGANA & ANDHRA PRADESH','EAPCET (TG & AP)','Explore subject-focused entrance preparation for TG EAPCET and ask our admissions team about AP EAPCET options.','Explore TG preparation')+'</div><div class="sr-streams"><div><h3>Intermediate streams</h3>'+p('Choose the subject combination that supports your higher-education plans.')+'</div><div class="sr-stream-links">'+[['mpc','MPC','Mathematics · Physics · Chemistry'],['bipc','BiPC','Biology · Physics · Chemistry'],['mec','MEC','Mathematics · Economics · Commerce'],['cec','CEC','Commerce · Economics · Civics']].map(([slug,title,desc])=>'<a href="'+base+'programmes/'+slug+'/"><strong>'+title+'</strong><span>'+desc+'</span><span aria-hidden="true">↗</span></a>').join('')+'</div></div>';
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
 const hero='<div class="hero sr-hero"><div class="wrap hero-grid"><div class="hero-copy"><p class="eyebrow">INTERMEDIATE EDUCATION · HYDERABAD</p><h1 class="w77-institution-title"><span class="w77-title-main">Sri Raama</span> <span class="w77-title-sub">Educational Institutions</span></h1><p class="sr-hero-promise">Build strong foundations. Pursue ambitious goals.</p><p>Explore intermediate education, JEE and NEET preparation, and study formats that support your next academic step.</p><div class="hero-actions">'+a(base+'apply/','Admission guidance','action')+a(base+'programmes/','Explore programmes','action secondary')+'</div><p class="partnership">In partnership with Tiny Steps Learning</p></div><aside class="sr-hero-graphic" aria-label="Academic pathways"><div class="sr-hero-orbits" aria-hidden="true"><svg viewBox="0 0 292 234" fill="none" focusable="false"><defs><radialGradient id="sr-nucleus-halo"><stop offset="0" stop-color="#ffffff" stop-opacity=".92"/><stop offset=".25" stop-color="#e7f5ff" stop-opacity=".55"/><stop offset=".6" stop-color="#c0e3ff" stop-opacity=".16"/><stop offset="1" stop-color="#a5d9ff" stop-opacity="0"/></radialGradient></defs><g transform="translate(-34 -33)"><g class="sr-orbit-track sr-orbit-jee"><ellipse class="sr-orbit-line" cx="180" cy="150" rx="148" ry="62" transform="rotate(-32 180 150)"/><g transform="translate(180 150) rotate(-32) scale(1 .418918919)"><g class="sr-orbit-traveller sr-orbit-traveller-jee"><g transform="translate(148 0)"><g class="sr-orbit-round sr-orbit-round-jee"><g transform="scale(1 2.387096774)"><circle class="sr-orbit-particle" r="5" fill="currentColor" stroke="none"/></g></g></g></g></g></g><g class="sr-orbit-track sr-orbit-neet"><ellipse class="sr-orbit-line" cx="180" cy="150" rx="148" ry="62" transform="rotate(32 180 150)"/><g transform="translate(180 150) rotate(32) scale(1 .418918919)"><g class="sr-orbit-traveller sr-orbit-traveller-neet"><g transform="translate(148 0)"><g class="sr-orbit-round sr-orbit-round-neet"><g transform="scale(1 2.387096774)"><circle class="sr-orbit-particle" r="5" fill="currentColor" stroke="none"/></g></g></g></g></g></g><g class="sr-orbit-track sr-orbit-eapcet"><circle class="sr-orbit-line" cx="180" cy="150" r="108"/><g transform="translate(180 150)"><g class="sr-orbit-traveller sr-orbit-traveller-eapcet"><circle class="sr-orbit-particle" cx="108" cy="0" r="5" fill="currentColor" stroke="none"/></g></g></g><circle class="sr-orbit-halo" cx="180" cy="150" r="39" fill="url(#sr-nucleus-halo)" stroke="none"/><circle class="sr-orbit-core" cx="180" cy="150" r="13" fill="currentColor" stroke="none"/><g transform="translate(277.180772 150)"><g class="sr-orbit-spark sr-orbit-spark-right" opacity="0"><path d="M-10 0H10M0 -10V10M-5 -5L5 5M-5 5L5 -5" stroke-linecap="round" stroke-width="1.4"/><circle r="2.5" fill="currentColor" stroke="none"/></g></g><g transform="translate(82.819228 150)"><g class="sr-orbit-spark sr-orbit-spark-left" opacity="0"><path d="M-10 0H10M0 -10V10M-5 -5L5 5M-5 5L5 -5" stroke-linecap="round" stroke-width="1.4"/><circle r="2.5" fill="currentColor" stroke="none"/></g></g></g></svg></div><div class="sr-hero-paths" aria-label="Academic direction">'+a(base+'programmes/jee/','JEE')+a(base+'programmes/neet/','NEET')+'<a href="'+base+'apply/" aria-label="EAPCET (TG &amp; AP) admission guidance">EAPCET <span>(TG &amp; AP)</span></a></div><div class="sr-hero-stats"><a class="sr-hero-campus-link" href="'+base+'campuses/"><strong>9</strong><span>Offline campuses across Hyderabad</span></a></div></aside></div></div>';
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
 if(page.campus)return campusExperience(html,page);
 if(page.programme)return programmeExperience(html,page);
 return refineEditorialPage(html,page,{campusDirectory,programmes});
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
 jee:'<path d="M65 64l96-42 98 42v93l-98 42-96-42Z M65 64l96 44 98-44M161 108v91M161 22v86" stroke="#b6dcff"/><path d="M23 180H310M42 194V25M45 154Q103 28 151 65" stroke="#f7d69a" opacity=".8"/><circle cx="161" cy="108" r="5" fill="#f7d69a"/>',
 neet:'<path d="M26 119H86L105 78L126 151L145 98L162 119H294" stroke="#a4f0d6" stroke-width="2.5"/><circle cx="236" cy="64" r="34" stroke="#f5d49b"/><path d="M220 64h32M236 48v32" stroke="#f5d49b"/><path d="M72 24C146 62 60 128 134 188M134 24C60 62 146 128 72 188" opacity=".5"/>',
 'tg-eapcet':'<circle cx="160" cy="105" r="76"/><circle cx="160" cy="105" r="50"/><circle cx="160" cy="105" r="24"/><path d="M160 105L278 12M247 12h31v31" stroke="#f7d69a" stroke-width="3"/><path d="M160 10v15M160 185v15M65 105h15M240 105h15" opacity=".7"/>',
 mec:'<path d="M38 170H290M55 182V24M83 150v-38h38v38M143 150V83h38v67M203 150V47h38v103" stroke="#b9dcff"/><path d="M76 98L137 66L185 76L271 23M251 23h20v20" stroke="#f7d69a" stroke-width="2.5"/>',
 cec:'<path d="M60 171H260M80 158V76M120 158V76M200 158V76M240 158V76M62 66L160 20L258 66ZM62 76H258M60 158H260" stroke="#c6ddff"/><path d="M160 90v56M133 104h54M137 104l-16 29h32ZM183 104l-16 29h32Z" stroke="#f7d69a"/>'
};
const courseStory={
 mpc:['MATHEMATICS · PHYSICAL SCIENCES','Build the reasoning behind science and engineering.','Quantitative thinking','Scientific models','Problem solving'],
 bipc:['BIOLOGY · PHYSICAL SCIENCES','Understand life through observation and scientific reasoning.','Living systems','Scientific explanation','Numerical application'],
 jee:['ENGINEERING ENTRANCE','Connect rigorous fundamentals with multi-step problems.','Conceptual depth','Mixed-topic practice','Error analysis'],
 neet:['MEDICAL ENTRANCE','Build a strong foundation in biology, chemistry and physics.','Accurate recall','Diagram interpretation','Numerical reasoning'],
 'tg-eapcet':['TELANGANA ENTRANCE','Choose the appropriate stream and build examination fluency.','Stream selection','Subject fluency','Timed practice'],
 mec:['MATHEMATICS · ECONOMICS · COMMERCE','Connect numbers, economic decisions and business concepts.','Quantitative reasoning','Economic thinking','Business foundations'],
 cec:['COMMERCE · ECONOMICS · CIVICS','Understand business, markets and public institutions.','Commercial literacy','Economic decisions','Civic understanding']
};
const svg=(kind,draw)=>'<svg class="sr-profile-art" data-art="'+esc(kind)+'" viewBox="0 0 320 210" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+draw+'</svg>';
const contactRow=(label,value)=>'<div class="sr-profile-fact"><span>'+esc(label)+'</span><strong>'+esc(value)+'</strong></div>';
function programmeExperience(html,page){
 const slug=page.programme.slug,g=guide(slug),story=courseStory[slug];
 assert.ok(g&&story&&illustrations[slug],'Unknown programme '+slug);
 html=html.replace('sr-inner-programme"','sr-inner-programme sr-course-'+slug+'"');
 html=replaceHero(html,'<aside class="sr-profile-panel sr-course-panel" aria-label="Programme focus"><span class="sr-kicker">'+esc(story[0])+'</span>'+svg(slug,illustrations[slug])+'<strong class="sr-profile-statement">'+esc(story[1])+'</strong><div class="sr-focus-tags">'+story.slice(2).map(t=>'<span>'+esc(t)+'</span>').join('')+'</div></aside>');
 const subjectCards='<div class="sr-subject-grid">'+g.subjects.map((s,i)=>{
  const split=s.indexOf(' — '),label=split<0?s:s.slice(0,split),description=split<0?'':s.slice(split+3);
  return '<article class="sr-subject-card"><span class="sr-subject-number">0'+(i+1)+'</span><h3>'+esc(label)+'</h3>'+p(description)+'</article>';
 }).join('')+'</div>';
 html=replaceSectionList(html,'Subject foundations','ul',subjectCards);
 html=replaceSectionList(html,'Suggested study approach','ol','<ol class="sr-study-roadmap">'+g.approach.map((s,i)=>'<li><span aria-hidden="true">0'+(i+1)+'</span><div><strong>'+['Establish the foundations','Apply and practise','Review and improve'][i]+'</strong>'+p(s)+'</div></li>').join('')+'</ol>');
 html=replaceSectionList(html,'Questions to confirm before enrolment','ul','<div class="sr-question-list">'+g.questions.map(s=>'<details><summary>'+esc(s)+'</summary><p>Discuss this with admissions for the intended academic year and selected campus.</p></details>').join('')+'</div>');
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
