import type {Pathway} from '../activities/academic-practice.ts';
import type {BankItem} from './bank.ts';
// This registry is deliberately a format audit, never an approval or official-paper certification.
export const formatReferences:Record<Pathway,{year:number;status:'reference-checked'|'pending';url:string;note:string}>={
 'JEE Main':{year:2027,status:'reference-checked',url:'https://cdnbbsr.s3waas.gov.in/s3f8e59f4b2fe7c5705bf878bbd494ccdf/uploads/2026/10/202610241890224107.pdf#page=17',note:'Paper 1: 20 MCQ and 5 integer responses per subject; +4/-1. Only four-option single items and already-integer keys are structural candidates. No rounding of authored keys.'},
 'AP EAPCET':{year:2026,status:'reference-checked',url:'https://cets.apsche.ap.gov.in/EAPCET/PDF/APEAPCET2026_Instruction_Booklet_Engineering_V4.pdf#page=13',note:'Engineering: 80 Mathematics, 40 Physics, 40 Chemistry; four-option single correct; +1/0. 2027 not verified.'},
 'NEET UG':{year:2026,status:'pending',url:'https://neet.nta.nic.in/admission-bulletin/',note:'Four-option single-correct structural screen only. Official bulletin PDF retrieval failed in this review.'},
 'TG EAPCET':{year:2026,status:'pending',url:'https://eapcet.tgche.ac.in/',note:'Four-option single-correct structural screen only; primary-source verification pending.'},
 'JEE Advanced':{year:2026,status:'pending',url:'https://jeeadv.ac.in/archive.html',note:'Question/section-specific instructions require verification. No single universal marking or numerical convention assumed.'}
};
export type Issue='supplementary'|'provisional-syllabus'|'reference-pending'|'legacy-option-count'|'noninteger-numeric-key'|'unsupported-format'|'duplicate-stem';
export function formatIssues(q:BankItem):Issue[]{
 const issues:Issue[]=[];
 if(q.mapping!=='topic-linked')issues.push('supplementary');
 if(q.provisional)issues.push('provisional-syllabus');
 if(formatReferences[q.pathway].status==='pending')issues.push('reference-pending');
 const item=q.item;
 if(item.kind==='single'||item.kind==='multiple'){
  if(item.options.length!==4)issues.push('legacy-option-count');
 }
 if(q.pathway==='JEE Main'){
  if(item.kind==='multiple')issues.push('unsupported-format');
  if(item.kind==='numeric'&&!Number.isSafeInteger(item.answer))issues.push('noninteger-numeric-key');
 }else if(q.pathway!=='JEE Advanced'&&item.kind!=='single')issues.push('unsupported-format');
 return issues;
}
export function auditBank(bank:readonly BankItem[]){
 const stems=new Map<string,number>();const stem=(q:BankItem)=>q.pathway+':'+q.item.prompt.trim().replace(/\s+/g,' ').toLowerCase();
 for(const q of bank)stems.set(stem(q),(stems.get(stem(q))??0)+1);
 const rows=bank.map(q=>{const issues=formatIssues(q);if((stems.get(stem(q))??0)>1)issues.push('duplicate-stem');return {id:q.id,subject:q.subject,lab:q.lab,issues,structuralCandidate:issues.length===0,review:'pending' as const};});
 const issues:Partial<Record<Issue,number>>={};for(const row of rows)for(const issue of row.issues)issues[issue]=(issues[issue]??0)+1;
 return {total:rows.length,structuralCandidates:rows.filter(r=>r.structuralCandidate).length,reviewRequired:rows.length,publicationReady:false as const,issues,rows};
}
