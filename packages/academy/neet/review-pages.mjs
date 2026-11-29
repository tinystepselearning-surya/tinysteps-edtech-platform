import registry from './registry.json' with {type:'json'};
import scope from './pcm-unit-scope.json' with {type:'json'};
import {biologyDraft} from './biology-inventory.mjs';
import {depthInventory} from './depth-review.mjs';
const origin='https://academy.tinystepslearning.com';
const prefix='/neet-ug';
const chapters=registry.chapters,depth=depthInventory(),questions=biologyDraft.questions;
const subjects=[['physics','Physics'],['chemistry','Chemistry'],['biology','Biology'],['botany','Botany'],['zoology','Zoology']];
const titleMap=new Map(subjects);
const routes=[];
function add(id,path,title,description,sections,links=[]){
 if(routes.some(r=>r.id===id||r.path===path))throw Error('Duplicate review route');
 routes.push({id,path,title:title+' | Tiny Steps Academy',heading:title,description,sections,links,plannedCanonical:origin+path,robots:'noindex,nofollow',publicationReady:false});
}
const link=(path,label)=>({path,label});
const chapterPath=c=>prefix+'/biology/'+c.id.replace('neet-bio-','');
const conceptPath=(c,k)=>chapterPath(c)+'/concepts/'+k.id.replace(c.id+'-','');
const solvedPath=q=>prefix+'/solved/'+q.id;
const unitPath=u=>prefix+'/'+u.subject+'/'+u.id.split('-').at(-1);
const block=(heading,text)=>({heading,text});
const lessonsFor=c=>biologyDraft.lessons.filter(l=>l.chapter===c.id);
const allQuestions=c=>questions.filter(q=>q.chapter===c.id);
add('home',prefix,'NEET UG preparation','Explore chapter-wise Biology learning, shared Physics and Chemistry review and free NEET practice.',[
 block('What is available?', 'This review programme provides '+chapters.length+' Biology chapters, '+biologyDraft.lessons.length+' draft lessons, '+questions.length+' timed-practice questions and '+depth.length+' supplemental rationale questions. Physics and Chemistry are shared-resource review candidates.'),
 block('How to study','Understand each concept, work through examples, practise without answers, then review your mistakes. Use timed practice when ready.'),
 block('Is this the current official syllabus?','The academic registry follows the historical 2026 reference. The 2027 syllabus and independent academic review remain pending.')
],subjects.map(([id,name])=>link(prefix+'/'+id,name)).concat([link(prefix+'/exam-guide','Exam guide'),link(prefix+'/practice','Free practice')]));
for(const [id,name] of subjects){
 const selected=id==='biology'?chapters:id==='botany'||id==='zoology'?chapters.filter(c=>c.track===id||c.track==='shared'):[];
 const units=registry.units.filter(u=>u.subject===id&&u.reuse);
 add('subject-'+id,prefix+'/'+id,'NEET '+name,'Review '+name+' topics and study pathways using the historical NEET UG reference.',[
 block('Learning pathway',selected.length?'Explore '+selected.length+' chapter records with explanations, revision prompts and original draft questions. Track-specific views include shared Biology chapters.':'Review '+units.length+' historical syllabus units, shared JEE resource candidates and explicit evidence gaps. Candidate questions are not yet eligible for full NEET mocks.'),
 block('Academic status','Draft review only. No current-cycle, faculty or publication approval.')
 ],selected.map(c=>link(chapterPath(c),c.title)).concat(units.map(u=>link(unitPath(u),u.title))));
}
for(const u of registry.units.filter(u=>u.reuse)){
 const evidence=scope.units.find(s=>s.unitId===u.id);if(!evidence)throw Error('Missing unit scope');
 add(u.id,unitPath(u),'NEET '+titleMap.get(u.subject)+': '+u.title,'Historical unit scope and shared academic review requirements for '+u.title+'.',[
 block('Topic scope',evidence.scope),block('Evidence still needed',evidence.reviewQueue),block('Shared concept references',evidence.referenceConceptIds.join(', ')),block('Review status','Unit-topic screening only; individual question suitability, complete clause coverage and independent faculty approval are outstanding.')
 ],[link(prefix+'/'+u.subject,'Back to '+titleMap.get(u.subject))]);
}
for(const c of chapters){
 const ls=lessonsFor(c),qs=allQuestions(c),ds=depth.filter(q=>q.chapterId===c.id);
 add(c.id,chapterPath(c),'NEET Biology: '+c.title,'Study '+c.title+' through draft explanations, worked examples and original practice.',[
 ...ls.flatMap(l=>[block(l.title,l.explanation),block('Worked example: '+l.title,l.workedExample),block('Independent practice: '+l.title,l.practice),block('Practice answer: '+l.title,l.practiceAnswer)]),
 block('Chapter resources',c.concepts.length+' registered concept groups; '+qs.length+' timed-practice questions and '+ds.length+' supplemental questions.')
 ],c.concepts.map(k=>link(conceptPath(c,k),k.title)).concat(qs.map(q=>link(solvedPath(q),q.stem)),ds.map(q=>link(solvedPath(q),q.stem))));
 for(const k of c.concepts){
  const relevant=ls.filter(l=>l.concepts.includes(k.id)),examples=qs.filter(q=>q.concept===k.id),supplement=ds.filter(q=>q.conceptId===k.id);
  add(k.id,conceptPath(c,k),'NEET Biology: '+k.title,'Explore the registered concept group '+k.title+' within '+c.title+'.',[
   block('Concept context',c.title+' — '+k.title+'. The material below is linked chapter-lesson context, not a separately certified concept lesson.'),
   ...relevant.map(l=>block(l.title,l.explanation)),
   ...examples.slice(0,2).map(q=>block('Worked question: '+q.stem,q.solution)),
   ...supplement.map(q=>block('Reasoning example: '+q.stem,q.choices.find(x=>x.correct).rationale))
  ],[link(chapterPath(c),c.title),...examples.map(q=>link(solvedPath(q),q.stem)),...supplement.map(q=>link(solvedPath(q),q.stem))]);
 }
}
for(const q of questions){
 const c=chapters.find(c=>c.id===q.chapter);
 add(q.id,solvedPath(q),'NEET solved question: '+q.id,'Original draft Biology question on '+c.title+' with worked explanation.',[
 block('Question',q.stem),block('Options',q.choices.map((x,i)=>String.fromCharCode(65+i)+'. '+x).join('\n')),block('Correct answer',q.choices[q.correct]),block('Explanation',q.solution)
 ],[link(chapterPath(c),c.title)]);
}
for(const q of depth){
 const c=chapters.find(c=>c.id===q.chapterId);
 add(q.id,solvedPath(q),'NEET solved question: '+q.id,'Supplemental draft Biology question on '+c.title+' with per-option reasoning.',[
 block('Question',q.stem),block('Correct answer',q.choices.find(x=>x.correct).text),...q.choices.map((x,i)=>block(String.fromCharCode(65+i)+'. '+x.text,x.rationale))
 ],[link(chapterPath(c),c.title)]);
}
add('exam-guide',prefix+'/exam-guide','NEET UG examination guide','Historical examination structure and responsible preparation guidance.',[
 block('What is the historical exam pattern?','The 2026 reference has 180 compulsory single-answer MCQs: Physics 45, Chemistry 45 and Biology 90; 180 minutes; +4 correct, −1 incorrect, 0 unanswered.'),
 block('Is the 2027 exam pattern confirmed here?','No. Check the official NTA and NMC notices for the current examination before relying on any historical pattern.'),
 block('Official sources','NTA: https://neet.nta.nic.in/ · NMC: https://www.nmc.org.in/')
],[link(prefix,'NEET programme'),link(prefix+'/practice','Practice guide')]);
add('practice',prefix+'/practice','Free NEET practice','Review chapter tests, part-syllabus tests and Biology-length practice.',[
 block('How many questions can I practise?','The current timed-practice bank contains '+questions.length+' draft Biology MCQs. A single assessment can contain up to 90 unused eligible items.'),
 block('Is a full NEET mock available?','No. Full 180-question mocks remain locked until subject quotas, current-cycle evidence and academic approvals are satisfied.'),
 block('What does the score mean?','Scores describe this practice attempt, not a predicted examination rank or admission outcome.')
],[link(prefix,'NEET programme'),link(prefix+'/biology','Biology chapters')]);
export function reviewCatalogue(){return structuredClone(routes)}
export function reviewPage(path){const row=routes.find(r=>r.path===path);return row?structuredClone(row):null}
export function publicationPlan(){return {mode:'OFFLINE_REVIEW_ONLY',reviewIndexable:false,deployAuthorized:false,currentCycleVerified:false,approvedCount:0,urls:[]}}
export function plannedSitemap(){return null}
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const localLink=(from,to)=>'../'.repeat(from.split('/').filter(Boolean).length)+to.replace(/^\//,'')+'/index.html';
export function renderReviewHtml(path){
 const p=reviewPage(path);if(!p)throw Error('Unknown review page');
 return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta name="description" content="'+escape(p.description)+'"><title>'+escape(p.title)+'</title><style>body{font:16px/1.65 system-ui,sans-serif;background:#071323;color:#e9f4ff;max-width:840px;margin:auto;padding:clamp(16px,4vw,40px);overflow-wrap:anywhere}h1,h2{line-height:1.25}a{color:#6ce7ff}article{border-top:1px solid #36526b;padding:12px 0}p{white-space:pre-line}a:focus-visible{outline:3px solid #6ce7ff}</style></head><body><header><a href="'+escape(localLink(p.path,prefix))+'">Tiny Steps Academy · NEET review</a></header><main><h1>'+escape(p.heading)+'</h1><p>Draft · 2026 historical reference · faculty review pending · not for public indexing</p><p>'+escape(p.description)+'</p>'+p.sections.map(s=>'<article><h2>'+escape(s.heading)+'</h2><p>'+escape(s.text)+'</p></article>').join('')+'<nav aria-label="Related study resources"><h2>Related resources</h2><ul>'+p.links.map(l=>'<li><a href="'+escape(localLink(p.path,l.path))+'">'+escape(l.label)+'</a></li>').join('')+'</ul></nav></main></body></html>';
}
