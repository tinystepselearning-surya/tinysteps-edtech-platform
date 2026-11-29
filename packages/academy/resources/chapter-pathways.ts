import {conceptReviewOrder,type Reference} from '../knowledge/registry.ts';
import {buildResourceDirectory,type ResourceItem} from './directory.ts';
import type {DraftInput,Question} from '../content/library.ts';
const levels=['foundation','application','challenge'] as const;
type Level=typeof levels[number];
type PracticeGroup={difficulty:Level;questionIds:string[]};
export function buildChapterPathways(reference:Reference,drafts:readonly DraftInput[]){
 const ordered=conceptReviewOrder(reference),byId=new Map(ordered.map(c=>[c.id,c]));
 const directory=buildResourceDirectory(reference,drafts),questions=new Map(drafts.filter((d):d is DraftInput&{body:Question}=>d.body.kind==='question').map(d=>[d.id,d.body]));
 const group=(items:readonly ResourceItem[]):PracticeGroup[]=>levels.map(difficulty=>({difficulty,questionIds:items.filter(q=>questions.get(q.id)?.difficulty===difficulty).map(q=>q.id)}));
 return directory.map(unit=>{
  const scope=new Set(unit.conceptIds),external=new Set<string>();
  const steps=ordered.filter(c=>scope.has(c.id)).map(c=>{
   for(const id of c.prerequisites)if(!scope.has(id))external.add(id);
   return {conceptId:c.id,title:c.title,objective:c.objective,prerequisites:c.prerequisites.slice(),lessons:unit.lessons.filter(l=>l.conceptIds.includes(c.id)),practice:group(unit.questions.filter(q=>q.conceptIds.includes(c.id)))};
  });
  const foundations=ordered.filter(c=>external.has(c.id)).map(c=>({conceptId:c.id,title:c.title,subject:c.subject,lessons:drafts.filter(d=>d.body.kind==='lesson'&&d.conceptIds.includes(c.id)).map(d=>({id:d.id,title:d.title}))}));
  return {unitId:unit.unitId,title:unit.title,steps,foundations,practice:group(unit.questions),questionCount:unit.questions.length,lessonCount:unit.lessons.length};
 });
}
export function chapterPracticeBatch(ids:readonly string[],offset=0){
 if(!Number.isSafeInteger(offset)||offset<0||offset%30!==0)throw Error('Invalid practice batch offset');
 return [...new Set(ids)].slice(offset,offset+30);
}
