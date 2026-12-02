// Local authoring/test-centre handoff only. Never import into a public student bundle.
import {ContentLibrary,type ContentActor,type DraftInput} from '../../academy/content/library.ts';
import {validateReference,type Reference,type Subject} from '../../academy/knowledge/registry.ts';
import {PracticeEngine} from '../../academy/assessment/engine.ts';
import {selectTestItems,type TestMode} from '../../academy/assessment/test-centre.ts';
import {paper1Pattern} from '../../academy/assessment/paper-pattern.ts';
import {assessmentPathways,buildAssessmentBank,bankVersion,type BankItem} from './bank.ts';
import {auditBank} from './quality.ts';
const pilotRows=[["math","math-quadratic-roots","For x²−4x+3=0, enter the product of its roots.",3],["matrix-transform","math-determinant","Find the determinant of [[2,1],[−1,2]].",5],["counting-arrangements","math-combinations","Find 6C3.",20],["binomial-coefficients","math-binomial-terms","Find the coefficient of x³ in (1+x)⁷.",35],["space-lines","math-skew-distance","For L1=(t,0,0) and L2=(u,2u+1,3), find shortest distance.",3],["induction","physics-induction","A 40-turn coil changes per-turn flux from 0.01 to 0.03 Wb in 0.4 s. Find signed mean emf in V.",-2],["ac-resonance","physics-ac-circuit","A series RLC circuit has R=30 Ω, XL=50 Ω and XC=10 Ω. Find impedance in Ω.",50],["fluid-flow","physics-fluid-flow","Inlet area is 8 cm², outlet 2 cm² and inlet speed 1 m/s. Find outlet speed in m/s.",4],["gas-processes","physics-thermo-processes","Starting at 100 kPa, an ideal gas is compressed isothermally to half its initial volume. Find pressure in kPa.",200],["photoelectric","physics-photoelectric","Photons of energy 5 eV illuminate a surface with work function 2 eV. Find stopping-potential magnitude in V.",3],["wave-interference","physics-wave-optics","For λ=500 nm, D=2 m, d=0.5 mm, find fringe width in mm.",2],["diode-iv","physics-semiconductor-diode","With a 2.7 V DC source, 0.7 V diode drop and 200 Ω series resistor, find current in mA.",10],["stoichiometry","chem-stoichiometry","For N₂ + 3 H₂ → 2 NH₃, 2 mol N₂ and 3 mol H₂ yield how many mol NH₃?",2],["redox","chem-redox","Two Al atoms each lose three electrons. How many Cu²⁺ ions must each gain two electrons to balance?",3],["coordination","chem-coordination-names","Find the coordination number of [Co(en)₃]³⁺ assuming bidentate en.",6]] as const;
export const handoffPilot=pilotRows.map(([lab,conceptId,prompt,answer])=>({sourceId:'JEE Main:'+lab+':3',conceptId,prompt,answer}));
const subjects:Record<string,Subject>={Mathematics:'mathematics',Physics:'physics',Chemistry:'chemistry'};
function need(ok:unknown,message:string):asserts ok{if(!ok)throw new Error(message);}
const copy=<T,>(x:T):T=>structuredClone(x);
// Exact serialized local source identity, not a cryptographic signature or authority token.
const snapshot=(q:BankItem)=>JSON.stringify([bankVersion,q.id,q.pathway,q.lab,q.subject,q.unit,q.mapping,q.sourceYear,q.provisional,q.item]);
type InventoryRow={q:BankItem;sourceSnapshot:string;conceptId?:string;subject:Subject|undefined;issues:string[];localBlockers:string[]};
type Link={sourceId:string;sourceSnapshot:string;contentId:string;draft:DraftInput;historicalReferenceCycle:2026;ilpReferenceYear:number;sourceTolerance:number;authorNote:string};
export type StageRequest={sourceId:string;expectedSnapshot:string;authorNote:string;acknowledgeHistoricalReference:true;acknowledgeExactIntegerScoring:true};
function validNote(s:unknown){return typeof s==='string'&&s.trim()===s&&s.length>=12&&s.length<=1000;}
export class LocalAcademyHandoff{
 readonly library:ContentLibrary;readonly engine:PracticeEngine;
 #reference:Reference;#links=new Map<string,Link>();
 constructor(reference:Reference,clock:()=>number=()=>Date.now()){
  this.#reference=copy(validateReference(reference));this.library=new ContentLibrary(this.#reference,validateReference);this.engine=new PracticeEngine(this.library,clock);
 }
 #inventory():InventoryRow[]{
  return assessmentPathways.flatMap(pathway=>{
   const bank=buildAssessmentBank(pathway),quality=new Map(auditBank(bank).rows.map(r=>[r.id,r]));
   return bank.map(q=>{
    const pilot=handoffPilot.find(p=>p.sourceId===q.id),subject=subjects[q.subject],issues:string[]=[...(quality.get(q.id)?.issues??[])];
    if(q.pathway!=='JEE Main')issues.push('pathway-adapter-pending');
    if(q.item.kind!=='numeric')issues.push('numeric-pilot-only');
    if(!pilot)issues.push('item-crosswalk-pending');
    const concept=pilot&&this.#reference.concepts.find(c=>c.id===pilot.conceptId&&c.subject===subject);
    const unit=concept&&this.#reference.units.find(u=>u.subject===subject&&q.unit==='Unit '+u.ordinal&&this.#reference.mappings.some(m=>m.conceptId===concept.id&&m.unitId===u.id));
    if(pilot&&(!concept||!unit))issues.push('historical-concept-crosswalk-mismatch');
    if(pilot&&(q.item.kind!=='numeric'||q.item.prompt!==pilot.prompt||q.item.answer!==pilot.answer||!Number.isSafeInteger(q.item.answer)||Math.abs(q.item.answer)>=1e12))issues.push('source-item-changed');
    return {q,sourceSnapshot:snapshot(q),conceptId:concept?.id,subject,issues:[...new Set(issues)],localBlockers:[...new Set(issues.filter(i=>i!=='reference-pending'))]};
   });
  });
 }
 #current(link:Link,row:InventoryRow){
  if(row.localBlockers.length||row.sourceSnapshot!==link.sourceSnapshot)return undefined;
  const r=this.library.latestRevision(link.contentId);
  // Any amendment requires a new explicit handoff; even an approved changed version is not this source snapshot.
  if(!r||r.status!=='approved'||r.version!==1||r.subject!==row.subject||r.author===r.reviewer||!r.reviewer||!r.reviewNote)return undefined;
  const body={id:r.id,title:r.title,conceptIds:r.conceptIds,provenance:r.provenance,body:r.body};
  return JSON.stringify(body)===JSON.stringify(link.draft)?r:undefined;
 }
 queue(){
  const rows=this.#inventory().map(row=>{
   const link=this.#links.get(row.q.id),revision=link&&this.library.latestRevision(link.contentId);
   const eligible=link&&this.#current(link,row);
   return {sourceId:row.q.id,pathway:row.q.pathway,subject:row.q.subject,unit:row.q.unit,conceptId:row.conceptId,sourceSnapshot:row.sourceSnapshot,issues:row.issues,localBlockers:row.localBlockers,sourceVerificationPending:row.issues.includes('reference-pending'),
    stageable:row.localBlockers.length===0&&!link,localStatus:eligible?'approved-local-simulation':link?(revision?.status??'missing'):'not-staged',
    eligibleForLocalTest:!!eligible,publicationEligible:false as const};
  });
  return copy({rows,total:rows.length,stageable:rows.filter(r=>r.stageable).length,staged:this.#links.size,localTestEligible:rows.filter(r=>r.eligibleForLocalTest).length,facultyApproved:0,sourceVerificationPending:rows.filter(r=>r.sourceVerificationPending).length,publicationEligible:false as const});
 }
 stage(request:StageRequest,author:ContentActor){
  need(request.acknowledgeHistoricalReference===true&&request.acknowledgeExactIntegerScoring===true&&validNote(request.authorNote),'Explicit historical-reference and exact-integer scoring acknowledgement and author note required');
  const row=this.#inventory().find(r=>r.q.id===request.sourceId);
  need(row&&row.localBlockers.length===0&&row.conceptId&&row.q.item.kind==='numeric','Source is not eligible for the restricted handoff');
  need(row.sourceSnapshot===request.expectedSnapshot,'Stale ILP source snapshot');
  need(!this.#links.has(request.sourceId),'Source already staged');
  const q=row.q,item=q.item;
  need(item.kind==='numeric','Numerical item required');
  // Preserve exact stem, solution and integer key. No artificial distractors, no rounding.
  const draft:DraftInput={id:'ilp-'+q.lab+'-extend',title:'ILP concept: '+q.lab.replaceAll('-',' '),conceptIds:[row.conceptId],
   provenance:{kind:'original-draft',referenceCycle:2026},
   body:{kind:'question',difficulty:'application',stem:item.prompt,solution:item.explanation,answer:{type:'numeric',value:String(item.answer)}}};
  const created=this.library.create(draft,author);
  this.#links.set(q.id,{sourceId:q.id,sourceSnapshot:row.sourceSnapshot,contentId:created.id,draft:copy(draft),historicalReferenceCycle:2026,ilpReferenceYear:q.sourceYear,sourceTolerance:item.tolerance,authorNote:request.authorNote});
  return {revision:created,sourceId:q.id,publicationEligible:false as const};
 }
 stagedEvidence(){return copy([...this.#links.values()]);}
 createTest(input:{id:string;title:string;sourceIds:readonly string[];mode:TestMode;limit:number;durationSeconds:number}){
  need(input.sourceIds.length>0&&input.sourceIds.length<=handoffPilot.length&&new Set(input.sourceIds).size===input.sourceIds.length,'Select distinct staged sources');
  const inventory=new Map(this.#inventory().map(row=>[row.q.id,row]));
  const selected=input.sourceIds.map(id=>{
   const row=inventory.get(id),link=this.#links.get(id);
   need(row&&link,'Unstaged source');
   const revision=this.#current(link,row);
   need(revision,'Current independently reviewed local revision required');
   return {row,revision};
  });
  if(input.mode==='chapter')need(new Set(selected.map(s=>s.row.q.subject+':'+s.row.q.unit)).size===1,'Chapter test must use one subject and unit');
  const refs=selectTestItems(selected.map(s=>s.revision),selected.map(s=>s.revision.id),input.mode,input.limit);
  need(refs.length===input.limit,'Insufficient approved local items');
  const sections=[...new Set(refs.map(r=>r.subject))].map(subject=>({id:'section-'+subject,subject,items:refs.filter(r=>r.subject===subject).map(({id,version,revision})=>({id,version,revision})),rule:{...paper1Pattern.rule}}));
  return this.engine.createBlueprint({id:input.id,title:input.title,mode:'practice-simulation',durationSeconds:input.durationSeconds,sections});
 }
}
