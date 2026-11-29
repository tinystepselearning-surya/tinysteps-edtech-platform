import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {validateItem,scoreAdvanced,learnerItem} from './scoring.mjs';
import {candidateRoutes,candidateMetadata} from './programme-routes.ts';
const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
export function verifyAuditSnapshot(){
 const a=load('release-audit-2026-11-29.json'),reg=load('syllabus-registry-2026.json'),b=['physics','chemistry','mathematics'].map(s=>load(s+'-drafts.json')),items=[...b.flatMap(x=>x.questions),...load('pilot-drafts.json')],lessons=b.flatMap(x=>x.lessons),cards=load('revision-flashcards.json');
 assert.equal(a.decision,'NO-GO');assert.equal(a.productionApproved,false);assert.equal(a.currentSyllabusVerified,false);
 assert.equal(items.length,192);assert.equal(lessons.length,79);assert.equal(cards.length,79);assert.equal(a.objectiveRows.length,241);
 assert.equal(new Set(items.map(q=>q.id)).size,items.length);assert.equal(new Set(items.map(q=>q.stem.trim().toLowerCase())).size,items.length);
 assert.ok([...items,...lessons,...cards].every(x=>x.review==='pending'));
 for(const c of reg.chapters)for(const o of c.objectives){const row=a.objectiveRows.find(x=>x.id===o.id);assert.ok(row);assert.deepEqual(row.lessonIds,lessons.filter(l=>l.conceptIds.includes(o.id)).map(l=>l.id));assert.deepEqual(row.questionIds,items.filter(q=>q.conceptIds.includes(o.id)).map(q=>q.id));assert.equal(row.facultyApproved,false);}
 assert.equal(a.objectiveRows.filter(o=>o.status==='unlinked').length,13);
 for(const q of items){validateItem(q);const rule={full:4,wrong:-2,blank:0,partialPerCorrect:q.format==='multiple-correct'?1:0};assert.equal(scoreAdvanced(q,q.correct,rule).points,4);assert.equal(scoreAdvanced(q,null,rule).points,0);assert.ok(!('correct' in learnerItem(q))&&!('solution' in learnerItem(q)));}
 assert.equal(a.numericChecks.length,90);for(const n of a.numericChecks){const q=items.find(q=>q.id===n.id);assert.ok(q&&q.format==='numeric');assert.equal(n.authored,q.correct);assert.ok(n.match&&Math.abs(n.expected-Number(q.correct))<1e-8);}
 assert.equal(candidateRoutes.length,326);assert.ok(candidateRoutes.every(r=>!candidateMetadata(r.id).indexable&&!r.publicationReady));
 return {decision:a.decision,objectives:a.objectiveRows.length,unlinked:13,questions:items.length,numericMatches:a.numericChecks.length,previewRoutes:candidateRoutes.length};
}
