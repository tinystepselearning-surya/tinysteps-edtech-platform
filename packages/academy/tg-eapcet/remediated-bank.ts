import corrections from './remediation-corrections.json' with {type:'json'};
import explanations from './remediation-legacy-explanations.json' with {type:'json'};
import coverageMath from './remediation-coverage-math-explanations.json' with {type:'json'};
import coveragePhysics from './remediation-coverage-physics-explanations.json' with {type:'json'};
import coverageChemistry from './remediation-coverage-chemistry-explanations.json' with {type:'json'};
import coverageBiology from './remediation-coverage-biology-explanations.json' with {type:'json'};
import supplement from './syllabus-supplement.json' with {type:'json'};
import findings from './academic-audit-findings.json' with {type:'json'};
import registry from './registry.json' with {type:'json'};
import {seriesBank,independentSeries} from './series-bank.ts';
import {validateInventory,planChapterDrill,subjects,type Question,type Subject,type Stream} from './programme.ts';
type Difficulty='foundation'|'application'|'multi-step';
type RevisedQuestion=Question & {conceptIds:readonly string[];difficulty?:Difficulty|string;optionRationales?:readonly string[];stimulusId?:string;contentRevision:string};
type Changes=Partial<Pick<RevisedQuestion,'stem'|'choices'|'solution'|'conceptIds'|'optionRationales'>>;
const equal=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b);
const key=(s:string)=>s.normalize('NFKC').toLowerCase().replace(/[\p{P}\p{Z}\s]+/gu,'');
const assertRationales=(q:RevisedQuestion)=>{if(q.optionRationales&&(q.optionRationales.length!==4||q.optionRationales.some(r=>!r.trim())||q.optionRationales[q.correctIndex]!==q.solution))throw Error('Invalid rationale: '+q.id);};
export function remediatedBank(){
 const base=seriesBank(),tags=new Map(base.tagged.map(q=>[q.id,q.conceptIds]));
 const patched=new Map<string,RevisedQuestion>(base.items.map(q=>[q.id,{...q,conceptIds:[...(tags.get(q.id)??[])],contentRevision:'22A.3D.3'}]));
 const changed=new Set<string>(),enriched=new Set<string>(),coverageEnriched=new Set<string>();
 for(const p of corrections.patches){
  const q=patched.get(p.id);if(!q||changed.has(p.id)||!equal({stem:q.stem,choices:q.choices,correctIndex:q.correctIndex,solution:q.solution,conceptIds:q.conceptIds},p.expected))throw Error('Stale correction: '+p.id);
  const changes=p.changes as unknown as Changes;
  const item={...q,...changes,contentRevision:'22A.3D.5.1'};
  if(item.id!==q.id||item.subject!==q.subject||item.chapterId!==q.chapterId||item.correctIndex!==q.correctIndex)throw Error('Identity changed: '+p.id);
  patched.set(p.id,item);changed.add(p.id);
 }
 for(const p of explanations){
  const q=patched.get(p.id);if(!q||enriched.has(p.id)||!equal(q.choices,p.expectedChoices)||q.correctIndex!==p.expectedCorrectIndex||q.solution!==p.expectedSolution)throw Error('Stale rationale: '+p.id);
  if(!['foundation','application','multi-step'].includes(p.difficulty)||p.optionRationales.length!==4)throw Error('Invalid legacy explanation: '+p.id);
  patched.set(p.id,{...q,optionRationales:p.optionRationales,difficulty:p.difficulty,targetSeconds:p.targetSeconds,contentRevision:'22A.3D.5.1'});enriched.add(p.id);
 }
 for(const p of [...coverageMath,...coveragePhysics,...coverageChemistry,...coverageBiology]){
  const q=patched.get(p.id);if(!q||enriched.has(p.id)||coverageEnriched.has(p.id)||q.optionRationales||!equal(q.choices,p.expectedChoices)||q.correctIndex!==p.expectedCorrectIndex||q.solution!==p.expectedSolution)throw Error('Stale coverage explanation: '+p.id);
  patched.set(p.id,{...q,optionRationales:p.optionRationales,contentRevision:'22A.3D.5.2'});coverageEnriched.add(p.id);
 }
 const items=[...patched.values()];validateInventory(items);
 const stems=new Set<string>(),covered=new Set<string>();
 for(const q of items){const chapter=registry.chapters.find(c=>c.id===q.chapterId),k=key(q.stem);if(!chapter||!q.conceptIds.length||q.conceptIds.some(id=>!chapter.topics.some(t=>t.id===id))||stems.has(k))throw Error('Invalid corrected item: '+q.id);stems.add(k);q.conceptIds.forEach(t=>covered.add(t));assertRationales(q);}
 const missingConcepts=registry.chapters.flatMap(c=>c.topics.filter(t=>!covered.has(t.id)).map(t=>t.id));
 const clauses=new Set<string>();
 const supplementary=supplement.questions.map(q=>{
  const c=registry.chapters.find(c=>c.id===q.chapterId);
  if(!c||c.subject!==q.subject||q.source.cycle!==2026||q.publicationReady!==false||!q.revision.trim()||!q.title.trim()||!q.clauseId||clauses.has(q.clauseId)||stems.has(key(q.stem))||q.optionRationales.length!==4||q.optionRationales.some(r=>!r.trim())||q.optionRationales[q.correctIndex]!==q.solution||!c.sourceSections.some(s=>s.stream===q.source.stream))throw Error('Invalid supplemental clause: '+q.id);
  clauses.add(q.clauseId);stems.add(key(q.stem));
  return {...q,subject:q.subject as Subject,review:'draft' as const,choices:q.choices as unknown as Question['choices'],correctIndex:q.correctIndex as Question['correctIndex']};
 });
 validateInventory([...items,...supplementary]);
 return {items:structuredClone(items),supplementary:structuredClone(supplementary),changedIds:[...changed],enrichedIds:[...enriched],coverageEnrichedIds:[...coverageEnriched],missingConcepts,publicationReady:false as const,facultyReview:'pending' as const,currentCycleVerified:false as const};
}
// Preserve historical allocations but resolve every ID against the corrected revision. Never serve original stem/answer for a corrected item.
export function remediatedSeries(stream:Stream){
 const b=remediatedBank(),byId=new Map(b.items.map(q=>[q.id,q]));
 return independentSeries(stream).map(p=>({...p,cells:p.cells.map(c=>({...c,selected:c.selected.map(q=>{const revised=byId.get(q.id);if(!revised)throw Error('Missing revised item '+q.id);return revised;})})),contentRevision:'22A.3D.5.2',publicationReady:false as const}));
}
export function remediatedDrill(stream:Stream,chapterId:string,limit:number,includeSupplement=false){const b=remediatedBank();return planChapterDrill(stream,chapterId,limit,includeSupplement?[...b.items,...b.supplementary]:b.items);}
const affected:Record<string,readonly string[]>={'TG-A01':['tg-phys-007','tg-phys-008'],'TG-A02':['tg-phys-112'],'TG-A03':['tg-zoo-014'],'TG-A04':['tg-phys-009','tg-phys-010','tg-phys-011'],'TG-A05':['tg-chem-023'],'TG-A06':['tg-phys-034'],'TG-A07':['tg-chem-027'],'TG-A08':['tg-chem-035','tg-chem-056'],'TG-A09':['tg-math-228'],'TG-A10':['tg-math-225'],'TG-A11':['tg-zoo-074'],'TG-A12':['tg-bot-071'],'TG-A13':['tg-math-173'],'TG-A14':['tg-bot-083'],'TG-A15':['tg-zoo-081']};
export function remediationAudit(){
 const b=remediatedBank(),changed=new Set(b.changedIds);
 const rows=subjects.map(subject=>{const q=b.items.filter(x=>x.subject===subject);return {subject,total:q.length,completeRationales:q.filter(x=>x.optionRationales?.length===4).length,classified:q.filter(x=>!!x.difficulty).length,supplementary:b.supplementary.filter(x=>x.subject===subject).length};});
 const groups=findings.findings.map(f=>{const ids=affected[f.id];if(!ids?.length||ids.some(id=>!changed.has(id)||!f.questionIds.includes(id)))throw Error('Unmapped finding: '+f.id);return{findingId:f.id,changedIds:[...ids],status:'remediated-draft-awaiting-review' as const};});
 return {baseline:corrections.baseline,revision:'22A.3D.5.2',rows,total:b.items.length,supplementary:b.supplementary.length,changed:b.changedIds.length,legacyEnriched:b.enrichedIds.length,coverageEnriched:b.coverageEnrichedIds.length,completeRationales:rows.reduce((n,r)=>n+r.completeRationales,0),missingRationales:rows.reduce((n,r)=>n+r.total-r.completeRationales,0),classified:rows.reduce((n,r)=>n+r.classified,0),missingConcepts:b.missingConcepts,findings:groups,officialReference:supplement.sourceURLs,sourceScope:supplement.scope,facultyApproved:0,currentCycleVerified:false as const,publicationReady:false as const};
}
