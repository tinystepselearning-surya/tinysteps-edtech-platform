// Isolated curriculum review. Historical references are not current-cycle academic approval.
import historical from '../../academy/knowledge/jee-main-2026-reference.json' with {type:'json'};
import {validateReference,type Reference} from '../../academy/knowledge/registry.ts';
import {chapterPages} from '../../academy/site/knowledge-pages.ts';
import {buildAssessmentBank,defaultFilter,filterBank,type BankFilter} from '../assessment/bank.ts';
import {syllabusSources,type SyllabusSubject} from '../activities/syllabus-mapping.ts';
import type {Pathway} from '../activities/academic-practice.ts';
import type {ExamLab} from '../activities/exam-practice.ts';
const reference=validateReference(historical as Reference);
const pilotCrosswalk=new Map<ExamLab,string>([["math","math-quadratic-roots"],["matrix-transform","math-determinant"],["counting-arrangements","math-combinations"],["binomial-coefficients","math-binomial-terms"],["space-lines","math-skew-distance"],["induction","physics-induction"],["ac-resonance","physics-ac-circuit"],["fluid-flow","physics-fluid-flow"],["gas-processes","physics-thermo-processes"],["photoelectric","physics-photoelectric"],["wave-interference","physics-wave-optics"],["diode-iv","physics-semiconductor-diode"],["stoichiometry","chem-stoichiometry"],["redox","chem-redox"],["coordination","chem-coordination-names"]]);
const subjects:Record<string,SyllabusSubject>={mathematics:'Mathematics',physics:'Physics',chemistry:'Chemistry'};
type Chapter=typeof chapterPages[number];
type Concept={id:string;title:string;objective:string;prerequisites:{id:string;title:string}[]};
export type CurriculumUnit={id:string;subject:SyllabusSubject;unit:string;title:string;historicalChapter?:{id:string;path:string;summary:string;formulas:Chapter['formulas'];cycle:2026};labs:{lab:ExamLab;slots:number;mapping:'topic-linked'|'supplementary';concept?:Concept}[]};
export function buildCurriculum(pathway:Pathway){
 const bank=buildAssessmentBank(pathway),units=new Map<string,CurriculumUnit>();
 const unitId=(subject:SyllabusSubject,unit:string)=>subject+':'+unit;
 if(pathway==='JEE Main')for(const u of reference.units){
  const chapter=chapterPages.find(c=>c.unitId===u.id);
  if(!chapter||chapter.subject!==u.subject)throw Error('Historical chapter mismatch: '+u.id);
  const subject=subjects[u.subject],unit='Unit '+u.ordinal,id=unitId(subject,unit);
  units.set(id,{id,subject,unit,title:chapter.title,historicalChapter:{id:chapter.id,path:chapter.path,summary:chapter.summary,formulas:structuredClone(chapter.formulas),cycle:2026},labs:[]});
 }
 for(const q of bank){
  const id=unitId(q.subject,q.unit);let u=units.get(id);
  if(!u){if(pathway==='JEE Main')throw Error('Unmapped historical chapter '+id);u={id,subject:q.subject,unit:q.unit,title:q.unit,labs:[]};units.set(id,u);}
  const existing=u.labs.find(l=>l.lab===q.lab);if(existing){existing.slots++;continue;}
  const linked=pathway==='JEE Main'?pilotCrosswalk.get(q.lab):undefined;
  let concept:Concept|undefined;
  if(linked){
   const c=reference.concepts.find(c=>c.id===linked),h=reference.units.find(r=>subjects[r.subject]===q.subject&&'Unit '+r.ordinal===q.unit);
   if(!c||!h||c.subject!==h.subject||!reference.mappings.some(m=>m.conceptId===linked&&m.unitId===h.id))throw Error('Concept crosswalk mismatch '+linked);
   concept={id:c.id,title:c.title,objective:c.objective,prerequisites:c.prerequisites.map(id=>({id,title:reference.concepts.find(p=>p.id===id)!.title}))};
  }
  u.labs.push({lab:q.lab,slots:1,mapping:q.mapping,...(concept?{concept}:{})});
 }
 return structuredClone({pathway,referenceYear:syllabusSources[pathway].year,provisional:syllabusSources[pathway].status==='mirror-reviewed',units:[...units.values()],publicationReady:false as const});
}
export function curriculumScope(pathway:Pathway,unitId:string,lab?:ExamLab,includeSupplementary=false):BankFilter{
 const u=buildCurriculum(pathway).units.find(u=>u.id===unitId);if(!u)throw Error('Unknown curriculum unit');
 if(lab&&!u.labs.some(l=>l.lab===lab&&(includeSupplementary||l.mapping==='topic-linked')))throw Error('Laboratory not eligible in selected unit');
 const filter:BankFilter={...defaultFilter,subject:u.subject,unit:u.unit,lab:lab??'',includeSupplementary};
 if(!filterBank(buildAssessmentBank(pathway),filter).length)throw Error('No eligible questions in selected curriculum scope');
 return filter;
}
export function curriculumEntry(chapterId:string|null){
 if(chapterId===null)return undefined;
 const unit=buildCurriculum('JEE Main').units.find(u=>u.historicalChapter?.id===chapterId);
 return unit?{pathway:'JEE Main' as const,unitId:unit.id}:undefined;
}
