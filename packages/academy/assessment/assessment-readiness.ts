import type {Reference} from '../knowledge/registry';
import type {DraftInput} from '../content/library';
import {inventoryCoverage} from './inventory.ts';
import {chapterBlueprintDirectory} from './chapter-blueprint.ts';
import {integerAnswerIds,paper1Pattern,paperCoverageContext,planPaperPattern} from './paper-pattern.ts';
// Evidence-only projection. Synthetic version numbers identify this local inventory snapshot,
// not approved content revisions or attempt references.
export function assessmentReadiness(reference:Reference,drafts:readonly DraftInput[]){
 const inventory=inventoryCoverage(reference,drafts),items=inventory.items.map(q=>({...q,version:1,revision:1})),integerIds=integerAnswerIds(drafts),integerSet=new Set(integerIds),context=paperCoverageContext(reference);
 const quotas=inventory.subjects.map(s=>({subject:s.subject,mcq:s.types['single-choice'],integerNumerical:items.filter(q=>q.subject===s.subject&&q.type==='numeric'&&integerSet.has(q.id)).length}));
 const countOnlyUpperBound=Math.min(...quotas.map(s=>Math.min(Math.floor(s.mcq/paper1Pattern.mcqPerSubject),Math.floor(s.integerNumerical/paper1Pattern.numericPerSubject))));
 const chapterBlueprints=chapterBlueprintDirectory(reference,items),papers=[],usedIds:string[]=[];
 // This is an actual deterministic construction, not a guarantee of optimal packing.
 for(let i=0;i<countOnlyUpperBound;i++){
  const p=planPaperPattern(items,integerIds,'paper-1','mathematics',usedIds,i,context);
  papers.push({index:i+1,questionIds:p.items.map(q=>q.id),complete:p.complete,missing:p.missing,cells:p.cells,coverage:p.coverage});
  if(!p.complete)break;usedIds.push(...p.items.map(q=>q.id));
 }
 return {chapterBlueprints,paperReadiness:{quotas,countOnlyUpperBound,constructedCompleteForms:papers.filter(p=>p.complete).length,papers,uniqueQuestionsInCompleteForms:new Set(usedIds).size,curatedFamilies:Object.entries(context.familyById).length,curatedFamilyGroups:new Set(Object.values(context.familyById)).size},limitations:['Chapter blueprint is an internal six-question target with two items per author-assigned difficulty level; not an official NTA weighting.','Paper forms obey the pinned 2027 quotas, favour coverage and avoid known families across complete forms. Construction is greedy; completeness or optimal chapter representation is not guaranteed.','Curated practice families are a small set of related problem archetypes, not exhaustive semantic duplicate detection.','No faculty certification, empirical difficulty calibration, or rank prediction.'],publicationReady:false as const};
}
