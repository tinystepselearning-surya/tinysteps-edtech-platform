// Review-only composition; do not import from any public Academy entrypoint.
import cross from '../../../packages/academy/knowledge/ap-eapcet-2026-crosswalk.json' with {type:'json'};
import starter from '../../../packages/academy/knowledge/ap-eapcet-2026-draft.json' with {type:'json'};
import gaps from '../../../packages/academy/content/ap-eapcet-gap-drafts.json' with {type:'json'};
import {allDrafts} from '../../../packages/academy/content/draft-inventory.ts';
import {resolveApResources} from '../../../packages/academy/assessment/ap-eapcet-resources.mjs';
import {extendApBank,planApChapterSet} from '../../../packages/academy/assessment/ap-eapcet-bank.mjs';
import {buildApRevision,apRevisionPriorities,planApAdaptiveDrill} from '../../../packages/academy/assessment/ap-eapcet-revision.mjs';
import {buildApMockInventory,apMockCapacity,planApMockSeries} from '../../../packages/academy/assessment/ap-eapcet-mock-series.mjs';
const resolved=resolveApResources(cross,starter,gaps,allDrafts);
const bank=extendApBank(resolved,cross);
const revision=buildApRevision(bank,cross);
export const inventory=buildApMockInventory(revision,cross);
export const learning={...revision,config:inventory.config};
export const subjects={mathematics:'Mathematics',physics:'Physics',chemistry:'Chemistry',botany:'Botany',zoology:'Zoology'};
export const streams={engineering:{title:'Engineering',subtitle:'Mathematics · Physics · Chemistry',subjects:['mathematics','physics','chemistry']},'agriculture-pharmacy':{title:'Agriculture & Pharmacy',subtitle:'Botany · Zoology · Physics · Chemistry',subjects:['botany','zoology','physics','chemistry']}};
export const views=['overview','chapters','revision','questions','mock','performance'];
export const units=cross.units;
export const sources=cross.sources;
export const questions=inventory.config.questions;
export const references=revision.references;
export const cards=revision.cards;
export const lessons=gaps.lessons;
export const unitById=new Map(units.map(u=>[u.id,u]));
export function scope(stream){if(!Object.hasOwn(streams,stream))throw Error('Unknown stream');return units.filter(u=>streams[stream].subjects.includes(u.subject)&&Object.hasOwn(u.sourceSections,stream));}
export function questionScope(stream){const ids=new Set(scope(stream).map(u=>u.id));return questions.filter(q=>ids.has(q.chapterId));}
export function unitResources(id){const row=resolved.rows.find(r=>r.unitId===id);if(!row)throw Error('Unknown unit');return {lessons:lessons.filter(l=>l.unitId===id),reference:references.find(r=>r.unitId===id),questions:questions.filter(q=>q.chapterId===id),sharedLessonCandidates:row.sharedLessonCandidates.length,sharedMcqCandidates:row.sharedMcqCandidates.length,externalCandidates:row.externalCandidateCount};}
export function getView(hash){const v=String(hash).replace(/^#/,'');return views.includes(v)?v:'overview';}
export function formatTime(seconds){const n=Math.max(0,Math.ceil(seconds));return [Math.floor(n/3600),Math.floor(n%3600/60),n%60].map(x=>String(x).padStart(2,'0')).join(':');}
export function makePractice(stream,opts){return planApChapterSet(learning,stream,opts);}
export function makeAdaptive(stream,opts){return planApAdaptiveDrill(learning,stream,opts);}
export function priorities(stream,attempts){return apRevisionPriorities(learning,stream,attempts);}
export function mockCapacity(stream){return apMockCapacity(inventory,stream);}
export function makeSeries(stream){return planApMockSeries(inventory,stream,{count:2,seed:'ap-review-v1'});}
export function attemptEvidence(result,sequence){return result.review.filter(q=>q.seconds>0||q.response!==null).map((q,i)=>({attemptId:'review-'+sequence+'-'+i,questionId:q.id,outcome:q.outcome,seconds:q.seconds}));}
