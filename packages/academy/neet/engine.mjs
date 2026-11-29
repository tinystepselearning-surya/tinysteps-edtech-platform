// Review-only NEET engine. No external state, authorization or public publication.
const need=(ok,msg)=>{if(!ok)throw new Error(msg)};
const text=(v)=>typeof v==='string'&&v.trim()===v&&v.length>0;
const unique=(xs)=>new Set(xs).size===xs.length;
const norm=(s)=>s.normalize('NFC').trim().replace(/\s+/gu,' ').toLowerCase();
export function validateDraft(registry,draft,crosswalk){
 need(registry?.exam==='neet-ug'&&registry.referenceCycle===2026&&registry.publicationReady===false,'Historical NEET registry required');
 need(draft?.schemaVersion===1&&draft.referenceCycle===2026&&draft.status==='draft'&&draft.publicationReady===false,'Draft only');
 need(crosswalk?.schemaVersion===1&&crosswalk.publicationReady===false,'Draft crosswalk required');
 const chapters=new Map(registry.chapters.map(c=>[c.id,c]));
 need(chapters.size===registry.chapters.length,'Duplicate chapter');
 const concepts=new Map();
 for(const c of chapters.values())for(const v of c.concepts){need(!concepts.has(v.id),'Duplicate concept');concepts.set(v.id,c.id)}
 need(crosswalk.chapters.length===chapters.size&&unique(crosswalk.chapters.map(c=>c.chapterId)),'Incomplete chapter crosswalk');
 for(const a of crosswalk.chapters){need(chapters.has(a.chapterId)&&[11,12].includes(a.grade)&&Number.isInteger(a.number)&&a.number>=1&&a.number<=(a.grade===11?19:13)&&Number.isInteger(a.printedStartPage)&&a.printedStartPage>0&&a.status==='chapter-anchor-only','Invalid NCERT anchor');need(unique(a.conceptIds)&&a.conceptIds.length===chapters.get(a.chapterId).concepts.length&&a.conceptIds.every(id=>concepts.get(id)===a.chapterId),'Invalid anchor concept')}
 need(unique(crosswalk.chapters.map(a=>a.grade+':'+a.number)),'Duplicate textbook chapter');
 for(const e of crosswalk.sectionEvidence){need(e.status==='section-heading-screen-only'&&chapters.has(e.chapterId),'Invalid section screen');need(unique(e.sections.map(x=>x.conceptId))&&e.sections.every(x=>concepts.get(x.conceptId)===e.chapterId&&x.anchors.length&&unique(x.anchors)&&x.anchors.every(a=>/^\d+\.\d+(?:\.\d+)?$/.test(a))),'Invalid section anchor')}
 const pcm=new Map(registry.units.filter(u=>u.reuse).map(u=>[u.id,u]));
 need(unique(crosswalk.pcmScreens.map(x=>x.unitId))&&crosswalk.pcmScreens.every(s=>pcm.has(s.unitId)&&['objective-screened','gap-review'].includes(s.status)&&text(s.note)&&s.groups.length>0),'Invalid PCM screen');
 need(Array.isArray(draft.lessons)&&Array.isArray(draft.questions),'Draft arrays required');
 const ids=new Set();
 function identity(x){need(text(x.id)&&!ids.has(x.id)&&x.status==='draft'&&chapters.has(x.chapter),'Invalid draft identity');ids.add(x.id)}
 for(const l of draft.lessons){identity(l);need(text(l.title)&&Array.isArray(l.concepts)&&l.concepts.length>0&&unique(l.concepts)&&l.concepts.every(id=>concepts.get(id)===l.chapter),'Invalid lesson concepts');for(const k of ['explanation','workedExample','practice','practiceAnswer','misconception'])need(text(l[k]),'Missing '+k);for(const k of ['retrieval','revision'])need(Array.isArray(l[k])&&l[k].length>0&&l[k].every(text),'Missing '+k)}
 const stems=new Set();
 for(const q of draft.questions){identity(q);need(q.type==='single-choice'&&['foundation','application','challenge'].includes(q.difficulty)&&concepts.get(q.concept)===q.chapter&&text(q.stem)&&text(q.solution),'Invalid MCQ');need(!stems.has(norm(q.stem)),'Duplicate stem');stems.add(norm(q.stem));need(Array.isArray(q.choices)&&q.choices.length===4&&q.choices.every(text)&&unique(q.choices.map(norm))&&Number.isInteger(q.correct)&&q.correct>=0&&q.correct<4,'Invalid choices');need(draft.lessons.some(l=>l.chapter===q.chapter&&l.concepts.includes(q.concept)),'Question without lesson')}
 return structuredClone({registry,draft,crosswalk});
}
export function createNeetReviewEngine(registry,draft,crosswalk){
 const data=validateDraft(registry,draft,crosswalk);
 const {registry:r,draft:d,crosswalk:c}=data;
 const chapterIds=new Set(r.chapters.map(ch=>ch.id));
 return Object.freeze({
  inventory(){return {units:r.units.length,chapters:r.chapters.length,conceptGroups:r.chapters.reduce((n,ch)=>n+ch.concepts.length,0),lessons:d.lessons.length,questions:d.questions.length,chapterAnchors:c.chapters.length,sectionAnchors:c.sectionEvidence.reduce((n,e)=>n+e.sections.length,0),pcmScreened:c.pcmScreens.length,publicationReady:false}},
  chapter(id){need(chapterIds.has(id),'Unknown chapter');return structuredClone({chapter:r.chapters.find(ch=>ch.id===id),anchor:c.chapters.find(a=>a.chapterId===id),lessons:d.lessons.filter(l=>l.chapter===id),questions:d.questions.filter(q=>q.chapter===id).map(({correct,solution,...q})=>q)})},
  reviewPractice(chapters,count){need(Array.isArray(chapters)&&chapters.length&&unique(chapters)&&chapters.every(id=>chapterIds.has(id)),'Invalid chapters');need(Number.isInteger(count)&&count>0&&count<=180,'Invalid question count');const pool=d.questions.filter(q=>chapters.includes(q.chapter));need(pool.length>=count,'Insufficient draft questions');return pool.slice(0,count).map(({correct,solution,...q})=>structuredClone(q))},
  feedback(id,choice){const q=d.questions.find(x=>x.id===id);need(q&&Number.isInteger(choice)&&choice>=0&&choice<4,'Invalid response');return {correct:choice===q.correct,correctIndex:q.correct,solution:q.solution}},
  reuseQueue(){return r.units.filter(u=>u.reuse).map(u=>({unitId:u.id,referenceId:u.reuse.unitId,conceptIds:u.reuse.conceptIds.slice(),screen:structuredClone(c.pcmScreens.find(s=>s.unitId===u.id)??null),eligibleForPublication:false}))}
 });
}
// Pure screen: do not convert numeric entries or assert suitability.
export function screenSharedQuestion(record,allowedConcepts){
 if(!record||record.body?.kind!=='question'||record.body.answer?.type!=='single-choice')return {eligible:false,reason:'not-single-choice'};
 if(!Array.isArray(record.conceptIds)||!record.conceptIds.length||!record.conceptIds.every(id=>allowedConcepts.includes(id)))return {eligible:false,reason:'unmapped-concept'};
 return {eligible:false,reason:'requires-neet-scope-and-faculty-review',candidateId:record.id};
}
