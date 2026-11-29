import math from './coverage-mathematics.json' with {type:'json'};
import physics from './coverage-physics.json' with {type:'json'};
import chemistry from './coverage-chemistry.json' with {type:'json'};
import biology from './coverage-biology.json' with {type:'json'};
import registry from './registry.json' with {type:'json'};
import {chapterBank,questionAudit} from './chapter-bank.ts';
import {subjects,examProfile,validateInventory,planChapterDrill,type Question,type Stream,type Subject} from './programme.ts';
const target:Record<Subject,number>={mathematics:240,physics:120,chemistry:120,botany:120,zoology:120};
const stemKey=(s:string)=>s.normalize('NFKC').toLowerCase().replace(/[\p{P}\p{Z}\s]+/gu,'');
const templateKey=(s:string)=>s.normalize('NFKC').toLowerCase().replace(/[\p{P}\p{Z}\s]+/gu,' ').trim().replace(/\d+(?:[.,]\d+)?/g,'#');
export function coverageBank(){
 const prior=chapterBank(),oldTopics=new Set(prior.tagged.flatMap(q=>q.conceptIds));
 const expected=new Set(registry.chapters.flatMap(c=>c.topics.filter(t=>!oldTopics.has(t.id)).map(t=>t.id))),remaining=new Set(expected);
 const byChapter=new Map(registry.chapters.map(c=>[c.id,c]));
 const newQuestions=[...math,...physics,...chemistry,...biology].map(q=>{
  const c=byChapter.get(q.chapterId);
  if(!c||c.subject!==q.subject||q.referenceCycle!==2026||q.review!=='draft'||q.authoring!=='independent-original'||!['foundation','application','multi-step'].includes(q.difficulty)||q.conceptIds.length!==1||!c.topics.some(t=>t.id===q.conceptIds[0])||!remaining.delete(q.conceptIds[0])||q.choices.length!==4||!Number.isInteger(q.correctIndex)||q.correctIndex<0||q.correctIndex>3||q.targetSeconds<30||q.targetSeconds>120)throw Error('Invalid or repeated gap question: '+q.id);
  return {...q,subject:q.subject as Subject,review:'draft' as const,choices:q.choices as unknown as Question['choices'],correctIndex:q.correctIndex as Question['correctIndex']};
 });
 if(remaining.size)throw Error('Uncovered target concepts: '+remaining.size);
 const items=[...prior.items,...newQuestions];validateInventory(items);
 const stems=new Set<string>();for(const q of items){const k=stemKey(q.stem);if(!k||stems.has(k))throw Error('Duplicate normalized question stem: '+q.id);stems.add(k);}
 const tagged=[...prior.tagged,...newQuestions.map(q=>({id:q.id,chapterId:q.chapterId,subject:q.subject,conceptIds:q.conceptIds}))];
 return {items:structuredClone(items),newQuestions:structuredClone(newQuestions),tagged:structuredClone(tagged),referenceCycle:2026,targetCycle:2027,currentCycleVerified:false as const,publicationReady:false as const,facultyReview:'pending' as const};
}
export function coverageAudit(){
 const b=coverageBank(),prior=questionAudit(),covered=new Set(b.tagged.flatMap(q=>q.conceptIds)),templates=new Map<string,string[]>();
 for(const q of b.items){const k=q.chapterId+'|'+templateKey(q.stem);const a=templates.get(k)||[];a.push(q.id);templates.set(k,a);}
 const rows=subjects.map(subject=>{const chapters=registry.chapters.filter(c=>c.subject===subject),topics=chapters.flatMap(c=>c.topics),pool=b.items.filter(q=>q.subject===subject),fresh=b.newQuestions.filter(q=>q.subject===subject);return{subject,questions:pool.length,added:fresh.length,chapters:chapters.length,chaptersWithQuestions:chapters.filter(c=>pool.some(q=>q.chapterId===c.id)).length,concepts:topics.length,conceptsWithQuestions:topics.filter(t=>covered.has(t.id)).length,target:target[subject],targetShortage:Math.max(0,target[subject]-pool.length),newDifficulty:{foundation:fresh.filter(q=>q.difficulty==='foundation').length,application:fresh.filter(q=>q.difficulty==='application').length,multiStep:fresh.filter(q=>q.difficulty==='multi-step').length}};});
 return {rows,total:b.items.length,added:b.newQuestions.length,previousConcepts:prior.conceptsWithQuestions,conceptsWithQuestions:covered.size,conceptsWithoutQuestions:registry.chapters.flatMap(c=>c.topics.filter(t=>!covered.has(t.id)).map(t=>t.id)),target:720,targetShortage:rows.reduce((n,r)=>n+r.targetShortage,0),possibleTemplateDuplicates:[...templates.values()].filter(v=>v.length>1),newQuestionsWithWorkedSolution:b.newQuestions.length,newQuestionsWithIndividualOptionRationales:0,facultyApproved:0,academicReview:'pending' as const,currentCycleVerified:false as const,publicationReady:false as const};
}
// Draft allocations within a stream are disjoint; common-subject items can be reused across different streams.
export function coverageMocks(stream:Stream,count=1){
 if(!Number.isSafeInteger(count)||count<1||count>3)throw Error('Invalid mock count');
 const profile=examProfile(stream),b=coverageBank();
 const pools=subjects.filter(s=>profile.quotas[s]>0).map(subject=>{
  const groups=registry.chapters.filter(c=>c.subject===subject).map(c=>b.items.filter(q=>q.chapterId===c.id).sort((a,z)=>a.id.localeCompare(z.id)));
  const ordered:Question[]=[];for(let i=0;i<Math.max(0,...groups.map(g=>g.length));i++)for(const g of groups)if(g[i])ordered.push(g[i]);
  return {subject,ordered,quota:profile.quotas[subject]};
 });
 return Array.from({length:count},(_,index)=>{
  const cells=pools.map(p=>{const selected=p.ordered.slice(index*p.quota,(index+1)*p.quota);return{subject:p.subject,required:p.quota,selected,missing:p.quota-selected.length,chapterGroupsRepresented:new Set(selected.map(q=>q.chapterId)).size};});
  const missing=cells.reduce((n,c)=>n+c.missing,0);return {index:index+1,profile,cells,missing,complete:missing===0,publicationReady:false as const,facultyReview:'pending' as const};
 });
}
export function coverageDrill(stream:Stream,chapterId:string,limit:number){return planChapterDrill(stream,chapterId,limit,coverageBank().items);}
