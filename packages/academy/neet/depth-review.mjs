import registry from './registry.json' with {type:'json'};
import a from './biology-depth-a.json' with {type:'json'};
import b from './biology-depth-b.json' with {type:'json'};
import {biologyDraft} from './biology-inventory.mjs';
const need=(x,m)=>{if(!x)throw Error(m)};
const norm=s=>s.trim().normalize('NFC').toLowerCase().replace(/\s+/g,' ');
const chapters=new Map(registry.chapters.map(c=>[c.id,c]));
export function validateDepth(batches){
 const ids=new Set(biologyDraft.questions.map(q=>q.id)),stems=new Set(biologyDraft.questions.map(q=>norm(q.stem))),rows=[];
 for(const batch of batches){need(batch.schemaVersion===1&&batch.referenceCycle===2026&&Array.isArray(batch.questions),'Invalid depth batch');for(const q of batch.questions){
 need(typeof q.id==='string'&&!ids.has(q.id)&&q.status==='draft'&&q.publicationReady===false,'Invalid depth identity or authority');ids.add(q.id);
 need(chapters.get(q.chapterId)?.concepts.some(c=>c.id===q.conceptId),'Unknown depth concept');
 need(typeof q.stem==='string'&&q.stem.trim()&&!stems.has(norm(q.stem)),'Duplicate depth question');stems.add(norm(q.stem));
 need(q.difficulty==='application'&&Array.isArray(q.choices)&&q.choices.length===4&&q.choices.every(c=>typeof c.text==='string'&&c.text.trim()&&typeof c.rationale==='string'&&c.rationale.trim()&&typeof c.correct==='boolean')&&new Set(q.choices.map(c=>norm(c.text))).size===4&&q.choices.filter(c=>c.correct).length===1,'Invalid depth choices');
 rows.push(structuredClone(q));
 }}return rows;
}
const rows=validateDepth([a,b]);
export function depthInventory(){return structuredClone(rows)}
export function depthQuestions(chapterId){if(!chapters.has(chapterId))throw Error('Unknown chapter');return rows.filter(q=>q.chapterId===chapterId).map(({choices,...q})=>({...q,choices:choices.map(c=>c.text)}))}
export function depthFeedback(id,index){const q=rows.find(q=>q.id===id);need(q&&Number.isInteger(index)&&index>=0&&index<4,'Invalid depth response');return {correct:q.choices[index].correct,choices:structuredClone(q.choices),publicationReady:false}}
