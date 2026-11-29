import {conceptContent} from './concept-content.ts';
import {modelCatalogue} from './visual-models.ts';
import diagrams from './visual-diagrams.json' with {type:'json'};
import quick from './revision-facts.json' with {type:'json'};
import {subjects,type Subject} from './programme.ts';
export function visualLibrary(){
 const {lessons}=conceptContent(),byId=new Map(lessons.map(l=>[l.id,l])),seen=new Set<string>();
 const check=(m:{id:string;lessonId:string;title:string;assumptions:string;prediction:string;experiment:string;answer:string})=>{
 const l=byId.get(m.lessonId);if(!l||seen.has(m.id)||[m.title,m.assumptions,m.prediction,m.experiment,m.answer].some(s=>!s.trim()))throw Error('Invalid model reference');seen.add(m.id);return l;
 };
 const models=modelCatalogue.map(m=>({...m,subject:check(m).subject}));
 const schematics=diagrams.map(d=>{
 const l=check(d),nodes=new Set(d.nodes.map(n=>n.id));
 if(nodes.size!==d.nodes.length||d.nodes.length<2||d.nodes.some(n=>!n.label.trim()||!n.explanation.trim()||!Number.isFinite(n.x)||!Number.isFinite(n.y)||n.x<0||n.x>100||n.y<0||n.y>100)||d.edges.some(e=>!nodes.has(e.from)||!nodes.has(e.to)||e.from===e.to))throw Error('Invalid diagram');
 return {...d,subject:l.subject};
 });
 return {models:structuredClone(models),schematics:structuredClone(schematics),publicationReady:false as const};
}
export function revisionLibrary(){
 const {lessons}=conceptContent(),byId=new Map(lessons.map(l=>[l.id,l])),seen=new Set<string>();
 const recall=lessons.map(l=>({id:l.id+'-recall',lessonId:l.id,subject:l.subject,title:l.title,conceptIds:l.conceptIds,question:l.practice,answer:l.practiceAnswer,speedTip:l.speedTip,misconception:l.misconception}));
 const facts=quick.map(f=>{const l=byId.get(f.lessonId);if(!l||seen.has(f.id)||[f.title,f.expression,f.condition].some(s=>!s.trim()))throw Error('Invalid revision fact');seen.add(f.id);return{...f,subject:l.subject,conceptIds:l.conceptIds};});
 return {recall:structuredClone(recall),facts:structuredClone(facts),publicationReady:false as const};
}
export function searchRevision(subject:Subject|'all'='all',query=''){
 if(subject!=='all'&&!subjects.includes(subject))throw Error('Invalid subject');
 const data=revisionLibrary(),terms=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
 const matches=(r:{subject:string},text:string)=> (subject==='all'||subject===r.subject)&&terms.every(t=>text.toLowerCase().includes(t));
 return {...data,recall:data.recall.filter(r=>matches(r,[r.title,r.question,r.answer,r.speedTip,r.misconception].join(' '))),facts:data.facts.filter(r=>matches(r,[r.title,r.expression,r.condition].join(' ')))};
}
