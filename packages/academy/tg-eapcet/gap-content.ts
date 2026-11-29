import raw from './gap-content.json' with {type:'json'};
import registry from './registry.json' with {type:'json'};
import {questions as pilot,validateInventory,planFullMock,planChapterDrill,type Question,type Stream} from './programme.ts';
export function gapContent(){
 if(raw.referenceCycle!==2026||raw.publicationReady!==false||raw.facultyReview!=='pending')throw Error('Draft only');
 const seen=new Set<string>(),chapters=new Set<string>();
 for(const l of raw.lessons){
  const c=registry.chapters.find(c=>c.id===l.chapterId);
  if(!c||c.subject!==l.subject||c.reuseCandidates.length!==0||chapters.has(l.chapterId)||seen.has(l.id)||l.review!=='draft'||!l.conceptIds.length||l.conceptIds.some(id=>!c.topics.some(t=>t.id===id))||[l.title,l.explanation,l.workedExample,l.practice,l.practiceAnswer,l.speedTip,l.misconception].some(x=>!x.trim()))throw Error('Invalid gap lesson');
  seen.add(l.id);chapters.add(l.chapterId);
 }
 const mapped=raw.questions.map(q=>{
  const l=raw.lessons.find(l=>l.chapterId===q.chapterId);
  if(!l||q.subject!==l.subject||!q.conceptIds.length||new Set(q.conceptIds).size!==q.conceptIds.length||q.conceptIds.some(id=>!l.conceptIds.includes(id))||q.review!=='draft'||q.choices.length!==4||!Number.isInteger(q.correctIndex)||q.correctIndex<0||q.correctIndex>3)throw Error('Invalid gap question');
  const {conceptIds,...rest}=q;return {...rest,subject:q.subject as Question['subject'],review:'draft' as const,choices:q.choices as unknown as Question['choices'],correctIndex:q.correctIndex as Question['correctIndex']};
 });
 const items=[...pilot,...mapped];validateInventory(items);
 return {lessons:structuredClone(raw.lessons),items:structuredClone(items),publicationReady:false as const};
}
export function expandedMock(stream:Stream){return planFullMock(stream,gapContent().items);}
export function expandedChapterDrill(stream:Stream,chapterId:string,limit:number){return planChapterDrill(stream,chapterId,limit,gapContent().items);}
