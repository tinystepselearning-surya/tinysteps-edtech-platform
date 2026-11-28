// Page-by-page editorial extraction of the 2023 and 2025 institution-published brochures.
// Historical observations, never a live offering, seat count, current result or facility guarantee.
export const brochureRoutes=Object.freeze([
 {slug:'digital-learning',kind:'digital-learning',title:'Tablet-enabled learning and assessment',description:'Explore Sri Raama’s published tablet-based subject resources, progressive questions, online exam preparation and regular digital assessments.'},
 {slug:'special-programmes',kind:'special-programmes',title:'Integrated and specialist programmes',description:'Discover Sri Raama’s published integrated JEE, NEET, CA and CLAT pathways, specialist study formats and entrance coaching options.'},
 {slug:'campus-life',kind:'campus-life',title:'Campus life and residential learning',description:'Explore the institution’s published residential support, student wellbeing, study environment and family communication practices.'},
 {slug:'brochures',kind:'brochures',title:'Academic brochures and historical records',description:'Read the 2023 and 2025 Sri Raama brochure highlights in accessible digital form, with programme, campus and achievement information.'}
]);
export const integratedStreams=Object.freeze([
 {name:'MPC + JEE',route:'jee',purpose:'Engineering entrance preparation alongside intermediate studies.'},
 {name:'BiPC + NEET',route:'neet',purpose:'Medical entrance preparation alongside intermediate studies.'},
 {name:'MEC + CA',route:'mec',purpose:'Mathematics, economics and commerce with a chartered accountancy pathway.'},
 {name:'CEC + CLAT',route:'cec',purpose:'Commerce, economics and civics with a law entrance pathway.'}
]);
export const specialistBatches=Object.freeze([
 {stream:'MPC',name:'JEEth-40',format:'A/C'},
 {stream:'MPC',name:'JEEth-60',format:'Semi-A/C'},
 {stream:'MPC',name:'NEO SPARK',format:'Non-A/C'},
 {stream:'BiPC',name:'NEET-40',format:'A/C'},
 {stream:'BiPC',name:'NEET-60',format:'Semi-A/C'},
 {stream:'MEC / CEC',name:'CA & CLAT',format:'Not specified'}
]);
export const coachingFormats=Object.freeze([
 {exam:'NEET',format:'Long-term and short-term'},
 {exam:'IIT-JEE',format:'Long-term and short-term'},
 {exam:'EAPCET',format:'Short-term'}
]);
export const academicRhythm=Object.freeze([
 {title:'Senior subject guidance',text:'Concept lessons, study hours and doubt-clearing classes guided by senior faculty.'},
 {title:'Consistent assessment',text:'Daily subject-specific worksheets and assignments, with daily, weekly and monthly tests.'},
 {title:'Learning support',text:'Limited intake, individual attention, regular counselling and motivation are stated priorities.'},
 {title:'Technology-assisted practice',text:'Digital classrooms and coaching aligned with the online examination format; tablet practice complements classroom instruction.'}
]);
export const residentialFeatures=Object.freeze([
 {title:'A supportive living environment',text:'Care staff and a home-like atmosphere designed to ease homesickness.'},
 {title:'Meals and daily needs',text:'The brochure emphasises tasty, hygienic meals, snacks, mineral water and hot water.'},
 {title:'Student safety and health',text:'Continuous security, CCTV monitoring and access to medical services.'},
 {title:'Wellbeing and family connection',text:'Parent interaction, daily indoor games and weekly outdoor games for physical wellbeing and stress relief.'}
]);
export const ipeResults=Object.freeze([
 {edition:2023,year:'2023 brochure',rows:[['Junior MPC',466,470],['Junior BiPC',433,440],['Senior MPC',987,1000],['Senior BiPC',987,1000]]},
 {edition:2025,year:'2024 IPE',rows:[['Junior MPC',467,470],['Junior BiPC',437,440],['Junior MEC',489,500],['Junior CEC',477,500],['Senior MPC',990,1000],['Senior BiPC',987,1000]]}
]);
export const destinationExamples=Object.freeze([
 {edition:2023,engineering:['IIT Kharagpur','IIT Dhanbad','NIT Jamshedpur','JNTU','Kakatiya University','CBIT'],medical:['Gandhi Medical College','Osmania Medical College','Kakatiya Medical College','RIMS Adilabad','Government Medical College Mahabubnagar']},
 {edition:2025,engineering:['IIT Roorkee','IIT Kharagpur','IIT Dhanbad','NIT Jamshedpur','JNTU Hyderabad','JNTU Sultanpur','CBIT','BVRIT'],medical:['Government Medical College Mahabubabad','Government Medical College Mahabubnagar','Government Medical College Suryapet','Government Medical College Mancherial','Government Medical College Sangareddy','Government Medical College Nalgonda']}
]);
export const photoSlots=Object.freeze([
 {id:'founder-vijay-vardhan',type:'portrait',label:'V. Vijay Vardhan'},
 {id:'academic-director-hari-prasad',type:'portrait',label:'K. Hari Prasad'},
 ...['kukatpally','nizampet','mehdipatnam','miyapur-ac','gokul-non-ac','gokul-ac','gokul-semi-ac','miyapur-girls','gudimalkapur'].map(slug=>({id:'campus-'+slug,type:'campus',label:slug}))
]);
export const brochureCoverage=Object.freeze([
 {edition:2023,panels:[{page:1,topics:'Entrance preparation, academic schedule, digital resources, residential support, specialist batches, all nine campus labels, corporate office and integrated streams.'},{page:2,topics:'Founder and academic director, technology-based coaching, illustrated engineering and medical destinations, intermediate marks.'}]},
 {edition:2025,panels:[{page:1,topics:'2024 engineering destinations, seven pictured campus entries, integrated streams, coaching durations and corporate office.'},{page:2,topics:'Leadership philosophy, reasons to choose the institution, tablet-supported preparation, 2024 intermediate marks and medical destinations.'}]}
]);

// Specific digital learning claims, with precise source locations. Do not imply the historical library is currently available through this site.
export const digitalLearning=Object.freeze([
 {id:'subject-library',title:'Four-subject digital study library',text:'Mathematics, Physics, Chemistry and Biology resources on tablets, including study material, multiple-choice practice and PDF question material.',edition:2023,page:2},
 {id:'question-library',title:'An extensive practice collection',text:'The 2023 brochure describes more than two lakh question bits in PDF resources for student practice. This is a historical published library claim, not a verified current count or a count of unique questions.',edition:2023,page:2},
 {id:'progressive-questions',title:'Level 1, Level 2 and Level 3 practice',text:'The brochure describes website-based questions and answers at three difficulty levels across Mathematics, Physics, Chemistry and Biology, to build online examination familiarity.',edition:2023,page:1},
 {id:'online-exam',title:'Preparing for computer-based entrance exams',text:'Tablet coaching is presented as preparation for JEE Main, JEE Advanced, EAMCET (now TG EAPCET in Telangana) and BITS entrance examinations.',edition:2023,page:2},
 {id:'weekly-monthly',title:'Weekly and monthly tablet tests',text:'The tablet system is described as supporting regular weekly and monthly assessments alongside classroom preparation.',edition:2023,page:2},
 {id:'grand-tests',title:'Grand tests for examination readiness',text:'Model entrance examinations and grand tests are used to help students experience the online examination format.',edition:2023,page:2},
 {id:'continuity',title:'Classroom teaching and digital practice together',text:'The 2025 brochure again describes tablet-based coaching for online competitive examinations as a reason to choose Sri Raama.',edition:2025,page:2}
]);
export const academicBenefits=Object.freeze([
 {title:'Learn with clarity',text:'Use the teacher’s explanation to make sense of the underlying principle before revisiting subject resources.'},
 {title:'Progress through application',text:'Work from introductory questions towards more demanding problems; review why each answer is correct.'},
 {title:'Practise examination technique',text:'Use exam-style questions to strengthen accuracy, speed and familiarity with the digital test environment.'},
 {title:'Learn from mistakes',text:'Review incorrect answers and take unresolved questions back to the subject teacher.'}
]);
export const foundationFocus=Object.freeze([
 {title:'Recognise every learner’s potential',text:'The founding message in the 2025 brochure describes prior experience in established colleges and a commitment to help ordinary students as well as high achievers succeed.'},
 {title:'Skills for life beyond examinations',text:'The 2023 academic director message connects success skills with future employment, entrepreneurship and the ability to establish and manage a business.'},
 {title:'Academic and personal growth',text:'The institution aims to recognise individual talents and abilities and strengthen them through focused attention and coaching.'}
]);
export const brochureReasons=Object.freeze([
 {id:'experience',reason:'Experienced education leadership',disposition:'covered',route:'about-us'},
 {id:'coaching',reason:'Quality coaching',disposition:'covered',route:'learning-methodology'},
 {id:'programmes',reason:'Purposeful academic programmes',disposition:'covered',route:'special-programmes'},
 {id:'faculty',reason:'Experienced expert faculty',disposition:'covered',route:'learning-methodology'},
 {id:'individual',reason:'Attention to individual students',disposition:'covered',route:'learning-methodology'},
 {id:'curriculum',reason:'Curriculum aligned to competitive examinations',disposition:'covered',route:'learning-methodology'},
 {id:'tablet',reason:'Tablet-based online examination coaching',disposition:'covered',route:'digital-learning'},
 {id:'medical-ratio',reason:'Published medical-seat ratio',disposition:'held-unverified-denominator'},
 {id:'iit-success',reason:'Published IIT-seat success comparison',disposition:'held-unverified-comparator'},
 {id:'hostel',reason:'Home-like residential environment',disposition:'covered',route:'campus-life'}
]);
// Score distributions of the entries pictured in the IPE panels, not all enrolled students.
export const displayedScores=Object.freeze([
 {edition:2023,year:'2023 brochure',rows:[['Junior MPC','466 × 2; 465; 464'],['Junior BiPC','433; 432; 431'],['Senior MPC','987'],['Senior BiPC','987; 978']]},
 {edition:2025,year:'2024 IPE panel',rows:[['Junior MPC','467 × 6; 466 × 4; 465 × 7; 464 × 2'],['Junior BiPC','437; 436; 435 × 2; 434; 433 × 3; 432 × 2; 431; 430 × 2'],['Junior MEC','489; 482 × 2; 476; 473'],['Junior CEC','477'],['Senior MPC','990; 982; 980'],['Senior BiPC','987; 980']]}
]);
export const corporateOffice=Object.freeze({address:'Plots 130–131, Gate 3, beside Bajaj Electronics, opposite APR Logistics, Mathrusree Nagar, Miyapur, Hyderabad, Telangana, India',phones:Object.freeze(['+918184981234','+918184991234'])});
