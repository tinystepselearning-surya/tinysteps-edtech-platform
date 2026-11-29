// 22B.8 — isolated candidate architecture. No AP release authority, public imports or live writes.
import {createHash} from 'node:crypto';
import cross from '../knowledge/ap-eapcet-2026-crosswalk.json' with {type:'json'};
import refs from '../content/ap-eapcet-revision-library.json' with {type:'json'};
import gaps from '../content/ap-eapcet-gap-drafts.json' with {type:'json'};
export const origin='https://academy.tinystepslearning.com';
export const base='/ap-eapcet/';
export const historicalCycle=2026;
const subjectNames={mathematics:'Mathematics',physics:'Physics',chemistry:'Chemistry',botany:'Botany',zoology:'Zoology'};
const streamNames={engineering:'Engineering','agriculture-pharmacy':'Agriculture and Pharmacy'};
const subjectStreams={mathematics:['engineering'],physics:['engineering','agriculture-pharmacy'],chemistry:['engineering','agriculture-pharmacy'],botany:['agriculture-pharmacy'],zoology:['agriculture-pharmacy']};
const portal='https://cets.apsche.ap.gov.in/EAPCET/';
const root='ap-home';
const need=(ok,msg)=>{if(!ok)throw Error(msg);};
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const dedup=xs=>[...new Set(xs)];
const sourceLinks=ss=>ss.map(s=>({label:'Official 2026 '+streamNames[s]+' syllabus (PDF)',url:cross.sources[s].url}));
const both=['engineering','agriculture-pharmacy'];
const section=(heading,body)=>({heading,body});
const question=(heading,body)=>section(heading,body);
const core=[
 {id:root,slug:'',kind:'programme',h1:'AP EAPCET preparation',description:'Explore the Andhra Pradesh EAPCET historical examination pattern, Engineering and Agriculture and Pharmacy syllabus pathways, chapter revision and original draft practice.',answer:'AP EAPCET is the Andhra Pradesh Engineering, Agriculture and Pharmacy Common Entrance Test. The historical 2026 pattern is a 160-question, three-hour examination with one mark per correct answer and no negative marking.',sections:[section('Choose the right preparation pathway','Engineering uses Mathematics, Physics and Chemistry. Agriculture and Pharmacy uses Botany, Zoology, Physics and Chemistry. Start with the appropriate stream and reconcile the latest official syllabus before planning study.'),section('How to use the learning resources','Work through chapter concepts, recall key principles, practise original questions and review mistakes before attempting a full-length paper.')],links:['ap-engineering','ap-agriculture-pharmacy','ap-syllabus','ap-pattern','ap-revision','ap-question-bank','ap-mock-tests'],streams:both},
 {id:'ap-engineering',slug:'engineering/',kind:'stream',h1:'AP EAPCET Engineering preparation',description:'Review the historical AP EAPCET Engineering paper, Mathematics, Physics and Chemistry syllabus headings and a structured study pathway.',answer:'The 2026 Engineering paper allocated 80 questions to Mathematics and 40 each to Physics and Chemistry, for 160 marks in 180 minutes.',sections:[section('Plan the Mathematics component','Mathematics accounted for half of the historical paper. Build calculation accuracy and recall across algebra, trigonometry, geometry and calculus.'),section('Build Physics and Chemistry accuracy','Use concept-based practice and check units, signs, assumptions and reaction conditions. Do not infer official chapter weightage from the question quota.')],links:['ap-subject-mathematics','ap-subject-physics','ap-subject-chemistry','ap-pattern','ap-syllabus','ap-mock-tests'],streams:['engineering']},
 {id:'ap-agriculture-pharmacy',slug:'agriculture-pharmacy/',kind:'stream',h1:'AP EAPCET Agriculture and Pharmacy preparation',description:'Explore the historical AP EAPCET Agriculture and Pharmacy syllabus in Botany, Zoology, Physics and Chemistry, with revision and practice pathways.',answer:'The historical 2026 Agriculture and Pharmacy paper contained 40 questions in each of Botany, Zoology, Physics and Chemistry, for 160 marks in 180 minutes.',sections:[section('Prepare Biology with active recall','Study plant and animal systems, genetic mechanisms and scientific terminology. Use explanations and compare related concepts rather than memorising isolated facts.'),section('Maintain Physics and Chemistry practice','All four subjects have equal historical question counts. Include regular calculation practice and conceptual chemistry revision.')],links:['ap-subject-botany','ap-subject-zoology','ap-subject-physics','ap-subject-chemistry','ap-pattern','ap-syllabus','ap-mock-tests'],streams:['agriculture-pharmacy']},
 {id:'ap-syllabus',slug:'syllabus/',kind:'guide',h1:'AP EAPCET syllabus and subject explorer',description:'Find the official 2026 AP EAPCET syllabus PDFs and browse the historical subject and chapter inventory. The 2027 reference is pending.',answer:'The 2026 Engineering and Agriculture and Pharmacy streams have separate official syllabus documents. This historical Academy index contains 123 combined headings, with shared Physics and Chemistry headings counted once.',sections:[section('Official source first','Use the official examination portal to obtain the applicable examination-year documents. The historical index is a study aid and not a replacement for the official syllabus.'),section('How the inventory is organised','Mathematics has 38 indexed headings, Physics 30, Chemistry 26, Botany 13 and Zoology 16. These are historical registry counts, not claims of complete clause-level alignment.')],links:Object.keys(subjectNames).map(s=>'ap-subject-'+s),streams:both},
 {id:'ap-pattern',slug:'exam-pattern/',kind:'guide',h1:'AP EAPCET exam pattern and marking scheme',description:'Understand the historical 2026 AP EAPCET question counts, three-hour duration, stream-wise subject distribution and zero negative marking.',answer:'For the 2026 reference, both streams used 160 single-correct MCQs over 180 minutes, with +1 for a correct response and zero for an incorrect or unanswered response.',sections:[question('How much time is available per question on average?','180 minutes divided by 160 questions equals 67.5 seconds per question. This is an average, not a compulsory limit for each item.'),question('How do the stream quotas differ?','Engineering: Mathematics 80, Physics 40, Chemistry 40. Agriculture and Pharmacy: Botany 40, Zoology 40, Physics 40, Chemistry 40.'),section('Check the current official notification','Do not assume the next examination cycle retains every historical rule.')],links:['ap-engineering','ap-agriculture-pharmacy','ap-mock-tests'],streams:both},
 {id:'ap-revision',slug:'revision/',kind:'guide',h1:'AP EAPCET revision and formula guide',description:'Plan chapter-wise formula recall, scientific principle revision and error-based practice for the historical AP EAPCET subject pathways.',answer:'Effective revision combines formula recall with applicability conditions, short worked examples and practice on mistakes. Biology revision should connect structures and processes rather than rely on formulas alone.',sections:[section('Recall before rereading','Try to reproduce a principle, check it against the reference, and practise applying it. Record where assumptions or signs caused errors.'),section('Use chapter references','The draft inventory contains one revision reference per historical heading, not a complete formula handbook. Additional depth and faculty validation are required.')],links:Object.keys(subjectNames).map(s=>'ap-subject-'+s),streams:both},
 {id:'ap-question-bank',slug:'question-bank/',kind:'guide',h1:'AP EAPCET chapter-wise practice guide',description:'Understand how to use original chapter-wise AP EAPCET draft MCQs, worked solutions and mistake-based practice without confusing them with official past papers.',answer:'Original practice questions can help identify weak concepts. They are not official previous-year questions, and the internal bank is awaiting academic release approval.',sections:[section('Practise by concept','Select a chapter, attempt questions independently, and inspect the worked solution after answering. Revisit the reasoning behind errors.'),section('Do not confuse original practice with past papers','The local draft bank contains 495 original MCQs. No claim is made that these are official previous-year items, that every difficulty label is calibrated or that they predict rank.')],links:['ap-syllabus','ap-revision','ap-mock-tests'],streams:both},
 {id:'ap-mock-tests',slug:'mock-tests/',kind:'guide',h1:'AP EAPCET mock examination guide',description:'Learn the historical full-paper structure, time management and post-test review method for AP EAPCET Engineering and Agriculture and Pharmacy.',answer:'A historical-format full mock contains 160 questions with a three-hour deadline. Review accuracy, unanswered questions, chapter errors and time management after submitting.',sections:[section('Prepare before a full mock','Complete chapter practice and check the official examination-year instructions. Historical mock format is not a guarantee of future examination requirements.'),section('After the mock','Compare subject scores and revisit weak concepts. The internal engine supports two question-ID-disjoint papers per stream; public test delivery is not available.')],links:['ap-pattern','ap-question-bank','ap-revision'],streams:both}
];
const subjectAnswers={
 mathematics:'Prepare algebra, trigonometry, vectors, probability, coordinate geometry and calculus. The historical index has 38 headings; Mathematics is the 80-question component of the 2026 Engineering paper.',
 physics:'Prepare mechanics, heat, waves, optics, electricity, magnetism and modern physics, including historical communication topics. Physics contributed 40 questions in each 2026 stream.',
 chemistry:'Prepare physical, inorganic and organic chemistry, including historical solid-state, surface and metallurgy topics. Chemistry contributed 40 questions in each 2026 stream.',
 botany:'Prepare plant diversity, structure, physiology, inheritance, biotechnology and related applications. Botany contributed 40 questions to the historical Agriculture and Pharmacy paper.',
 zoology:'Prepare animal diversity, human physiology, reproduction, genetics, evolution and applied biology. Zoology contributed 40 questions to the historical Agriculture and Pharmacy paper.'
};
const subjectGuidance={
 mathematics:'Check the domain, equation conditions and units of angles; derive the result before selecting the option.',
 physics:'Identify the physical model, sign convention and units before applying a formula; assess whether an approximation is justified.',
 chemistry:'Balance equations, track units and oxidation states, and identify reaction conditions before comparing options.',
 botany:'Connect structures to functions and compare processes such as transport, photosynthesis and inheritance.',
 zoology:'Connect anatomical structures with functions, distinguish mechanisms and use precise biological terminology.'
};
const subjectRows=Object.entries(subjectNames).map(([s,name])=>({id:'ap-subject-'+s,slug:s+'/',kind:'subject',h1:'AP EAPCET '+name+' syllabus and preparation',description:'Browse historical AP EAPCET '+name+' chapter headings, concept references and preparation guidance for the applicable examination stream.',answer:subjectAnswers[s],sections:[section('How to study '+name,subjectGuidance[s]),section('Historical chapter index','Use the chapter links to inspect the draft concept clusters and key principles. Official clause alignment and academic approval remain pending.')],links:cross.units.filter(u=>u.subject===s).map(u=>'ap-chapter-'+u.id),streams:subjectStreams[s],subject:s}));
const chapterRows=cross.units.map(u=>{
 const ref=refs.find(r=>r.unitId===u.id);need(ref,'Missing reference '+u.id);
 const same=cross.units.filter(x=>x.subject===u.subject),i=same.findIndex(x=>x.id===u.id);
 const local=gaps.lessons.filter(l=>l.unitId===u.id);
 return {id:'ap-chapter-'+u.id,slug:u.subject+'/'+u.id.slice(('ap26-'+u.subject+'-').length)+'/',kind:'chapter',subject:u.subject,unitId:u.id,h1:'AP EAPCET '+u.title+' | '+subjectNames[u.subject],description:'Review '+u.title+' for AP EAPCET '+subjectNames[u.subject]+': '+u.conceptClusters.map(c=>c.title).join('; ')+'. Historical 2026 draft reference.',answer:ref.summary,sections:[section('Concepts in the historical index',u.conceptClusters.map(c=>c.title).join('; ')+'.'),section('Condition or misconception',ref.misconception),...local.flatMap(l=>l.blocks.filter(b=>['explanation','worked-example'].includes(b.kind)).map(b=>section(l.title+' — '+b.kind.replaceAll('-',' '),b.text))),section('Source scope','Historical syllabus subject-page range(s): '+Object.entries(u.sourceSections).map(([s,p])=>streamNames[s]+' '+p.join('–')).join('; ')+'. These are broad section anchors, not exact clause references.')],links:dedup(['ap-subject-'+u.subject,...[same[i-1],same[i+1]].filter(Boolean).map(x=>'ap-chapter-'+x.id),'ap-revision','ap-question-bank']),streams:Object.keys(u.sourceSections),sharedContentCandidates:{jee:u.jeeConceptCandidates,neet:u.neetChapterCandidates.map(x=>x.chapterId),neetPhysical:u.neetPhysicalScienceUnitCandidates,tg:u.tgChapterCandidates},contentDepth:local.length?'local-lesson-draft':'heading-reference-only'};
});
function makeRow(r){
 const path=base+r.slug;
 const row={...r,path,canonical:origin+path,title:r.h1+' | Tiny Steps Academy',sources:[{label:'Official APSCHE examination portal',url:portal},...sourceLinks(r.streams)],historicalCycle,academicStatus:'pending',indexable:false,publicationReady:false};
 return {...row,contentFingerprint:digest(row)};
}
export const apSearchRoutes=Object.freeze([...core,...subjectRows,...chapterRows].map(makeRow));
const byId=new Map(apSearchRoutes.map(r=>[r.id,r]));
const byPath=new Map(apSearchRoutes.map(r=>[r.path,r]));
export function apSearchRoute(path){return byPath.get(path.endsWith('/')?path:path+'/')??null;}
export function breadcrumbIds(r){return r.id===root?[root]:r.kind==='chapter'?[root,'ap-subject-'+r.subject,r.id]:[root,r.id];}
export function plannedSchema(id){
 const r=byId.get(id);need(r,'Unknown AP route');
 return {'@context':'https://schema.org','@graph':[{'@type':'WebPage','@id':r.canonical+'#webpage',url:r.canonical,name:r.h1,description:r.description,inLanguage:'en-IN',breadcrumb:{'@id':r.canonical+'#breadcrumb'}},{'@type':'BreadcrumbList','@id':r.canonical+'#breadcrumb',itemListElement:breadcrumbIds(r).map((id,i)=>({'@type':'ListItem',position:i+1,name:byId.get(id).h1,item:byId.get(id).canonical}))}]};
}
export function auditApSearchRoutes(existingPaths=[]){
 const seen=new Set(existingPaths),ids=new Set(),titles=new Set(),descriptions=new Set(),answers=new Map(),duplicateAnswers=[];
 for(const r of apSearchRoutes){
  need(/^\/ap-eapcet\/(?:[a-z0-9-]+\/)*$/.test(r.path)&&!seen.has(r.path),'Collision or invalid AP path '+r.path);
  need(!ids.has(r.id)&&!titles.has(r.title)&&!descriptions.has(r.description),'Duplicate route metadata '+r.id);
  seen.add(r.path);ids.add(r.id);titles.add(r.title);descriptions.add(r.description);
  need(r.links.every(id=>byId.has(id)&&id!==r.id),'Broken internal links '+r.id);
  const a=r.answer.normalize('NFC').replace(/\s+/g,' ').trim().toLowerCase();if(answers.has(a))duplicateAnswers.push([answers.get(a),r.id]);else answers.set(a,r.id);
 }
 const reached=new Set(),queue=[root];while(queue.length){const id=queue.shift();if(reached.has(id))continue;reached.add(id);queue.push(...byId.get(id).links);}
 need(reached.size===apSearchRoutes.length,'Orphan route');
 return {routeCount:apSearchRoutes.length,coreCount:core.length,subjectCount:subjectRows.length,chapterCount:chapterRows.length,reachable:reached.size,duplicateAnswers,headingReferenceOnly:chapterRows.filter(r=>r.contentDepth==='heading-reference-only').length,localLessonDrafts:chapterRows.filter(r=>r.contentDepth==='local-lesson-draft').length,conceptPageCandidates:cross.units.reduce((n,u)=>n+u.conceptClusters.length,0)};
}
// Evidence only plans candidates; even complete references cannot publish or deploy.
export const recordedApEvidence=Object.freeze([]);
const required=['currentSyllabusRef','clauseReviewRef','facultyReviewRef','technicalReviewRef','ownerApprovalRef','uniqueValueReviewRef','crossProgrammeDuplicateReviewRef'];
export function apPublicationPlan(evidence=recordedApEvidence){
 need(Array.isArray(evidence),'Invalid evidence');
 const seen=new Set();
 for(const e of evidence){
  const r=byId.get(e.id);need(r&&!seen.has(e.id),'Unknown or duplicate evidence route');
  need(e.cycle===2027&&e.contentFingerprint===r.contentFingerprint,'Stale cycle or content evidence');
  need(required.every(k=>typeof e[k]==='string'&&e[k].trim())&&!e.academicReviewWaiverRef,'Missing AP review evidence');
  need(e.duplicateDisposition==='distinct-ap-value','Duplicate route must be consolidated, not approved');
  seen.add(e.id);
 }
 // Current data is historical. Do not accept reference strings as proof of current-cycle readiness.
 const rows=apSearchRoutes.map(r=>({id:r.id,path:r.path,canonical:r.canonical,contentFingerprint:r.contentFingerprint,evidenceRecorded:seen.has(r.id),eligible:false,hold:['2027-official-reconciliation-pending','faculty-and-release-verification-pending',...(r.contentDepth==='heading-reference-only'?['substantive-content-review-required']:[])]}));
 return {mode:'OFFLINE_AP_CANDIDATE_PLAN',rows,approvedCount:0,urls:[],sitemap:null,indexable:false,deployAuthorized:false};
}
