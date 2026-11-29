import mathematics from './final-gap-mathematics.json' with {type:'json'};
import physics from './final-gap-physics.json' with {type:'json'};
import chemistry from './final-gap-chemistry.json' with {type:'json'};
import biology from './final-gap-biology.json' with {type:'json'};
import depth from './final-gap-lessons.json' with {type:'json'};
import {reconciledBank,reconciledSeries,practiceFormats,type PracticeFormat} from './reconciled-bank.ts';
import {conceptContent} from './concept-content.ts';
import {revisionLibrary} from './visual-library.ts';
import {subjects,examProfile,validateInventory,planChapterDrill,type Question,type Subject,type Stream} from './programme.ts';
const baseline='e53f0b7146f74ba738317ae1a4ff31097cc40031';
const norm=(s:string)=>s.normalize('NFKC').toLowerCase().replace(/[\p{P}\p{Z}\s]+/gu,'');
export function historicalBank(){
 const b=reconciledBank(),byClause=new Map(b.catalogue.map(c=>[c.id,c])),expected=new Set(b.catalogue.filter(c=>!c.questionIds.length).map(c=>c.id)),ids=new Set(b.items.map(q=>q.id)),stems=new Set(b.items.map(q=>norm(q.stem))),linked=new Map<string,string>();
 const added=[...mathematics,...physics,...chemistry,...biology].map(q=>{
  const c=byClause.get(q.clauseId);
  if(!c||!expected.has(c.id)||linked.has(c.id)||ids.has(q.id)||stems.has(norm(q.stem))||c.subject!==q.subject||c.chapterId!==q.chapterId||q.review!=='draft'||q.publicationReady!==false||q.optionRationales.length!==4||q.optionRationales.some(r=>!r.trim())||q.optionRationales[q.correctIndex]!==q.solution||!q.revision.trim()||q.format!=='application')throw Error('Invalid final gap '+q.id);
  ids.add(q.id);stems.add(norm(q.stem));linked.set(c.id,q.id);
  return {...q,subject:q.subject as Subject,format:'application' as const,choices:q.choices as unknown as Question['choices'],correctIndex:q.correctIndex as Question['correctIndex'],review:'draft' as const};
 });
 if(expected.size!==linked.size||[...expected].some(id=>!linked.has(id)))throw Error('Unresolved historical topic groups');
 const items=[...b.items,...added];validateInventory(items);
 if(items.some(q=>q.optionRationales?.length!==4||q.optionRationales[q.correctIndex]!==q.solution))throw Error('Missing option explanation');
 const lessonIds=new Set(b.lessons.map(l=>l.id)),lessonLinks=new Map<string,string[]>();
 for(const l of depth){if(lessonIds.has(l.id)||!linked.has(l.clauseId)||l.review!=='draft'||l.publicationReady!==false||[l.title,l.explanation,l.workedExample,l.practice,l.practiceAnswer,l.misconception].some(x=>!x.trim()))throw Error('Invalid depth lesson '+l.id);lessonIds.add(l.id);lessonLinks.set(l.clauseId,[...(lessonLinks.get(l.clauseId)??[]),l.id]);}
 const catalogue=b.catalogue.map(c=>({...c,questionIds:[...c.questionIds,...(linked.has(c.id)?[linked.get(c.id)!]:[])],lessonIds:[...c.lessonIds,...(lessonLinks.get(c.id)??[])],evidenceStatus:'partial-topic-evidence-pending-review',facultyApproval:'pending',publicationReady:false as const}));
 const allLinked=catalogue.flatMap(c=>c.questionIds);
 if(allLinked.length!==items.length||new Set(allLinked).size!==items.length||items.some(q=>!allLinked.includes(q.id)))throw Error('Nonunique primary mapping');
 return {items:structuredClone(items),added:structuredClone(added),catalogue:structuredClone(catalogue),formatItems:structuredClone([...b.formatItems,...added]),lessons:structuredClone([...b.lessons,...depth]),newLessons:structuredClone(depth),referenceCycle:2026,targetCycle:2027,currentCycleVerified:false as const,publicationReady:false as const};
}
// Derived recall views deliberately reference the source assessment rather than pretending to be additional original questions.
export function historicalRevision(){
 const b=historicalBank(),byId=new Map(b.items.map(q=>[q.id,q]));
 const groups=b.catalogue.map(c=>({clauseId:c.id,chapterId:c.chapterId,subject:c.subject,title:c.title,anchors:c.anchors,lessonIds:c.lessonIds,cards:c.questionIds.map(id=>{
  const q=byId.get(id);if(!q)throw Error('Missing source '+id);
  const note='revision' in q&&typeof q.revision==='string'?q.revision:undefined;
  return {id:id+'-source-recall',sourceQuestionId:id,prompt:q.stem,answer:q.choices[q.correctIndex],explanation:q.solution,revisionNote:note,review:'derived-draft',publicationReady:false as const};
 }),publicationReady:false as const}));
 const legacy=revisionLibrary();
 return {groups,legacy,structuredLessons:conceptContent().lessons,clauseLessons:b.lessons,publicationReady:false as const};
}
export function searchHistoricalRevision(stream:Stream,subject:Subject|'all'='all',query=''){
 const p=examProfile(stream);if(subject!=='all'&&(!subjects.includes(subject)||!p.quotas[subject]))throw Error('Invalid revision subject');
 const terms=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
 return historicalRevision().groups.filter(g=>p.quotas[g.subject]>0&&(subject==='all'||g.subject===subject)&&terms.every(term=>[g.title,g.clauseId,...g.cards.flatMap(c=>[c.prompt,c.answer,c.explanation,c.revisionNote??''])].join(' ').toLowerCase().includes(term)));
}
export function historicalClausePractice(stream:Stream,clauseId:string,limit=20){
 const p=examProfile(stream),b=historicalBank(),c=b.catalogue.find(c=>c.id===clauseId);
 if(!c||!p.quotas[c.subject]||!Number.isSafeInteger(limit)||limit<1||limit>40)throw Error('Invalid clause practice');
 const ids=new Set(c.questionIds),selected=b.items.filter(q=>ids.has(q.id)).slice(0,limit);
 return {clause:c,selected,available:ids.size,missing:Math.max(0,limit-selected.length),lessons:b.lessons.filter(l=>l.clauseId===clauseId),publicationReady:false as const};
}
export function historicalChapterDrill(stream:Stream,chapterId:string,limit:number){return planChapterDrill(stream,chapterId,limit,historicalBank().items);}
export function historicalFormatPractice(stream:Stream,format:PracticeFormat,limit=20){
 const p=examProfile(stream);if(!practiceFormats.includes(format)||!Number.isSafeInteger(limit)||limit<1||limit>40)throw Error('Invalid format practice');
 const pool=historicalBank().formatItems.filter(q=>q.format===format&&p.quotas[q.subject]>0);
 return {selected:pool.slice(0,limit),available:pool.length,missing:Math.max(0,limit-pool.length),publicationReady:false as const};
}
export function historicalSeries(stream:Stream){return reconciledSeries(stream);}
export function historicalReadiness(){
 const b=historicalBank(),r=historicalRevision();
 const rows=subjects.map(subject=>{const cs=b.catalogue.filter(c=>c.subject===subject);return{subject,topicGroups:cs.length,withPartialEvidence:cs.filter(c=>c.questionIds.length).length,questions:b.items.filter(q=>q.subject===subject).length,newQuestions:b.added.filter(q=>q.subject===subject).length,derivedRecallCards:r.groups.filter(g=>g.subject===subject).reduce((n,g)=>n+g.cards.length,0)};});
 return {baseline,referenceCycle:2026,targetCycle:2027,rows,originalQuestions:b.items.length,newQuestions:b.added.length,topicGroups:b.catalogue.length,topicGroupsWithPartialEvidence:b.catalogue.filter(c=>c.questionIds.length).length,unlinkedTopicGroups:b.catalogue.filter(c=>!c.questionIds.length).length,derivedRecallCards:r.groups.reduce((n,g)=>n+g.cards.length,0),legacyRecallCards:r.legacy.recall.length,legacyQuickFacts:r.legacy.facts.length,structuredLessons:r.structuredLessons.length+r.clauseLessons.length,newLessons:b.newLessons.length,newRevisionNotes:b.added.length,optionExplanations:b.items.reduce((n,q)=>n+(q.optionRationales?.length??0),0),facultyApprovedQuestions:0,facultyApprovedTopics:0,atomicOfficialClauseReconciliation:'pending',currentCycleVerified:false as const,publicationReady:false as const,releaseBlockers:['official atomic-clause and page-anchor reconciliation','official 2027 source confirmation','independent full academic and distractor review','faculty sign-off and difficulty calibration','student assessment integration and release audit']};
}
