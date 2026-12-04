// W07.8F: deterministic search content and evidence; never enables publication.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {pages,pathways,heldLocations,campusContacts,guide,programmeSource,sources,programmeCoverageText} from './admissions-public-content.mjs';
import {campusMaps} from './admissions-campus-map-evidence.mjs';
import {buildKeywordRegistry,residentialIntent} from './admissions-geographic-keywords.mjs';
import {guidanceFor} from './admissions-parent-search-guidance.mjs';
import {authoritySources} from './admissions-leadership-content.mjs';
const origin='https://admissions.tinystepslearning.com',base='/sri-rama/',fees=base+'fees/';
const tinyId='https://tinystepslearning.com/#organization',institutionId=origin+base+'#institution',siteId=origin+'/#website';
const tiny={'@type':'Organization','@id':tinyId,name:'Tiny Steps Learning',url:'https://tinystepslearning.com/'};
const institution={'@type':'EducationalOrganization','@id':institutionId,name:'Sri Raama Educational Institutions',url:origin+base,sameAs:['https://sriraama.in/']};
const site={'@type':'WebSite','@id':siteId,name:'Tiny Steps Admissions',url:origin+'/',publisher:{'@id':tinyId},inLanguage:'en-IN'};
const ref=id=>({'@id':id});
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const decode=x=>x.replaceAll('&amp;','&').replaceAll('&#39;',"'").replaceAll('&quot;','"').replaceAll('&lt;','<').replaceAll('&gt;','>');
const a=(path,label)=>'<a href="'+esc(path)+'">'+esc(label)+'</a>';
const row=(title,description,query,question,answer,source,links)=>({title,description,query,question,answer,source,links});
const residentialLink=[base+'campus-life/','Residential education for Telangana students'];
const pLinks=[[base+'programmes/','Compare academic programmes'],[base+'campuses/','Compare campus profiles'],residentialLink,[base+'apply/','Admission guidance'],[fees,'Fee guidance']];
const editorial={
 institution:row('Sri Raama Intermediate Colleges in Hyderabad | JEE & NEET','Explore Sri Raama junior colleges in Hyderabad: MPC, BiPC, MEC, CEC, integrated IIT-JEE and NEET preparation, day and residential study options.','Sri Raama intermediate junior colleges Hyderabad','What is Sri Raama Educational Institutions?','Sri Raama offers intermediate education in Hyderabad, with published MPC, BiPC, MEC and CEC streams and JEE, NEET-UG and TG EAPCET preparation pathways. Families from across Telangana can compare residential options in Hyderabad. All six active campuses offer these seven pathways; confirm batch schedules and individual eligibility with admissions.',sources.intermediate,pLinks),
 directory:row('Sri Raama Campuses in Hyderabad | Day & Residential Colleges','Compare six Sri Raama campus profiles, published addresses, study formats and contact options across Hyderabad. Confirm the correct location before visiting.','Sri Raama campus locations Hyderabad','Where are Sri Raama campuses in Hyderabad?','The six published campus profiles cover Kukatpally, Nizampet, Mehdipatnam, Gudimalkapur and Miyapur. Compare day, semi-residential and residential options and confirm the correct entrance with admissions.',sources.contact,[[base+'campus-life/','Residential study information'],[base+'apply/','Plan a campus visit']]),
 programmes:row('Intermediate Streams & Entrance Coaching | Sri Raama Hyderabad','Compare MPC, BiPC, MEC and CEC streams and JEE, NEET-UG and TG EAPCET preparation at Sri Raama. All six active campuses offer these seven pathways.','intermediate streams and entrance coaching Hyderabad','How do intermediate streams differ?','MPC focuses on mathematics and physical sciences; BiPC on biology and physical sciences; MEC on mathematics, economics and commerce; and CEC on commerce, economics and civics. Choose according to your further-study goals. '+programmeCoverageText,sources.intermediate,[[base+'special-programmes/','Integrated pathways'],[base+'apply/','Discuss subject selection']]),
 guidance:row('Sri Raama Admissions in Hyderabad | Eligibility & Campus Visits','Plan Sri Raama admissions: compare programmes, confirm eligibility and campus availability, arrange a visit and request a written fee quotation.','Sri Raama admission process Hyderabad','How do I enquire about Sri Raama admissions?','Choose your programme and intended academic year, confirm eligibility and campus availability with admissions, arrange a visit if useful and obtain a written quotation before applying.',sources.contact,[[fees,'Understand fees'],[base+'campuses/','Choose a campus']]),
 fees:row('Sri Raama College Fees | Tuition & Residential Cost Guidance','Contact Sri Raama admissions for college fees in Hyderabad. Fees depend on programme, campus, study format and individual support requirements.','Sri Raama college fee structure','How can I get Sri Raama’s current fee structure?','Contact admissions on +91 81849 81234 or use the email enquiry below. Share the intended course and campus so the team can provide the applicable fee information.',sources.contact,[[base+'apply/','Contact admissions'],[base+'campuses/','Compare study formats']]),
 leadership:row('Sri Raama Leadership | Founder V. Vijay Vardhan & K. Hari Prasad','Meet Sri Raama founder V. Vijay Vardhan and academic director K. Hari Prasad. Explore their published educational philosophy and academic background.','Sri Raama founder academic director','Who leads Sri Raama Educational Institutions?','Sri Raama’s published leadership profiles identify V. Vijay Vardhan as founder and managing director, and K. Hari Prasad as academic director. Their profiles describe educational philosophy and academic mentoring experience.',authoritySources.about,[[base+'learning-methodology/','Academic philosophy'],[base+'achievements/','Published outcomes']]),
 methodology:row('Sri Raama Learning Methodology | Concepts, Practice & Assessments','Explore Sri Raama’s published approach to conceptual teaching, independent practice, assessments, doubt resolution and student mentoring.','Sri Raama teaching methodology','How does Sri Raama describe its teaching approach?','The published approach emphasises conceptual foundations, structured practice, regular assessment, doubt resolution and individual attention. Ask admissions about the current teaching arrangements for your programme.',authoritySources.jee,[[base+'digital-learning/','Technology-assisted learning'],[base+'programmes/','Academic pathways']]),
 achievements:row('Sri Raama Results & Student Achievements | IPE, IIT & Medical Colleges','Explore Sri Raama’s selected 2024 IPE results, including 990/1000 in Senior MPC and 467/470 in Junior MPC, plus reported IIT, NIT and medical college destinations.','Sri Raama college results and achievements','What are some of Sri Raama’s academic achievements?','Selected 2024 IPE results include 990/1000 in Senior MPC, 467/470 in Junior MPC and 437/440 in Junior BiPC. Sri Raama’s 2025 prospectus publishes 43 selected 2024 exam scores, including 34 at 98% or higher and 13 at 99% or higher. Reported destinations include IIT Kharagpur, IIT (ISM) Dhanbad, IIT Roorkee, NIT Jamshedpur and medical colleges. These are selected historical results, not college-wide success rates.',authoritySources.brochure2025,[[base+'brochures/','Original brochure archive'],[base+'learning-methodology/','Teaching approach']]),
 'digital-learning':row('Sri Raama Digital Learning | Tablet Resources & Assessments','Read about tablet-based subject resources, progressive practice and online assessments described in Sri Raama’s institutional brochures. Confirm current access.','Sri Raama tablet based learning','What digital learning does Sri Raama describe?','The historical brochures describe tablet-based subject resources, questions of varying difficulty and online assessments. Ask the institution which devices, resources and services are currently included.',authoritySources.brochure2023,[[base+'learning-methodology/','Academic methodology'],[base+'brochures/','Read the original brochures']]),
 'special-programmes':row('Sri Raama Integrated Programmes | JEE, NEET, CA & CLAT','Explore Sri Raama’s published integrated intermediate pathways and historical specialist coaching formats. Confirm current batch and programme availability.','Sri Raama integrated intermediate coaching','Which integrated pathways are described by Sri Raama?','The published brochures describe MPC with JEE, BiPC with NEET, MEC with CA and CEC with CLAT. Historical batch names and formats should not be treated as confirmed current offerings.',authoritySources.brochure2025,[[base+'programmes/','Compare streams'],[base+'apply/','Confirm current batches']]),
 'campus-life':row(residentialIntent.title,residentialIntent.description,residentialIntent.query,residentialIntent.question,residentialIntent.answer,authoritySources.brochure2023,[[base+'campuses/','Compare Hyderabad campus locations'],[base+'apply/','Discuss residential admission'],[fees,'Residential fee guidance']]),
 brochures:row('Sri Raama Brochures | 2023 & 2025 Academic Prospectuses','Read Sri Raama’s original 2023 and 2025 academic brochures and historical summaries covering programmes, campus life and published student outcomes.','Sri Raama college brochure PDF','Where can I read Sri Raama’s academic brochures?','The archive links to the original 2023 and 2025 institution-published PDFs. Treat their programme, facility and result descriptions as historical evidence, and confirm current admission details directly.',authoritySources.brochure2025,[[base+'achievements/','Historical achievements'],[base+'apply/','Current admission guidance']])
};
const programmeTopics={
 mpc:['MPC Intermediate Colleges in Hyderabad','MPC intermediate college Hyderabad','What is the MPC intermediate stream?','MPC combines Mathematics, Physics and Chemistry. It provides a subject foundation for students considering engineering, physical sciences and related higher studies.'],
 bipc:['BiPC Intermediate Colleges in Hyderabad','BiPC intermediate college Hyderabad','What is the BiPC intermediate stream?','BiPC combines Biology, Physics and Chemistry. It provides a foundation for students considering medicine, life sciences and related higher studies.'],
 mec:['MEC Intermediate College in Hyderabad','MEC intermediate college Hyderabad','What is the MEC intermediate stream?','MEC combines Mathematics, Economics and Commerce. Students can explore further study in business, economics, finance and quantitative disciplines.'],
 cec:['CEC Intermediate College in Hyderabad','CEC intermediate college Hyderabad','What is the CEC intermediate stream?','CEC combines Commerce, Economics and Civics. Students can explore further study in commerce, economics and social science disciplines.'],
 jee:['MPC with IIT-JEE Main & Advanced Coaching in Hyderabad','intermediate MPC with JEE coaching Hyderabad','How does integrated MPC and JEE preparation work?','Sri Raama’s integrated MPC pathway combines Intermediate Mathematics, Physics and Chemistry with preparation for JEE Main and Advanced. Board preparation and entrance practice serve different assessment goals. Ask for the current timetable, mock-test plan and batch arrangements before choosing a campus.'],
 neet:['BiPC with NEET-UG Coaching in Hyderabad','intermediate BiPC with NEET coaching Hyderabad','How does integrated BiPC and NEET preparation work?','Sri Raama’s integrated BiPC pathway combines Intermediate Biology, Physics and Chemistry with NEET UG preparation. Students need biological understanding and recall alongside numerical and conceptual practice in Physics and Chemistry. Ask about the current timetable, subject support and batch arrangements.'],
 'tg-eapcet':['EAMCET (TG EAPCET) Preparation in Hyderabad','TG EAPCET coaching Hyderabad','What should students confirm before choosing TG EAPCET preparation?','Match the engineering or agriculture and pharmacy entrance stream to the student’s Intermediate subject combination and intended degree. Compare syllabus coverage, timed practice, error review and the current batch schedule. The institution’s published material describes entrance coaching options. TG EAPCET is commonly searched for as Telangana EAMCET.']
};
// Local discovery targets only the four currently index-eligible campus profiles.
const localAreas=Object.freeze({kukatpally:'Kukatpally',nizampet:'Nizampet',mehdipatnam:'Mehdipatnam',gudimalkapur:'Gudimalkapur'});
const localProgrammeLinks=pathways.map(p=>[base+'programmes/'+p.slug+'/',p.slug==='jee'?'Explore IIT-JEE Main & Advanced':p.slug==='neet'?'Explore NEET-UG':p.slug==='tg-eapcet'?'Explore EAMCET (TG EAPCET)':p.name]);
const localCampusLinks=Object.entries(localAreas).map(([slug,area])=>[base+'campuses/'+slug+'/',area+' campus']);
export function intentFor(page){
 if(page.path==='/')return row('Tiny Steps Admissions | Academic Partnerships & Learning Pathways','Discover Tiny Steps’ English learning and Academy pathways, and explore Sri Raama institutional admissions through our dedicated academic partnerships website.','Tiny Steps admissions academic partnerships','How can I explore Tiny Steps learning pathways?','Choose English Learning, Academy or institutional admissions from the homepage.','https://tinystepslearning.com/',[]);
 if(page.campus){
  const c=page.campus,held=heldLocations.includes(c.slug);
  const area=Object.hasOwn(localAreas,c.slug)?localAreas[c.slug]:null;
  if(!held&&area){
   const title='Sri Raama Junior College in '+area+' | Hyderabad Admissions';
   const description='Explore Sri Raama’s intermediate college in '+area+', Hyderabad: '+c.mode.toLowerCase()+' study format, published address, contact and campus visits. MPC, BiPC, MEC, CEC, IIT-JEE, NEET and EAMCET (TG EAPCET) pathways.';
   const answer='Sri Raama lists its '+area+' campus at '+campusContacts[c.slug].address+'. The published study format is '+c.mode+'. This campus offers MPC, BiPC, MEC and CEC, as well as IIT-JEE (Main and Advanced), NEET-UG and EAMCET (TG EAPCET) preparation pathways. Confirm batch schedules, eligibility and visitor timings before applying.'+(c.slug==='mehdipatnam'?' The institutional contact page and Google Business Profile show different addresses; confirm the current physical location before travelling.':'');
   return row(title,description,'intermediate junior college '+area+' Hyderabad','Where is Sri Raama Junior College in '+area+' and what can I enquire about?',answer,sources.contact,[[base+'campuses/','Compare other campuses'],...localProgrammeLinks,[base+'apply/','Admission guidance']]);
  }
  return row(c.name+' | Sri Raama Hyderabad','Explore the published '+c.name+' profile at '+c.area+', Hyderabad. Compare study format, address and admissions contacts'+(held?'; confirm the correct location before visiting.':'.'),'Sri Raama '+c.name+' Hyderabad','Where is '+c.name+' and how can I enquire?',c.name+' is listed at '+campusContacts[c.slug].address+'. The published study format is '+c.mode+'. '+programmeCoverageText+' '+(c.slug==='miyapur-girls'?'The Google Business Profile and institutional contact page show different addresses. ':'')+(held?'Confirm the correct campus and entrance with central admissions before travelling.':'Use the published campus contact to confirm current programmes and visiting arrangements.'),sources.contact,[[base+'campuses/','Compare other campuses'],[fees,'Request fee guidance']]);
 }
 if(page.programme){
  const slug=page.programme.slug,[title,query,question,answer]=programmeTopics[slug];
  const descriptions={mpc:"Study Intermediate MPC at Sri Raama in Hyderabad: Mathematics, Physics and Chemistry, with engineering-oriented pathways and options across six campuses.",bipc:"Study Intermediate BiPC at Sri Raama in Hyderabad: Biology, Physics and Chemistry, with medical and life-science pathways across six campuses.",mec:"Explore Intermediate MEC at Sri Raama in Hyderabad: Mathematics, Economics and Commerce for business, finance and quantitative study across six campuses.",cec:"Explore Intermediate CEC at Sri Raama in Hyderabad: Commerce, Economics and Civics for commerce and social science pathways across six campuses.",jee:'Explore integrated Intermediate MPC with IIT-JEE Main and Advanced preparation at Sri Raama junior colleges in Hyderabad. Compare campuses and admission options.',neet:'Explore integrated Intermediate BiPC with NEET UG preparation at Sri Raama junior colleges in Hyderabad. Compare study formats and academic pathways.','tg-eapcet':'Explore Intermediate with EAMCET (TG EAPCET) preparation at Sri Raama in Hyderabad. Compare subject pathways, campus options and admission guidance.'};
  return row(title+' | Sri Raama',descriptions[slug]??(answer+' Available at all six active Sri Raama campuses.'),query,question,answer+' This pathway is offered at all six active campuses. Confirm batch schedules and individual eligibility before enrolling.',programmeSource(slug),[[base+'programmes/','Compare other academic pathways'],[base+'learning-methodology/','Learning methodology'],[base+'campuses/','Explore campus options'],...localCampusLinks,residentialLink]);
 }
 assert.ok(editorial[page.kind],page.path);
 return editorial[page.kind];
}
function replaceOne(html,re,value){assert.match(html,re);return html.replace(re,()=>value);}
function meta(html,intent,page,held){
 const url=origin+page.path;
 html=replaceOne(html,/<title>[^<]+<\/title>/,'<title>'+esc(intent.title)+'</title>');
 html=replaceOne(html,/<meta name="description" content="[^"]*">/,'<meta name="description" content="'+esc(intent.description)+'">');
 // Replace the earlier candidate graph with one stable identity graph. No Course, Offer,
 // aggregate rating, result claim, or FAQ rich-result eligibility is fabricated.
 const prior=[...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap(m=>JSON.parse(m[1])['@graph']??[]);
 html=html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g,'').replace(/<meta property="og:[^"]+" content="[^"]*">/g,'').replace(/<link rel="canonical" href="[^"]*">/g,'');
 if(held)return html;
 const crumbs=prior.filter(n=>n['@type']==='BreadcrumbList').map(n=>({...n,'@id':url+'#breadcrumb'}));
 const web={'@type':'WebPage','@id':url+'#webpage',url,name:intent.title,description:intent.description,inLanguage:'en-IN',isPartOf:ref(siteId),about:ref(page.path==='/'?tinyId:institutionId)};
 if(crumbs.length)web.breadcrumb=ref(url+'#breadcrumb');
 if(page.path==='/')web.mentions=ref(institutionId);
 let campus=[];
 if(page.campus){
  const c=page.campus,contact=campusContacts[c.slug],m=campusMaps[c.slug];
  assert.ok(!m.held);
  const record={'@type':'EducationalOrganization','@id':url+'#campus',name:c.name,url,parentOrganization:ref(institutionId),address:{'@type':'PostalAddress',streetAddress:contact.address,addressLocality:'Hyderabad',addressRegion:'Telangana',addressCountry:'IN'},telephone:contact.phones[0],hasMap:m.sourceLink};
  campus=[record];web.mainEntity=ref(record['@id']);
 }
 const graph=[tiny,site,institution,web,...crumbs,...campus];
 const image=page.path==='/'?'/images/homepage/hero-master.webp':'/assets/sri-raama-logo.jpg';
 const markup='<link rel="canonical" href="'+url+'"><meta property="og:type" content="website"><meta property="og:title" content="'+esc(intent.title)+'"><meta property="og:description" content="'+esc(intent.description)+'"><meta property="og:url" content="'+url+'"><meta property="og:image" content="'+origin+image+'"><meta property="og:locale" content="en_IN"><script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org','@graph':graph}).replaceAll('<','\\u003c')+'</script>';
 return html.replace('</head>',()=>markup+'</head>');
}
// LS31: related destinations follow the reader's next decision, not a blanket link list.
const topicLink=(slug,label)=>[base+slug+'/',label];
const academicPairs=Object.freeze({jee:['mpc','tg-eapcet'],neet:['bipc'], 'tg-eapcet':['mpc','bipc','jee'],mpc:['jee','tg-eapcet'],bipc:['neet','tg-eapcet'],mec:['cec'],cec:['mec']});
export function topicalLinksFor(page,intent=intentFor(page)){
 const more=[];
 if(page.programme){
  for(const slug of academicPairs[page.programme.slug]??[])more.push(topicLink('programmes/'+slug,pathways.find(p=>p.slug===slug).name));
  more.push(topicLink('special-programmes','Compare integrated preparation'),topicLink('achievements','Understand historical academic results'));
 }else if(page.campus){
  more.push(topicLink('campus-life','Compare day and residential study'),topicLink('learning-methodology','Understand academic routines'));
 }else{
  const groups={
   institution:[['about-us','Meet the academic leadership'],['achievements','Review documented outcomes'],['learning-methodology','Explore the teaching approach']],
   directory:[['programmes','Compare academic pathways'],['learning-methodology','Compare learning routines']],
   programmes:[['learning-methodology','Understand academic preparation'],['campus-life','Compare study arrangements'],['achievements','Review historical results']],
   'campus-life':[['programmes','Choose an Intermediate pathway'],['learning-methodology','Compare academic routines'],['brochures','Read historical prospectuses']],
   methodology:[['special-programmes','Compare integrated preparation'],['about-us','Understand academic leadership']],
   'digital-learning':[['programmes','Explore subject pathways'],['learning-methodology','Compare study practices']],
   'special-programmes':[['programmes/jee','Explore integrated JEE'],['programmes/neet','Explore integrated NEET'],['programmes/tg-eapcet','Explore EAMCET preparation']],
   achievements:[['about-us','Meet the academic leadership'],['programmes','Compare academic pathways']],
   brochures:[['campus-life','Compare study formats'],['about-us','Explore institutional leadership']],
   leadership:[['brochures','Read institutional prospectuses'],['programmes','Explore academic pathways']]
  };
  more.push(...(groups[page.kind]??[]).map(([slug,label])=>topicLink(slug,label)));
 }
 const seen=new Set([page.path]);
 return [...intent.links,...more].filter(([href])=>{if(seen.has(href))return false;seen.add(href);return true;});
}
// LS33: distinguish documented background from owner confirmation and reader guidance.
export function editorialProvenance(page,intent=intentFor(page)){
 const historical=[authoritySources.brochure2023,authoritySources.brochure2025].includes(intent.source);
 const coverage=!!(page.campus||page.programme||['institution','programmes','campus-life'].includes(page.kind));
 return {backgroundUrl:intent.source,backgroundType:historical?'HISTORICAL_INSTITUTIONAL_PUBLICATION':page.path==='/'?'TINY_STEPS_WEBSITE':'INSTITUTION_PUBLISHED_BACKGROUND',coverageConfirmedOn:coverage?'2026-11-30':null,contextualGuidanceType:'EDITORIAL_DECISION_SUPPORT',independentVerification:false};
}
function answer(html,intent,page){
 if(page.path==='/')return html; // Keep React hydration byte-compatible; existing root FAQs remain.
 const questions=guidanceFor(page),provenance=editorialProvenance(page,intent);
 const guidance=questions.length?'<div class="sr-parent-guidance">'+questions.map(g=>'<article><h3>'+esc(g.question)+'</h3><p>'+esc(g.answer)+'</p><p>'+a(g.href,g.label)+'</p></article>').join('')+'</div>':'';
 const block='<section id="search-answer" class="sr-search-answer" aria-labelledby="sr-search-question"><p class="sr-kicker">QUICK GUIDE</p><h2 id="sr-search-question">'+esc(intent.question)+'</h2><p>'+esc(intent.answer)+'</p><p class="sr-search-source">'+(page.kind==='achievements'?a('#section-5','Sources and result definitions'):a(intent.source,provenance.backgroundType==='HISTORICAL_INSTITUTIONAL_PUBLICATION'?'Historical institutional prospectus':'Institution-published background source'))+'</p>'+(provenance.coverageConfirmedOn?'<p class="sr-search-source">Programme coverage confirmed for this website on 30 November 2026. Batch schedules and location details should be checked separately.</p>':'')+guidance+'<nav aria-label="Related admission information">'+topicalLinksFor(page,intent).map(([url,label])=>a(url,label)).join('')+'</nav></section>';
 const marker='<div class="wrap sr-enquiry-wrap">';
 assert.equal(html.split(marker).length,2,page.path+' enquiry anchor');
 return html.replace(marker,()=>'<div class="wrap sr-search-wrap">'+block+'</div>'+marker);
}
// LS26: deterministic lexical audit, not a search-engine score or semantic plagiarism test.
// Generated HTML is controlled by the existing static renderer; no external content or private data.
const normalText=html=>decode(String(html).replace(/<(?:script|style|svg)\b[^>]*>[\s\S]*?<\/(?:script|style|svg)>/gi,' ').replace(/<[^>]+>/g,' ')).normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const words=s=>s.split(' ').filter(Boolean);
const shingles=s=>{const w=words(s),set=new Set();for(let i=0;i+4<w.length;i++)set.add(w.slice(i,i+5).join(' '));return set;};
const similarity=(a,b)=>{let shared=0;for(const x of a)if(b.has(x))shared++;return a.size+b.size-shared?shared/(a.size+b.size-shared):0;};
export function auditContentUniqueness(entries){
 const routes=[],paragraphs=new Map(),answerKeys=new Map(),questionKeys=new Map(),blocking=[],nearDuplicatePages=[];
 const record=(map,key,ref,type)=>{
  if(!key){blocking.push({type:'EMPTY_'+type,...ref});return;}
  const prior=map.get(key);
  if(prior)blocking.push({type:'DUPLICATE_'+type,first:prior,second:ref});else map.set(key,ref);
 };
 for(const entry of entries){
  const {path,html,intent,guidance=[]}=entry;
  const main=html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1];
  if(main===undefined){blocking.push({type:'MISSING_MAIN',path});continue;}
  // Retain actual editorial paragraphs, including shared facts. Ignore layout-only labels,
  // navigation, footer and CTA/handoff sections when identifiable by their wrappers.
  const body=main.replace(/<footer\b[^>]*>[\s\S]*?<\/footer>/gi,' ').replace(/<nav\b[^>]*>[\s\S]*?<\/nav>/gi,' ');
  const prose=[...body.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].map(m=>normalText(m[1])).filter(t=>words(t).length>=12);
  const unique=[...new Set(prose)];
  for(const text of unique){if(!paragraphs.has(text))paragraphs.set(text,new Set());paragraphs.get(text).add(path);}
  // Only actual rendered quick-guide text is gated; homepage uses a separate React template.
  const editorial=path==='/'?[]:[{question:intent.question,answer:intent.answer},...guidance];
  for(const [index,row] of editorial.entries()){
   const ref={path,index};
   record(questionKeys,normalText(row.question),ref,'EDITORIAL_QUESTION');
   record(answerKeys,normalText(row.answer),ref,'EDITORIAL_ANSWER');
  }
  const headings=[...body.matchAll(/<h[12]\b[^>]*>([\s\S]*?)<\/h[12]>/gi)].map(m=>normalText(m[1])).filter(Boolean);
  if(!unique.length)blocking.push({type:'NO_SUBSTANTIVE_PROSE',path});
  routes.push({path,headingCount:headings.length,substantiveParagraphs:prose.length,distinctParagraphs:unique.length,editorialQuestions:editorial.length,prose:unique});
 }
 const sharedParagraphs=[...paragraphs].filter(([,paths])=>paths.size>1).map(([text,paths])=>({excerpt:text.slice(0,180),wordCount:words(text).length,routes:[...paths]})).sort((a,b)=>b.routes.length-a.routes.length||b.wordCount-a.wordCount);
 const fingerprints=routes.map(r=>shingles(r.prose.join(' ')));
 for(let i=0;i<routes.length;i++)for(let j=i+1;j<routes.length;j++){
  const score=similarity(fingerprints[i],fingerprints[j]);
  if(score>=0.45)nearDuplicatePages.push({first:routes[i].path,second:routes[j].path,fiveWordShingleJaccard:Number(score.toFixed(3))});
 }
 nearDuplicatePages.sort((a,b)=>b.fiveWordShingleJaccard-a.fiveWordShingleJaccard);
 return {method:'NORMALIZED_EDITORIAL_EXACT_AND_FIVE_WORD_SHINGLE_JACCARD',threshold:0.45,minimumParagraphWords:12,routeCount:routes.length,editorialQuestions:questionKeys.size,editorialAnswers:answerKeys.size,blocking,sharedParagraphs,nearDuplicatePages,routes:routes.map(({prose,...r})=>({...r,exclusiveParagraphs:prose.filter(t=>paragraphs.get(t).size===1).length})),limitations:['Lexical similarity is a review signal, not proof of duplication or search performance.','Shared academic facts, source disclosures and contact language may legitimately recur.','Only generated main-element paragraph text is sampled; lists, tables, dynamic content, visual quality and semantic usefulness require editorial review.','Primary and contextual quick-guide questions and answers must be distinct; homepage is assessed through its generated prose.']};
}
export function optimiseSearch(out){
 const inventory=[...pages,{path:fees,kind:'fees'}],known=new Set(inventory.map(p=>p.path)),rows=[],contentEntries=[];
 for(const page of inventory){
  const path=page.path,file=new URL(path.slice(1)+'index.html',out),hold=path===fees?'CURRENT_FEE_SCHEDULE_NOT_APPROVED':heldLocations.includes(page.campus?.slug)?'EXISTING_CAMPUS_VERIFICATION_HOLD':null;
  const intent=intentFor(page),html=answer(meta(readFileSync(file,'utf8'),intent,page,hold),intent,page);
  assert.match(html,/noindex,nofollow/);
  writeFileSync(file,html);
  contentEntries.push({path,html,intent,guidance:guidanceFor(page)});
  rows.push({path,kind:page.kind,primaryIntent:intent.query,title:intent.title,description:intent.description,answerQuestion:intent.question,additionalQuestions:guidanceFor(page).map(g=>g.question),source:intent.source,provenance:editorialProvenance(page,intent),topicalDestinations:page.path==='/'?[]:topicalLinksFor(page,intent).map(([path])=>path),canonicalCandidate:hold?null:origin+path,hold,previewIndexable:false});
 }
 const ids=new Map(),links=new Map(),findings=[],details=[];
 for(const r of rows){
  const html=readFileSync(new URL(r.path.slice(1)+'index.html',out),'utf8'),idList=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]),targets=new Set(),outgoing=[];
  ids.set(r.path,new Set(idList));
  for(const id of new Set(idList))if(idList.filter(x=>x===id).length>1)findings.push({path:r.path,type:'DUPLICATE_ID',target:id});
  for(const m of html.matchAll(/<a\b[^>]*href="([^"]+)"/g)){
   const href=decode(m[1]);if(!href.startsWith('/')&&!href.startsWith('#'))continue;
   const u=new URL(href,origin+r.path);
   if(u.origin!==origin||!known.has(u.pathname))throw Error('Unknown internal target '+r.path+' '+href);
   targets.add(u.pathname);outgoing.push({path:u.pathname,fragment:decodeURIComponent(u.hash.slice(1))});
  }
  for(const target of r.topicalDestinations)assert.ok(target!==r.path&&targets.has(target),r.path+' missing topical link '+target);
  links.set(r.path,targets);details.push({path:r.path,outgoing});
  const images=[...html.matchAll(/<img\b[^>]*>/g)].map(m=>m[0]);assert.ok(images.every(i=>/\balt="[^"]*"/.test(i)),r.path+' missing image alt');
  const graphs=[...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m=>JSON.parse(m[1]));
  assert.equal(graphs.length,r.hold?0:1);assert.equal((html.match(/<link rel="canonical"/g)||[]).length,r.hold?0:1);
  if(!r.hold){const graph=graphs[0]['@graph'];assert.equal(new Set(graph.map(n=>n['@id'])).size,graph.length);assert.ok(graph.some(n=>n['@id']===institutionId)&&graph.some(n=>n['@id']===tinyId));assert.ok(graph.some(n=>n['@id']===r.canonicalCandidate+'#webpage'&&n.url===r.canonicalCandidate));}
  if(r.path!=='/')assert.ok(html.includes('id="search-answer"'));
  Object.assign(r,{htmlBytes:Buffer.byteLength(html),imageCount:images.length,internalDestinations:targets.size,schemaNodes:graphs[0]?.['@graph'].length??0});
 }
 for(const d of details)for(const t of d.outgoing)if(t.fragment&&!ids.get(t.path).has(t.fragment))findings.push({path:d.path,type:'UNRESOLVED_FRAGMENT',target:t.path+'#'+t.fragment});
 const reachable=new Set(['/']),queue=['/'];for(let i=0;i<queue.length;i++)for(const dst of links.get(queue[i]))if(!reachable.has(dst)){reachable.add(dst);queue.push(dst);}
 assert.equal(reachable.size,rows.length,'Orphan route from root');
 for(const r of rows){r.inboundRoutes=[...links].filter(([from,to])=>from!==r.path&&to.has(r.path)).length;}
 assert.equal(new Set(rows.map(r=>r.primaryIntent)).size,26);
 assert.equal(new Set(rows.map(r=>r.title)).size,26);assert.equal(new Set(rows.map(r=>r.description)).size,26);
 const eligible=rows.filter(r=>!r.hold);
 assert.equal(eligible.length,23);assert.equal(rows.filter(r=>r.hold).length,3);
 const sitemap='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+eligible.map(r=>'<url><loc>'+esc(r.canonicalCandidate)+'</loc></url>').join('')+'</urlset>\n';
 // Evidence only: deliberately outside site/, no deployable sitemap.
 writeFileSync(new URL('../production-sitemap-candidate.xml',out),sitemap);
 assert.ok(!existsSync(new URL('sitemap.xml',out)));
 const keywordRegistry=buildKeywordRegistry(pages,heldLocations);
 const contentUniqueness=auditContentUniqueness(contentEntries);
 assert.equal(contentUniqueness.routeCount,rows.length,'Content audit must cover every candidate route');
 const topicalAuthority={routeCount:rows.length,contextualEdges:rows.reduce((n,r)=>n+r.topicalDestinations.length,0),routes:rows.map(r=>({path:r.path,destinations:r.topicalDestinations,rootDepth:null}))};
 const depth=new Map([['/',0]]);for(const from of queue)for(const to of links.get(from))if(!depth.has(to))depth.set(to,depth.get(from)+1);
 for(const r of topicalAuthority.routes)r.rootDepth=depth.get(r.path);
 const audit={mode:'PREVIEW_ONLY',topicalAuthority,contentUniqueness,geographicKeywordResearch:keywordRegistry,routes:rows,reachableFromRoot:reachable.size,priorEligible:eligible.length,held:rows.length-eligible.length,findings:[...new Map(findings.map(f=>[JSON.stringify(f),f])).values()],limitations:['Search demand and keyword volume not measured','Live indexing, Google Business Profiles and independent map verification not performed','Core Web Vitals require real field data; browser viewport checks are not field measurements','No publication or search engine submission authorised']};
 writeFileSync(new URL('../seo-audit.json',out),JSON.stringify(audit,null,2)+'\n');
 assert.equal(contentUniqueness.blocking.length,0,'LS26 editorial uniqueness regression; inspect seo-audit.json');
 return audit;
}
