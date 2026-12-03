// Final public release extension: distinct search intents, no new data collection.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {contactContext,contactEmail} from './admissions-enquiry-handoff.mjs';
import {regionalGuides,neighbourhoodTargets} from './admissions-regional-search-intents.mjs';
export const base='/sri-raama/', origin='https://admissions.tinystepslearning.com';
const data=[
  [
    "junior-colleges-in-hyderabad",
    "Best Intermediate and junior colleges in Hyderabad: comparison guide",
    "How to choose the best Intermediate college in Hyderabad",
    "Compare the best-fit Intermediate and junior colleges in Hyderabad by streams, academic evidence, teaching, commute, residential options and student support. Explore six Sri Raama campuses.",
    "The best junior college for a student is the one that matches their stream, academic goals, daily routine and support needs. Compare evidence rather than relying on a ranking advertisement alone.",
    [
      [
        "Start with the academic goal",
        "For engineering, compare MPC and integrated JEE or EAPCET pathways. For medicine, compare BiPC and NEET preparation. Students considering commerce should review MEC or CEC and their future degree choices."
      ],
      [
        "Evaluate academic results",
        "Ask which examination, year and programme each result refers to. Look at the teaching approach, revision schedule, doubt resolution and progress feedback alongside the highest ranks."
      ],
      [
        "Compare Hyderabad locations",
        "Consider travel time at college hours, transport, day-scholar and residential arrangements. Explore Sri Raama’s campus directory for individual locations, rather than assuming every facility is identical."
      ],
      ["Sri Raama in Hyderabad: compare the six campus profiles","Sri Raama publishes day-college profiles for Kukatpally, Mehdipatnam and Gudimalkapur, day and semi-residential study in Nizampet, and separate boys and girls residential profiles in Miyapur. The published campus directory is the starting point for comparing addresses and study formats; confirm the physical entrance and current arrangements before visiting."],
      ["MPC, BiPC, MEC and CEC: match the stream to the student","MPC provides a mathematics and physical-science foundation for engineering-oriented study, while BiPC provides a biology and physical-science foundation for medicine and life sciences. MEC and CEC offer different combinations of mathematics, economics, commerce and civics. Sri Raama lists all four streams; check the intended degree’s eligibility before selecting one."],
      ["Read Sri Raama’s historical results in context","Sri Raama’s published 2025 prospectus includes selected 2024 Intermediate Public Examination results. Examples include 990 out of 1000 in Senior MPC, 467 out of 470 in Junior MPC and 437 out of 440 in Junior BiPC. These are selected historical results, not a current-year ranking or a college-wide success rate. Review the achievements page for the evidence and ask for current cohort-level information."],
      ["A practical comparison method for Hyderabad parents","For each college, record the current affiliation and campus code, the intended stream, teacher availability, board and entrance assessment routines, the actual commute, total written fees and evidence of student support. Mark each item as confirmed, pending or unsuitable. Use the same criteria for Sri Raama and other institutions; a prominent rank or a short commute should not outweigh a poor academic fit."],
      [
        "Visit before choosing",
        "Meet the academic team, inspect classrooms, discuss the student’s timetable and request written information on the applicable charges and admission process."
      ]
    ],
    [
      [
        "Which is the best junior college in Hyderabad?",
        "There is no universal best college. Compare current affiliation, subjects, results, faculty, student support, travel and accommodation for the individual student."
      ],
      [
        "Can I combine Intermediate with entrance preparation?",
        "Yes, integrated programmes combine Intermediate subjects with entrance-oriented preparation. Check the specific exam pathway and timetable."
      ]
    ],
    [
      "campuses/",
      "programmes/",
      "achievements/",
      "residential-junior-colleges-in-hyderabad/",
      "integrated-junior-colleges-in-hyderabad/",
      "guides/choosing-a-junior-college/",
      "learning-methodology/",
      "programmes/jee/",
      "programmes/neet/"
    ]
  ],
  [
    "residential-junior-colleges-in-hyderabad",
    "Residential junior colleges in Hyderabad: hostel guide",
    "Residential junior colleges in Hyderabad",
    "Explore hostel and boarding considerations for Intermediate MPC, BiPC and integrated preparation in Hyderabad, including routines, wellbeing and campus visits.",
    "A residential junior college can reduce daily travel and provide a structured study environment. Choose a campus only after checking accommodation, supervision, meals, academic support and the student’s readiness to live away from home.",
    [
      [
        "Assess the hostel, not just the classroom",
        "Visit the accommodation, ask about room allocation, sanitation, food, drinking water, staff supervision and access to medical support. Confirm the arrangements for boys or girls at the specific campus."
      ],
      [
        "Understand the daily routine",
        "Request a sample schedule covering lessons, independent study, meals, recreation and sleep. Ask who helps students when they struggle with a subject or need emotional support."
      ],
      [
        "Plan family contact and travel",
        "Discuss visiting hours, parent updates, leave arrangements and the journey from your hometown. Agree on a realistic plan for emergencies and holidays."
      ],
      [
        "Compare the complete cost",
        "Ask for a written breakdown of tuition, accommodation, meals, study materials and any other charges, including the applicable refund terms."
      ]
    ],
    [
      [
        "Are all campuses residential?",
        "Study and accommodation formats can vary. Confirm the chosen campus’s current arrangements directly with admissions."
      ],
      [
        "Can students from outside Hyderabad apply?",
        "Families from other districts can discuss residential options and eligibility with admissions before arranging a visit."
      ]
    ],
    [
      "campuses/",
      "campus-life/",
      "junior-colleges-in-telangana/",
      "guides/residential-vs-day-scholar/",
      "programmes/mpc/",
      "programmes/bipc/",
      "campuses/miyapur-ac/",
      "campuses/miyapur-girls/"
    ]
  ],
  [
    "integrated-junior-colleges-in-hyderabad",
    "Integrated junior colleges in Hyderabad: JEE, NEET and EAPCET",
    "Integrated Intermediate colleges in Hyderabad",
    "Compare Intermediate with JEE Main and Advanced, NEET UG and TG/AP EAPCET preparation, including subject alignment and assessment.",
    "An integrated junior college coordinates Intermediate studies with competitive-examination preparation. The right choice depends on the student’s subject stream, target examination and ability to manage the workload.",
    [
      [
        "Engineering pathway",
        "MPC develops mathematics, physics and chemistry foundations. Compare JEE Main and Advanced or TG/AP EAPCET preparation, including problem-solving practice and exam-specific assessment."
      ],
      [
        "Medical pathway",
        "BiPC emphasises biology, physics and chemistry. For NEET UG, examine conceptual instruction, biology revision, question practice and the process for correcting mistakes."
      ],
      [
        "Intermediate examinations matter",
        "Ask how the timetable protects board-examination preparation as well as entrance practice. Request a sample academic calendar and find out how feedback is shared with families."
      ],
      ["Compare IIT-JEE Main and Advanced preparation","For MPC students aiming for engineering, distinguish board-oriented written practice from JEE-style numerical reasoning, timed practice and multi-step problem solving. Ask for a sample schedule that shows time for both exams and a worked example of how a teacher diagnoses a recurring error. JEE Advanced eligibility must be checked independently against the applicable official rules."],
      ["Compare NEET UG preparation with BiPC","For medical aspirants, compare how the programme supports Botany and Zoology revision as well as Physics and Chemistry problem solving. Ask how mock-test errors are classified, whether weak concepts are revisited and how written Intermediate assessments are accommodated. A high mock-test score alone does not establish readiness for medical admission."],
      ["Evaluate evidence from the institution","Sri Raama lists integrated MPC with JEE and BiPC with NEET pathways. Its learning-methodology and historical achievements pages provide institution-published background on teaching and selected outcomes. Use these as a starting point, then request the actual batch timetable, faculty details and current results for the campus under consideration. No college can guarantee an entrance rank."],
      [
        "Evaluate academic fit",
        "A demanding programme is not automatically better. Ask about foundation support, doubt-clearing, manageable study hours and whether students can receive help when their performance changes."
      ]
    ],
    [
      [
        "Is integrated coaching the same for JEE and NEET?",
        "No. The subject combinations and examination preparation differ. Choose the programme suited to the student’s intended pathway."
      ],
      [
        "Does an integrated programme guarantee a rank?",
        "No. Compare teaching, practice and support alongside verified past achievements."
      ]
    ],
    [
      "programmes/jee/",
      "programmes/neet/",
      "programmes/eapcet/",
      "programmes/mpc/",
      "programmes/bipc/",
      "learning-methodology/",
      "achievements/"
    ]
  ],
  [
    "junior-colleges-in-telangana",
    "Best Intermediate and junior colleges in Telangana: comparison guide",
    "How to choose the best Intermediate college in Telangana",
    "Compare Intermediate and junior colleges across Telangana, including day study near home and Hyderabad residential options, streams, student support and admission visits.",
    "Families across Telangana can compare local day-scholar colleges with Hyderabad residential options. The decision should account for the chosen stream, travel, total cost, student wellbeing and academic support.",
    [
      [
        "Compare local and Hyderabad options",
        "Begin with the student’s goals and preferred stream. Compare a college near home against a residential option in Hyderabad using the same academic and wellbeing criteria."
      ],
      [
        "Plan travel from your district",
        "Families from places such as Warangal, Karimnagar, Nizamabad, Khammam, Nalgonda and Mahabubnagar should plan the route, visit frequency and emergency arrangements. These are student origins, not Sri Raama campus locations."
      ],
      [
        "Verify current college details",
        "Check current board affiliation and the specific campus address. Confirm the subjects, accommodation and admission arrangements with the institution before travelling."
      ],
      ["Compare Intermediate options across Telangana on equal terms","Families in Telangana should compare the exact college and campus, not only a chain’s overall reputation. Ask whether board affiliation and the published academic results refer to that location, year and stream. For integrated JEE or NEET study, check the workload and student support against a suitable local alternative."],
      ["When Hyderabad may be a practical option","Sri Raama’s six published campus profiles are in Hyderabad. Students who cannot reasonably commute from another district can explore the separate boys and girls residential profiles in Miyapur, subject to current eligibility and accommodation confirmation. The other districts mentioned here are student origins, not Sri Raama branches."],
      ["Compare the full academic-year commitment","Set out the cost of tuition, entrance preparation if separately charged, accommodation or daily travel, meals, materials and travel home. Alongside this, compare how each arrangement affects sleep, revision, communication with parents and access to help. Request the current written charges and admission requirements before making a commitment."],
      [
        "Make a campus shortlist",
        "Use the Hyderabad campus directory to select actual locations and ask for a visit. Compare the student’s daily schedule and the practical implications of living away from family."
      ]
    ],
    [
      [
        "Does Sri Raama have a campus in every Telangana district?",
        "The campus directory identifies the published Hyderabad locations. Families from other districts can enquire about suitable study arrangements."
      ],
      [
        "Should I choose a hostel or study near home?",
        "Compare travel time, academic support, independence, wellbeing and total cost with the student before deciding."
      ]
    ],
    [
      "campuses/",
      "residential-junior-colleges-in-hyderabad/",
      "guides/residential-vs-day-scholar/",
      "junior-colleges-in-hyderabad/",
      "integrated-junior-colleges-in-hyderabad/",
      "programmes/",
      "achievements/"
    ]
  ],
  [
    "intermediate-admissions",
    "Intermediate admissions after Class 10 in Hyderabad",
    "Intermediate admissions after Class 10",
    "Understand how to shortlist Intermediate streams, prepare for admission enquiries and verify current eligibility, documents, fees and timelines.",
    "Start by choosing a suitable Intermediate stream, then shortlist colleges and check the applicable admission schedule, eligibility and campus arrangements. Confirm current-year details before making any payment.",
    [
      [
        "Choose a stream",
        "Compare MPC, BiPC, MEC and CEC based on interests, subject strengths and future study goals. Explore integrated examination preparation if it fits the student’s plans."
      ],
      [
        "Prepare for the admission conversation",
        "Keep Class 10 results and school records available for reference. Ask the college for its current required documents, eligibility, admission schedule and process; requirements may change."
      ],
      [
        "Request a clear written fee breakdown",
        "Confirm tuition, any entrance preparation charges, study materials, transport or hostel charges and refund terms before paying. Ask which charges apply to the selected programme and campus."
      ],
      [
        "Arrange a campus visit",
        "Discuss the academic timetable, student support, residential or day-scholar arrangements and contact details. Follow the applicable board admission schedule."
      ]
    ],
    [
      [
        "When do Intermediate admissions open?",
        "Dates vary by academic year and applicable board notifications. Confirm the current schedule with the board and admissions team."
      ],
      [
        "How do I enquire at Sri Raama?",
        "Explore the programme and campus pages, then use the admission guidance page to find the current contact route."
      ]
    ],
    [
      "programmes/",
      "campuses/",
      "guides/mpc-vs-bipc/",
      "guides/choosing-a-junior-college/"
    ]
  ],
  [
    "guides/choosing-a-junior-college",
    "How to choose a junior college after Class 10",
    "How to choose a junior college",
    "Use a practical college comparison checklist covering academic results, affiliation, faculty, campus visits, study support and cost.",
    "Compare colleges with a consistent checklist and include the student in the decision. Give priority to verified information and the learning environment rather than advertised rank totals alone.",
    [
      [
        "Academic evidence checklist",
        "Ask about board affiliation, subject combinations, teaching experience, the year and context of reported results, assessment frequency and support for students who need extra help."
      ],
      [
        "Student experience checklist",
        "Ask the student to describe what helps them learn. Observe classroom facilities, ask about doubt resolution and feedback, and compare opportunities for rest and independent study."
      ],
      [
        "Practical checklist",
        "Record travel time, accommodation arrangements, total fees, payment terms and parent communication. Ask for written confirmation rather than relying on verbal promises."
      ],
      [
        "Make the final comparison",
        "For each shortlisted college, mark each criterion as confirmed, unclear or unsuitable. Resolve the unclear items with the campus before making a decision."
      ]
    ],
    [
      [
        "Are rank-holder photos enough to choose a college?",
        "No. They provide one kind of evidence. Also investigate teaching, academic support, affiliation and student wellbeing."
      ],
      [
        "What should I ask on a college visit?",
        "Request a timetable, current fee breakdown, programme information, student support arrangements and the specific campus’s facilities."
      ]
    ],
    [
      "junior-colleges-in-hyderabad/",
      "achievements/",
      "learning-methodology/",
      "campuses/",
      "intermediate-admissions/"
    ]
  ],
  [
    "guides/mpc-vs-bipc",
    "MPC vs BiPC after Class 10: subjects and pathways",
    "MPC vs BiPC: choosing your Intermediate stream",
    "Compare mathematics and biology streams after Class 10, typical engineering and medical pathways, and questions to ask before choosing.",
    "MPC includes mathematics, physics and chemistry; BiPC includes biology, physics and chemistry. Choose using genuine subject interests and the eligibility requirements of the courses the student may pursue later.",
    [
      [
        "When MPC may fit",
        "Students who enjoy mathematical reasoning, quantitative problems and physical science may explore MPC and engineering-related pathways. Check the entry requirements of intended degree programmes."
      ],
      [
        "When BiPC may fit",
        "Students interested in living systems, health and biological science may explore BiPC and medical or life-science pathways. Check the relevant entrance and degree eligibility requirements."
      ],
      [
        "Compare the work, not just the career label",
        "Try a few representative mathematics and biology topics, discuss recent school performance and consider which subject the student enjoys studying independently."
      ],
      [
        "Keep the choice informed",
        "Speak with a subject teacher and counsellor. Verify current eligibility for JEE, NEET and other intended examinations from the relevant official information before finalising a stream."
      ]
    ],
    [
      [
        "Is MPC harder than BiPC?",
        "Difficulty depends on the student’s strengths and interests; both require sustained study of physics and chemistry."
      ],
      [
        "Can I choose only on the basis of a future salary?",
        "Career prospects matter, but subject interest, aptitude, eligibility and willingness to learn are equally important."
      ]
    ],
    [
      "programmes/mpc/",
      "programmes/bipc/",
      "programmes/jee/",
      "programmes/neet/",
      "intermediate-admissions/"
    ]
  ],
  [
    "guides/residential-vs-day-scholar",
    "Residential vs day-scholar junior colleges: comparison",
    "Residential or day scholar?",
    "Compare hostel and day-scholar Intermediate study by travel, routine, family support, independence, cost and wellbeing.",
    "Residential study may suit students who need to relocate or prefer a structured environment. Day-scholar study may suit students with manageable travel and a supportive home routine. Neither is automatically superior.",
    [
      [
        "Compare travel and time",
        "Estimate the actual daily door-to-door commute for day study. For residential study, consider travel home, family visits and time needed to settle into hostel life."
      ],
      [
        "Compare study support",
        "Ask how supervised study and doubt clarification work in each format. Discuss where the student concentrates best and how they will maintain a healthy daily routine."
      ],
      [
        "Compare independence and wellbeing",
        "Discuss sleep, meals, privacy, friendships, medical support and whom the student can approach if they need help. Include the student’s preference."
      ],
      [
        "Compare total cost and arrangements",
        "Ask for written details on tuition, transport or accommodation, meals and other charges. Visit the proposed campus and, if applicable, its residential facilities."
      ]
    ],
    [
      [
        "Is residential college better for entrance preparation?",
        "Not necessarily. Teaching, study habits, support and a sustainable routine matter in either format."
      ],
      [
        "How do I know which format is available?",
        "Check the individual campus page and confirm the current arrangements with admissions."
      ]
    ],
    [
      "residential-junior-colleges-in-hyderabad/",
      "campus-life/",
      "campuses/",
      "junior-colleges-in-telangana/"
    ]
  ]
];
export const discoveryRoutes=Object.freeze(data.map(([slug,title,h1,description,answer,sections,questions,links])=>{
 const path=base+slug+'/',regional=regionalGuides.find(g=>g.path===path);
 const campusLinks=regional?(regional.region==='Hyderabad'?neighbourhoodTargets:neighbourhoodTargets.filter(c=>c.slug.startsWith('miyapur-'))).map(c=>c.path):[];
 return {path,title:title+' | Sri Raama',h1,description,answer,sections,questions:regional?[...questions,...regional.additionalQuestions]:questions,links:[...new Set([...links.map(s=>base+s),...campusLinks])],indexable:true,hold:null};
}));
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
const a=(href,label,cls='')=>'<a href="'+esc(href)+'"'+(cls?' class="'+esc(cls)+'"':'')+'>'+esc(label)+'</a>';
const p=s=>'<p>'+esc(s)+'</p>';
const label=path=>discoveryRoutes.find(r=>r.path===path)?.h1??neighbourhoodTargets.find(c=>c.path===path)?.name??({'campuses/':'Explore Sri Raama campuses','programmes/':'Explore academic programmes','achievements/':'Student achievements','campus-life/':'Campus life','learning-methodology/':'Teaching and learning','programmes/mpc/':'MPC Intermediate','programmes/bipc/':'BiPC Intermediate','programmes/jee/':'JEE Main & Advanced','programmes/neet/':'NEET UG','programmes/eapcet/':'TG/AP EAPCET','campuses/miyapur-ac/':'Miyapur Boys A/C Residential Campus','campuses/miyapur-girls/':'Miyapur Girls Residential Campus'}[path.slice(base.length)]??'Explore Sri Raama');
const section=(title,content)=>'<section class="content-section"><div class="section-heading"><h2>'+esc(title)+'</h2></div>'+content+'</section>';
export function discoveryContact(route){
 assert.ok(discoveryRoutes.includes(route),'Unknown discovery route');
 const context=contactContext('/sri-rama/apply/');
 const draft=contactEmail(context);
 return {phone:'tel:'+context.phone,email:draft+encodeURIComponent('\r\nGuide viewed: '+route.h1)};
}
export function renderDiscovery(route,header,footer){
 const url=origin+route.path, siteId=origin+'/#website',publisherId='https://tinystepslearning.com/#organization',institutionId=origin+base+'#institution',graph={'@context':'https://schema.org','@graph':[{'@type':'Organization','@id':publisherId,name:'Tiny Steps Learning',url:'https://tinystepslearning.com/'},{'@type':'WebSite','@id':siteId,name:'Tiny Steps Admissions',url:origin+'/',inLanguage:'en-IN',publisher:{'@id':publisherId}},{'@type':'EducationalOrganization','@id':institutionId,name:'Sri Raama Educational Institutions',url:origin+base},{'@type':'WebPage','@id':url+'#page',url,name:route.title,description:route.description,inLanguage:'en-IN',isPartOf:{'@id':siteId},about:{'@id':institutionId},publisher:{'@id':publisherId},breadcrumb:{'@id':url+'#breadcrumbs'}},{'@type':'BreadcrumbList','@id':url+'#breadcrumbs',itemListElement:[{ '@type':'ListItem',position:1,name:'Admissions',item:origin+'/'},{'@type':'ListItem',position:2,name:'Sri Raama',item:origin+base},{'@type':'ListItem',position:3,name:route.h1,item:url}]}]};
 const head='<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(route.title)+'</title><meta name="description" content="'+esc(route.description)+'"><meta name="robots" content="index,follow"><link rel="canonical" href="'+url+'"><meta property="og:title" content="'+esc(route.title)+'"><meta property="og:description" content="'+esc(route.description)+'"><meta property="og:url" content="'+url+'"><meta property="og:type" content="website"><script type="application/ld+json">'+JSON.stringify(graph).replaceAll('<','\\u003c')+'</script><link rel="stylesheet" href="/assets/site.css">';
 const links='<div class="cards">'+route.links.map(path=>'<article><h3>'+a(path,label(path))+'</h3></article>').join('')+'</div>';
 const contact=discoveryContact(route);
 const body='<a class="skip" href="#content">Skip to content</a>'+header+'<nav class="breadcrumbs" aria-label="Breadcrumb"><ol><li>'+a('/','Admissions')+'</li><li>'+a(base,'Sri Raama')+'</li><li><span aria-current="page">'+esc(route.h1)+'</span></li></ol></nav><main id="content"><div class="hero"><div class="wrap"><div class="hero-copy"><p class="eyebrow">Sri Raama · College discovery</p><h1>'+esc(route.h1)+'</h1>'+p(route.answer)+'<div class="hero-actions">'+a(base+'campuses/','Explore campuses','action')+a(base+'apply/','Admission guidance','action secondary')+'</div></div></div></div><div class="wrap content">'+route.sections.map(([h,t])=>section(h,p(t))).join('')+section('Frequently asked questions',route.questions.map(([q,t])=>'<article><h3>'+esc(q)+'</h3>'+p(t)+'</article>').join(''))+section('Explore Sri Raama and related guidance',links)+section('Discuss your next step',p('Confirm the current programme, campus and admission arrangements with Sri Raama before making a decision.')+'<div class="hero-actions">'+a(base+'apply/','Admission guidance','action')+a(contact.phone,'Call admissions','action secondary')+a(contact.email,'Prepare email enquiry','action secondary')+'</div>'+p('The email opens a draft in your mail app. Nothing is sent by this website.'))+'</div></main>'+footer;
 return '<!doctype html><html lang="en-IN"><head>'+head+'</head><body class="page-guide">'+body+'</body></html>';
}
const file=path=>path.slice(1)+'index.html';
export function publishDiscovery(out,existingRoutes,xml){
 const known=new Set(existingRoutes.filter(r=>r.indexable).map(r=>r.path));
 const paths=new Set(discoveryRoutes.map(r=>r.path));
 assert.equal(paths.size,discoveryRoutes.length);
 const read=path=>readFileSync(resolve(out,file(path)),'utf8');
 const shell=read(base),header=shell.match(/<header\b[\s\S]*?<\/header>/)?.[0],footer=shell.match(/<footer\b[\s\S]*?<\/footer>/)?.[0];
 assert.ok(header&&footer,'Institutional shell missing');
 for(const r of discoveryRoutes){
  assert.ok(!known.has(r.path)&&!existsSync(resolve(out,file(r.path))),r.path);
  assert.ok(r.links.every(path=>known.has(path)||paths.has(path)),r.path+' invalid related link');
  const dest=resolve(out,file(r.path));mkdirSync(dirname(dest),{recursive:true});writeFileSync(dest,renderDiscovery(r,header,footer),{flag:'wx'});
 }
 // Contextual links, not additional primary-nav entries or competing sitemaps.
 const inbound=[
 [base,[0,1,2,3,4]],
 [base+'programmes/',[2,4,6]],
 [base+'campuses/',[0,1,3,7]],
 [base+'apply/',[4,5,6]],
 [base+'campus-life/',[1,7]],
 [base+'programmes/mpc/',[2,6]],
 [base+'programmes/bipc/',[2,6]],
 [base+'programmes/jee/',[2,6]],
 [base+'programmes/neet/',[2,6]],
 [base+'programmes/eapcet/',[2,4]],
 [base+'campuses/miyapur-ac/',[1,3,7]],
 [base+'campuses/miyapur-girls/',[1,3,7]]
 ];
 for(const [path,indices] of inbound){
  assert.ok(known.has(path),path);
  const html=read(path);assert.equal(html.split('</main>').length,2,path);
  const block='<div class="wrap content" id="college-discovery">'+section('College selection and admission guides','<div class="cards">'+indices.map(i=>'<article><h3>'+a(discoveryRoutes[i].path,discoveryRoutes[i].h1)+'</h3></article>').join('')+'</div>')+'</div>';
  writeFileSync(resolve(out,file(path)),html.replace('</main>',()=>block+'</main>'));
 }
 assert.equal(xml.split('</urlset>').length,2);
 const sitemap=xml.replace('</urlset>',()=>discoveryRoutes.map(r=>'<url><loc>'+origin+r.path+'</loc></url>').join('\n')+'\n</urlset>');
 return {sitemap,files:discoveryRoutes.map(r=>file(r.path)),routes:discoveryRoutes.map(({path,indexable,hold})=>({path,indexable,hold}))};
}
