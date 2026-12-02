// Draft adaptive selection only. No automatic progression, mastery or publication.
import {buildAssessmentBank,filterBank,bankVersion,type BankFilter,type BankItem} from './bank.ts';
import {LocalLearningEvidence} from './learning-evidence.ts';
import type {Pathway} from '../activities/academic-practice.ts';
import type {ExamLab} from '../activities/exam-practice.ts';
export const revisionModes=['targeted','retry','fresh','foundations','extend'] as const;
export type RevisionMode=typeof revisionModes[number];
export type RevisionReason='retry-incorrect'|'retry-partial'|'retry-unanswered'|'unseen-reinforcement'|'unseen-extension'|'unseen-support';
// Deliberately sparse, locally proposed supporting concepts. Not a validated dependency graph.
export const supportingConcepts:Partial<Record<ExamLab,readonly ExamLab[]>>={
 'space-lines':['vectors','straight-lines'],'integration':['differentiation','functions'],'binomial-coefficients':['counting-arrangements'],
 'wave-interference':['waves'],'ac-resonance':['circuit','induction'],'colligative':['chemistry','stoichiometry'],
 'recombinant-dna':['gene-expression'],'meiosis':['mitosis'],'gene-expression':['cell-structure']
};
type Request={pathway:Pathway;filter:BankFilter;mode:RevisionMode;limit:number};
const stem=(q:BankItem)=>q.item.prompt.trim().replace(/\s+/g,' ').toLowerCase();
const levelRank:Record<string,number>={Predict:0,Apply:1,Extend:2};
const modeReasons:Record<RevisionMode,readonly RevisionReason[]>={
 targeted:['retry-incorrect','retry-partial','unseen-reinforcement','retry-unanswered','unseen-extension'],
 retry:['retry-incorrect','retry-partial','retry-unanswered'],
 fresh:['unseen-reinforcement','unseen-extension'],
 foundations:['unseen-support'],
 extend:['unseen-extension']
};
type Candidate={id:string;lab:ExamLab;subject:BankItem['subject'];level:BankItem['item']['level'];reason:RevisionReason;familiar:boolean;provisional:boolean;targetLabs:ExamLab[];promptKey:string;priority:number};
function check(ok:unknown,msg:string):asserts ok{if(!ok)throw new Error(msg);}
export function planAdaptiveRevision(evidence:LocalLearningEvidence,request:Request){
 check(evidence instanceof LocalLearningEvidence,'Local evidence required');
 check(revisionModes.includes(request.mode)&&Number.isSafeInteger(request.limit)&&request.limit>=1&&request.limit<=30,'Invalid revision configuration');
 const report=evidence.report(request.pathway),observations=new Map(evidence.itemEvidence(request.pathway).map(o=>[o.id,o]));
 const bank=buildAssessmentBank(request.pathway),pool=filterBank(bank,request.filter),concepts=new Map(report.concepts.map(c=>[c.lab,c]));
 const targets=report.concepts.filter(c=>c.presentedDistinct>0&&['unanswered-only','needs-reinforcement','mixed-evidence'].includes(c.status));
 const support=new Map<ExamLab,ExamLab[]>();
 // Target may be outside the selected pool, but the supporting question may never escape it.
 // A selected lab/unit can therefore intentionally exclude all supporting concepts.
 for(const target of targets){for(const lab of supportingConcepts[target.lab]??[]){if(concepts.get(lab)?.subject!==target.subject)continue;const list=support.get(lab)??[];list.push(target.lab);support.set(lab,list);}}
 const candidates:Candidate[]=[];
 const add=(q:BankItem,reason:RevisionReason,familiar:boolean,targetLabs:ExamLab[],priority:number)=>{
  if(modeReasons[request.mode].includes(reason))candidates.push({id:q.id,lab:q.lab,subject:q.subject,level:q.item.level,reason,familiar,provisional:q.provisional,targetLabs,promptKey:stem(q),priority});
 };
 if(!report.capacityReached)for(const q of pool){
  const o=observations.get(q.id),c=concepts.get(q.lab);if(!o||!c)continue;
  if(o.latest==='incorrect')add(q,'retry-incorrect',true,[q.lab],3);
  else if(o.latest==='partial')add(q,'retry-partial',true,[q.lab],2);
  else if(o.presentations>0&&o.latest===undefined)add(q,'retry-unanswered',true,[q.lab],1);
  if(o.seenInPathway)continue;
  if(c.presentedDistinct>0&&['unanswered-only','needs-reinforcement','mixed-evidence'].includes(c.status))add(q,'unseen-reinforcement',false,[q.lab],3);
  if(['positive-evidence','ready-for-fresh-check'].includes(c.status)&&q.item.level==='Extend'&&c.successfulLevels.includes('Apply'))add(q,'unseen-extension',false,[q.lab],1);
  const related=support.get(q.lab);
  if(related?.length)add(q,'unseen-support',false,[...related].sort(),related.length);
 }
 // Explicitly prefer reason order; round-robin across reasons and concepts, with stable tie breaks.
 const order=modeReasons[request.mode],buckets=order.map(reason=>candidates.filter(c=>c.reason===reason).sort((a,b)=>b.priority-a.priority||levelRank[a.level]-levelRank[b.level]||a.id.localeCompare(b.id)));
 const chosen:Candidate[]=[],used=new Set<string>(),counts=new Map<ExamLab,number>();
 while(chosen.length<request.limit){
  let added=false;
  for(const bucket of buckets){
   if(chosen.length>=request.limit)break;
   const best=bucket.filter(c=>!used.has(c.promptKey)).sort((a,b)=>(counts.get(a.lab)??0)-(counts.get(b.lab)??0)||b.priority-a.priority||levelRank[a.level]-levelRank[b.level]||a.id.localeCompare(b.id))[0];
   if(best){chosen.push(best);used.add(best.promptKey);counts.set(best.lab,(counts.get(best.lab)??0)+1);added=true;}
  }
  if(!added)break;
 }
 const available=new Set(candidates.map(c=>c.promptKey)).size;
 const items=chosen.map(({promptKey,priority,...c})=>c);
 return structuredClone({version:bankVersion,pathway:request.pathway,filter:request.filter,mode:request.mode,items,available,requested:request.limit,shortfall:request.limit-items.length,
  freshCount:items.filter(c=>!c.familiar).length,familiarCount:items.filter(c=>c.familiar).length,capacityReached:report.capacityReached,
  noFreshForObserved:report.concepts.filter(c=>c.presentedDistinct>0&&pool.some(q=>q.lab===c.lab)&&!pool.some(q=>q.lab===c.lab&&!observations.get(q.id)?.seenInPathway)).map(c=>c.lab),
  masteryEstablished:false as const,publicationReady:false as const});
}
