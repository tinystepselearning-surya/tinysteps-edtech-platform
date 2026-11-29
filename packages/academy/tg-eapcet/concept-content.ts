import raw from './concept-content.json' with {type:'json'};
import registry from './registry.json' with {type:'json'};
import {gapContent} from './gap-content.ts';
import {validateInventory,planFullMock,planChapterDrill,type Question,type Stream} from './programme.ts';
export function conceptContent(){
 if(raw.referenceCycle!==2026||raw.publicationReady!==false||raw.facultyReview!=='pending')throw Error('Historical draft only');
 const lessonIds=new Set<string>(),conceptIds=new Set<string>();
 for(const l of raw.lessons){
  const c=registry.chapters.find(c=>c.id===l.chapterId);
  if(!c||c.subject!==l.subject||!c.reuseCandidates.length||l.review!=='draft'||l.conceptIds.length!==1||!c.topics.some(t=>t.id===l.conceptIds[0])||lessonIds.has(l.id)||conceptIds.has(l.conceptIds[0])||[l.title,l.explanation,l.workedExample,l.practice,l.practiceAnswer,l.speedTip,l.misconception].some(x=>!x.trim()))throw Error('Invalid concept lesson');
  lessonIds.add(l.id);conceptIds.add(l.conceptIds[0]);
 }
 const newItems=raw.questions.map(q=>{
  const l=raw.lessons.find(l=>l.chapterId===q.chapterId&&l.conceptIds[0]===q.conceptIds[0]);
  if(!l||q.subject!==l.subject||q.conceptIds.length!==1||q.review!=='draft'||q.choices.length!==4||!Number.isInteger(q.correctIndex)||q.correctIndex<0||q.correctIndex>3)throw Error('Invalid concept question');
  const {conceptIds,...rest}=q;return {...rest,subject:q.subject as Question['subject'],review:'draft' as const,choices:q.choices as unknown as Question['choices'],correctIndex:q.correctIndex as Question['correctIndex']};
 });
 const gap=gapContent(),items=[...gap.items,...newItems];validateInventory(items);
 return {lessons:structuredClone([...gap.lessons,...raw.lessons]),items:structuredClone(items),publicationReady:false as const};
}
export function conceptMock(stream:Stream){return planFullMock(stream,conceptContent().items);}
export function conceptDrill(stream:Stream,chapterId:string,limit:number){return planChapterDrill(stream,chapterId,limit,conceptContent().items);}
