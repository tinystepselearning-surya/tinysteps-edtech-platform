import raw from './reuse-manifest.json' with {type:'json'};
import registry from './registry.json' with {type:'json'};
import {allDrafts} from '../content/draft-inventory.ts';
const neetCommit='ef13a482e197836dc2397a0455214cc42144d4c4';
type ExternalResource={id:string;chapter:string;concepts?:readonly string[];concept?:string;status:string};
export function candidateCatalogue(){
 const ids=new Set<string>();
 return raw.mappings.map(m=>{
  const c=registry.chapters.find(c=>c.topics.some(t=>t.id===m.conceptId));
  if(!c||ids.has(m.conceptId)||m.review!=='candidate-only'||!m.sourceConceptIds.length||new Set(m.sourceConceptIds).size!==m.sourceConceptIds.length)throw Error('Invalid mapping');
  ids.add(m.conceptId);
  const allowed=new Set(c.reuseCandidates.flatMap(r=>r.programme!==m.programme?[]:'conceptId' in r?[r.conceptId]:r.conceptIds));
  if(m.sourceConceptIds.some(x=>!allowed.has(x)))throw Error('Unmapped candidate concept');
  const scope=new Set(m.sourceConceptIds);
  const exact=(tags:readonly string[])=>tags.length>0&&tags.every(t=>scope.has(t));
  const jee=m.programme==='jee-main'?allDrafts.filter(d=>exact(d.conceptIds)&&(d.body.kind==='lesson'||(d.body.kind==='question'&&d.body.answer?.type==='single-choice'))):[];
  const neet=m.programme==='neet-ug'?raw.neetResources.filter(r=>exact(r.conceptIds)&&c.reuseCandidates.some(x=>x.programme==='neet-ug'&&'resourceIds' in x&&x.resourceIds.includes(r.id))):[];
  return {chapterId:c.id,conceptId:m.conceptId,programme:m.programme,jeeDrafts:structuredClone(jee),neetRefs:structuredClone(neet),status:'candidate-only' as const,publicationReady:false as const,eligibleForAssessment:false as const};
 });
}
// Sibling-branch resources are supplied by an explicitly pinned caller, never silently fetched or copied.
export function resolveNeetCandidate(conceptId:string,resourceId:string,source:{commit:string;lessons:readonly ExternalResource[];questions:readonly ExternalResource[]}){
 if(source.commit!==neetCommit)throw Error('Unrecognized NEET source commit');
 const row=candidateCatalogue().find(x=>x.conceptId===conceptId&&x.programme==='neet-ug'),ref=row?.neetRefs.find(x=>x.id===resourceId);
 if(!ref)throw Error('Resource outside mapped scope');
 const matches=(ref.kind==='lesson'?source.lessons:source.questions).filter(x=>x.id===resourceId);
 const r=matches[0],tags=r?.concepts??(r?.concept?[r.concept]:[]);
 if(matches.length!==1||r.status!=='draft'||r.chapter!==ref.chapterId||tags.length!==ref.conceptIds.length||!ref.conceptIds.every(x=>tags.includes(x))||new Set(tags).size!==tags.length)throw Error('Resource metadata mismatch');
 return {resource:structuredClone(r),sourceCommit:neetCommit,review:'pending' as const,publicationReady:false as const,eligibleForAssessment:false as const};
}
