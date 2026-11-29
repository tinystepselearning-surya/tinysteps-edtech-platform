import {createHash} from 'node:crypto';
import clauses from './clause-evidence-19-9a2.json' with {type:'json'};
import remediation from './lesson-remediation-19-9a2.json' with {type:'json'};
import {syllabusBaseline} from './syllabus-reconciliation-19-9a.mjs';
import {biologyDraft} from './biology-inventory.mjs';
import {academicReviewBank} from './academic-review-19-8.mjs';
import {sharedBankReview} from './shared-review-19-8f.mjs';
const need=(ok,msg)=>{if(!ok)throw Error(msg)};
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const norm=s=>String(s).normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const match=(text,term)=>(' '+norm(text)+' ').includes(' '+norm(term)+' ');
const textFields=fields=>fields.filter(x=>typeof x==='string'&&x.trim()).join('\n');
export function clauseCatalogue(){
 const base=syllabusBaseline(),units=new Map(base.units.map(u=>[u.unitId,u])),ids=new Set();
 need(clauses.schemaVersion===1&&clauses.referenceCycle===2026&&clauses.targetCycle===2027&&!clauses.publicationReady&&clauses.sourceUrl===base.source.pdfUrl,'Invalid clause authority');
 for(const x of clauses.clauses){const u=units.get(x.unitId);need(u&&!ids.has(x.id)&&x.topic.trim()&&x.searchTerms.length&&x.searchTerms.every(t=>typeof t==='string'&&norm(t))&&x.pdfPages[0]>=u.pdfPages[0]&&x.pdfPages[1]<=u.pdfPages[1]&&!x.publicationReady,'Invalid clause '+x.id);ids.add(x.id);}
 need(new Set(clauses.clauses.map(c=>c.unitId)).size===units.size,'Missing unit clauses');
 const supplements=new Map(base.items.map(x=>[x.id,x]));
 for(const x of clauses.clauses.filter(x=>x.supplementId))need(supplements.get(x.supplementId)?.unitId===x.unitId,'Invalid activity link '+x.id);
 const current=new Map(biologyDraft.lessons.map(l=>[l.id,l]));
 need(remediation.referenceCycle===2026&&!remediation.publicationReady&&new Set(remediation.remediations.map(x=>x.id)).size===remediation.remediations.length,'Invalid remediation authority');
 for(const x of remediation.remediations){const l=current.get(x.id);need(l?.explanation===x.after&&x.after.startsWith(x.before)&&x.after.length>x.before.length&&x.reason.trim()&&!x.facultyApproved&&!x.publicationReady,'Changed remediation evidence '+x.id);}
 return {referenceCycle:2026,targetCycle:2027,source:base.source,total:clauses.clauses.length,subjects:Object.fromEntries(['physics','chemistry','biology'].map(s=>[s,clauses.clauses.filter(c=>units.get(c.unitId).subject===s).length])),unitCount:units.size,experiments:clauses.clauses.filter(c=>c.supplementId).length,practicalIonTargets:clauses.clauses.filter(c=>c.id.includes('-ion-')).length,lessonRemediations:remediation.remediations.map(({before,after,...x})=>({...x,beforeFingerprint:hash(before),afterFingerprint:hash(after)})),clauses:structuredClone(clauses.clauses),currentCycleVerified:false,exhaustiveCoverageCertified:false,facultyApproved:0,publicationReady:false};
}
function resourceIndex(shared,bank,base){
 const unitsByConcept=new Map();
 for(const u of base.units)for(const c of u.registeredConceptIds){const set=unitsByConcept.get(c)??new Set();set.add(u.unitId);unitsByConcept.set(c,set);}
 const records=[];
 const append=(id,kind,conceptIds,payload,body,explicitUnits=[])=>{
  if(!Array.isArray(conceptIds)||!body.trim())return;
  const unitIds=[...new Set([...explicitUnits,...conceptIds.flatMap(c=>[...(unitsByConcept.get(c)??[])])])];
  if(!unitIds.length)return;
  records.push({id,kind,unitIds,fingerprint:hash(payload),body});
 };
 for(const l of biologyDraft.lessons)append(l.id,'biology-lesson',l.concepts,l,textFields([l.title,l.explanation,l.workedExample,l.practice,l.practiceAnswer]));
 for(const q of shared){
  if(q?.body?.kind!=='lesson'||!Array.isArray(q.body.blocks)||!q.conceptIds?.every(c=>unitsByConcept.has(c)))continue;
  append(q.id,'shared-lesson',q.conceptIds,q,textFields([q.title,...q.body.blocks.map(b=>b.text)]));
 }
 for(const q of bank)records.push({id:q.id,kind:'question',unitIds:[...new Set([q.unitId,...q.conceptIds.flatMap(c=>[...(unitsByConcept.get(c)??[])])])],fingerprint:q.fingerprint,body:textFields([q.stem,...q.choices.flatMap(c=>[c.text,c.rationale]),q.solution])});
 for(const x of base.items)append(x.id,'review-supplement',[x.conceptId],x,textFields([x.topic,x.explanation,x.workedExample]),[x.unitId]);
 need(new Set(records.map(r=>r.kind+':'+r.id)).size===records.length,'Duplicate resource identity');
 return records;
}
// Positive lexical matches are retrieval leads only. Neither a match nor a
// missing match decides scientific coverage or examination readiness.
export function clauseEvidenceReport(shared){
 const catalog=clauseCatalogue(),base=syllabusBaseline(),bank=academicReviewBank(shared),review=sharedBankReview(shared),resources=resourceIndex(shared,bank,base);
 const rows=catalog.clauses.map(c=>{
  const candidates=resources.filter(r=>r.unitIds.includes(c.unitId)),leads=candidates.flatMap(r=>{
   const terms=c.searchTerms.filter(t=>match(r.body,t));if(!terms.length&&r.id!==c.supplementId)return [];
   return [{id:r.id,kind:r.kind,fingerprint:r.fingerprint,matchedTerms:terms,explicitActivityLink:r.id===c.supplementId}];
  });
  const counts=Object.fromEntries(['biology-lesson','shared-lesson','question','review-supplement'].map(k=>[k,leads.filter(r=>r.kind===k).length]));
  return {...c,leads,counts,reviewStatus:'manual-content-acceptance-required',instructionalCandidate:counts['biology-lesson']+counts['shared-lesson']>0,assessmentCandidate:counts.question>0,supplementCandidate:counts['review-supplement']>0,coverageCertified:false,facultyApproved:false,publicationReady:false};
 });
 const summary={targets:rows.length,instructionalLeads:rows.filter(x=>x.instructionalCandidate).length,assessmentLeads:rows.filter(x=>x.assessmentCandidate).length,supplementLeads:rows.filter(x=>x.supplementCandidate).length,noInstructionalLead:rows.filter(x=>!x.instructionalCandidate).length,noAssessmentLead:rows.filter(x=>!x.assessmentCandidate).length,noLeadAtAll:rows.filter(x=>!x.leads.length).length,manuallyCertified:0};
 return {...catalog,clauses:rows,summary,resourceCounts:Object.fromEntries(['biology-lesson','shared-lesson','question','review-supplement'].map(k=>[k,resources.filter(r=>r.kind===k).length])),answerReview:{total:review.total,checked:review.provisionalChecks,agreement:review.agreement},fullMockEnabled:false,publicationReady:false};
}
