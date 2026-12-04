// Search intent mapping, not measured rankings or physical proximity calculations.
import assert from 'node:assert/strict';
import {campusPublicationEvidence} from './admissions-campus-publication.mjs';
import {campusContacts} from './admissions-public-content.mjs';
import {migrateUrl} from './admissions-sri-raama-public-migration.mjs';
const base='/sri-raama/';
export const regionalGuides=Object.freeze([
 {path:base+'junior-colleges-in-hyderabad/',region:'Hyderabad',queries:['best intermediate colleges in Hyderabad','best junior colleges in Hyderabad'],additionalQuestions:[
 ['What should I compare when searching for the best Intermediate colleges in Hyderabad?','Shortlist colleges using current affiliation, the intended stream, academic evidence, feedback, student support and total cost. Visit the actual campus and compare the day or residential timetable.'],
 ['Which areas of Hyderabad have Sri Raama day-college options?','Explore the Kukatpally, Mehdipatnam and Gudimalkapur day campuses, and the day and semi-residential Nizampet campus. Use the published addresses to compare travel at class hours.'],
 ['How can I compare junior colleges near me in Kukatpally or Nizampet?','Compare the actual Vivek Nagar and Mitra Hills locations with your own journey. Families considering KPHB, Moosapet, Bachupally, Pragathi Nagar or Hydernagar can start with these campus profiles. Confirm current entrance and schedule before visiting.'],
 ['What residential Intermediate options can families explore in Miyapur?','Sri Raama has separate boys A/C and girls residential campuses in Mathrusree Nagar and on Calvary Road. Discuss accommodation, eligibility, academic schedule and student support at the chosen campus.'],
 ['How should Hyderabad students compare MPC colleges with JEE or EAPCET preparation?','Check how Mathematics, Physics and Chemistry are taught, how board writing is coordinated with entrance practice, and how errors and doubts are addressed. Verify the current examination syllabus and timetable.'],
 ['What matters when choosing a BiPC junior college for NEET in Hyderabad?','Compare Biology explanations, Physics and Chemistry numerical practice, board preparation and feedback. Ask how the daily routine supports regular revision and sufficient rest.'],
 ['How should families compare Intermediate colleges offering MEC or CEC?','Consider the actual subject combination and future degree requirements. MEC includes Mathematics, Economics and Commerce; CEC includes Commerce, Economics and Civics. Ask for the current schedule and learning approach.'],
 ['Can I compare the fees and campus facilities before applying?','Request written academic and accommodation charges, if relevant, and visit the shortlisted campuses. Confirm what is included and the applicable academic year before paying.']
 ]},
 {path:base+'junior-colleges-in-telangana/',region:'Telangana',queries:['best intermediate colleges in Telangana','best junior colleges in Telangana'],additionalQuestions:[
 ['How can I shortlist the best Intermediate colleges in Telangana after Class 10?','Compare the intended stream, current board affiliation, academic support, evidence of results, wellbeing, travel or accommodation and total cost. Include the student in the decision rather than relying on an advertisement.'],
 ['What should Telangana families check when comparing the best junior colleges?','Use the same evidence checklist for every shortlisted college: current affiliation, subjects, teacher support, daily schedule, past results with year and exam context, and written fees.'],
 ['Can students from Warangal or Karimnagar consider a residential college in Hyderabad?','Families can enquire about the Miyapur residential campus appropriate to their student. Confirm admission eligibility, accommodation and parent contact arrangements before planning travel.'],
 ['What should families from Nizamabad or Khammam consider before choosing residential Intermediate?','Compare the support available near home with the actual Hyderabad accommodation and academic routine. Plan travel, family contact, healthcare and emergency arrangements.'],
 ['How can families from Nalgonda or Mahabubnagar compare college costs?','Compare total written tuition, accommodation or commuting costs, meals and additional charges for the intended academic year. Include realistic travel home and visitor arrangements.'],
 ['Which Sri Raama campus locations can Telangana families visit?','All six active campus profiles are in Hyderabad: Kukatpally, Nizampet, Mehdipatnam, Gudimalkapur and two separate Miyapur residential campuses. The other districts are student origins, not branch locations.'],
 ['How do Telangana students choose Intermediate streams for entrance preparation?','Compare MPC for engineering-oriented study, BiPC for medical and life-science pathways, and MEC or CEC for other interests. Verify current degree and examination eligibility separately.'],
 ['Should a Telangana student relocate only for entrance examination preparation?','Not necessarily. Compare the teaching approach, feedback, manageable workload, home support and readiness for residential study. Select a sustainable learning environment rather than assuming relocation guarantees results.']
 ]}
]);
export const neighbourhoodTargets=Object.freeze(campusPublicationEvidence().map(r=>{
 const path=migrateUrl(r.path),slug=path.split('/').filter(Boolean).at(-1),location=slug.startsWith('miyapur-')?'Miyapur':slug[0].toUpperCase()+slug.slice(1);
 assert.ok(campusContacts[slug]);
 const catchments=r.catchmentCandidates.replace(/ and /g,', ').split(', ').filter(Boolean);
 const format=slug==='miyapur-ac'?'boys A/C residential':slug==='miyapur-girls'?'girls residential':slug==='nizampet'?'day and semi-residential':'day';
 const qualifier=slug.startsWith('miyapur-')?format+' ':'';
 return {slug,path,name:r.name,location,format,catchments,mapPolicy:r.mapPolicy,queries:['best '+qualifier+'junior colleges in '+location,'best '+qualifier+'intermediate colleges in '+location,...catchments.filter(x=>x!==location).map(x=>qualifier+'junior college near '+x),qualifier+'MPC college with IIT-JEE coaching in '+location,qualifier+'BiPC college with NEET coaching in '+location,qualifier+'Intermediate college with EAPCET preparation in '+location],measured:false};
}));
assert.equal(neighbourhoodTargets.length,6);
export const localIntentSummary={version:'PROGRAMME-R06-REGIONAL',broadQueries:regionalGuides.flatMap(g=>g.queries),regionalPaths:regionalGuides.map(g=>g.path),neighbourhoodPaths:neighbourhoodTargets.map(g=>g.path),localQueryHypotheses:neighbourhoodTargets.flatMap(g=>g.queries),nearMeQueries:['junior colleges near me','intermediate colleges near me','best junior college near me','best intermediate college near me'],nearMeDirectory:base+'campuses/',newCanonicalRoutes:0,keywordMeasurement:'UNMEASURED',gbpVerified:false,proximityMeasured:false};
