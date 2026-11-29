import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {academicReference,conceptPages} from '../packages/academy/site/academic-pages.ts';
import {allDrafts} from '../packages/academy/content/draft-inventory.ts';
import {chapterPages} from '../packages/academy/site/knowledge-pages.ts';
import {additionalVisuals} from '../packages/academy/content/science-models.ts';
import {advancedVisuals} from '../packages/academy/content/advanced-visuals.ts';
const registeredModels=[...additionalVisuals,...advancedVisuals];
import {guidedExperiments} from '../packages/academy/content/guided-experiments.ts';
import {inventoryCoverage,responseMixCapacity} from '../packages/academy/assessment/inventory.ts';

const requiredBlocks=['explanation','worked-example','independent-practice','retrieval','misconception'];
const levels=['foundation','application','challenge'];
const responseTypes=['single-choice','numeric'];
// Preserve case and signs. Case-sensitive scientific variables can have distinct meaning.
export const normalizeStem=text=>text.normalize('NFC').replace(/\s+/gu,' ').trim();
const words=text=>normalizeStem(text).toLowerCase().match(/[\p{L}\p{N}]+/gu)||[];
const shingles=text=>{const w=words(text);return new Set(w.slice(0,-2).map((_,i)=>w.slice(i,i+3).join(' ')));};
function duplicateGroups(rows,key){
 const map=new Map();for(const row of rows){const k=key(row);if(!k)continue;map.set(k,[...(map.get(k)||[]),row.id]);}
 return [...map.values()].filter(ids=>ids.length>1).map(ids=>ids.sort()).sort((a,b)=>a[0].localeCompare(b[0]));
}
export function auditAcademic({reference=academicReference,drafts=allDrafts,chapters=chapterPages,conceptRoutes=conceptPages,models=registeredModels,experiments=guidedExperiments}={}){
 const inventory=inventoryCoverage(reference,drafts),conceptMap=new Map(reference.concepts.map(c=>[c.id,c])),draftMap=new Map(drafts.map(d=>[d.id,d]));
 assert.equal(draftMap.size,drafts.length,'Duplicate draft ID');
 for(const d of drafts){assert.ok(d.conceptIds.length&&d.conceptIds.every(c=>conceptMap.get(c)?.subject===conceptMap.get(d.conceptIds[0])?.subject)&&conceptMap.has(d.conceptIds[0]),'Invalid draft linkage: '+d.id);}
 const lessons=drafts.filter(d=>d.body.kind==='lesson'),questions=drafts.filter(d=>d.body.kind==='question');
 const subject=d=>conceptMap.get(d.conceptIds[0]).subject;
 const lessonRows=lessons.map(d=>({id:d.id,subject:subject(d),conceptIds:d.conceptIds,blockCount:d.body.blocks.length,missingBlocks:requiredBlocks.filter(k=>!d.body.blocks.some(b=>b.kind===k&&b.text.trim())),characters:d.body.blocks.reduce((n,b)=>n+b.text.trim().length,0),dedicated:d.conceptIds.length===1,modelIds:models.filter(v=>v.lessonId===d.id).map(v=>v.id)}));
 const questionRows=questions.map(d=>({id:d.id,subject:subject(d),conceptIds:d.conceptIds,difficulty:d.body.difficulty,responseType:d.body.answer.type,solutionCharacters:d.body.solution.trim().length,correctPosition:d.body.answer.type==='single-choice'?d.body.answer.choices.findIndex(c=>c.id===d.body.answer.correctId)+1:null,choiceTextDuplicates:d.body.answer.type==='single-choice'?duplicateGroups(d.body.answer.choices,c=>normalizeStem(c.text)):[],shortRationaleCount:d.body.answer.type==='single-choice'?d.body.answer.choices.filter(c=>c.rationale.trim().length<30).length:0}));
 for(const v of models){assert.ok(chapters.some(c=>c.unitId===v.unitId)&&draftMap.get(v.lessonId)?.body.kind==='lesson','Invalid model linkage: '+v.id);}
 for(const e of experiments){assert.ok(models.some(v=>v.id===e.modelId)&&e.questionIds.every(id=>draftMap.get(id)?.body.kind==='question'&&draftMap.get(id).conceptIds.includes(e.conceptId)),'Invalid experiment linkage: '+e.modelId);}
 const conceptRows=inventory.concepts.map(c=>{const ls=lessonRows.filter(d=>d.conceptIds.includes(c.id));return {...c,lessons:ls.length,dedicatedLessons:ls.filter(d=>d.dedicated).length,questionGapToThree:Math.max(0,3-c.total),conceptRoute:conceptRoutes.find(p=>p.concept.id===c.id)?.path??null,modelIds:[...new Set(ls.flatMap(d=>d.modelIds))],missingDifficulty:levels.filter(k=>!c.difficulty[k])};});
 const units=inventory.units.map(u=>{const ids=new Set(u.concepts.map(c=>c.id)),ls=lessonRows.filter(d=>d.conceptIds.some(id=>ids.has(id)));return {id:u.id,title:u.title,subject:u.subject,questions:u.total,lessons:ls.length,missingDifficulty:levels.filter(k=>!u.difficulty[k]),missingResponseTypes:responseTypes.filter(k=>!u.types[k]),gapToTen:Math.max(0,10-u.total),gapToFifteen:Math.max(0,15-u.total),concepts:conceptRows.filter(c=>ids.has(c.id)).map(c=>c.id),chapterRoute:chapters.find(c=>c.unitId===u.id)?.path??null,modelIds:models.filter(v=>v.unitId===u.id).map(v=>v.id)};});
 const exactStems=duplicateGroups(questions,d=>normalizeStem(d.body.stem)),exactSolutions=duplicateGroups(questions,d=>normalizeStem(d.body.solution));
 // Advisory screening only: shared wording can be intentional. Never automatically delete or rewrite.
 const profiles=questions.map(d=>({id:d.id,subject:subject(d),stem:normalizeStem(d.body.stem),grams:shingles(d.body.stem)}));
 const nearStems=[];for(let i=0;i<profiles.length;i++)for(let j=i+1;j<profiles.length;j++){const a=profiles[i],b=profiles[j];if(a.subject!==b.subject||a.stem===b.stem||Math.min(a.grams.size,b.grams.size)<5)continue;let shared=0;for(const s of a.grams)if(b.grams.has(s))shared++;const similarity=shared/(a.grams.size+b.grams.size-shared);if(similarity>=.7)nearStems.push({ids:[a.id,b.id].sort(),similarity:Number(similarity.toFixed(3))});}
 nearStems.sort((a,b)=>b.similarity-a.similarity||a.ids.join('|').localeCompare(b.ids.join('|')));
 const subjects=inventory.subjects.map(s=>({...s,lessons:lessonRows.filter(d=>d.subject===s.subject).length,correctPositions:[1,2,3,4].map(i=>questionRows.filter(q=>q.subject===s.subject&&q.correctPosition===i).length)}));
 const summary={lessons:lessons.length,questions:questions.length,units:units.length,unitsWithResources:units.filter(u=>u.lessons&&u.questions).length,concepts:conceptRows.length,conceptsWithLessons:conceptRows.filter(c=>c.lessons).length,conceptsWithQuestions:conceptRows.filter(c=>c.total).length,conceptsWithOneQuestion:conceptRows.filter(c=>c.total===1).length,conceptsBelowThree:conceptRows.filter(c=>c.total<3).length,conceptsWithoutDedicatedLesson:conceptRows.filter(c=>!c.dedicatedLessons).length,unitsBelowTen:units.filter(u=>u.gapToTen).length,unitsBelowFifteen:units.filter(u=>u.gapToFifteen).length,unitsMissingDifficulty:units.filter(u=>u.missingDifficulty.length).length,unitsMissingResponseType:units.filter(u=>u.missingResponseTypes.length).length,minQuestionsPerUnit:Math.min(...units.map(u=>u.questions)),maxQuestionsPerUnit:Math.max(...units.map(u=>u.questions)),models:models.length,unitsWithRegisteredModels:units.filter(u=>u.modelIds.length).length,guidedExperiments:experiments.length,lessonsMissingBlocks:lessonRows.filter(d=>d.missingBlocks.length).length,shortSolutionScreen:questionRows.filter(q=>q.solutionCharacters<80).length,multiConceptQuestions:questions.filter(d=>d.conceptIds.length>1).length,exactStemGroups:exactStems.length,exactSolutionGroups:exactSolutions.length,nearStemPairs:nearStems.length,duplicateChoiceQuestions:questionRows.filter(q=>q.choiceTextDuplicates.length).length};
 return {mode:'HISTORICAL_DRAFT_AUDIT',cycle:reference.cycle,inventorySha256:createHash('sha256').update(JSON.stringify({reference,drafts,models,experiments})).digest('hex'),targets:{questionsPerConcept:3,questionsPerUnit:15,solutionLengthScreenCharacters:80,nearStemJaccard:.7,nearStemMinTrigrams:5},summary,subjects,units,concepts:conceptRows,lessons:lessonRows,questions:questionRows,duplicateScreen:{exactStems,exactSolutions,nearStems},responseMixCapacity:[responseMixCapacity(inventory,20,5),responseMixCapacity(inventory,15,5)],priority:{zeroQuestionConcepts:conceptRows.filter(c=>!c.total),zeroLessonConcepts:conceptRows.filter(c=>!c.lessons),depthConcepts:conceptRows.filter(c=>c.total<3).sort((a,b)=>a.total-b.total||a.id.localeCompare(b.id)),depthUnits:units.filter(u=>u.gapToFifteen).sort((a,b)=>a.questions-b.questions||a.id.localeCompare(b.id)),unitsWithoutRegisteredModels:units.filter(u=>!u.modelIds.length).map(u=>u.id),solutionReviewIds:questionRows.filter(q=>q.solutionCharacters<80).map(q=>q.id)},limitations:['Historical 2026 unit registry; current-cycle syllabus not verified.','Counts measure availability and linkage, not completeness of every subtopic or learning mastery.','Three questions per concept and fifteen per unit are proposed authoring targets, not official exam standards. Multi-tag questions make shortages non-additive.','Solution length, answer position, short rationale and similarity are editorial triage signals, not correctness or psychometric evidence.','Registered interactive teaching models only; this is not a count of every static diagram or rendered visual.','Response-mix capacity ignores coverage balance, calibration and review approval.','No faculty approval or public release authorized.'],publicationReady:false,currentCycleVerified:false,facultyApproved:false};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const report=auditAcademic();const path=resolve('release-evidence/academy-academic-inventory.json');mkdirSync(dirname(path),{recursive:true});writeFileSync(path,JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({summary:report.summary,subjects:report.subjects,zeroQuestionConcepts:report.priority.zeroQuestionConcepts.map(c=>({id:c.id,title:c.title})),missingResponseTypeUnits:report.units.filter(u=>u.missingResponseTypes.length).map(u=>({id:u.id,missing:u.missingResponseTypes})),duplicateScreen:report.duplicateScreen,inventorySha256:report.inventorySha256,publicationReady:report.publicationReady},null,2));
}
