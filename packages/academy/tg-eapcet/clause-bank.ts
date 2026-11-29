import index from './official-clause-index.json' with {type:'json'};
import formats from './format-expansion.json' with {type:'json'};
import links from './clause-supplement-links.json' with {type:'json'};
import coreLinks from './clause-core-links.json' with {type:'json'};
import lessons from './clause-depth-lessons.json' with {type:'json'};
import registry from './registry.json' with {type:'json'};
import {remediatedBank,remediatedSeries} from './remediated-bank.ts';
import {subjects,examProfile,validateInventory,planChapterDrill,type Question,type Subject,type Stream} from './programme.ts';

export const questionFormats=['assertion-reason','statement-combination','matching','ordering','diagram-interpretation'] as const;
export type QuestionFormat=typeof questionFormats[number];
type Diagram={kind:string;nodes:(string|number)[][];edges:number[][];alt:string};
const norm=(s:string)=>s.normalize('NFKC').toLowerCase().replace(/[\p{P}\p{Z}\s]+/gu,'');
function validateDiagram(d:Diagram){
 if(!['mapping','circuit','profile','sequence'].includes(d.kind)||!d.alt.trim()||d.nodes.length<2||!d.edges.length)throw Error('Invalid diagram');
 for(const n of d.nodes){if(n.length!==3||typeof n[0]!=='string'||!n[0].trim()||typeof n[1]!=='number'||typeof n[2]!=='number'||!Number.isFinite(n[1])||!Number.isFinite(n[2])||n[1]<0||n[1]>300||n[2]<0||n[2]>180)throw Error('Invalid diagram node');}
 for(const e of d.edges){if(e.length!==2||e[0]===e[1]||e.some(i=>!Number.isSafeInteger(i)||i<0||i>=d.nodes.length))throw Error('Invalid diagram edge');}
}
export function clauseIndex(){
 const chapterIds=new Set<string>(),clauseIds=new Set<string>();
 if(index.referenceCycle!==2026||index.targetCycle!==2027||index.publicationReady!==false||index.currentCycleVerified!==false)throw Error('Invalid historical source');
 const rows=index.chapters.flatMap(c=>{
  const ch=registry.chapters.find(x=>x.id===c.chapterId);
  if(!ch||chapterIds.has(c.chapterId)||ch.subject!==c.subject||!c.clauses.length)throw Error('Invalid source chapter '+c.chapterId);
  chapterIds.add(c.chapterId);
  const expected=ch.sourceSections.map(s=>s.stream).sort();
  if(JSON.stringify(expected)!==JSON.stringify(c.anchors.map(a=>a.stream).sort()))throw Error('Wrong stream anchor '+c.chapterId);
  for(const a of c.anchors){const range=c.subject==='mathematics'?[1,4]:c.subject==='botany'?[1,4]:c.subject==='zoology'?[5,8]:c.subject==='physics'?(a.stream==='engineering'?[5,10]:[9,14]):a.stream==='engineering'?[11,20]:[15,24];if(!a.pages.length||a.pages.some(p=>!Number.isInteger(p)||p<range[0]||p>range[1]))throw Error('Invalid source page');}
  return c.clauses.map(t=>{
   if(clauseIds.has(t.id)||!t.title.trim()||!t.registryCandidates.length||t.registryCandidates.some(id=>!ch.topics.some(x=>x.id===id))||t.evidenceStatus!=='unverified'||t.publicationReady!==false)throw Error('Invalid clause '+t.id);
   clauseIds.add(t.id);return {...t,chapterId:c.chapterId,subject:c.subject as Subject,anchors:structuredClone(c.anchors)};
  });
 });
 if(chapterIds.size!==registry.chapters.length)throw Error('Incomplete historical chapter index');
 return structuredClone(rows);
}
export function clauseBank(){
 const base=remediatedBank(),clauses=clauseIndex(),byClause=new Map(clauses.map(c=>[c.id,c]));
 const baseQuestions=[...base.items,...base.supplementary],stems=new Set(baseQuestions.map(q=>norm(q.stem)));
 const formatItems=formats.map(q=>{
  const c=byClause.get(q.clauseId),format=questionFormats.find(f=>f===q.format);
  const d='diagram' in q?q.diagram:undefined;
  if(!c||c.chapterId!==q.chapterId||c.subject!==q.subject||!format||q.publicationReady!==false||!q.revision.trim()||q.optionRationales.length!==4||q.optionRationales.some(x=>!x.trim())||q.optionRationales[q.correctIndex]!==q.solution||stems.has(norm(q.stem))||((format==='diagram-interpretation')!==!!d))throw Error('Invalid formatted question '+q.id);
  if(d)validateDiagram(d);
  stems.add(norm(q.stem));
  return {...q,format,subject:q.subject as Subject,choices:q.choices as unknown as Question['choices'],correctIndex:q.correctIndex as Question['correctIndex'],review:'draft' as const};
 });
 const items=[...baseQuestions,...formatItems];validateInventory(items);
 const questionMap=new Map(items.map(q=>[q.id,q])),linked=new Map<string,string[]>(),linkedIds=new Set<string>();
 for(const l of coreLinks){const q=questionMap.get(l.questionId);if(!q||q.stem!==l.expectedStem||q.correctIndex!==l.expectedCorrectIndex||q.solution!==l.expectedSolution||JSON.stringify(q.choices)!==JSON.stringify(l.expectedChoices))throw Error('Stale core clause evidence '+l.questionId);}
 for(const l of [...coreLinks,...links,...formatItems.map(q=>({questionId:q.id,clauseId:q.clauseId,scope:'partial-topic-evidence',review:'pending'}))]){
  const q=questionMap.get(l.questionId),c=byClause.get(l.clauseId);
  if(!q||!c||q.chapterId!==c.chapterId||q.subject!==c.subject||linkedIds.has(q.id)||l.review!=='pending'||l.scope!=='partial-topic-evidence')throw Error('Invalid direct evidence '+l.questionId);
  linkedIds.add(q.id);linked.set(c.id,[...(linked.get(c.id)??[]),q.id]);
 }
 const lessonIds=new Set<string>(),lessonMap=new Map<string,string[]>();
 for(const l of lessons){
  if(lessonIds.has(l.id)||!byClause.has(l.clauseId)||!linked.has(l.clauseId)||l.review!=='draft'||l.publicationReady!==false||[l.title,l.explanation,l.workedExample,l.practice,l.practiceAnswer,l.misconception].some(s=>!s.trim()))throw Error('Invalid depth lesson '+l.id);
  lessonIds.add(l.id);lessonMap.set(l.clauseId,[...(lessonMap.get(l.clauseId)??[]),l.id]);
 }
 const catalogue=clauses.map(c=>({...c,questionIds:linked.get(c.id)??[],lessonIds:lessonMap.get(c.id)??[],evidenceStatus:linked.has(c.id)?'partial-topic-evidence-pending-review':'unverified',facultyApproval:'pending',publicationReady:false as const}));
 return {items:structuredClone(items),formatItems:structuredClone(formatItems),lessons:structuredClone(lessons),catalogue:structuredClone(catalogue),referenceCycle:2026,targetCycle:2027,currentCycleVerified:false as const,publicationReady:false as const};
}
export function clausePractice(stream:Stream,clauseId:string,limit=20){
 const b=clauseBank(),c=b.catalogue.find(x=>x.id===clauseId),p=examProfile(stream);
 if(!c||!p.quotas[c.subject]||!Number.isSafeInteger(limit)||limit<1||limit>40)throw Error('Invalid clause practice');
 const ids=new Set(c.questionIds),selected=b.items.filter(q=>ids.has(q.id)).slice(0,limit);
 return {clause:c,selected,available:c.questionIds.length,missing:Math.max(0,limit-selected.length),lessons:b.lessons.filter(l=>l.clauseId===clauseId),publicationReady:false as const};
}
export function formatPractice(stream:Stream,format:QuestionFormat,limit=20,chapterId?:string){
 const p=examProfile(stream);
 if(!questionFormats.includes(format)||!Number.isSafeInteger(limit)||limit<1||limit>40||(chapterId!==undefined&&!registry.chapters.some(c=>c.id===chapterId&&subjects.some(s=>s===c.subject&&p.quotas[s]>0))))throw Error('Invalid format practice');
 const pool=clauseBank().formatItems.filter(q=>p.quotas[q.subject]>0&&q.format===format&&(!chapterId||q.chapterId===chapterId));
 return {selected:pool.slice(0,limit),available:pool.length,missing:Math.max(0,limit-pool.length),publicationReady:false as const};
}
export function expandedClauseDrill(stream:Stream,chapterId:string,limit:number){return planChapterDrill(stream,chapterId,limit,clauseBank().items);}
export function preservedSeries(stream:Stream){return remediatedSeries(stream);}
export function clauseAudit(){
 const b=clauseBank();
 const rows=subjects.map(subject=>{const c=b.catalogue.filter(x=>x.subject===subject),q=b.formatItems.filter(x=>x.subject===subject);return{subject,chapters:new Set(c.map(x=>x.chapterId)).size,groupedTopics:c.length,explicitPartialEvidence:c.filter(x=>x.questionIds.length>0).length,unverifiedTopicGroups:c.filter(x=>!x.questionIds.length).length,newQuestions:q.length,totalQuestions:b.items.filter(x=>x.subject===subject).length,depthLessons:b.lessons.filter(l=>c.some(x=>x.id===l.clauseId)).length,formats:questionFormats.map(f=>({format:f,count:q.filter(x=>x.format===f).length}))};});
 return {referenceCycle:2026,sourceURLs:index.sourceURLs,scope:index.scope,rows,totalQuestions:b.items.length,groupedTopics:b.catalogue.length,explicitPartialEvidence:b.catalogue.filter(x=>x.questionIds.length>0).length,unverifiedTopicGroups:b.catalogue.filter(x=>!x.questionIds.length).length,linkedQuestions:b.catalogue.reduce((n,c)=>n+c.questionIds.length,0),newQuestions:b.formatItems.length,depthLessons:b.lessons.length,diagrams:b.formatItems.filter(q=>q.format==='diagram-interpretation').length,facultyApproved:0,currentCycleVerified:false as const,publicationReady:false as const};
}
