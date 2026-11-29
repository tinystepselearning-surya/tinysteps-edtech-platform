// Dormant read model. Candidate links are not equivalence or publication decisions.
const invariant=(ok,message)=>{if(!ok)throw new Error(message);};
const unique=(xs)=>new Set(xs).size===xs.length;
const subjects=['physics','chemistry','mathematics'];
const expected={"physics":22,"chemistry":37,"mathematics":20};
export function buildAdvancedCoverage(registry,main,drafts,pilot,pilotDrafts){
 invariant(registry.schemaVersion===1&&registry.exam==='jee-advanced'&&registry.referenceCycle===2026&&registry.targetCycle===2027,'Unexpected reference scope');
 invariant(registry.currentSyllabusVerified===false&&registry.facultyApproved===false&&registry.publicationReady===false,'Historical candidate only');
 invariant(registry.source.pageCount===16&&registry.source.pagesVisuallyChecked.length===16&&unique(registry.source.pagesVisuallyChecked)&&registry.source.pagesVisuallyChecked.every(p=>Number.isInteger(p)&&p>=1&&p<=16),'Missing source-page evidence');
 const mainUnits=new Map(main.units.map(u=>[u.id,u.subject])),mainConcepts=new Map(main.concepts.map(c=>[c.id,c.subject]));
 const pilotConcepts=new Map(pilot.chapters.flatMap(c=>c.concepts.map(x=>[x.id,c.subject])));
 const ids=new Set(),objectives=new Set(),mappedPilot=new Set();
 invariant(unique(drafts.map(d=>d.id))&&unique(pilotDrafts.map(d=>d.id)),'Duplicate resource ID');
 const rows=registry.chapters.map(c=>{
  invariant(subjects.includes(c.subject)&&typeof c.id==='string'&&c.id.startsWith('ja26-'+c.subject+'-')&&!ids.has(c.id),'Invalid chapter ID');ids.add(c.id);
  invariant(c.title&&c.pages.length&&unique(c.pages)&&c.pages.every(p=>Number.isInteger(p)&&p>0&&p<=16&& (c.subject==='chemistry'?p<=8:c.subject==='mathematics'?p>=9&&p<=12:p>=13)),'Incorrect source anchor');
  invariant(c.scopeReview==='pending'&&c.facultyReview==='pending'&&c.gapNote,'Review gate missing');
  invariant(unique(c.mainUnitIds)&&c.mainUnitIds.every(id=>mainUnits.get(id)===c.subject)&&c.reuseStatus===(c.mainUnitIds.length?'candidate-only':'no-unit-linked'),'Invalid Main unit link');
  invariant(c.objectives.length>=2,'Insufficient objective decomposition');
  for(const o of c.objectives){invariant(o.id.startsWith(c.id+'-')&&!objectives.has(o.id)&&o.objective.trim()&&o.review==='pending','Invalid objective');objectives.add(o.id);}
  for(const id of c.pilotConceptIds){invariant(pilotConcepts.get(id)===c.subject&&!mappedPilot.has(id),'Invalid pilot link');mappedPilot.add(id);}
  const concepts=[...new Set(main.mappings.filter(m=>c.mainUnitIds.includes(m.unitId)).map(m=>m.conceptId))].sort();
  invariant(concepts.every(id=>mainConcepts.get(id)===c.subject),'Cross-subject concept');
  const candidateResources=drafts.filter(d=>d.conceptIds.some(id=>concepts.includes(id)));
  const pilotQuestions=pilotDrafts.filter(d=>d.conceptIds.some(id=>c.pilotConceptIds.includes(id)));
  invariant(pilotQuestions.every(q=>q.subject===c.subject&&q.review==='pending'),'Invalid pilot question status');
  return {chapterId:c.id,subject:c.subject,sourcePages:[...c.pages],objectiveCount:c.objectives.length,mainConceptIds:concepts,candidateLessonIds:candidateResources.filter(d=>d.body.kind==='lesson').map(d=>d.id).sort(),candidateQuestionIds:candidateResources.filter(d=>d.body.kind==='question').map(d=>d.id).sort(),pilotQuestionIds:pilotQuestions.map(d=>d.id).sort(),gapNote:c.gapNote,facultyApproved:false,publicationReady:false};
 });
 for(const subject of subjects)invariant(rows.filter(c=>c.subject===subject).length===expected[subject],'Incomplete chapter index: '+subject);
 invariant(mappedPilot.size===pilotConcepts.size,'Unmapped pilot concept');
 invariant(new Set(rows.flatMap(r=>r.sourcePages)).size===16,'Missing source page');
 const distinct=(key)=>new Set(rows.flatMap(r=>r[key])).size;
 return {referenceCycle:2026,targetCycle:2027,chapterCount:rows.length,objectiveCount:objectives.size,distinctMainConcepts:distinct('mainConceptIds'),distinctCandidateLessons:distinct('candidateLessonIds'),distinctCandidateQuestions:distinct('candidateQuestionIds'),distinctPilotQuestions:distinct('pilotQuestionIds'),facultyApproved:false,publicationReady:false,rows};
}
