import raw from './chapter-bank.json' with {type:'json'};
import registry from './registry.json' with {type:'json'};
import gap from './gap-content.json' with {type:'json'};
import concepts from './concept-content.json' with {type:'json'};
import {conceptContent} from './concept-content.ts';
import {subjects,validateInventory,planFullMock,planChapterDrill,examProfile,type Subject,type Stream,type Question} from './programme.ts';
const target:Record<Subject,number>={mathematics:240,physics:120,chemistry:120,botany:120,zoology:120};
const pilotTags:Record<string,string[]>={'tg-math-001':['tg-functions-c2'],'tg-math-002':['tg-functions-c1'],'tg-phys-001':['tg-linear-motion-c3'],'tg-phys-002':['tg-linear-motion-c3'],'tg-chem-001':['tg-atomic-structure-c3'],'tg-chem-002':['tg-atomic-structure-c3'],'tg-bot-001':['tg-plant-reproduction-c4'],'tg-bot-002':['tg-plant-reproduction-c5'],'tg-zoo-001':['tg-circulation-c2'],'tg-zoo-002':['tg-circulation-c1']};
const normalize=(s:string)=>s.normalize('NFKC').toLowerCase().replace(/[\p{P}\p{Z}\s]+/gu,' ').trim();
const stemKey=(s:string)=>normalize(s).replace(/\s+/g,'');
const templateKey=(s:string)=>normalize(s).replace(/\d+(?:[.,]\d+)?/g,'#');
export function chapterBank(){
 if(raw.referenceCycle!==2026||raw.targetCycle!==2027||raw.publicationReady!==false||raw.facultyReview!=='pending')throw Error('Historical draft only');
 const byChapter=new Map(registry.chapters.map(c=>[c.id,c])),newIds=new Set<string>();
 const newQuestions=raw.questions.map(q=>{
  const c=byChapter.get(q.chapterId);
  if(!c||c.subject!==q.subject||q.referenceCycle!==2026||q.review!=='draft'||q.authoring!=='independent-original'||!['foundation','application','multi-step'].includes(q.difficulty)||q.conceptIds.length!==1||!c.topics.some(t=>t.id===q.conceptIds[0])||newIds.has(q.id)||q.optionRationales.length!==4||q.optionRationales.some(x=>!x.trim())||q.optionRationales[q.correctIndex]!==q.solution||q.choices.length!==4||!Number.isInteger(q.correctIndex)||q.correctIndex<0||q.correctIndex>3||q.targetSeconds<30||q.targetSeconds>120)throw Error('Invalid chapter question: '+q.id);
  newIds.add(q.id);
  return {...q,subject:q.subject as Subject,review:'draft' as const,choices:q.choices as unknown as Question['choices'],correctIndex:q.correctIndex as Question['correctIndex']};
 });
 const prior=conceptContent().items,items=[...prior,...newQuestions];validateInventory(items);
 const stems=new Set<string>(),tags=new Map<string,readonly string[]>([...Object.entries(pilotTags),...[...gap.questions,...concepts.questions,...raw.questions].map(q=>[q.id,q.conceptIds] as const)]);
 for(const q of items){
  const key=stemKey(q.stem),c=byChapter.get(q.chapterId),ids=tags.get(q.id);
  if(!key||stems.has(key)||!c||!ids?.length||ids.some(id=>!c.topics.some(t=>t.id===id)))throw Error('Duplicate normalized stem or invalid concept: '+q.id);
  stems.add(key);
 }
 return {items:structuredClone(items),newQuestions:structuredClone(newQuestions),tagged:items.map(q=>({id:q.id,chapterId:q.chapterId,subject:q.subject,conceptIds:[...tags.get(q.id)!]})),publicationReady:false as const};
}
export function questionAudit(){
 const {items,newQuestions,tagged}=chapterBank();
 const covered=new Set(tagged.flatMap(q=>q.conceptIds)),chapterIds=new Set(items.map(q=>q.chapterId)),newIds=new Set(newQuestions.map(q=>q.id));
 const templates=new Map<string,string[]>();
 for(const q of items){const key=q.chapterId+'|'+templateKey(q.stem);const arr=templates.get(key)||[];arr.push(q.id);templates.set(key,arr);}
 const possibleTemplateDuplicates=[...templates.values()].filter(ids=>ids.length>1);
 const rows=subjects.map(subject=>{
  const chapters=registry.chapters.filter(c=>c.subject===subject),topics=chapters.flatMap(c=>c.topics),pool=items.filter(q=>q.subject===subject),fresh=newQuestions.filter(q=>q.subject===subject);
  return {subject,questions:pool.length,newQuestions:fresh.length,chapters:chapters.length,chaptersWithQuestions:chapters.filter(c=>chapterIds.has(c.id)).length,concepts:topics.length,conceptsWithQuestions:topics.filter(t=>covered.has(t.id)).length,target:target[subject],targetShortage:Math.max(0,target[subject]-pool.length),difficulty:{foundation:fresh.filter(q=>q.difficulty==='foundation').length,application:fresh.filter(q=>q.difficulty==='application').length,multiStep:fresh.filter(q=>q.difficulty==='multi-step').length,unclassifiedLegacy:pool.filter(q=>!newIds.has(q.id)).length}};
 });
 return {rows,total:items.length,added:newQuestions.length,chaptersWithQuestions:chapterIds.size,conceptsWithQuestions:covered.size,conceptsWithoutQuestions:registry.chapters.flatMap(c=>c.topics.filter(t=>!covered.has(t.id)).map(t=>({chapterId:c.id,subject:c.subject,conceptId:t.id,title:t.title}))),target:720,targetShortage:rows.reduce((n,r)=>n+r.targetShortage,0),possibleTemplateDuplicates,facultyApproved:0,academicReview:'pending' as const,currentCycleVerified:false as const,publicationReady:false as const};
}
export function bankMock(stream:Stream){return planFullMock(stream,chapterBank().items);}
export function bankDrill(stream:Stream,chapterId:string,limit:number){return planChapterDrill(stream,chapterId,limit,chapterBank().items);}
// Draft only. Allocate disjoint pools by rotating chapter coverage, not by recycling scarce questions.
export function disjointDraftMocks(stream:Stream,count:number){
 if(!Number.isSafeInteger(count)||count<1||count>3)throw Error('Invalid mock count');
 const profile=examProfile(stream),items=chapterBank().items;
 const pools=subjects.filter(s=>profile.quotas[s]>0).map(subject=>{
 const groups=registry.chapters.filter(c=>c.subject===subject).map(c=>items.filter(q=>q.chapterId===c.id).sort((a,b)=>a.id.localeCompare(b.id)));
 const ordered:Question[]=[];for(let i=0;i<Math.max(0,...groups.map(g=>g.length));i++)for(const g of groups)if(g[i])ordered.push(g[i]);
 return {subject,ordered,quota:profile.quotas[subject]};
 });
 return Array.from({length:count},(_,index)=>{const cells=pools.map(p=>{const selected=p.ordered.slice(index*p.quota,(index+1)*p.quota);return {subject:p.subject,required:p.quota,selected,missing:p.quota-selected.length};});const missing=cells.reduce((n,c)=>n+c.missing,0);return {index:index+1,stream,cells,missing,complete:missing===0,publicationReady:false as const};});
}
