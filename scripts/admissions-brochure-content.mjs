// Page-by-page editorial extraction of the 2023 and 2025 institution-published brochures.
// Historical observations, never a live offering, seat count, current result or facility guarantee.
export const brochureRoutes=Object.freeze([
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
 {title:'Senior subject guidance',text:'Concept lessons, supervised study, workshops and doubt clarification with experienced faculty.'},
 {title:'Consistent assessment',text:'Daily assignments and daily, weekly and monthly tests.'},
 {title:'Learning support',text:'Individual attention, counselling and motivation.'},
 {title:'Technology-assisted practice',text:'Digital classrooms, tablet-based materials and computer-based examination practice.'}
]);
export const residentialFeatures=Object.freeze([
 {title:'A supportive living environment',text:'Residential care staff and a home-like atmosphere.'},
 {title:'Meals and daily needs',text:'Meals, snacks, mineral water and hot water.'},
 {title:'Student safety and health',text:'Security, CCTV monitoring and access to medical services.'},
 {title:'Wellbeing and family connection',text:'Parent interaction, indoor activities daily and outdoor activities weekly.'}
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
