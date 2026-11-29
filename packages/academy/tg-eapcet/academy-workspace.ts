import registry from './registry.json' with {type:'json'};
import {historicalRevision,historicalBank} from './historical-bank.ts';
import {visualLibrary} from './visual-library.ts';
import {examProfile,subjects,type Subject,type Stream} from './programme.ts';
import type {TestConfig} from './test-centre.ts';
export const workspaceViews=['dashboard','library','lab','revision','tests'] as const;
export type WorkspaceView=typeof workspaceViews[number];
let data:ReturnType<typeof historicalRevision>|undefined;
let visuals:ReturnType<typeof visualLibrary>|undefined;
const revision=()=>data??=historicalRevision();
const lab=()=>visuals??=visualLibrary();
export function academyCatalogue(stream:Stream){
 const p=examProfile(stream),r=revision(),v=lab();
 const eligible=subjects.filter(s=>p.quotas[s]>0),allows=(s:string)=>eligible.some(x=>x===s);
 const groups=r.groups.filter(g=>allows(g.subject)),groupMap=new Map(groups.map(g=>[g.clauseId,g]));
 const legacy=r.structuredLessons.filter(l=>allows(l.subject)).map(l=>({...l,scope:'registry-concept' as const}));
 const direct=r.clauseLessons.flatMap(l=>{const g=groupMap.get(l.clauseId);return g?[{...l,chapterId:g.chapterId,subject:g.subject,scope:'direct-topic' as const}]:[];});
 const lessons=[...legacy,...direct];
 const activities=[...v.models.map(m=>({id:m.id,title:m.title,subject:m.subject,lessonId:m.lessonId,kind:'model' as const})),...v.schematics.map(m=>({id:m.id,title:m.title,subject:m.subject,lessonId:m.lessonId,kind:'schematic' as const}))].filter(m=>allows(m.subject));
 const chapters=registry.chapters.filter(c=>allows(c.subject)).map(c=>{const topics=groups.filter(g=>g.chapterId===c.id),chapterLessons=lessons.filter(l=>l.chapterId===c.id),lessonIds=new Set(chapterLessons.map(l=>l.id));return{id:c.id,subject:c.subject as Subject,title:c.title,ordinal:c.ordinal,concepts:c.topics,topics:topics.map(t=>({id:t.clauseId,title:t.title,questionCount:t.cards.length,directLessonIds:t.lessonIds})),questions:topics.reduce((n,t)=>n+t.cards.length,0),lessonIds:chapterLessons.map(l=>l.id),activities:activities.filter(a=>lessonIds.has(a.lessonId))};});
 const rows=eligible.map(subject=>({subject,chapters:chapters.filter(c=>c.subject===subject).length,topics:groups.filter(g=>g.subject===subject).length,questions:groups.filter(g=>g.subject===subject).reduce((n,g)=>n+g.cards.length,0),lessons:lessons.filter(l=>l.subject===subject).length,activities:activities.filter(a=>a.subject===subject).length,quota:p.quotas[subject]}));
 return {stream,subjects:eligible,chapters,groups,lessons,activities,legacyRecall:r.legacy.recall.filter(l=>allows(l.subject)),quickFacts:r.legacy.facts.filter(f=>allows(f.subject)),rows,counts:{chapters:chapters.length,topics:groups.length,questions:groups.reduce((n,g)=>n+g.cards.length,0),lessons:lessons.length,activities:activities.length,mocks:3},referenceCycle:2026,targetCycle:2027,currentCycleVerified:false as const,publicationReady:false as const,fee:0 as const};
}
export function filterChapters(c:ReturnType<typeof academyCatalogue>,subject:Subject|'all',query:string){if(subject!=='all'&&!c.subjects.includes(subject))throw Error('Subject outside stream');
 const terms=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
 return c.chapters.filter(ch=>(subject==='all'||ch.subject===subject)&&terms.every(t=>[ch.title,ch.subject,...ch.concepts.map(x=>x.title),...ch.topics.map(x=>x.title)].join(' ').toLowerCase().includes(t)));
}
export function findChapters(stream:Stream,subject:Subject|'all',query:string){return filterChapters(academyCatalogue(stream),subject,query);}
export function launchPractice(stream:Stream,scope:{chapterId:string}|{clauseId:string},count=10):TestConfig{
 if(!Number.isSafeInteger(count)||count<1||count>40)throw Error('Invalid practice count');
 const c=academyCatalogue(stream);
 if('chapterId' in scope){const ch=c.chapters.find(x=>x.id===scope.chapterId);if(!ch||!ch.questions)throw Error('Chapter outside stream');return {stream,mode:'chapter',chapterId:ch.id,count:Math.min(count,ch.questions),seed:0};}
 const t=c.groups.find(x=>x.clauseId===scope.clauseId);if(!t||!t.cards.length)throw Error('Topic outside stream');return {stream,mode:'topic',clauseId:t.clauseId,count:Math.min(count,t.cards.length),seed:0};
}
export function programmeSummary(){
 const b=historicalBank(),r=revision(),v=lab();return {chapters:registry.chapters.length,topics:b.catalogue.length,concepts:registry.chapters.reduce((n,c)=>n+c.topics.length,0),questions:b.items.length,lessons:r.structuredLessons.length+r.clauseLessons.length,derivedRecall:r.groups.reduce((n,g)=>n+g.cards.length,0),legacyRecall:r.legacy.recall.length,quickFacts:r.legacy.facts.length,models:v.models.length,schematics:v.schematics.length,mocks:6,publicationReady:false as const,currentCycleVerified:false as const};
}
