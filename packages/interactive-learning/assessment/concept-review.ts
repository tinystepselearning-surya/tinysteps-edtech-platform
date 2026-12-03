// Revision is a different presentation of the existing bank, not new or unseen assessment evidence.
import {assessmentPathways,buildAssessmentBank,defaultFilter,type BankFilter,type BankItem} from './bank.ts';
import type {Pathway,PracticeItem} from '../activities/academic-practice.ts';
import type {ExamLab} from '../activities/exam-practice.ts';
export type ReviewCard={id:string;level:string;prompt:string;answer:string;explanation:string;kind:PracticeItem['kind'];options:readonly string[]};
export function reviewAnswer(item:PracticeItem):string{
 if(item.kind==='numeric')return String(item.answer);
 if(item.kind==='single')return item.options[item.answer];
 return item.answer.map(i=>item.options[i]).join(' · ');
}
// Read-only presentation contract: a future academically approved bank item must not disappear from revision. This does not authorize or modify any source bank item.
type ReviewSourceItem=Omit<BankItem,'review'>&{review:'pending'|'approved'};
export function conceptReviewFromBank(bank:readonly ReviewSourceItem[],pathway:Pathway,lab:ExamLab){
 const items=bank.filter(q=>q.pathway===pathway&&q.lab===lab);
 if(items.length!==3||new Set(items.map(q=>q.id)).size!==3)return null;
 const first=items[0];
 if(!items.every(q=>q.subject===first.subject&&q.unit===first.unit&&q.mapping===first.mapping&&q.sourceYear===first.sourceYear&&(q.review==='pending'||q.review==='approved')))return null;
 const filter:BankFilter={...defaultFilter,subject:first.subject,unit:first.unit,lab,includeSupplementary:first.mapping==='supplementary'};
 const cards:ReviewCard[]=items.map(q=>({id:q.id,level:q.item.level,prompt:q.item.prompt,answer:reviewAnswer(q.item),explanation:q.item.explanation,kind:q.item.kind,options:q.item.kind==='numeric'?[]:[...q.item.options]}));
 return {pathway,lab,subject:first.subject,unit:first.unit,mapping:first.mapping,sourceYear:first.sourceYear,academicReview:items.every(q=>q.review==='approved')?'approved' as const:'pending' as const,filter,cards};
}
export function conceptReview(pathway:Pathway,lab:ExamLab){return conceptReviewFromBank(buildAssessmentBank(pathway),pathway,lab);}
export function reviewInventory(){
 const rows=assessmentPathways.map(pathway=>{
  const bank=buildAssessmentBank(pathway),labs=[...new Set(bank.map(q=>q.lab))];
  const decks=labs.map(lab=>{const d=conceptReviewFromBank(bank,pathway,lab);if(!d)throw Error('Invalid concept review '+pathway+' '+lab);return d;});
  return {pathway,decks:decks.length,cardAssociations:decks.reduce((n,d)=>n+d.cards.length,0)};
 });
 return {version:'R08',pathways:rows,deckAssociations:rows.reduce((n,r)=>n+r.decks,0),cardAssociations:rows.reduce((n,r)=>n+r.cardAssociations,0),newBankSlots:0,persistentEvidence:false,facultyApproved:false};
}
