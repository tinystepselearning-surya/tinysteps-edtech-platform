// Owner-approved public publication policy. Legacy preview evidence and location holds remain unchanged.
import assert from 'node:assert/strict';
import {pages,campusContacts,heldLocations,pathways} from './admissions-public-content.mjs';
import {campusMaps} from './admissions-campus-map-evidence.mjs';
const origin='https://admissions.tinystepslearning.com',base='/sri-rama/';
const campusBase=base+'campuses/';
export const releasedCampusSlugs=Object.freeze(['miyapur-ac','miyapur-girls']);
export const releasedCampusPaths=Object.freeze(releasedCampusSlugs.map(s=>campusBase+s+'/'));
assert.deepEqual([...heldLocations].sort(),[...releasedCampusSlugs].sort());
export const eligibleForHosting=r=>!r.hold||releasedCampusPaths.includes(r.path);
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const link=(href,label)=>'<a href="'+esc(href)+'">'+esc(label)+'</a>';
const programmeText='MPC, BiPC, MEC and CEC, with IIT-JEE Main and Advanced, NEET UG and EAPCET (TG & AP) preparation pathways.';
const profiles=Object.freeze({
 kukatpally:{label:'Kukatpally Day Campus',search:'Sri Raama Junior College in Kukatpally',locality:'Vivek Nagar, Kukatpally',format:'Day college',intro:'Study at our Vivek Nagar day campus in Kukatpally and return home after college. Our academic pathways include Intermediate streams and entrance preparation.',near:'KPHB, Moosapet and Vivek Nagar',q:'How can students travelling from KPHB or Moosapet plan their college day?',a:'Compare travel at college hours, the reporting and dismissal times, and time for revision and rest at home.',q2:'Can I combine MPC with IIT-JEE preparation in Kukatpally?',a2:'Yes. The campus offers the integrated MPC and JEE pathway. Speak with admissions about the timetable and batch options.'},
 nizampet:{label:'Nizampet Day & Semi Residential Campus',search:'Sri Raama Junior College in Nizampet',locality:'Mitra Hills, Nizampet',format:'Day and semi-residential college',intro:'Our Mitra Hills campus in Nizampet offers day and semi-residential study formats for students preparing for Intermediate and entrance examinations.',near:'Bachupally, Pragathi Nagar and Hydernagar',q:'How do day and semi-residential study differ in Nizampet?',a:'Compare the daily timetable, supervised study periods, meals and departure time with our admissions team. Semi-residential does not necessarily include overnight accommodation.',q2:'Can students near Bachupally explore NEET and JEE at this campus?',a2:'Yes. Both JEE and NEET preparation are among the academic pathways offered. Discuss the daily journey and batch timetable with admissions.'},
 mehdipatnam:{label:'Mehdipatnam Day Campus',search:'Sri Raama Junior College in Mehdipatnam',locality:'Mehdipatnam',format:'Day college',intro:'Explore our Mehdipatnam day campus for Intermediate education and entrance preparation while continuing to live at home.',near:'Tolichowki, Humayun Nagar and Masab Tank',q:'How should families near Tolichowki or Masab Tank plan a campus visit?',a:'Call our campus team for the current entrance and directions before travelling. Compare the journey at actual college hours.',q2:'Which academic pathways can I study in Mehdipatnam?',a2:'Choose MPC, BiPC, MEC or CEC and explore IIT-JEE, NEET UG and EAPCET preparation. Discuss the appropriate timetable with our team.'},
 gudimalkapur:{label:'Gudimalkapur Day Campus',search:'Sri Raama Junior College in Gudimalkapur',locality:'SBI Colony, Gudimalkapur',format:'Day college',intro:'Our SBI Colony day campus combines Intermediate education and entrance preparation with a daily study routine at home.',near:'Attapur, Karwan and Asif Nagar',q:'How can families from Attapur or Karwan compare day colleges?',a:'Compare travel time to SBI Colony, the academic timetable and study support, while leaving enough time for revision and rest at home.',q2:'Is entrance preparation available at Gudimalkapur?',a2:'Yes. Students can explore IIT-JEE, NEET UG and EAPCET preparation alongside the appropriate Intermediate subjects.'},
 'miyapur-ac':{label:'Miyapur Boys A/C Residential Campus',search:'Sri Raama Boys A/C Residential Junior College in Miyapur',locality:'Mathrusree Nagar, Miyapur',format:'Boys A/C residential college',intro:'Our boys’ A/C residential campus in Mathrusree Nagar, Miyapur, offers Intermediate education and entrance preparation with residential study. Families from across Telangana can explore this campus.',near:'Miyapur, Hafeezpet and Mathrusree Nagar',q:'Where is the Sri Raama boys’ A/C residential campus in Miyapur?',a:'The boys’ campus is at Plots 130–131, Gate 3, Mathrusree Nagar. Call the campus team to arrange a visit and confirm the entrance.',q2:'Can outstation boys prepare for JEE or NEET while staying at the Miyapur campus?',a2:'Yes. The campus offers JEE and NEET preparation pathways. Discuss the appropriate stream, residential eligibility, room arrangements, daily study routine and fees before enrolling.'},
 'miyapur-girls':{label:'Miyapur Girls Residential Campus',search:'Sri Raama Girls Residential Junior College in Miyapur',locality:'Calvary Road, Miyapur',format:'Girls residential college',intro:'Our girls’ residential campus on Calvary Road, Miyapur, offers Intermediate education and entrance preparation. Families from across Telangana can explore semi-A/C and non-A/C accommodation options and discuss current room arrangements.',near:'Miyapur, Calvary Road and Chandanagar',q:'Where is the Sri Raama girls’ residential campus in Miyapur?',a:'The girls’ campus is at Plots 966–967, Gate 3, Road 7, Calvary Road. Call the campus team to arrange a visit and confirm the entrance.',q2:'Can girls from other districts study for NEET or JEE at the Miyapur residential campus?',a2:'Yes. Both entrance preparation pathways are available. Discuss the stream, accommodation options, supervision, parent visits, student support and current fees with our admissions team.'}
});
const contactLink=s=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(campusContacts[s].address);
const uncertainMaps=new Set([...releasedCampusSlugs,'mehdipatnam']);
const banned=/location verification hold|shared or conflicting Maps listing|Google Business Profile show different addresses|Programme coverage confirmed for this website|Institution-published background source|internal review|technical implementation|crawlability|search readiness|keyword registry|indexing eligibility|draft campus profile|Details require institutional verification|not a list of programmes confirmed at this campus/i;
const visible=html=>html.replace(/<(?:script|style|svg)\b[^>]*>[\s\S]*?<\/(?:script|style|svg)>/gi,' ').replace(/<[^>]+>/g,' ').replaceAll('&amp;','&');
export function publicCampusAudit(path,html){
 assert.doesNotMatch(visible(html),banned,path+' internal visitor copy');
 return {path,internalCopyRemoved:true,ownerConfirmedDistinctCampus:releasedCampusPaths.includes(path)};
}
function replaceText(html){
 const pairs=[
 ['Miyapur A/C Residential Campus','Miyapur Boys A/C Residential Campus'],
 ['Miyapur · A/C residential','Miyapur · Boys A/C residential'],
 ['Miyapur Girls Semi-A/C &amp; Non-A/C Residential Campus','Miyapur Girls Residential Campus'],
 ['Miyapur Girls Semi-A/C & Non-A/C Residential Campus','Miyapur Girls Residential Campus'],
 ['This campus has a location verification hold. Central admissions can clarify the correct campus and entrance.','Call our admissions team to arrange your campus visit.'],
 ['The institution’s contact page contains a shared or conflicting Maps listing. Use the campus address as a search, and confirm the correct entrance by phone.','Use the campus address for directions and call our team to confirm the visitor entrance.'],
 ['The institution’s contact page contains a shared or conflicting Maps listing. Use the published address as a search, and confirm the correct entrance by phone.','Use the campus address for directions and call our team to confirm the visitor entrance.'],
 ['Open the Google Maps listing linked by the institution. Confirm current visitor arrangements with the campus before travelling.','Plan your visit using the campus address and contact our team for visiting hours.'],
 ['These are enquiry preferences, not a list of programmes confirmed at this campus.','Choose the programme you would like to discuss with our admissions team.'],
 ['Ask admissions to confirm whether this programme is available at the selected location.','Choose your preferred campus to discuss the current batch schedule.'],
 ['Campus availability must be confirmed.','Discuss your preferred study format and batch schedule.'],
 ['The two Miyapur profiles need location confirmation; the Mehdipatnam address also differs between the institutional contact page and Google Business Profile.','Our Miyapur boys’ and girls’ residential campuses have separate addresses and admission contacts.'],
 ['Ask the team to clarify these details rather than relying on an uncertain map pin.','Contact our team for directions and visiting hours.'],
 ['The institutional contact page and Google Business Profile show different addresses.','Call the campus team for directions.'],
 ['The institutional contact page and Google Business Profile show different Mehdipatnam addresses; confirm the current physical location before travelling.','Call the campus team for directions before travelling.'],
 ['Search campus address','Find directions'],['Search published address','Find directions'],
 ['PUBLISHED CAMPUS CONTACT','CAMPUS ADMISSIONS'],
 ['Explore the published','Explore our'],['Explore the institutional profile','Explore our campus'],
 ['Published address:','Campus address:'],['The published study format is','Study format:'],
 ['Campus contact details on the institution website','Campus contact information'],
 ['Illustrative location graphic','Campus location'],
 ['Programme availability, eligibility and fees vary by campus and academic year. Contact admissions for current details.','Contact admissions for current batch schedules, eligibility and fees.']
 ];
 // Edit visible text only. Preserve source identifiers, links, scripts and existing security notices.
 return html.replace(/<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>|<[^>]+>|[^<]+/gi,t=>{
  if(t.startsWith('<'))return t;
  for(const [from,to] of pairs)t=t.replaceAll(from,to);
  return t;
 });
}
// Campus-specific search metadata and direct academic context; no changes to address or map policy.
export const campusAcademicSearch=Object.freeze({
  "kukatpally": [
    "Sri Raama Intermediate College in Kukatpally | JEE & NEET",
    "Explore Sri Raama’s Vivek Nagar day college in Kukatpally, Hyderabad: MPC, BiPC, MEC, CEC, IIT-JEE, NEET and EAPCET. Compare study options near KPHB.",
    "Compare MPC with IIT-JEE and BiPC with NEET at the Kukatpally day campus. For families in KPHB or Moosapet, consider the actual journey to Vivek Nagar and the time available for revision at home."
  ],
  "nizampet": [
    "Sri Raama Intermediate College in Nizampet | JEE & NEET",
    "Explore MPC, BiPC, MEC, CEC, JEE, NEET and EAPCET at Sri Raama’s Nizampet day and semi-residential college in Hyderabad, near Bachupally.",
    "Students considering colleges near Bachupally, Pragathi Nagar or Hydernagar can compare the Nizampet campus’s two study formats for integrated JEE or NEET preparation. Ask how supervised study, meals and departure times differ."
  ],
  "mehdipatnam": [
    "Sri Raama Junior College in Mehdipatnam | JEE & NEET",
    "Explore Intermediate MPC, BiPC, MEC and CEC with JEE, NEET and EAPCET at Sri Raama’s Mehdipatnam day college in Hyderabad. Plan a campus visit.",
    "Families comparing MPC or BiPC colleges around Mehdipatnam, Tolichowki and Masab Tank can explore JEE, NEET and EAPCET pathways at this day campus. Confirm directions and compare the actual daily timetable before choosing."
  ],
  "gudimalkapur": [
    "Sri Raama Junior College in Gudimalkapur | JEE & NEET",
    "Explore MPC, BiPC, MEC, CEC, JEE, NEET and EAPCET at Sri Raama’s SBI Colony day college in Gudimalkapur, Hyderabad. Compare options near Attapur.",
    "Families considering Intermediate colleges around Attapur and Karwan can compare Gudimalkapur’s MPC with IIT-JEE and BiPC with NEET pathways with nearby day-college alternatives. Consider the actual travel time and the student’s ability to revise independently at home."
  ],
  "miyapur-ac": [
    "Sri Raama Boys Residential College in Miyapur | IIT-JEE & NEET",
    "Explore Sri Raama’s boys A/C residential junior college in Mathrusree Nagar, Miyapur, Hyderabad, for Intermediate MPC, BiPC, JEE, NEET and EAPCET.",
    "Boys from Hyderabad or other Telangana districts can explore residential MPC with IIT-JEE or BiPC with NEET at Mathrusree Nagar. Compare the actual accommodation, study schedule, parent contact arrangements and total written charges before deciding."
  ],
  "miyapur-girls": [
    "Sri Raama Girls Residential College in Miyapur | NEET & JEE",
    "Explore Sri Raama’s girls residential junior college on Calvary Road, Miyapur, Hyderabad, for Intermediate BiPC, MPC, NEET, JEE and EAPCET.",
    "Girls seeking residential BiPC with NEET or MPC with JEE in Hyderabad can explore the Calvary Road campus. Discuss available semi-A/C and non-A/C accommodation, academic support, supervision, parent communication and written fee details."
  ]
});
assert.deepEqual(Object.keys(campusAcademicSearch).sort(),Object.keys(profiles).sort());
function metadata(html,slug,path){
 const x=profiles[slug],contact=campusContacts[slug],url=origin+path;
 const [title,description]=campusAcademicSearch[slug];
 html=html.replace(/<title>[^<]*<\/title>/,'<title>'+esc(title)+'</title>').replace(/<meta name="description" content="[^"]*">/,'<meta name="description" content="'+esc(description)+'">');
 html=html.replace(/<meta name="robots" content="[^"]*">/,'<meta name="robots" content="index,follow">');
 html=html.replace(/<link rel="canonical" href="[^"]*">|<meta property="og:[^"]+" content="[^"]*">|<script type="application\/ld\+json">[\s\S]*?<\/script>/g,'');
 const tinyId='https://tinystepslearning.com/#organization',siteId=origin+'/#website',institutionId=origin+base+'#institution';
 const ref=id=>({'@id':id});
 const campus={'@type':'EducationalOrganization','@id':url+'#campus',name:'Sri Raama '+x.label,url,parentOrganization:ref(institutionId),address:{'@type':'PostalAddress',streetAddress:contact.address,addressLocality:'Hyderabad',addressRegion:'Telangana',addressCountry:'IN'},telephone:contact.phones[0]};
 if(!uncertainMaps.has(slug))campus.hasMap=campusMaps[slug].sourceLink;
 const breadcrumb={'@type':'BreadcrumbList','@id':url+'#breadcrumb',itemListElement:[['Tiny Steps Admissions',origin+'/'],['Sri Raama',origin+base],['Campuses',origin+campusBase],[x.label,url]].map(([name,item],i)=>({'@type':'ListItem',position:i+1,name,item}))};
 const graph=[{'@type':'Organization','@id':tinyId,name:'Tiny Steps Learning',url:'https://tinystepslearning.com/'},{'@type':'WebSite','@id':siteId,url:origin+'/',name:'Tiny Steps Admissions',publisher:ref(tinyId),inLanguage:'en-IN'},{'@type':'EducationalOrganization','@id':institutionId,name:'Sri Raama Educational Institutions',url:origin+base,sameAs:['https://sriraama.in/']},{'@type':'WebPage','@id':url+'#webpage',url,name:title,description,inLanguage:'en-IN',isPartOf:ref(siteId),about:ref(institutionId),mainEntity:ref(campus['@id']),breadcrumb:ref(breadcrumb['@id'])},breadcrumb,campus];
 return html.replace('</head>','<link rel="canonical" href="'+url+'"><meta property="og:type" content="website"><meta property="og:title" content="'+esc(title)+'"><meta property="og:description" content="'+esc(description)+'"><meta property="og:url" content="'+url+'"><meta property="og:image" content="'+origin+'/assets/sri-raama-logo.jpg"><meta property="og:locale" content="en_IN"><script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org','@graph':graph}).replaceAll('<','\\u003c')+'</script></head>');
}
const programmeLinks=pathways.map(p=>link(base+'programmes/'+p.slug+'/',p.slug==='tg-eapcet'?'EAPCET (TG & AP)':p.name)).join('');
export function campusPublication(path,html){
 const slug=path.startsWith(campusBase)?path.slice(campusBase.length,-1):null;
 if(!slug||!Object.hasOwn(profiles,slug)){
  if(path.startsWith(base)){
   html=replaceText(html);
   if(path.startsWith(base+'programmes/')&&path!==base+'programmes/'){
    html=html.replace(/(<nav aria-label="Related admission information">)([\s\S]*?)(<\/nav>)/,(_,open,body,close)=>open+body+releasedCampusSlugs.map(s=>link(campusBase+s+'/',profiles[s].label)).join('')+close);
   }
  }
  return html;
 }
 const x=profiles[slug],contact=campusContacts[slug];
 html=replaceText(html);
 // Replace the internal answer block with distinct visitor-first questions and directly linked programmes.
 const section=/<section id="search-answer"[^>]*>[\s\S]*?<\/section>/;
 assert.match(html,section,path);
 html=html.replace(section,'<section id="search-answer" class="sr-search-answer" aria-labelledby="sr-search-question"><p class="sr-kicker">CAMPUS GUIDE</p><h2 id="sr-search-question">'+esc(x.search)+'</h2><p>'+esc(x.intro)+'</p><p>'+esc(campusAcademicSearch[slug][2])+'</p><p><strong>Academic programmes:</strong> '+esc(programmeText)+'</p><div class="sr-parent-guidance"><article><h3>'+esc(x.q)+'</h3><p>'+esc(x.a)+'</p></article><article><h3>'+esc(x.q2)+'</h3><p>'+esc(x.a2)+'</p></article></div><nav aria-label="Related admission information">'+programmeLinks+link(base+'campus-life/','Study formats and campus life')+link(base+'campuses/','Compare campuses')+link(base+'apply/','Admission guidance')+'</nav></section>');
 if(uncertainMaps.has(slug)){
  html=html.replaceAll(esc(campusMaps[slug].sourceLink),esc(contactLink(slug)));
  html=html.replaceAll(esc(campusMaps[slug].publicMapLink),esc(contactLink(slug)));
 }
 // Use the confirmed campus name for the title, hero and on-page navigation.
 html=html.replace(/(<h1\b[^>]*>)[\s\S]*?(<\/h1>)/,(_,open,close)=>open+esc(x.label)+close);
 html=html.replace(/<p class="sr-search-source">[\s\S]*?<\/p>/g,'');
 html=metadata(html,slug,path);
 publicCampusAudit(path,html);
 assert.ok(html.includes(esc(contact.address)),path+' campus address missing');
 return html;
}
export function expandCampusSitemap(xml){
 assert.equal((xml.match(/<loc>/g)||[]).length,23);
 assert.ok(xml.includes('</urlset>'));
 for(const path of releasedCampusPaths)assert.ok(!xml.includes(origin+path));
 return xml.replace('</urlset>',releasedCampusPaths.map(path=>'<url><loc>'+origin+path+'</loc></url>').join('\n')+'\n</urlset>');
}
export function campusPublicationEvidence(){
 return Object.entries(profiles).map(([slug,x])=>({path:campusBase+slug+'/',name:x.label,indexable:true,searchIntent:x.search,catchmentCandidates:x.near,keywordMeasurement:'UNMEASURED',mapPinVerified:false,structuredMapLinkIncluded:!uncertainMaps.has(slug),mapPolicy:uncertainMaps.has(slug)?'ADDRESS_SEARCH_ONLY':'EXISTING_INSTITUTION_MAP_LINK',ownerConfirmedDistinctCampus:releasedCampusSlugs.includes(slug)}));
}
