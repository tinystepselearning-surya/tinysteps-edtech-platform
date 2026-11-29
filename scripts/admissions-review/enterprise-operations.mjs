// P04.2: offline navigation and contract metadata; never an executable router or grant resolver.
import {readFileSync} from 'node:fs';
import {registry, authorityReview, sourcePin} from './enterprise-registry.mjs';
import {verifyContracts} from '../verify-admissions-contracts.mjs';
const read = p => JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const crosswalk=read('../../docs/architecture/EDX_ADMISSIONS_A05_G1_OS_RECORD_CROSSWALK.json');
const manifest=read('../../docs/architecture/EDX_ADMISSIONS_A05_G1C_CONTRACT_MANIFEST.json');
const freeze=x=>{if(x&&typeof x==='object'){for(const v of Object.values(x))freeze(v);Object.freeze(x);}return x;};
const require=(ok,msg)=>{if(!ok)throw Error(msg);};
// Identifiers here are local review navigation keys, not allocated OS screen/item identifiers.
const screens=[
 ['owner-home','Platform command centre',[],[],[], 'P11'],
 ['staff-access','Staff and access',[],[],[], 'P05'],
 ['institutions-campuses','Institutions and campuses',[],[],[], 'P06'],
 ['academic-configuration','Academic configuration',[],[],[], 'P07'],
 ['enquiry-intake','Enquiry intake',['intakeInquiry','qualifyLead'],[],['acquisition'],'P08'],
 ['admissions-queue','Admissions queue',['openCase','assignCase'],['current-queue'],['central-admissions','branch-manager','institution-manager'],'P08'],
 ['case-workspace','Case workspace',['recordRecommendation','transitionCase','requestVisit','submitApplication','requestReferral'],['case-workspace'],['central-admissions','branch-counsellor','academy-counsellor'],'P08'],
 ['follow-up-tasks','Follow-up tasks',['scheduleTask','completeTask'],['due-tasks'],['central-admissions','branch-counsellor','academy-counsellor'],'P08'],
 ['enrolment','Admission decisions and enrolment',[],[],[], 'P09'],
 ['finance','Fees and payments',[],[],[], 'P10'],
 ['branch-performance','Campus performance',[],['branch-performance'],['branch-manager'],'P12'],
 ['campaign-performance','Marketing performance',[],['campaign-performance'],['acquisition'],'P12'],
 ['institution-performance','Institution performance',[],['institution-performance'],['institution-manager'],'P12'],
 ['audit','Audit and governance',[],[],[], 'P14'],
 ['family-self-service','Family self-service',[],[],[], 'P13']
].map(([id,label,commandRefs,queryRefs,reviewRoleRefs,phase])=>({id,label,commandRefs,queryRefs,reviewRoleRefs,phase,availability:'held',grantsAuthority:false}));
const gapPhases={
 'assignment':'P08','admissions-task':'P08','visit':'P08','application':'P09',
 'prospect-contact':'P08','prospect-consent':'P08','referral':'P09',
 'publication-evidence':'P06','closure-evidence':'P08','qualification-evidence':'P08'
};
export function buildOperationsCatalogue(m=manifest, screenDraft=screens){
 verifyContracts(m,crosswalk);
 require(m.registrySource.commit===sourcePin.osCommit,'OS lineage mismatch');
 require(m.commands.length===authorityReview.existingCommands.length&&m.roles.length===authorityReview.existingBusinessRoles.length,'Role or command drift');
 for(const r of m.roles){
  const p=authorityReview.existingBusinessRoles.find(x=>x.id===r.id);
  require(p&&p.scope===r.scope&&p.funnel===r.funnel,'Role drift: '+r.id);
 }
 for(const c of m.commands){
  const p=authorityReview.existingCommands.find(x=>x.name===c.name);
  require(p&&JSON.stringify(p.roleIds)===JSON.stringify(c.roleIds)&&p.availability==='held','Command role drift: '+c.name);
 }
 require(m.queries.length===registry.queries.length,'Query count drift');
 for(const q of m.queries){
  const r=registry.queries.find(x=>x.id===q.id);
  require(r&&r.tier===q.tier&&r.partition===q.scope&&r.pageLimit===q.maxPageSize&&r.cutoff===q.watermark&&r.currentAuthorityRequired===true&&r.rawFallback===false&&r.readBudget===q.readBudget,'Query drift: '+q.id);
 }
 require(m.gaps.length===registry.gaps.length,'Gap count drift');
 const gaps=m.gaps.map(g=>{
  const r=registry.gaps.find(x=>x.id===g.id);
  require(r&&r.owner===g.owner&&r.reason===g.reason&&r.hold===g.hold&&Object.hasOwn(gapPhases,g.id),'Gap drift: '+g.id);
  return {...structuredClone(r),targetPhase:gapPhases[g.id],disposition:'central-review-required',productionAuthorized:false};
 });
 const unique=(rows,key)=>new Set(rows.map(x=>x[key])).size===rows.length;
 require(unique(screenDraft,'id')&&screenDraft.length===15,'Screen inventory drift');
 const mappedCommands=[],mappedQueries=[];
 for(const s of screenDraft){
  require(s.availability==='held'&&s.grantsAuthority===false,'Screen authority prohibited');
  require(s.reviewRoleRefs.every(id=>m.roles.some(r=>r.id===id)),'Unknown screen role');
  for(const id of s.commandRefs){
   const c=m.commands.find(x=>x.name===id);
   require(c&&c.roleIds.every(r=>s.reviewRoleRefs.includes(r)),'Screen command role coverage');
   mappedCommands.push(id);
  }
  for(const id of s.queryRefs){
   require(m.queries.some(q=>q.id===id),'Unknown screen query');
   mappedQueries.push(id);
  }
 }
 require(mappedCommands.length===m.commands.length&&new Set(mappedCommands).size===m.commands.length,'Command screen coverage mismatch');
 require(mappedQueries.length===m.queries.length&&new Set(mappedQueries).size===m.queries.length,'Query screen coverage mismatch');
 const commands=m.commands.map(c=>({...structuredClone(c),revisionMode:c.name==='intakeInquiry'?'create-only':'existing',screenRef:screenDraft.find(s=>s.commandRefs.includes(c.name)).id,executionEnabled:false}));
 const queries=m.queries.map(q=>({...structuredClone(q),screenRef:screenDraft.find(s=>s.queryRefs.includes(q.id)).id,executionEnabled:false}));
 return freeze({status:'review-only',productionAuthorized:false,sourcePin,commands,queries,gaps,screens:structuredClone(screenDraft),metrics:structuredClone(m.metrics),holds:structuredClone(m.holds),envelope:structuredClone(m.commandEnvelope)});
}
export const operationsCatalogue=buildOperationsCatalogue();
// Return only review metadata, never an access decision or executable command.
export const commandMetadata=name=>operationsCatalogue.commands.find(c=>c.name===name)??null;
export const queryMetadata=id=>operationsCatalogue.queries.find(q=>q.id===id)??null;
export const screenMetadata=id=>operationsCatalogue.screens.find(s=>s.id===id)??null;
