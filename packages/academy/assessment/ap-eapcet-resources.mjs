// Offline authoring inventory. Local candidate availability is not academic eligibility.
const kinds=['explanation','worked-example','independent-practice','misconception','retrieval'];
const unique=xs=>new Set(xs).size===xs.length;
const sorted=xs=>[...new Set(xs)].sort();
const normalize=s=>s.normalize('NFC').replace(/\s+/gu,' ').trim();
function need(ok,msg){if(!ok)throw Error(msg);}
export function resolveApResources(crosswalk,starter,gaps,sharedDrafts){
 need(crosswalk.exam==='ap-eapcet'&&crosswalk.referenceCycle===2026&&crosswalk.publicationReady===false,'Historical draft required');
 const units=new Map(crosswalk.units.map(u=>[u.id,u]));
 need(units.size===crosswalk.units.length,'Duplicate unit');
 const clusters=new Map(crosswalk.units.flatMap(u=>u.conceptClusters.map(c=>[c.id,u.id])));
 need(clusters.size===crosswalk.units.reduce((n,u)=>n+u.conceptClusters.length,0),'Duplicate cluster');
 const links=new Map(crosswalk.starterLinks.map(l=>[l.starterChapterId,l.unitId]));
 need(links.size===starter.chapters.length&&starter.chapters.every(c=>units.get(links.get(c.id))?.subject===c.subject),'Invalid starter link');
 const lessonById=new Map(gaps.lessons.map(l=>[l.id,l]));
 need(lessonById.size===gaps.lessons.length,'Duplicate lesson ID');
 for(const l of gaps.lessons){
  const u=units.get(l.unitId);
  need(u&&u.subject===l.subject&&clusters.get(l.conceptId)===u.id&&l.review==='draft'&&l.revision.trim()&&kinds.every(k=>l.blocks.some(b=>b.kind===k&&b.text.trim())),'Invalid gap lesson '+l.id);
  need(JSON.stringify(Object.keys(l.sourcePages).sort())===JSON.stringify(Object.keys(u.sourceSections).sort()),'Missing source stream');
  for(const [stream,pages] of Object.entries(l.sourcePages))need(pages.length&&unique(pages)&&pages.every(p=>Number.isInteger(p)&&p>=u.sourceSections[stream][0]&&p<=u.sourceSections[stream][1]),'Invalid page anchor');
 }
 for(const q of gaps.questions){
  const l=lessonById.get(q.lessonId);
  need(l&&l.unitId===q.chapterId&&l.conceptId===q.conceptId,'Invalid lesson question link');
 }
 const questions=[...starter.questions.map(q=>({...q,chapterId:links.get(q.chapterId)})),...gaps.questions];
 need(unique(questions.map(q=>q.id))&&unique(questions.map(q=>normalize(q.stem))),'Duplicate AP question');
 for(const q of questions)need(units.has(q.chapterId)&&q.review==='pending'&&q.type==='single-correct-mcq'&&q.options.length===4&&unique(q.options.map(normalize))&&Number.isInteger(q.answer)&&q.answer>=0&&q.answer<4&&q.solution.trim(),'Invalid AP question '+q.id);
 need(unique(sharedDrafts.map(d=>d.id)),'Duplicate shared resource ID');
 const rows=crosswalk.units.map(u=>{
  const candidates=new Set(u.jeeConceptCandidates);
  const available=sharedDrafts.filter(d=>d.conceptIds.some(id=>candidates.has(id)));
  const lessons=available.filter(d=>d.body.kind==='lesson');
  const mcqs=available.filter(d=>d.body.kind==='question'&&d.body.answer.type==='single-choice');
  const numeric=available.filter(d=>d.body.kind==='question'&&d.body.answer.type==='numeric');
  const authored=gaps.lessons.filter(l=>l.unitId===u.id);
  const localQs=questions.filter(q=>q.chapterId===u.id);
  const unresolvedExternal=u.neetChapterCandidates.length+u.neetPhysicalScienceUnitCandidates.length+u.tgChapterCandidates.length;
  return {unitId:u.id,subject:u.subject,sharedLessonCandidates:sorted(lessons.map(d=>d.id)),sharedMcqCandidates:sorted(mcqs.map(d=>d.id)),excludedNumericCandidates:sorted(numeric.map(d=>d.id)),partialSharedMatches:sorted(available.filter(d=>d.conceptIds.some(id=>!candidates.has(id))).map(d=>d.id)),externalCandidateCount:unresolvedExternal,externalStatus:unresolvedExternal?'not-imported':'none',localLessonIds:authored.map(l=>l.id),localQuestionIds:localQs.map(q=>q.id),conceptGaps:u.conceptClusters.map(c=>({conceptId:c.id,draftLessonIds:authored.filter(l=>l.conceptId===c.id).map(l=>l.id),draftQuestionIds:localQs.filter(q=>q.conceptId===c.id).map(q=>q.id),reviewStatus:'clause-review-pending'})),releaseEligible:false};
 });
 const config={...starter,chapters:crosswalk.units.map(u=>({id:u.id,subject:u.subject,title:u.title,streams:Object.keys(u.sourceSections)})),questions,syllabusComplete:false,publicationReady:false};
 const ids=k=>sorted(rows.flatMap(r=>r[k]));
 const summary={units:rows.length,clusters:clusters.size,unitsWithSharedLessonCandidates:rows.filter(r=>r.sharedLessonCandidates.length).length,unitsWithSharedMcqCandidates:rows.filter(r=>r.sharedMcqCandidates.length).length,uniqueSharedLessons:ids('sharedLessonCandidates').length,uniqueSharedMcqs:ids('sharedMcqCandidates').length,uniqueExcludedNumeric:ids('excludedNumericCandidates').length,unitsWithExternalCandidates:rows.filter(r=>r.externalCandidateCount).length,unitsWithLocalQuestions:rows.filter(r=>r.localQuestionIds.length).length,localQuestions:questions.length,newLessons:gaps.lessons.length,clustersWithNewLessons:rows.flatMap(r=>r.conceptGaps).filter(c=>c.draftLessonIds.length).length,unitsWithoutLocalOrSharedOrExternal:rows.filter(r=>!r.sharedLessonCandidates.length&&!r.sharedMcqCandidates.length&&!r.localLessonIds.length&&!r.localQuestionIds.length&&!r.externalCandidateCount).length};
 return {rows,summary,config,publicationReady:false,facultyApproved:false,clauseCoverageVerified:false};
}
