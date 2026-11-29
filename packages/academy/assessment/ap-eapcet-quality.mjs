// Offline QA register. Review evidence is revision-sensitive, never publication authority.
import {createHash} from 'node:crypto';
import cross from '../knowledge/ap-eapcet-2026-crosswalk.json' with {type:'json'};
import firstCandidates from '../content/ap-eapcet-quality-gap-drafts.json' with {type:'json'};
import secondCandidates from '../content/ap-eapcet-quality-gap-batch-02.json' with {type:'json'};
import firstSamples from '../content/ap-eapcet-quality-review-samples.json' with {type:'json'};
import secondSamples from '../content/ap-eapcet-quality-review-batch-02.json' with {type:'json'};
import clauseTargets from '../knowledge/ap-eapcet-quality-clause-batch-02.json' with {type:'json'};
import thirdCandidates from '../content/ap-eapcet-quality-gap-batch-03.json' with {type:'json'};
import thirdSamples from '../content/ap-eapcet-quality-review-batch-03.json' with {type:'json'};
import fourthMath from '../content/ap-eapcet-quality-review-batch-04-mathematics.json' with {type:'json'};
import fourthScience from '../content/ap-eapcet-quality-review-batch-04-sciences.json' with {type:'json'};
import fourthCandidates from '../content/ap-eapcet-quality-gap-batch-04.json' with {type:'json'};
import fourthClauseTargets from '../knowledge/ap-eapcet-quality-clause-batch-04.json' with {type:'json'};
const candidates=[...firstCandidates,...secondCandidates,...thirdCandidates,...fourthCandidates];
import fifthA from '../content/ap-eapcet-quality-review-batch-05a.json' with {type:'json'};
import fifthB from '../content/ap-eapcet-quality-review-batch-05b.json' with {type:'json'};
import mappingBatch from '../knowledge/ap-eapcet-quality-mapping-batch-05.json' with {type:'json'};
import sixthMath from '../content/ap-eapcet-quality-review-batch-06-mathematics.json' with {type:'json'};
import sixthBotany from '../content/ap-eapcet-quality-review-batch-06-botany.json' with {type:'json'};
import sixthZoology from '../content/ap-eapcet-quality-review-batch-06-zoology.json' with {type:'json'};
const samples=[...firstSamples,...secondSamples,...thirdSamples,...fourthMath,...fourthScience,...fifthA,...fifthB,...sixthMath,...sixthBotany,...sixthZoology];
import {inventory} from '../../../apps/ap-eapcet-review/src/data.mjs';
const need=(ok,msg)=>{if(!ok)throw Error(msg);};
const norm=s=>s.normalize('NFC').trim().replace(/\s+/gu,' ').toLowerCase();
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
export const baselineCommit='485c90270326d3c72fb46b5da3be2b4586972f25';
export const qualityGapCandidates=candidates;
export const assistantReviewSamples=samples;
const exactAnchors={
 'ap26-bank-math-019':{clause:'repeated linear factors',sourcePages:{engineering:[1]}},
 'ap26-mock-math-014':{clause:'irreducible quadratic factors',sourcePages:{engineering:[1]}},
 'ap26-bank-bot-021':{clause:'carbon fixation as ecological service',sourcePages:{'agriculture-pharmacy':[2]}},
 'ap26-revision-q-065':{clause:'biological role of calcium',sourcePages:{engineering:[10],'agriculture-pharmacy':[15]}},
 'ap26-bank-phys-003':{clause:'one-dimensional displacement and average velocity',sourcePages:{engineering:[4],'agriculture-pharmacy':[9]}},
 'ap26-revision-q-081':{clause:'number-average polymer molar mass',sourcePages:{engineering:[13],'agriculture-pharmacy':[18]}}
};
const revisedIds=['ap26-bank-math-019','ap26-mock-math-014','ap26-bank-bot-021','ap26-revision-q-065','ap26-bank-phys-003','ap26-bank-zoo-014','ap26-bank-chem-018','ap26-bank-math-052','ap26-bank-math-058','ap26-bank-zoo-040','ap26-revision-q-044','ap26-revision-q-092','ap26-revision-q-094','ap26-revision-q-106','ap26-mock-math-003','ap26-mock-zoo-007'];
export function questionFingerprint(q){return hash([q.id,q.chapterId,q.conceptId??null,q.subject??null,q.difficulty??null,q.type,q.stem,q.options,q.answer,q.solution,q.distractorRationales??null,q.clause??null,q.sourcePages??null,...(q.clauseTargetId?[q.clauseTargetId]:[])]);}
function checkAnchor(q,a,u){
 need(typeof a.clause==='string'&&a.clause.trim()&&Object.keys(a.sourcePages).sort().join()===Object.keys(u.sourceSections).sort().join(),'Invalid clause anchor '+q.id);
 for(const [stream,pages] of Object.entries(a.sourcePages)){
  const [min,max]=u.sourceSections[stream];
  need(Array.isArray(pages)&&pages.length>0&&pages.every(p=>Number.isInteger(p)&&p>=min&&p<=max&&p<=cross.sources[stream].pageCount),'Invalid source page '+q.id);
 }
}
export function buildApQualityRegister({existing=inventory.config.questions,additional=candidates,reviewSamples=samples}={}){
 const units=new Map(cross.units.map(u=>[u.id,u]));
 need(existing.length===495&&additional.length===50,'Unexpected candidate inventory');
 const all=[...existing,...additional];
 need(new Set(all.map(q=>q.id)).size===all.length&&new Set(all.map(q=>norm(q.stem))).size===all.length,'Duplicate question');
 const byId=new Map(all.map(q=>[q.id,q]));
 const reviews=new Map();
 for(const r of reviewSamples){
  const q=byId.get(r.id);need(q&&existing.some(x=>x.id===r.id)&&!reviews.has(r.id),'Unknown, new-draft or duplicate review');
  need(r.reviewMethod==='assistant-rederivation-not-independent-faculty'&&r.expectedStem===q.stem&&JSON.stringify(r.expectedOptions)===JSON.stringify(q.options)&&r.expectedAnswer===q.answer&&r.expectedSolution===q.solution&&r.expectedChapterId===q.chapterId&&r.expectedConceptId===(q.conceptId??null)&&r.expectedDifficulty===(q.difficulty??null)&&r.expectedSubject===(q.subject??null),'Stale assistant review '+r.id);
  need(r.reason.trim()&&r.optionRationales.length===4&&r.optionRationales.every(x=>x.trim()),'Incomplete rationale '+r.id);
  if(r.proposedConceptId)need(units.get(q.chapterId).conceptClusters.some(c=>c.id===r.proposedConceptId),'Invalid proposed mapping');
  reviews.set(r.id,r);
 }
 const rows=all.map(q=>{
  const u=units.get(q.chapterId);
  need(u&&q.type==='single-correct-mcq'&&q.review==='pending'&&q.origin==='original-academy-draft'&&(!q.subject||q.subject===u.subject)&&(!q.conceptId||u.conceptClusters.some(c=>c.id===q.conceptId)),'Invalid question linkage '+q.id);
  need(q.options.length===4&&q.options.every(o=>o.trim())&&new Set(q.options.map(norm)).size===4&&Number.isInteger(q.answer)&&q.answer>=0&&q.answer<4&&q.stem.trim()&&q.solution.trim(),'Malformed item '+q.id);
  const fresh=q.id.startsWith('ap26-quality-q-'),r=reviews.get(q.id),a=fresh?{clause:q.clause,sourcePages:q.sourcePages}:r?.historicalClause??exactAnchors[q.id]??null;
  if(fresh)need(q.sourceStatus==='historical-clause-candidate'&&q.distractorRationales.length===4&&q.distractorRationales.every(x=>x.trim())&&q.solution===q.distractorRationales[q.answer],'Incomplete new candidate');
  if(a)checkAnchor(q,a,u);
  return {id:q.id,subject:u.subject,chapterId:q.chapterId,conceptId:q.conceptId??null,proposedConceptId:r?.proposedConceptId??null,fingerprint:questionFingerprint(q),structural:'pass',assistantAnswerCheck:r?'rederived':fresh?'author-checked':'pending',optionRationale:r?.optionRationales??q.distractorRationales??null,answerReason:r?.reason??(fresh?q.solution:null),historicalClause:a,faculty:'pending',semanticReview:'pending',currentCycle:'unverified',eligible:false,revision:revisedIds.includes(q.id)?'remediated-existing':fresh?'new-clause-draft':'unchanged-existing'};
 });
 const byChapter=cross.units.map(u=>({unitId:u.id,subject:u.subject,sourceSections:u.sourceSections,review:'pending',clusters:u.conceptClusters.map(c=>({conceptId:c.id,title:c.title,questionIds:rows.filter(r=>r.conceptId===c.id).map(r=>r.id),exactAnchorQuestionIds:rows.filter(r=>r.conceptId===c.id&&r.historicalClause).map(r=>r.id),exhaustiveClauseReview:false}))}));
 const clauses=structuredClone([...clauseTargets,...fourthClauseTargets]),linkedIds=new Set();
 need(new Set(clauses.map(x=>x.id)).size===clauses.length,'Duplicate clause target');
 for(const target of clauses){
  const unit=units.get(target.unitId);
  need(unit&&target.faculty==='pending'&&target.publicationEligible===false&&Array.isArray(target.questionIds)&&new Set(target.questionIds).size===target.questionIds.length,'Invalid clause target');
  checkAnchor(target,target,unit);
  need(target.status===(target.questionIds.length?'linked-to-new-draft':'targeted-gap-in-reviewed-unit-inventory'),'Invalid clause target status');
  for(const id of target.questionIds){
   const q=byId.get(id);
   need(q?.chapterId===unit.id&&q.sourceStatus==='historical-clause-candidate'&&JSON.stringify(q.sourcePages)===JSON.stringify(target.sourcePages)&&!linkedIds.has(id),'Invalid or repeated linked clause draft');
   if(q.clauseTargetId)need(q.clauseTargetId===target.id&&q.clause===target.clause,'Mismatched exact clause target');
   linkedIds.add(id);
  }
 }
 for(const q of additional)if(q.clauseTargetId)need(linkedIds.has(q.id),'Unlinked clause-specific question '+q.id);
 const starterMappings=structuredClone(mappingBatch.mappings),mapped=new Set();
 for(const m of starterMappings){
  const q=byId.get(m.id),r=reviews.get(m.id),u=units.get(m.unitId);
  need(q&&u&&r&&m.id.startsWith('ap26-original-')&&!mapped.has(m.id)&&q.chapterId===u.id&&(q.conceptId??null)===m.sourceConceptId&&q.stem===m.expectedStem&&q.answer===m.expectedAnswer&&m.faculty==='pending'&&!m.publicationEligible,'Invalid starter mapping '+m.id);
  checkAnchor(m,{clause:m.subtopic,sourcePages:m.sourcePages},u);
  if(m.taxonomy==='existing-cluster')need(r.proposedConceptId===m.reviewConceptId&&u.conceptClusters.some(c=>c.id===m.reviewConceptId),'Invalid existing mapping');
  else need(m.taxonomy==='review-only-subtopic'&&u.id==='ap26-mathematics-matrices'&&['ap26-qa-matrices-determinant-evaluation','ap26-qa-matrices-determinant-singularity'].includes(m.reviewConceptId)&&r.proposedConceptId===null,'Invalid finer mapping');
  mapped.add(m.id);m.questionFingerprint=questionFingerprint(q);
 }
 need(mapped.size===existing.filter(q=>q.id.startsWith('ap26-original-')).length,'Incomplete starter review mappings');
 const findings=structuredClone(mappingBatch.findings);
 need(new Set(findings.map(f=>f.id)).size===findings.length,'Duplicate finding');
 for(const f of findings){
  need(f.questionIds.length&&f.questionIds.every(id=>byId.has(id)&&reviews.has(id))&&f.reason.trim(),'Invalid review finding');
  if(f.kind==='mapping-refinement')need(f.questionIds.length===1&&f.disposition==='review-only'&&units.get(byId.get(f.questionIds[0]).chapterId).conceptClusters.some(c=>c.id===f.suggestedConceptId),'Invalid mapping refinement');
  else need(f.kind==='near-repeat'&&f.questionIds.length===2&&f.disposition==='remediated-second'&&revisedIds.includes(f.questionIds[1]),'Invalid duplicate disposition');
  f.questionFingerprints=f.questionIds.map(id=>questionFingerprint(byId.get(id)));
 }
 return {rows,byChapter,clauses,starterMappings,findings,summary:{baseline:existing.length,newDrafts:additional.length,total:rows.length,structuralPass:rows.length,assistantRederived:rows.filter(r=>r.assistantAnswerCheck==='rederived').length,newAuthorChecked:rows.filter(r=>r.assistantAnswerCheck==='author-checked').length,existingAwaitingAnswerReview:existing.length-reviews.size,withAllOptionRationales:rows.filter(r=>r.optionRationale).length,exactHistoricalAnchors:rows.filter(r=>r.historicalClause).length,remediated:rows.filter(r=>r.revision==='remediated-existing').length,untaggedExisting:existing.filter(q=>!q.conceptId).length,proposedStarterMappings:rows.filter(r=>r.proposedConceptId).length,facultyApproved:0,publicationEligible:0},publicationReady:false};
}
// A batch is a review work packet, not a public release. Per-item gate is intentionally
// closed until separately authenticated faculty and release evidence is implemented.
export function apQualityBatch(register,{subject,ids}={}){
 need(typeof subject==='string'&&register.byChapter.some(u=>u.subject===subject),'Unknown subject');
 need(Array.isArray(ids)&&ids.length>0&&new Set(ids).size===ids.length,'Unique item IDs required');
 const rows=ids.map(id=>{const r=register.rows.find(r=>r.id===id);need(r?.subject===subject,'Unknown or cross-subject item');return r;});
 return {subject,items:rows.map(r=>({id:r.id,fingerprint:r.fingerprint,assistantAnswerCheck:r.assistantAnswerCheck,hasOptionRationale:!!r.optionRationale,hasExactHistoricalAnchor:!!r.historicalClause,faculty:r.faculty,eligible:false})),batchFingerprint:hash(rows.map(r=>[r.id,r.fingerprint])),approvedCount:0,releaseEligible:false,deployAuthorized:false};
}

// Each chapter can advance independently through review, not through automatic public release.
function progress(rows){
 const existing=rows.filter(r=>r.revision!=='new-clause-draft');
 return {total:rows.length,existing:existing.length,assistantRederived:existing.filter(r=>r.assistantAnswerCheck==='rederived').length,existingAwaitingAnswerReview:existing.filter(r=>r.assistantAnswerCheck==='pending').length,newAuthorChecked:rows.filter(r=>r.assistantAnswerCheck==='author-checked').length,withAllOptionRationales:rows.filter(r=>r.optionRationale).length,withHistoricalPageAnchor:rows.filter(r=>r.historicalClause).length,facultyApproved:0,publicationEligible:0};
}
export function apQualityProgress(register){
 return {clauseTargets:{total:register.clauses.length,linkedDrafts:register.clauses.filter(x=>x.questionIds.length).length,targetedGaps:register.clauses.filter(x=>!x.questionIds.length).length,exhaustiveClauseReview:false},subjects:[...new Set(register.byChapter.map(u=>u.subject))].map(subject=>({subject,...progress(register.rows.filter(r=>r.subject===subject))})),chapters:register.byChapter.map(u=>({unitId:u.unitId,subject:u.subject,...progress(register.rows.filter(r=>r.chapterId===u.unitId)),exhaustiveClauseReview:false,releaseEligible:false})),deployAuthorized:false};
}
export function apQualityChapterBatch(register,{unitId,pendingOnly=false}={}){
 const u=register.byChapter.find(u=>u.unitId===unitId);need(u,'Unknown chapter');
 need(typeof pendingOnly==='boolean','Invalid filter');
 const rows=register.rows.filter(r=>r.chapterId===unitId&&(!pendingOnly||r.assistantAnswerCheck==='pending'));
 if(!rows.length)return {subject:u.subject,unitId,items:[],batchFingerprint:hash([]),approvedCount:0,releaseEligible:false,deployAuthorized:false};
 return {...apQualityBatch(register,{subject:u.subject,ids:rows.map(r=>r.id)}),unitId};
}

export function apQualityReviewCohorts(register){
 const bank=register.rows.filter(r=>r.id.startsWith('ap26-bank-'));
 const other=register.rows.filter(r=>r.revision!=='new-clause-draft'&&!r.id.startsWith('ap26-bank-'));
 const added=register.rows.filter(r=>r.revision==='new-clause-draft');
 return {subjectBank:progress(bank),otherExisting:progress(other),additionalDrafts:progress(added),facultyApproved:0,deployAuthorized:false};
}

export function apQualityMappingReview(register){
 return {starterMappings:register.starterMappings,findings:register.findings,summary:{starterMapped:register.starterMappings.length,existingCluster:register.starterMappings.filter(m=>m.taxonomy==='existing-cluster').length,reviewOnlySubtopics:register.starterMappings.filter(m=>m.taxonomy==='review-only-subtopic').length,mappingRefinements:register.findings.filter(f=>f.kind==='mapping-refinement').length,nearRepeatsRemediated:register.findings.filter(f=>f.kind==='near-repeat').length},operationalMappingChanged:false,exhaustiveSemanticReview:false,facultyApproved:0,deployAuthorized:false};
}
