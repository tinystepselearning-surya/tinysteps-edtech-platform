import registry from './registry.json' with {type:'json'};
import official from './official-syllabus-19-9a.json' with {type:'json'};
import experiments from './experimental-reconciliation-19-9a.json' with {type:'json'};
import supplements from './syllabus-supplements-19-9a.json' with {type:'json'};
import {academicReviewBank} from './academic-review-19-8.mjs';
import {sharedBankReview} from './shared-review-19-8f.mjs';
const need=(ok,msg)=>{if(!ok)throw Error(msg)};
const byUnit=new Map(registry.units.map(u=>[u.id,u]));
const conceptIds=u=>u.reuse?.conceptIds??registry.chapters.filter(c=>c.unitId===u.id).flatMap(c=>c.concepts.map(k=>k.id));
const sorted=a=>a.slice().sort();
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const norm=s=>s.normalize('NFKC').toLowerCase().replace(/[\u2010-\u2015]/g,'-').replace(/\s+/g,' ').trim();
const scopeExceptions=[
 {id:'neet19-7-physics-b060',topic:'XOR',page:6,reason:'The explicitly named 2026 logic gates are OR, AND, NOT, NAND and NOR. XOR is a related extension; review NEET scope separately.'},
 {id:'neet-depth-022',topic:'ICSI',page:16,reason:'The official 2026 assisted reproduction examples name IVF, ZIFT and GIFT. ICSI is related but not explicitly named.'},
 {id:'neet19-7-biology-c224',topic:'Sickle-cell disease',page:16,reason:'The named Mendelian disorder is thalassaemia. Sickle-cell disease is a related genetics example; it should not substitute for explicit thalassaemia coverage.'},
 {id:'neet19-7-biology-b082',topic:'Commensalism',page:17,reason:'The listed interactions specifically name mutualism, competition, predation and parasitism. Commensalism may be useful enrichment but must not substitute for listed interactions.'}
];
export function syllabusBaseline(){
 need(official.schemaVersion===1&&official.referenceCycle===2026&&official.targetCycle===2027&&!official.currentCycleVerified&&!official.publicationReady,'Invalid historical baseline authority');
 need(official.units.length===byUnit.size&&new Set(official.units.map(u=>u.unitId)).size===byUnit.size,'Incomplete official unit catalogue');
 for(const row of official.units){const u=byUnit.get(row.unitId);need(u&&u.subject===row.subject&&u.ordinal===row.ordinal&&same(sorted(conceptIds(u)),sorted(row.registeredConceptIds))&&row.scope.trim()&&row.pdfPages.length===2&&row.pdfPages[0]>=3&&row.pdfPages[1]<=17&&row.pdfPages[0]<=row.pdfPages[1]&&!row.publicationReady,'Registry scope mismatch '+row.unitId);}
 const registered=official.units.flatMap(u=>u.registeredConceptIds);
 need(new Set(registered).size===registered.length,'Duplicate registered concept ID');
 const items=[...experiments.activities,...supplements.items];
 need(experiments.referenceCycle===2026&&supplements.referenceCycle===2026&&!experiments.publicationReady&&!supplements.publicationReady,'Invalid supplemental authority');
 need(experiments.activities.length===18&&experiments.activities.every((x,i)=>x.officialActivity===i+1),'Incomplete experimental list');
 need(new Set(items.map(x=>x.id)).size===items.length,'Duplicate scope item');
 for(const x of items){const u=official.units.find(u=>u.unitId===x.unitId);need(u&&u.registeredConceptIds.includes(x.conceptId)&&x.pdfPages.length===2&&x.pdfPages[0]>=u.pdfPages[0]&&x.pdfPages[1]<=u.pdfPages[1]&&x.topic.trim()&&x.explanation.trim()&&x.workedExample.trim()&&x.searchTerms.length&&x.searchTerms.every(t=>typeof t==='string'&&t.trim())&&!x.publicationReady,'Invalid targeted scope item '+x.id);}
 return {referenceCycle:2026,targetCycle:2027,source:structuredClone(official.source),unitCount:official.units.length,registeredConceptGroups:registered.length,subjects:Object.fromEntries(['physics','chemistry','biology'].map(s=>[s,{units:official.units.filter(u=>u.subject===s).length,conceptGroups:official.units.filter(u=>u.subject===s).reduce((n,u)=>n+u.registeredConceptIds.length,0),supplementalCards:items.filter(x=>byUnit.get(x.unitId).subject===s).length}])),experimentalActivities:experiments.activities.length,targetedSupplementCount:supplements.items.length,totalSupplementCount:items.length,units:structuredClone(official.units),items:structuredClone(items),clauseCoverageCertified:false,currentCycleVerified:false,facultyApproved:0,publicationReady:false};
}
// Lexical leads help locate existing questions. They are neither evidence of
// complete syllabus coverage nor proof that a topic with no hits is absent.
export function syllabusReconciliation(shared){
 const baseline=syllabusBaseline(),bank=academicReviewBank(shared),byId=new Map(bank.map(q=>[q.id,q])),review=sharedBankReview(shared);
 const unitEvidence=baseline.units.map(u=>{
 const rows=bank.filter(q=>q.unitId===u.unitId||q.conceptIds.some(c=>u.registeredConceptIds.includes(c)));
 const represented=new Set(rows.flatMap(q=>q.conceptIds));
 return {unitId:u.unitId,candidateCount:rows.length,representedRegisteredGroups:u.registeredConceptIds.filter(c=>represented.has(c)).length,registeredGroups:u.registeredConceptIds.length,coverageStatus:'registered-group-representation-only',publicationReady:false};
 });
 const items=baseline.items.map(item=>{
 const terms=item.searchTerms.map(norm),candidates=bank.filter(q=>q.unitId===item.unitId||q.conceptIds.includes(item.conceptId));
 const leads=candidates.map(q=>{const stem=norm(q.stem),extended=norm([q.stem,...q.choices.map(c=>c.text),q.solution??''].join(' '));const stemMatches=terms.filter(t=>stem.includes(t)),resourceMatches=terms.filter(t=>extended.includes(t));return {id:q.id,fingerprint:q.fingerprint,stemMatches,resourceMatches};}).filter(x=>x.resourceMatches.length).sort((a,b)=>b.stemMatches.length-a.stemMatches.length||b.resourceMatches.length-a.resourceMatches.length||a.id.localeCompare(b.id));
 return {...item,candidateLeadCount:leads.length,existingQuestionLeads:leads,reviewStatus:'manual-clause-content-review-required',coverageCertified:false};
 });
 const exceptions=scopeExceptions.map(x=>{const q=byId.get(x.id);need(q,'Missing scope exception '+x.id);return {...x,stem:q.stem,fingerprint:q.fingerprint,status:'explicit-naming-review-required',autoExcluded:false};});
 return {...baseline,answerReview:{total:review.total,provisionalChecks:review.provisionalChecks,agreement:review.agreement,facultyApproved:0},unitEvidence,items,scopeExceptions:exceptions,sourceAmbiguities:[{unitId:'neet26-biology-02',pdfPage:14,issue:'The official text combines insect and Frog; retain flagged frog interpretation pending clarification.'}],clauseCoverageCertified:false,fullMockEnabled:false,publicationReady:false};
}
