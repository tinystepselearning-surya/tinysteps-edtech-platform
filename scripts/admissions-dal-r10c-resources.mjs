// DAL-R10C: explicit editorial mappings; preview only, not a publication grant.
import {programmeQuestions,resourceHref} from '../packages/academy/site/programme-question-priorities.mjs';
export const academyOrigin='https://academy.tinystepslearning.com';
const groups=['jee-main','jee-advanced','neet','tg-eapcet','ap-eapcet','school-stem'];
const canonical=(p)=>typeof p==='string'&&/^\/(?:[a-z0-9-]+\/)+$/.test(p)&&!/(?:^|\/)(?:review|owner-review|faculty|bitsat|content-studio)(?:\/|$)/i.test(p);
const registry={
 'motion':['jee-main','/jee-main/physics/kinematics/','Kinematics: motion and equations'],
 'force':['jee-main','/jee-main/physics/laws-of-motion/','Laws of motion'],
 'functions':['jee-main','/jee-main/mathematics/sets-relations-functions/','Sets, relations and functions'],
 'quadratics':['jee-main','/jee-main/mathematics/complex-numbers-quadratics/','Quadratic equations'],
 'sequences':['jee-main','/jee-main/mathematics/sequences-series/','Sequences and series'],
 'electricity':['jee-main','/jee-main/physics/current-electricity/','Current electricity'],
 'measurements':['jee-main','/jee-main/physics/units-measurements/','Units and measurements'],
 'concepts':['jee-main','/jee-main/concepts/','JEE Main concept explorer'],
 'revision':['jee-main','/jee-main/revision/','JEE Main revision centre'],
 'bank':['jee-main','/jee-main/question-bank/','JEE Main question bank'],
 'tests':['jee-main','/jee-main/test-centre/','JEE Main test centre'],
 'jee':['jee-main','/jee/','JEE Main learning pathway'],
 'advanced':['jee-advanced','/jee-advanced/','JEE Advanced learning pathway'],
 'advanced-practice':['jee-advanced','/jee-advanced/practice/','JEE Advanced practice and revision'],
 'neet':['neet','/neet/','NEET UG learning workspace'],
 'tg':['tg-eapcet','/tg-eapcet/','TG EAPCET learning workspace'],
 'tg-test':['tg-eapcet','/tg-eapcet/test-centre/','TG EAPCET test centre'],
 'ap':['ap-eapcet','/ap-eapcet/','AP EAPCET learning workspace'],
 'ap-practice':['ap-eapcet','/ap-eapcet/practice/','AP EAPCET practice workspace'],
 'stem':['school-stem','/classes-6-10/','School STEM: Classes 6–7'],
};
// Derive deep links from the existing programme-priority source rather than inventing lab parameters.
const labSelections={
 'neet-circulation':['neet','/neet/','circulation','NEET circulation interactive concept'],
 'tg-circuit':['tg-eapcet','/tg-eapcet/','resistors','TG EAPCET resistor interactive concept'],
 'ap-moles':['ap-eapcet','/ap-eapcet/','moles','AP EAPCET amount-of-substance interactive concept'],
 'advanced-roots':['jee-advanced','/jee-advanced/','root-conditions','JEE Advanced quadratic-root interactive concept'],
};
function getResource(id){
 if(Object.hasOwn(registry,id)){
  const [programme,path,label]=registry[id];
  if(!groups.includes(programme)||!canonical(path))throw Error('Invalid Academy resource '+id);
  return {id,programme,path,url:academyOrigin+path,label,kind:'canonical-page'};
 }
 if(!Object.hasOwn(labSelections,id))throw Error('Unregistered Academy resource '+id);
 const [programme,groupPath,rowId,label]=labSelections[id];
 const group=programmeQuestions.find(g=>g.path===groupPath),row=group?.rows.find(q=>q.id===rowId);
 if(!group||!row)throw Error('Missing Academy priority resource '+id);
 const href=resourceHref(group,row),url=new URL(href,academyOrigin);
 if(url.origin!==academyOrigin||url.pathname!=='/learning-lab/'||url.hash||url.searchParams.get('lab')!=='exam'||url.searchParams.get('pathway')!==group.pathway||url.searchParams.get('concept')!==row.resource||[...url.searchParams.keys()].length!==3)throw Error('Invalid Academy lab resource '+id);
 return {id,programme,path:url.pathname,url:url.href,label,kind:'priority-lab',priorityPath:groupPath,priorityQuestion:rowId};
}
const byArticle={
 'weekly-error-review':[['force','learn','Revisit the net-force relationship, rearrange F = ma for acceleration and check the units before substituting.'],['bank','practise','Choose an unfamiliar problem and identify the first step that still needs correction.']],
 'spaced-revision-plan':[['functions','learn','Reconstruct the function rule and practise a changed input or output.'],['revision','revise','Select a previously studied JEE Main formula, recall it and check its conditions.']],
 'biology-active-recall':[['neet-circulation','learn','Explore the circulation concept, then close the model and reconstruct the blood-flow sequence.'],['neet','revise','Use the Biology learning workspace to locate another studied concept for retrieval.']],
 'board-and-entrance-study-plan':[['quadratics','learn','Use the shared quadratic concept to practise written reasoning; confirm your board scope separately.'],['bank','practise','Try original entrance-style questions without treating them as a board mark scheme.']],
 'curriculum-coverage-tracker':[['concepts','explore','Use the concept catalogue to select a specific independent task; it is not an official coverage tracker.']],
 'written-answer-practice':[['measurements','learn','Practise measurement and unit reasoning as a transferable written-answer skill; this is not a dedicated density lesson or board marking guide.']],
 'two-year-jee-learning-roadmap':[['jee','learn','Explore the JEE Main learning pathway before planning individual chapter practice.'],['advanced','explore','Inspect the Advanced learning pathway when prerequisites are secure; verify applicable scope separately.'],['advanced-practice','practise','Review available Advanced practice only after sufficient independent understanding.']],
 'worked-examples-to-independent-solving':[['motion','learn','Use motion relationships to attempt a fresh constant-acceleration problem.'],['bank','practise','Choose an unfamiliar question and justify the method independently.']],
 'mixed-mathematics-practice':[['quadratics','learn','Practise checking roots and selecting a solution method.'],['sequences','learn','Contrast arithmetic and geometric patterns before mixing question types.'],['advanced-roots','practise','After basic methods are understood, explore a related Advanced quadratic-root concept; it is not a syllabus claim.']],
 'physics-concept-to-calculation':[['electricity','learn','Use the JEE Main resource for shared circuit concepts only, not NEET syllabus coverage.'],['neet','practise','Explore available NEET Physics learning resources and independently verify the applicable exam scope.']],
 'chemistry-revision-three-types':[['neet','learn','Explore available NEET Chemistry resources, then check the applicable syllabus and prescribed text separately.'],['ap-moles','practise','Use the AP EAPCET lab only as shared mole-concept practice, not NEET-specific coverage.']],
 'eapcet-topic-practice':[['tg-circuit','learn','Explore the resistor relationship as a topic-level TG learning activity.'],['ap-practice','practise','Select an AP practice task from studied material and check its historical scope.']],
 'mock-test-feedback':[['tg-test','assess','Use the available TG test centre and retain your own error notes.'],['ap-practice','assess','Explore available AP historical-format practice separately; do not compare raw scores as equivalent.']],
 'accuracy-before-speed':[['tg','learn','Choose a familiar topic from the TG learning workspace before adding timing.'],['ap-practice','practise','Use available AP practice to check reasoning and gradually introduce time constraints.']],
 'exploring-mpc-bipc-pathways':[['jee','explore','Inspect sample mathematical and physical reasoning tasks for an informed subject discussion.'],['neet','explore','Inspect Biology and other learning activities to compare the demands of studying life sciences.']],
 'engineering-seat-choice-framework':[['jee','explore','Inspect an example engineering entrance learning pathway for academic interests, not college eligibility or seat advice.'],['ap','explore','Compare an additional entrance learning pathway; confirm all actual admission requirements with official authorities.']],
 'medical-admission-decision-framework':[['neet','explore','Inspect examples of medical entrance learning activities; this workspace does not establish counselling eligibility or career fit.']],
 'weekly-parent-student-conversation':[['motion','explore','Use a shared learning example as a conversation prompt, not a parent-led test.']],
 'academic-progress-beyond-marks':[['quadratics','explore','Discuss one comparable quadratic task and the support needed; use teacher feedback for academic assessment.']],
 'choosing-study-support':[['stem','explore','Inspect examples of Class 6–7 concept learning and discuss the teaching sequence. Classes 8–10 are planned, not available here.'],['concepts','explore','Inspect example concept resources; they do not prove the quality or outcomes of a teaching provider.']],
};
const stages=new Set(['explore','learn','practise','assess','revise']);
export const mappedArticleSlugs=Object.freeze(Object.keys(byArticle));
export const resourceIds=Object.freeze([...Object.keys(registry),...Object.keys(labSelections)]);
export function resourcesForArticle(slug){
 if(!Object.hasOwn(byArticle,slug))return [];
 const rows=byArticle[slug],seen=new Set();
 return rows.map(([id,stage,reason])=>{
  if(seen.has(id)||!stages.has(stage)||typeof reason!=='string'||!reason.trim())throw Error('Invalid article resource mapping '+slug);
  seen.add(id);return {...getResource(id),stage,reason};
 });
}
