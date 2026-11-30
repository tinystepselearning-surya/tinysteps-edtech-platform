// Internal keyword planning only. Candidate demand, not measured traffic or location claims.
import assert from 'node:assert/strict';
const base='/sri-rama/';
export const districtSource='https://www.telangana.gov.in/about/districts/';
export const districts=Object.freeze(['Adilabad','Bhadradri Kothagudem','Hanumakonda','Hyderabad','Jagtial','Jangaon','Jayashankar Bhupalpally','Jogulamba Gadwal','Kamareddy','Karimnagar','Khammam','Kumuram Bheem','Mahabubabad','Mahabubnagar','Mancherial','Medak','Medchal-Malkajgiri','Mulugu','Nagarkurnool','Nalgonda','Narayanpet','Nirmal','Nizamabad','Peddapalli','Rajanna Sircilla','Rangareddy','Sangareddy','Siddipet','Suryapet','Vikarabad','Wanaparthy','Warangal','Yadadri Bhuvanagiri']);
export const regionalTownCandidates=Object.freeze(['Miryalaguda','Kodad','Huzurabad','Bodhan','Korutla','Metpally','Sircilla','Zaheerabad','Tandur','Bhongir','Gadwal','Asifabad','Kothagudem','Bhadrachalam','Palwancha','Jammikunta','Bellampalli','Sathupalli','Yellandu','Shadnagar','Kalwakurthy','Achampet','Devarakonda','Husnabad','Narsampet','Parkal','Gajwel']);
export const campusCatchments=Object.freeze({
 kukatpally:['Kukatpally','Vivek Nagar','KPHB','Balaji Nagar','Vivekananda Nagar','Moosapet','JNTU area','Allwyn Colony','Vasanth Nagar'],
 nizampet:['Nizampet','Mitra Hills','High Tension Line Road','Bachupally','Pragathi Nagar','Hydernagar','Mallampet','Bowrampet'],
 mehdipatnam:['Mehdipatnam','Humayun Nagar','Tolichowki','Masab Tank','Ahmed Nagar','Asif Nagar'],
 gudimalkapur:['Gudimalkapur','SBI Colony','Karwan','Attapur','Asif Nagar','Jiyaguda','Kishan Bagh'],
 'miyapur-ac':['Miyapur','Mathrusree Nagar','Hafeezpet','Madinaguda','Chandanagar','Hydernagar'],
 'miyapur-girls':['Miyapur','Calvary Road','Hafeezpet','Madinaguda','Chandanagar','Lingampally'],
 'gokul-ac':['Venkata Ramana Colony','Kukatpally','KPHB'],
 'gokul-semi-ac':['Venkata Ramana Colony','Kukatpally','KPHB'],
 'gokul-non-ac':['Venkata Ramana Colony','Kukatpally','KPHB']
});
export const residentialIntent=Object.freeze({
 title:'Residential Junior Colleges in Hyderabad for Telangana Students | Sri Raama',
 description:'Considering a residential intermediate college in Hyderabad from anywhere in Telangana? Compare Sri Raama study formats, hostel questions and integrated entrance preparation pathways.',
 query:'residential junior colleges Telangana Hyderabad',
 question:'How can students from across Telangana choose residential intermediate education in Hyderabad?',
 answer:'Families from any Telangana district considering intermediate education in Hyderabad can explore Sri Raama’s published residential study options. Compare boys’ and girls’ accommodation, academic routines and eligibility with admissions. Ask about supervision, meals, health support, parent visits, room arrangements and current MPC, BiPC, IIT-JEE, NEET or EAMCET (TG EAPCET) availability before deciding.'
});
const topics=[
 ['residential intermediate college','campus-life'],['boys residential junior college','campus-life'],['girls residential junior college','campus-life'],['MPC with IIT-JEE preparation','programmes/jee'],['BiPC with NEET preparation','programmes/neet'],['EAMCET coaching with hostel','programmes/tg-eapcet'],['intermediate admissions after 10th','apply'],['hostel versus day scholar college','campus-life']
];
const direct=[['junior college','campuses'],['intermediate college',''],['MPC junior college','programmes/mpc'],['BiPC junior college','programmes/bipc'],['MEC junior college','programmes/mec'],['CEC junior college','programmes/cec'],['IIT coaching','programmes/jee'],['JEE Main coaching','programmes/jee'],['JEE Advanced coaching','programmes/jee'],['NEET UG coaching','programmes/neet'],['EAMCET coaching','programmes/tg-eapcet'],['TG EAPCET coaching','programmes/tg-eapcet'],['TS EAMCET coaching','programmes/tg-eapcet'],['MSET coaching','programmes/tg-eapcet'],['integrated intermediate coaching','programmes']];
const supporting=[
 ['indirect','what to study after SSC for IIT','programmes/jee'],['indirect','MPC vs BiPC after 10th','programmes'],['indirect','how to balance IPE and JEE','programmes/jee'],['indirect','how to choose a residential college for girls','campus-life'],['indirect','moving to Hyderabad for intermediate studies','campus-life'],['indirect','how to choose a junior college after class 10','apply'],['indirect','how to compare hostel and day scholar routines','campus-life'],
 ['semantic','junior inter senior inter IPE 10+2','programmes'],['semantic','Botany Zoology Physics Chemistry NCERT','programmes/neet'],['semantic','Mathematics Physics Chemistry problem solving','programmes/jee'],['semantic','mock tests doubt clarification revision mentoring','learning-methodology'],['semantic','tablet based learning question banks online assessment','digital-learning'],['semantic','warden meals health support parent visits supervised study','campus-life'],['semantic','A/C semi-A/C non-A/C accommodation','campus-life'],['semantic','IIT NIT medical college historical results','achievements'],
 ['transactional','intermediate admissions Telangana 2027 28','apply'],['transactional','college eligibility documents after SSC','apply'],['transactional','Sri Raama campus visit','apply'],['transactional','Sri Raama fee structure','fees'],['transactional','Sri Raama hostel fees','fees'],
 ['branded','Sri Rama junior college Hyderabad',''],['branded','Srirama intermediate college Telangana',''],['branded','Sriraama college reviews',''],['branded','Sri Raama results','achievements'],['branded','Sree Rama residential college','campus-life'],
 ['regional-language','తెలంగాణ రెసిడెన్షియల్ జూనియర్ కాలేజీలు','campus-life'],['regional-language','హైదరాబాద్ ఇంటర్మీడియట్ కాలేజీలు',''],['regional-language','ఐఐటీ కోచింగ్ హైదరాబాద్','programmes/jee'],['regional-language','నీట్ కోచింగ్ హైదరాబాద్','programmes/neet'],['regional-language','ఎంసెట్ కోచింగ్ హైదరాబాద్','programmes/tg-eapcet'],['regional-language','హాస్టల్ ఉన్న జూనియర్ కాలేజీలు','campus-life'],['regional-language','10th tarvata best course','programmes'],['regional-language','MPC better aa BiPC better aa','programmes']
];
const academyTopics=['online JEE Main preparation','online JEE Advanced preparation','online NEET UG preparation','online TG EAPCET preparation','online JEE crash course','online NEET crash course','online EAMCET crash course','online BITSAT preparation','class 6 to 10 STEM foundation','competitive exam mock tests','chapter wise question banks','previous year question practice'];
const route=s=>base+(s?s+'/':'');
export function buildKeywordRegistry(pages,heldLocations){
 const known=new Set([...pages.map(p=>p.path),route('fees')]);
 const rows=new Map();
 const add=(query,family,scope,target,extra={})=>{
  const key=query.trim().toLowerCase();
  assert.ok(!rows.has(key),'Duplicate keyword: '+query);
  if(scope!=='national-online')assert.ok(known.has(target),'Unknown route: '+target);
  rows.set(key,{query,family,scope,target,monthlySearchVolume:null,keywordDifficulty:null,measurement:'UNMEASURED',publication:'RESEARCH_ONLY',...extra});
 };
 for(const area of ['Telangana','Hyderabad']){
  for(const [term,dest] of direct)add(term+' in '+area,'direct',area==='Telangana'?'statewide':'metro',route(dest));
  for(const [term,dest] of topics)add(term+' in '+area,'direct',area==='Telangana'?'statewide':'metro',route(dest),{availability:'CONFIRM_CURRENT_OFFERING'});
 }
 for(const [locations,scope] of [[districts,'district-origin'],[regionalTownCandidates,'town-origin']]){
  for(const location of locations)for(const [term,dest] of topics)add(term+' in Hyderabad for students from '+location,'geographic',scope,route(dest),{origin:location,physicalLocation:'Hyderabad',availability:'CONFIRM_CURRENT_OFFERING'});
 }
 for(const page of pages.filter(p=>p.campus)){
  const {slug,name}=page.campus,held=heldLocations.includes(slug),areas=campusCatchments[slug];
  assert.ok(areas?.length,slug);
  // Shared accommodation profiles retain their distinct branded query only; no competing generic pages.
  add('Sri Raama '+slug.replaceAll('-',' ')+' campus','branded','campus',page.path,{campus:slug,held});
  if(held)continue;
  for(const area of areas)for(const term of ['junior college','intermediate college','day scholar college']){
   const query=area===areas[0]?term+' in '+area:term+' near '+area+', '+areas[0];
   add(query,'direct','hyperlocal',page.path,{campus:slug,locationCandidate:area,catchmentVerified:false,held});
  }
 }
 for(const [family,query,dest] of supporting)add(query,family,'statewide',route(dest));
 for(const query of academyTopics)add(query,'direct','national-online','https://academy.tinystepslearning.com/',{availability:'CONFIRM_CURRENT_OFFERING',routeMapping:'PENDING_ACADEMY_ROUTE_AUDIT'});
 assert.equal(districts.length,33);assert.equal(new Set(districts).size,33);assert.equal(Object.keys(campusCatchments).length,9);
 return {version:1,date:'2026-11-30',mode:'INTERNAL_RESEARCH_ONLY',sources:[districtSource,'https://sriraama.in/contact-us/','https://developers.google.com/search/docs/essentials/spam-policies'],districts:[...districts],townCandidates:[...regionalTownCandidates],campusCatchments,counts:{districts:districts.length,towns:regionalTownCandidates.length,campuses:9,keywords:rows.size},rows:[...rows.values()],limitations:['No measured search volume, difficulty, CPC, rankings or student origins','Catchments and town queries are hypotheses, not verified demand','No physical locations outside Hyderabad claimed','No automatic district pages, public keyword lists or eligibility changes']};
}
