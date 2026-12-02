import {programmes,practiceFor,type ExamLab,type Question} from '../activities/exam-practice.ts';
import {neetEntry} from '../activities/neet-scenarios.ts';
import {modules,practiceSequence,type Pathway,type PracticeItem} from '../activities/academic-practice.ts';
import {syllabusMapping,syllabusSources,type SyllabusSubject} from '../activities/syllabus-mapping.ts';
export const assessmentPathways=[...programmes,'NEET UG'] as const;
export const bankVersion='ilp-concept-draft-2026-12-02-v1';
const core:Partial<Record<ExamLab,Question>>={
 math:{question:'For x² − 4x + c = 0, which c gives equal roots?',options:['3','4','5'],answer:1,explanation:'Equal roots require Δ = 16 − 4c = 0, so c = 4. Set a = 1, b = −4 and c = 4 to verify.'},
 physics:{question:'At the same speed, which launch angle gives the greatest range?',options:['30°','45°','60°'],answer:1,explanation:'sin(2θ) reaches 1 at θ = 45°. Complementary angles 30° and 60° have equal ranges but different heights and flight times.'},
 chemistry:{question:'100 mL of 1 M solution is diluted to 250 mL. What is the final molarity?',options:['0.25 M','0.40 M','2.50 M'],answer:1,explanation:'C₂ = 1 × 100 / 250 = 0.40 M. Add 150 mL of water to the initial 100 mL and verify.'},
 friction:{question:'A 24 N force acts on the 4 kg block. What is its acceleration after breakaway?',options:['0 m/s²','3 m/s²','6 m/s²'],answer:1,explanation:'24 N exceeds the 20 N static limit. Kinetic friction is 12 N, so a = (24 − 12)/4 = 3 m/s².'},
 energy:{question:'A 2 kg block descends from a height of 5 m without friction. What is its speed at the bottom (g = 10 m/s²)?',options:['5 m/s','10 m/s','20 m/s'],answer:1,explanation:'mgh = ½mv², so mass cancels and v = √(2 × 10 × 5) = 10 m/s.'},
 collision:{question:'Two equal masses collide elastically in one dimension. The first moves at 4 m/s and the second is at rest. What happens?',options:['Both stop','They exchange velocities','Both move at 2 m/s'],answer:1,explanation:'Conservation of momentum and kinetic energy gives v₁ = 0 and v₂ = 4 m/s. Try the initial setup.'},
 circuit:{question:'Two 6 Ω resistors are connected in parallel across a 12 V source. What total current flows with the switch closed?',options:['1 A','2 A','4 A'],answer:2,explanation:'Rₑq = 3 Ω, so I = 12/3 = 4 A. Each branch carries 2 A.'}
};
const missing:Question={question:'Missing base question',options:[],answer:-1,explanation:''};
export type BankItem={id:string;pathway:Pathway;lab:ExamLab;subject:SyllabusSubject;unit:string;mapping:'topic-linked'|'supplementary';sourceYear:number;provisional:boolean;review:'pending';item:PracticeItem};
function invariant(ok:unknown,message:string):asserts ok{if(!ok)throw new Error(message);}
function validate(q:PracticeItem){
 invariant(q.prompt.trim()&&q.explanation.trim()&&q.hint.trim(),'Question text or explanation missing');
 if(q.kind==='numeric'){invariant(Number.isFinite(q.answer)&&Number.isFinite(q.tolerance)&&q.tolerance>=0,'Invalid numeric key');return;}
 invariant(q.options.length>=2&&q.options.length<=6&&q.options.every(x=>x.trim())&&new Set(q.options).size===q.options.length,'Invalid options');
 const valid=(n:number)=>Number.isInteger(n)&&n>=0&&n<q.options.length;
 if(q.kind==='single')invariant(valid(q.answer),'Invalid choice key');
 else invariant(q.answer.length>=2&&q.answer.length<q.options.length&&new Set(q.answer).size===q.answer.length&&q.answer.every(valid),'Invalid multiple key');
}
export function buildAssessmentBank(pathway:Pathway):BankItem[]{
 invariant(assessmentPathways.includes(pathway),'Unknown pathway');
 const result:BankItem[]=[];
 for(const lab of (Object.keys(modules) as ExamLab[]).sort()){
  const mapping=syllabusMapping(pathway,lab);if(!mapping)continue;
  const entry=pathway==='NEET UG'?neetEntry(lab):undefined;
  const question=pathway==='NEET UG'?entry?.question:practiceFor(pathway,lab,core[lab]??missing);
  invariant(question&&question!==missing,'Missing prediction: '+pathway+' '+lab);
  const sequence=practiceSequence(pathway,lab,question,entry?.hint??modules[lab]!.guide.predict);
  invariant(sequence.length===3,'Unexpected practice sequence length');
  sequence.forEach((item,i)=>{validate(item);result.push({id:pathway+':'+lab+':'+(i+1),pathway,lab,subject:mapping.subject,unit:mapping.unit,mapping:mapping.status,sourceYear:syllabusSources[pathway].year,provisional:syllabusSources[pathway].status==='mirror-reviewed',review:'pending',item});});
 }
 invariant(new Set(result.map(x=>x.id)).size===result.length,'Duplicate bank ID');
 return structuredClone(result);
}
export type BankFilter={subject:SyllabusSubject|'all';unit:string;lab:ExamLab|'';format:'all'|'four-option-single'|'numeric'|'multiple';includeSupplementary:boolean};
export const defaultFilter:BankFilter={subject:'all',unit:'',lab:'',format:'all',includeSupplementary:false};
export function filterBank(bank:readonly BankItem[],filter:BankFilter){
 invariant(['all','Mathematics','Physics','Chemistry','Biology'].includes(filter.subject)&&['all','four-option-single','numeric','multiple'].includes(filter.format)&&typeof filter.unit==='string'&&typeof filter.lab==='string'&&typeof filter.includeSupplementary==='boolean','Invalid filter');
 invariant(!filter.unit||filter.subject!=='all','Unit filter requires subject');
 return bank.filter(x=>(filter.includeSupplementary||x.mapping==='topic-linked')&&(filter.subject==='all'||x.subject===filter.subject)&&(!filter.unit||x.unit===filter.unit)&&(!filter.lab||x.lab===filter.lab)&&(filter.format==='all'||(filter.format==='four-option-single'?x.item.kind==='single'&&x.item.options.length===4:x.item.kind===filter.format)));
}
