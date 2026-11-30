// Editorial guidance for real decisions, not claims about unverified facilities or course availability.
const base='/sri-rama/';
const item=(question,answer,dest,label)=>({question,answer,href:base+dest+'/',label});
const q={
 'campus-life':[
 item('Can students from Warangal, Karimnagar, Khammam or other districts study in Hyderabad?','Residential education is an option to explore when daily travel from home is impractical. Sri Raama lists residential profiles in Miyapur, Hyderabad. Confirm the appropriate accommodation, admission eligibility, current programme and visitor arrangements before planning a move. These are Hyderabad campuses, not branches in the students’ home districts.','campuses','Compare campus locations'),
 item('How should families compare boys’ and girls’ residential junior colleges?','Ask about who supervises students outside lessons, room allocation, contact with parents, meals, health emergencies, visitor rules and how concerns are escalated. Visit the actual accommodation and discuss the daily routine before committing.','apply','Discuss a residential visit'),
 item('How can residential students balance IPE and competitive exam preparation?','Compare the timetable for board subjects, entrance-test practice, independent revision, doubt clarification and rest. Ask how progress is reviewed and how teaching adapts when a student needs additional support. Confirm the arrangements for the chosen academic year.','programmes','Compare academic pathways'),
 item('How should outstation parents prepare for an admission visit?','Confirm the campus and visitor timings by phone, shortlist the relevant subject stream, prepare questions about accommodation and support, and request written fee inclusions. Discuss travel and emergency contacts with the campus before admission.','apply','Prepare for admissions')
 ],
 'programmes':[
 item('Which Intermediate group should I choose after Class 10 or SSC?','Choose according to your interests, subject strengths and further-study goals. MPC suits many engineering pathways, BiPC supports medical and life-science pathways, MEC combines quantitative and commercial subjects, and CEC combines commerce, economics and civics. Check current eligibility for the intended degree.','apply','Discuss subject choices'),
 item('What is the difference between integrated coaching and separate tuition?','An integrated pathway combines Intermediate coursework with entrance preparation. Separate tuition adds preparation outside the college timetable. Compare teaching hours, feedback, independent study time, travel, total cost and the way board and entrance preparation are coordinated.','special-programmes','Explore integrated pathways')
 ],
 'guidance':[
 item('How do I shortlist a junior college after Class 10 in Telangana?','Start with the subject stream and future education goal. Compare teaching approach, academic support, location or accommodation, daily timetable and written fee inclusions. Ask the institution to confirm the admission process for the intended academic year.','programmes','Compare Intermediate groups'),
 item('What should I confirm before applying for residential Intermediate?','Confirm the exact Hyderabad campus, accommodation eligibility, room arrangements, supervision, parent visits, student support and total fees. Request current admission requirements directly; do not send sensitive student documents in an initial enquiry.','campus-life','Residential education guide')
 ],
 'jee':[
 item('How can MPC students balance IPE, JEE Main and JEE Advanced?','Build Mathematics, Physics and Chemistry foundations, then practise questions that require application across topics. Reserve time for written board-exam answers and analyse mistakes from mock tests. Ask how the integrated timetable supports both types of assessment.','learning-methodology','Explore academic methodology'),
 item('What should parents ask when comparing residential IIT-JEE colleges?','Compare academic schedules, doubt clarification, progress reviews, supervised study and rest. Confirm current JEE preparation availability at the selected residential campus rather than assuming all campuses offer the same batch.','campus-life','Explore residential study')
 ],
 'neet':[
 item('How can BiPC students prepare for NEET alongside Intermediate?','Plan regular Biology revision, concept-led Physics and Chemistry practice, board-exam writing and timed entrance questions. Analyse mistakes by subject and revisit weak concepts. Check the current examination syllabus and the college’s preparation schedule.','learning-methodology','Explore academic methodology'),
 item('What should families compare in a residential NEET college?','Ask about Botany, Zoology, Physics and Chemistry teaching, practice schedules, feedback, accommodation eligibility and student wellbeing. Confirm the current programme at the residential campus before choosing.','campus-life','Explore residential study')
 ],
 'tg-eapcet':[
 item('Are EAMCET and TG EAPCET related search terms?','EAMCET is the familiar former name used by many Telangana families for the state entrance examination now called TG EAPCET. Check the official examination notification for the current name, syllabus, eligibility and relevant stream.','programmes','Compare entrance pathways'),
 item('How should students combine Intermediate and EAPCET preparation?','Start with the relevant Intermediate subject foundations, practise timed multiple-choice questions and use mock-test feedback to identify topics for revision. Confirm the applicable engineering or agriculture and pharmacy stream and current preparation offering.','learning-methodology','Explore the study approach')
 ],
 'mpc':[item('Is MPC a suitable foundation for engineering entrance examinations?','MPC develops Mathematics, Physics and Chemistry foundations. Students considering engineering should also check the entrance examination syllabus, eligibility and preparation options for their intended course.','programmes/jee','Explore IIT-JEE preparation')],
 'bipc':[item('What can BiPC students study after Intermediate?','BiPC provides a foundation for medicine, life sciences and related fields. Eligibility and entrance requirements differ across degrees; compare the official requirements before selecting a pathway.','programmes/neet','Explore NEET preparation')],
 'mec':[item('How does MEC differ from MPC?','Both include Mathematics, but MEC combines it with Economics and Commerce, while MPC combines it with Physics and Chemistry. Select according to interests and verified degree eligibility.','programmes','Compare streams')],
 'cec':[item('How does CEC differ from MEC?','CEC includes Commerce, Economics and Civics; MEC includes Mathematics instead of Civics. Consider subject strengths and the eligibility requirements of the next course.','programmes','Compare streams')]
};
const campus={
 kukatpally:item('How should families near KPHB or Vivek Nagar evaluate a day college?','Compare the actual commute, reporting and dismissal timings, independent revision time and available study support. Confirm the entrance and course options with the Kukatpally admissions contact before visiting.','apply','Plan a campus visit'),
 nizampet:item('How should families near Bachupally and Pragathi Nagar compare day and semi-residential study?','Ask how the Nizampet day and semi-residential schedules differ, including return-home timings and any supervised study periods. Compare the journey from home and confirm current arrangements before admission.','campus-life','Compare study formats'),
 mehdipatnam:item('What should families near Tolichowki or Masab Tank confirm before visiting?','Compare daily travel to the published Mehdipatnam address, visitor access near the bus depot, reporting timings and current programme options. Contact admissions to confirm the entrance before travelling.','apply','Plan a campus visit'),
 gudimalkapur:item('What should families near Attapur or Karwan ask about the Gudimalkapur day campus?','Confirm daily travel to the published SBI Colony address, the class timetable, course options and how students can balance college and revision at home. Ask admissions about the actual visitor entrance.','apply','Plan a campus visit'),
 'miyapur-ac':item('What should outstation families confirm about the Miyapur residential profile?','Ask central admissions to verify the campus identity, correct entrance, accommodation eligibility and room arrangements before travelling. Discuss student supervision and current programme availability; do not assume that the published map identifies the correct entrance.','campus-life','Residential study guide'),
 'miyapur-girls':item('What should families ask before choosing girls’ residential study in Miyapur?','Confirm the correct campus address and entrance with central admissions, then ask about room arrangements, supervision, parent visits, health support and current academic options. Visit the accommodation before finalising admission.','campus-life','Residential study guide')
};
export function guidanceFor(page){
 const list=page.campus?(campus[page.campus.slug]?[campus[page.campus.slug]]:[]):q[page.programme?.slug??page.kind]??[];
 return structuredClone(list);
}
