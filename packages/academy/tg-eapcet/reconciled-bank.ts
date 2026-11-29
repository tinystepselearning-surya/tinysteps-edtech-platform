import math from './clause-reconciliation-math.json' with {type:'json'};
import physical from './clause-reconciliation-physical.json' with {type:'json'};
import biology from './clause-reconciliation-biology.json' with {type:'json'};
import gaps from './reconciliation-gap-practice.json' with {type:'json'};
import registry from './registry.json' with {type:'json'};
import reuse from './reuse-manifest.json' with {type:'json'};
import {allDrafts} from '../content/draft-inventory.ts';
import {clauseBank,preservedSeries} from './clause-bank.ts';
import {subjects,examProfile,validateInventory,planChapterDrill,type Question,type Subject,type Stream} from './programme.ts';

export const practiceFormats=['application','assertion-reason','statement-combination','matching','ordering','diagram-interpretation'] as const;
export type PracticeFormat=typeof practiceFormats[number];
const norm=(s:string)=>s.normalize('NFKC').toLowerCase().replace(/[\p{P}\p{Z}\s]+/gu,'');
const baseline='7a1ef241c5f2b4e31af2207ffb7c30b4b05ada29';
// These are specific topic-level screening targets, not imported content or evidence of coverage.
const jeeScreen=[
 ['tg26-m17-02','math-dot-product'],['tg26-m34-02','math-derivative-rules'],['tg26-m37-01','math-definite-integrals'],
 ['tg26-p16-02','physics-ray-optics'],['tg26-p18-04','physics-electric-field'],['tg26-p20-05','physics-dc-networks'],['tg26-p23-03','physics-induction'],
 ['tg26-c1-03','chem-atomic-wave-model'],['tg26-c3-05','chem-bond-orbitals'],['tg26-c15-02','chem-vapour-pressure'],['tg26-c16-04','chem-electrochemical-cell']
] as const;
export function reconciledBank(){
 const b=clauseBank(),byClause=new Map(b.catalogue.map(c=>[c.id,c])),byId=new Map(b.items.map(q=>[q.id,q])),linked=new Map(b.catalogue.map(c=>[c.id,[...c.questionIds]])),seen=new Set(b.catalogue.flatMap(c=>c.questionIds)),stems=new Set(b.items.map(q=>norm(q.stem)));
 const prior=seen.size;
 for(const l of [...math,...physical,...biology]){
  const q=byId.get(l.questionId),c=byClause.get(l.clauseId);
  if(!q||!c||seen.has(q.id)||q.chapterId!==c.chapterId||q.subject!==c.subject||q.stem!==l.expectedStem||q.correctIndex!==l.expectedCorrectIndex||q.solution!==l.expectedSolution||JSON.stringify(q.choices)!==JSON.stringify(l.expectedChoices)||l.scope!=='partial-topic-evidence'||l.review!=='pending')throw Error('Invalid or stale reconciliation '+l.questionId);
  seen.add(q.id);linked.get(c.id)!.push(q.id);
 }
 if(seen.size!==b.items.length)throw Error('Unreconciled existing question');
 const reconciledTopics=[...linked.values()].filter(ids=>ids.length).length;
 const added=gaps.map(q=>{
  const c=byClause.get(q.clauseId),format=practiceFormats.find(f=>f===q.format);
  if(!c||c.chapterId!==q.chapterId||c.subject!==q.subject||!format||format==='diagram-interpretation'||seen.has(q.id)||linked.get(c.id)!.length||stems.has(norm(q.stem))||q.review!=='draft'||q.publicationReady!==false||!q.revision.trim()||q.optionRationales.length!==4||q.optionRationales.some(r=>!r.trim())||q.optionRationales[q.correctIndex]!==q.solution)throw Error('Invalid targeted gap '+q.id);
  seen.add(q.id);stems.add(norm(q.stem));linked.get(c.id)!.push(q.id);
  return {...q,format,subject:q.subject as Subject,choices:q.choices as unknown as Question['choices'],correctIndex:q.correctIndex as Question['correctIndex'],review:'draft' as const};
 });
 const items=[...b.items,...added];validateInventory(items);
 if(items.length!==seen.size||items.some(q=>q.optionRationales?.length!==4||q.optionRationales[q.correctIndex]!==q.solution))throw Error('Incomplete question evidence or explanations');
 const catalogue=b.catalogue.map(c=>({...c,questionIds:linked.get(c.id)!,evidenceStatus:linked.get(c.id)!.length?'partial-topic-evidence-pending-review':'unverified',publicationReady:false as const}));
 return {items:structuredClone(items),added:structuredClone(added),formatItems:structuredClone([...b.formatItems,...added]),catalogue:structuredClone(catalogue),lessons:b.lessons,previousLinks:prior,reconciledLinks:math.length+physical.length+biology.length,reconciledTopics,publicationReady:false as const,currentCycleVerified:false as const};
}
export function crossProgrammeScreen(){
 const b=reconciledBank(),byClause=new Map(b.catalogue.map(c=>[c.id,c]));
 const jee=jeeScreen.map(([clauseId,sourceConcept])=>{
  const c=byClause.get(clauseId),ch=registry.chapters.find(x=>x.id===c?.chapterId);
  if(!c||!ch||!ch.reuseCandidates.some(r=>r.programme==='jee-main'&&'conceptId' in r&&r.conceptId===sourceConcept))throw Error('Invalid JEE candidate '+clauseId);
  const drafts=allDrafts.filter(d=>d.conceptIds.length===1&&d.conceptIds[0]===sourceConcept&&(d.body.kind==='lesson'||(d.body.kind==='question'&&d.body.answer?.type==='single-choice')));
  return {clauseId,programme:'jee-main',sourceCommit:baseline,sourceConcept,resources:drafts.map(d=>({id:d.id,title:d.title,kind:d.body.kind})),status:'candidate-only',eligibleForAssessment:false,publicationReady:false};
 });
 // Pinned starter NEET item was inspected; it tests cellular organisation, not the entire grouped clause.
 const neetRef=reuse.neetResources.find(r=>r.id==='neet-bio-q-001'),c=byClause.get('tg26-b5-01');
 const chapter=registry.chapters.find(x=>x.id===c?.chapterId);
 if(!neetRef||!chapter?.reuseCandidates.some(r=>r.programme==='neet-ug'&&'resourceIds' in r&&r.resourceIds.includes(neetRef.id)&&neetRef.conceptIds.every(id=>r.conceptIds.includes(id))))throw Error('Invalid NEET candidate');
 return {jee,neet:[{clauseId:'tg26-b5-01',programme:'neet-ug',sourceCommit:reuse.neetCommit,resourceId:neetRef.id,sourceConcepts:neetRef.conceptIds,status:'candidate-only',eligibleForAssessment:false,publicationReady:false}],publicationReady:false as const};
}
export function reconciledPractice(stream:Stream,clauseId:string,limit=20){
 const b=reconciledBank(),c=b.catalogue.find(x=>x.id===clauseId),profile=examProfile(stream);
 if(!c||!profile.quotas[c.subject]||!Number.isSafeInteger(limit)||limit<1||limit>40)throw Error('Invalid clause practice');
 const ids=new Set(c.questionIds),selected=b.items.filter(q=>ids.has(q.id)).slice(0,limit);
 return {clause:c,selected,available:ids.size,missing:Math.max(0,limit-selected.length),publicationReady:false as const};
}
export function reconciledFormatPractice(stream:Stream,format:PracticeFormat,limit=20){
 const profile=examProfile(stream);
 if(!practiceFormats.includes(format)||!Number.isSafeInteger(limit)||limit<1||limit>40)throw Error('Invalid format practice');
 const pool=reconciledBank().formatItems.filter(q=>q.format===format&&profile.quotas[q.subject]>0);
 return {selected:pool.slice(0,limit),available:pool.length,missing:Math.max(0,limit-pool.length),publicationReady:false as const};
}
export function reconciledChapterDrill(stream:Stream,chapterId:string,limit:number){return planChapterDrill(stream,chapterId,limit,reconciledBank().items);}
export function reconciledSeries(stream:Stream){return preservedSeries(stream);}
export function reconciliationAudit(){
 const b=reconciledBank(),screen=crossProgrammeScreen(),remaining=b.catalogue.filter(c=>!c.questionIds.length);
 const rows=subjects.map(subject=>{const cs=b.catalogue.filter(c=>c.subject===subject);return {subject,topics:cs.length,topicsWithPartialEvidence:cs.filter(c=>c.questionIds.length).length,remaining:cs.filter(c=>!c.questionIds.length).length,questions:b.items.filter(q=>q.subject===subject).length,newQuestions:b.added.filter(q=>q.subject===subject).length};});
 return {baseline,rows,originalQuestions:b.items.length,linkedQuestions:b.catalogue.reduce((n,c)=>n+c.questionIds.length,0),previousLinks:b.previousLinks,reconciledLinks:b.reconciledLinks,reconciledTopics:b.reconciledTopics,newQuestions:b.added.length,topicGroups:b.catalogue.length,topicsWithPartialEvidence:b.catalogue.length-remaining.length,remaining:remaining.length,practiceFormatCounts:practiceFormats.map(format=>({format,count:b.formatItems.filter(q=>q.format===format).length})),crossProgrammeScreen:{jeeTargets:screen.jee.length,jeeTargetsWithResources:screen.jee.filter(x=>x.resources.length).length,jeeResourceReferences:screen.jee.reduce((n,x)=>n+x.resources.length,0),neetResourceReferences:screen.neet.length},reviewQueue:remaining.map(c=>({id:c.id,subject:c.subject,title:c.title,chapterId:c.chapterId,anchors:c.anchors,status:'requires-resource-review-or-authoring'})),facultyApproved:0,currentCycleVerified:false as const,publicationReady:false as const};
}
