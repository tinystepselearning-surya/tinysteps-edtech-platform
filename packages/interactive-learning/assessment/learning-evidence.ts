// Local draft assessment evidence, never an authenticated learner record or mastery decision.
import {AssessmentSession,type Outcome} from './session.ts';
import {assessmentPathways,bankVersion,buildAssessmentBank,type BankItem} from './bank.ts';
import type {Pathway} from '../activities/academic-practice.ts';
import type {ExamLab} from '../activities/exam-practice.ts';
import type {SyllabusSubject} from '../activities/syllabus-mapping.ts';
type Answered=Exclude<Outcome,'blank'>;
type Observation={pathway:Pathway;lab:ExamLab;subject:SyllabusSubject;level:string;promptKey:string;first?:Answered;latest?:Answered;firstAttemptSession?:number;lastSubmission:Outcome;presentations:number;visits:number;attempts:number;blank:number};
export type EvidenceStatus='not-assessed'|'unanswered-only'|'needs-reinforcement'|'mixed-evidence'|'positive-evidence'|'ready-for-fresh-check';
const levels=['Predict','Apply','Extend'] as const;
const maxSessions=100;
const stem=(s:string)=>s.trim().replace(/\s+/g,' ').toLowerCase();
// Exact normalized stems within a concept and pathway count once. This is not semantic deduplication.
const key=(q:{pathway:Pathway;lab:ExamLab;prompt:string})=>JSON.stringify([q.pathway,q.lab,stem(q.prompt)]);
const bankKey=(q:BankItem)=>key({...q,prompt:q.item.prompt});
const status=(attempted:number,firstCorrect:number,latestCorrect:number,covered:number,sessions:number,presentations:number):EvidenceStatus=>{
 if(!presentations)return 'not-assessed';
 if(!attempted)return 'unanswered-only';
 if(!latestCorrect)return 'needs-reinforcement';
 if(latestCorrect!==attempted||firstCorrect!==attempted)return 'mixed-evidence';
 if(attempted>=3&&covered===3&&sessions>=2)return 'ready-for-fresh-check';
 return 'positive-evidence';
};
export class LocalLearningEvidence{
 #seen=new WeakSet<AssessmentSession>();
 #observations=new Map<string,Observation>();
 #counts=new Map<Pathway,number>();
 #sessions=0;
 get capacityReached(){return this.#sessions>=maxSessions;}
 // Only completed sessions from the local engine. Replaying a session is idempotent.
 record(session:AssessmentSession):boolean{
  if(!(session instanceof AssessmentSession))throw new Error('Local assessment session required');
  if(this.#seen.has(session))return false;
  const view=session.view();
  if(!view.result)return false;
  if(this.capacityReached)return false;
  if(view.version!==bankVersion)throw new Error('Incompatible question-bank version');
  const pathway=view.config.pathway,bank=new Map(buildAssessmentBank(pathway).map(q=>[q.id,q]));
  // Validate current exact item identity before mutating evidence. No client-authentication claim.
  const rows=view.result.rows.map(r=>{
   const q=bank.get(r.id);
   if(!q||r.pathway!==pathway||q.lab!==r.lab||q.subject!==r.subject||q.item.prompt!==r.prompt||q.item.level!==r.level||q.item.kind!==r.kind||!['correct','partial','incorrect','blank'].includes(r.outcome))throw new Error('Incompatible assessment evidence');
   return r;
  });
  const sessionNumber=this.#sessions+1;
  for(const r of rows){
   const k=key(r),prior=this.#observations.get(k),o:Observation=prior??{pathway,lab:r.lab,subject:r.subject,level:r.level,promptKey:k,presentations:0,visits:0,attempts:0,blank:0,lastSubmission:'blank'};
   o.presentations++;if(r.visited)o.visits++;o.lastSubmission=r.outcome;
   if(r.outcome==='blank')o.blank++;
   else {if(o.first===undefined){o.first=r.outcome;o.firstAttemptSession=sessionNumber;}o.latest=r.outcome;o.attempts++;}
   this.#observations.set(k,o);
  }
  this.#sessions=sessionNumber;this.#counts.set(pathway,(this.#counts.get(pathway)??0)+1);this.#seen.add(session);return true;
 }
 itemEvidence(pathway:Pathway){
  if(!assessmentPathways.includes(pathway))throw new Error('Unknown pathway');
  const bank=buildAssessmentBank(pathway),seen=new Set([...this.#observations.values()].filter(o=>o.pathway===pathway).map(o=>JSON.parse(o.promptKey)[2] as string));
  return structuredClone(bank.map(q=>{const o=this.#observations.get(bankKey(q));return {id:q.id,lab:q.lab,presentations:o?.presentations??0,visits:o?.visits??0,attempts:o?.attempts??0,first:o?.first,latest:o?.latest,lastSubmission:o?.lastSubmission,seenInPathway:seen.has(stem(q.item.prompt))};}));
 }
 report(pathway:Pathway){
  if(!assessmentPathways.includes(pathway))throw new Error('Unknown pathway');
  const bank=buildAssessmentBank(pathway),byLab=new Map<ExamLab,BankItem[]>();
  for(const q of bank){const list=byLab.get(q.lab)??[];list.push(q);byLab.set(q.lab,list);}
  const rows=[...byLab].map(([lab,items])=>{
   const keys=new Set(items.map(bankKey)),obs=[...keys].flatMap(k=>{const o=this.#observations.get(k);return o?[o]:[];});
   const attempts=obs.filter(o=>o.first!==undefined),firstCorrect=attempts.filter(o=>o.first==='correct').length,latestCorrect=attempts.filter(o=>o.latest==='correct').length;
   const successLevels=levels.filter(l=>attempts.some(o=>o.level===l&&o.first==='correct'&&o.latest==='correct'));
   const firstSessions=new Set(attempts.map(o=>o.firstAttemptSession)).size;
   const presentations=obs.reduce((n,o)=>n+o.presentations,0),answered=obs.reduce((n,o)=>n+o.attempts,0);
   return {lab,subject:items[0].subject,unit:items[0].unit,mapping:items[0].mapping,provisional:items[0].provisional,
    availableDistinct:keys.size,presentedDistinct:obs.length,visitedDistinct:obs.filter(o=>o.visits>0).length,attemptedDistinct:attempts.length,firstCorrect,latestCorrect,
    latestIncorrect:attempts.filter(o=>o.latest==='incorrect').length,latestPartial:attempts.filter(o=>o.latest==='partial').length,
    unansweredOnly:obs.filter(o=>o.first===undefined).length,lastSubmissionBlank:obs.filter(o=>o.lastSubmission==='blank').length,
    repeatAttempts:answered-attempts.length,recovered:attempts.filter(o=>o.first!=='correct'&&o.latest==='correct').length,
    regressed:attempts.filter(o=>o.first==='correct'&&o.latest!=='correct').length,
    firstAttemptAccuracy:attempts.length?firstCorrect/attempts.length:null,latestAttemptAccuracy:attempts.length?latestCorrect/attempts.length:null,
    successfulLevels:successLevels,distinctFirstAttemptSessions:firstSessions,presentations,status:status(attempts.length,firstCorrect,latestCorrect,successLevels.length,firstSessions,presentations)};
  });
  return structuredClone({pathway,version:bankVersion,sessions:this.#counts.get(pathway)??0,totalWorkspaceSessions:this.#sessions,capacityReached:this.capacityReached,maxSessions,concepts:rows,observedConcepts:rows.filter(r=>r.presentedDistinct>0).length,
   attemptedConcepts:rows.filter(r=>r.attemptedDistinct>0).length,readyForFreshCheck:rows.filter(r=>r.status==='ready-for-fresh-check').length,
   masteryEstablished:false as const,publicationReady:false as const});
 }
}
