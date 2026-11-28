// Planned page families: no public routing or publication authority.
type Status='planned'|'evidence-required'|'draft-resources';
type Section={title:string;detail:string;status:Status};
type Page={id:string;path:string;title:string;sections:Section[];launchReady:false};
const s=(title:string,detail:string,status:Status='planned'):Section=>({title,detail,status});
const results=s('Academic achievements','Sri Rama historical results with institution, exam, year, course mode, evidence and permission; never Academy online results.','evidence-required');
const faculty=s('Faculty','Verified qualifications, subjects, experience, availability and authorized photos.','evidence-required');
const courses=s('Programme selection','Class, target examination, session, duration, mode, language, approved fees and batch schedule.');
const support=s('Learning support','Approved live teaching, recordings, doubt support, mentoring, revision and parent progress.');
const enquiry=s('Course guidance','Compact context-aware academic preferences; optional guardian or adult counselling. No contact collection in preview.');
const faq=s('FAQs','Evidence-backed eligibility, curriculum, schedule, testing, fees and policies.');
const p=(id:string,path:string,title:string,sections:Section[]):Page=>({id,path,title,sections,launchReady:false});
export const pagePlan=[
 p('home','/','Tiny Steps Academy',[s('Choose a goal','JEE Main first; Advanced, NEET, foundation and regional entrances planned.'),results,courses,s('Study resources','Explore draft PCM chapters and concepts.','draft-resources'),faculty,support,enquiry,faq]),
 p('live','/online-courses/live-programmes','Live preparation programmes',[courses,s('Compare formats','Two-year, one-year, revision and test-only pathways; schedules and pricing pending.'),s('Academic calendar','Syllabus phases, assessments and revision milestones.'),faculty,support,enquiry,faq]),
 p('blog','/blog','Academic articles',[s('Exam guides','Official exam information and dated notices.'),s('Preparation strategies','Study planning, revision and problem-solving.'),s('Foundation guidance','Age-appropriate school-to-entrance progression.'),s('Editorial standards','Author, reviewer, citations, revision date and correction policy.')]),
 p('about','/about-us','About Tiny Steps Academy',[s('Academic mission','Conceptual understanding and independent problem-solving.'),s('Academic partner','Approved Sri Rama partnership description and brand permissions.','evidence-required'),s('Institutional history','Separate Academy and Sri Rama histories with verified dates.','evidence-required'),results,faculty,support,enquiry]),
 p('jee','/jee','JEE preparation',[results,courses,s('Study materials','Draft PCM chapter resources.','draft-resources'),s('Practice and tests','Original draft questions and simulated scoring.','draft-resources'),s('Exam information','Official cycle-specific syllabus, rules, dates and papers; 2027 reconciliation pending.'),faculty,support,enquiry,faq]),
 p('neet','/neet','NEET preparation',[results,courses,s('Medical study resources','Separate Physics, Chemistry and Biology mapping; content not developed.'),s('Assessment','NEET-specific official rules and exam format.'),faculty,support,enquiry,faq]),
 p('foundation','/classes-6-10','School STEM foundations',[s('Choose your class','Grade 6 through 10 pathways; each curriculum pending.'),s('School alignment','Board-specific objectives and early STEM reasoning.'),s('After-school learning','Age-appropriate schedule and practice.'),s('Assessment','School-level and foundation assessments.'),faculty,support,enquiry,faq])
];
export const evidenceRequirements=[
 {id:'partnership',fields:['institution legal name','authorized relationship','logo permission','approval reference']},
 {id:'ranks',fields:['institution','exam and year','rank/score type','course mode','supporting record','identity and image consent']},
 {id:'faculty',fields:['name','qualification','subject','experience','role and availability','photo permission']},
 {id:'history',fields:['institution','milestone','date','evidence']},
 {id:'course',fields:['cohort','schedule','duration','language','approved fee','policy']}
].map(x=>({...x,status:'awaiting-evidence' as const,publicationReady:false as const}));
export function validatePagePlan(input:readonly Page[]){const paths=new Set<string>(),ids=new Set<string>();for(const x of input){if(!/^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*)?$/.test(x.path)||paths.has(x.path)||ids.has(x.id)||x.launchReady!==false||!x.sections.length)throw Error('Invalid page plan');paths.add(x.path);ids.add(x.id);if(new Set(x.sections.map(s=>s.title)).size!==x.sections.length||x.sections.some(s=>!['planned','evidence-required','draft-resources'].includes(s.status)))throw Error('Invalid section');}return structuredClone(input);}
