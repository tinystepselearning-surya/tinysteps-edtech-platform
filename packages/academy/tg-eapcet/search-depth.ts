// Draft-only teaching projection; never exports assessment prompts, choices or answer keys.
import registry from './registry.json' with {type:'json'};
import clauses from './official-clause-index.json' with {type:'json'};
import gap from './gap-content.json' with {type:'json'};
import concepts from './concept-content.json' with {type:'json'};
import clauseDepth from './clause-depth-lessons.json' with {type:'json'};
import finalDepth from './final-gap-lessons.json' with {type:'json'};
import authored from './search-depth-editorial.json' with {type:'json'};
import editorial from './search-editorial.json' with {type:'json'};
import {conceptPages,academicReference} from '../site/academic-pages.ts';
import {publicRoutes,publicMetadata} from '../site/public-routes.ts';

export type SearchTeachingBlock={id:string;chapterId:string;title:string;explanation:string;workedExample:string;misconception:string;faq:{question:string;answer:string}|null;source:string;mappingKind:'historical-topic-candidate'|'registry-concept-candidate';clauseId:string|null;conceptIds:string[];review:'pending';publicationReady:false};
const chapterMap=new Map(registry.chapters.map(c=>[c.id,c]));
const clauseMap=new Map(clauses.chapters.flatMap(c=>c.clauses.map(t=>[t.id,{chapterId:c.chapterId,title:t.title}] as const)));
const grouped=new Map<string,SearchTeachingBlock[]>(),seen=new Set<string>();
function add(block:SearchTeachingBlock){
 const chapter=chapterMap.get(block.chapterId);
 if(!chapter||seen.has(block.id)||[block.title,block.explanation,block.workedExample,block.misconception].some(t=>!t.trim())||block.publicationReady!==false||block.review!=='pending')throw Error('Invalid teaching block '+block.id);
 if(block.clauseId!==null&&clauseMap.get(block.clauseId)?.chapterId!==block.chapterId)throw Error('Cross-chapter topic '+block.id);
 if(block.conceptIds.some(id=>!chapter.topics.some(t=>t.id===id)))throw Error('Unknown chapter concept '+block.id);
 if(block.faq&&(!block.faq.question.trim()||!block.faq.answer.trim()))throw Error('Invalid depth FAQ '+block.id);
 seen.add(block.id);grouped.set(block.chapterId,[...(grouped.get(block.chapterId)??[]),block]);
}
for(const [source,lessons] of [['gap-content.json',gap.lessons],['concept-content.json',concepts.lessons]] as const){
 for(const l of lessons){
  if(l.review!=='draft')throw Error('Unexpected lesson review state');
  const {id,chapterId,title,explanation,workedExample,misconception,conceptIds}=l;
  add({id,chapterId,title,explanation,workedExample,misconception,conceptIds:[...conceptIds],faq:null,source,mappingKind:'registry-concept-candidate',clauseId:null,review:'pending',publicationReady:false});
 }
}
for(const [source,lessons] of [['clause-depth-lessons.json',clauseDepth],['final-gap-lessons.json',finalDepth]] as const){
 for(const l of lessons){
  const mapped=clauseMap.get(l.clauseId);
  if(!mapped||l.review!=='draft'||l.publicationReady!==false)throw Error('Invalid clause teaching source');
  const {id,title,explanation,workedExample,misconception,clauseId}=l;
  add({id,chapterId:mapped.chapterId,title,explanation,workedExample,misconception,faq:null,source,mappingKind:'historical-topic-candidate',clauseId,conceptIds:[],review:'pending',publicationReady:false});
 }
}
for(const l of authored){
 if(l.review!=='draft'||l.publicationReady!==false)throw Error('Draft depth only');
 const {id,chapterId,title,explanation,workedExample,misconception,faq,clauseId}=l;
 add({id,chapterId,title,explanation,workedExample,misconception,faq:{...faq},source:'search-depth-editorial.json',mappingKind:'historical-topic-candidate',clauseId,conceptIds:[],review:'pending',publicationReady:false});
}
export function chapterTeachingBlocks(id:string){
 if(!chapterMap.has(id))throw Error('Unknown teaching chapter '+id);
 return structuredClone(grouped.get(id)??[]);
}
// Current JEE Main inventory only; pinned sibling candidates are not assumed equivalent or publicly accessible.
export function crossProgrammeSearchReview(){
 const known=new Set(academicReference.concepts.map(c=>c.id));
 const pages=new Map(conceptPages.map(p=>[p.concept.id,p]));
 const available=new Set<string>(publicRoutes.map(r=>r.id));
 return registry.chapters.flatMap(c=>c.reuseCandidates.length?[{
  chapterId:c.id,subject:c.subject,
  candidates:c.reuseCandidates.map(r=>{
   const ids='conceptId' in r?[r.conceptId]:r.conceptIds;
   return {programme:r.programme,sourceCommit:r.commit,conceptIds:ids,conceptRoutes:r.programme==='jee-main'?ids.map(id=>{
    const page=pages.get(id);
    return {conceptId:id,presentInCurrentRegistry:known.has(id),route:page&&available.has(page.id)?page.path:null,indexable:page&&available.has(page.id)?publicMetadata(page.id).indexable:false};
   }):[],status:r.programme==='jee-main'?'local-registry-checked-candidate':'sibling-source-review-required'};
  }),
  canonicalDecision:'deferred-programme-integration',semanticReview:'pending',publicationReady:false as const
 }]:[]);
}
const normalize=(s:string)=>s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
function shingles(s:string){const w=normalize(s).split(/\s+/);return new Set(w.slice(0,-3).map((_,i)=>w.slice(i,i+4).join(' ')));}
function similarity(a:string,b:string){const x=shingles(a),y=shingles(b),n=[...x].filter(s=>y.has(s)).length;return x.size+y.size-n?n/(x.size+y.size-n):0;}
export function searchDepthAudit(){
 const blocks=[...grouped.values()].flat();
 const reviewFlags=blocks.flatMap(b=>{
  const guide=editorial.find(e=>e.id===b.chapterId)!;
  const base=guide.sections.find(s=>s.heading==='Worked example')?.text??'';
  const overlap=similarity(base,b.workedExample);
  return normalize(base)===normalize(b.workedExample)||overlap>=0.18?[{chapterId:b.chapterId,blockId:b.id,kind:'worked-example-overlap',similarity:Math.round(overlap*1000)/1000}]:[];
 });
 const topicIds=new Set(blocks.flatMap(b=>b.clauseId?[b.clauseId]:[]));
 const candidateTopics=clauses.chapters.flatMap(c=>c.clauses.map(t=>({id:t.id,chapterId:c.chapterId,status:topicIds.has(t.id)?'supplementary-explanation-candidate':'checklist-only',exactMappingVerified:false as const})));
 const overlap=crossProgrammeSearchReview();
 return {chapters:registry.chapters.length,chaptersWithDepth:registry.chapters.filter(c=>chapterTeachingBlocks(c.id).length>0).length,blocks:blocks.length,newEditorialBlocks:authored.length,reusedLessonBlocks:blocks.length-authored.length,newFaqs:authored.length,historicalTopicExplanationCandidates:topicIds.size,checklistOnlyTopicCandidates:candidateTopics.length-topicIds.size,candidateTopics,overlapChapters:overlap.length,crossProgrammeReview:overlap,reviewFlags,academicReview:'pending' as const,semanticDuplicateReview:'pending' as const,officialMappingVerified:false as const,publicationReady:false as const};
}
