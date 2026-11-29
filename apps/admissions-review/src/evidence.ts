// A02: offline evidence checklist and readiness assessment only.
// Inputs are untrusted until a future authenticated evidence service verifies them.
// Nothing in this module grants publication, changes indexing, or creates a business listing.
import type {Partner,Campus} from './catalogue';
export const SNAPSHOT='2026-11-28';
export const SHOWCASE_SOURCE='sri-rama-digital-showcase:src/institution.ts@blob:3d275cb126eb93936ae2b138dcd83104b49beeb4';
const partnerRequirements=[
 ['legal-identity','Legal institutional identity and official website'],
 ['brand-authority','Written authorization for branding and admissions representation'],
 ['publication-authority','Approved institutional content and publication responsibility'],
] as const;
const campusRequirements=[
 ['campus-identity','Official campus name and identity'],
 ['address','Full postal address, locality and PIN code'],
 ['telephone','Authorized campus contact number'],
 ['format','Confirmed day / residential study format'],
 ['hours','Current admissions office hours'],
 ['map-location','Accurate campus map pin and entrance'],
 ['programmes','Current campus-specific programmes and academic cycle'],
 ['admissions','Verified application process and campus visit arrangements'],
 ['local-content','Distinct, useful campus-specific content and evidence of claims'],
] as const;
const sharedRequirement=['shared-location','Distinct campus identity / consolidation decision'] as const;
const gbpRequirements=[['gbp-eligibility','Google Business Profile eligibility and ownership authorization'],['gbp-profile','Verified existing Google Business Profile URL and access']] as const;
export type Field=(typeof partnerRequirements|typeof campusRequirements|typeof gbpRequirements)[number][0]|typeof sharedRequirement[0];
export type Evidence={partnerId:string;campusId?:string;field:Field;status:'draft'|'reviewed';sourceRef:string;value:string;submittedBy?:string;reviewedBy?:string;reviewedOn?:string;validUntil?:string};
export type Requirement={field:Field;label:string;state:'missing'|'draft'|'reviewed'|'invalid';value?:string;sourceRef?:string};
const clean=(v:unknown):v is string=>typeof v==='string'&&v.trim()===v&&v.length>0&&v.length<=1500&&!/[\u0000-\u001f<>]/.test(v);
function date(v:unknown):v is string{
 if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;
 const t=Date.parse(v+'T00:00:00Z');return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===v;
}
const locationKey=(c:Campus)=>c.address.normalize('NFKC').toLowerCase().replace(/[^a-z0-9]/g,'');
export function sharedLocations(partner:Partner,campus:Campus):Campus[]{
 return partner.campuses.filter(c=>c.id!==campus.id&&locationKey(c)===locationKey(campus));
}
export function seedEvidence(partner:Partner):Evidence[]{
 // Only the original showcase draft facts are copied; nothing is reviewed.
 // A different tenant requires its own explicit evidence provenance.
 if(partner.id!=='partner-sri-rama'||partner.slug!=='sri-rama')return [];
 return partner.campuses.flatMap(c=>[['campus-identity',c.name],['address',c.address+' · '+c.area],['format',c.mode]].map(([field,value])=>({partnerId:partner.id,campusId:c.id,field:field as Field,status:'draft' as const,sourceRef:SHOWCASE_SOURCE,value})));
}
function assess(partnerId:string,campusId:string|undefined,defs:readonly (readonly [Field,string])[],records:readonly Evidence[],asOf:string):Requirement[]{
 return defs.map(([field,label])=>{
  const matches=records.filter(e=>e.partnerId===partnerId&&e.campusId===campusId&&e.field===field);
  if(!matches.length)return {field,label,state:'missing'};
  if(matches.length!==1)return {field,label,state:'invalid'};
  const e=matches[0];
  if(!clean(e.value)||!clean(e.sourceRef))return {field,label,state:'invalid'};
  if(e.status==='draft')return {field,label,state:'draft',value:e.value,sourceRef:e.sourceRef};
  // A showcase reference is never sufficient as independent review evidence.
  const valid=e.status==='reviewed'&&e.sourceRef!==SHOWCASE_SOURCE&&clean(e.submittedBy)&&clean(e.reviewedBy)&&e.submittedBy!==e.reviewedBy&&date(e.reviewedOn)&&date(e.validUntil)&&date(asOf)&&e.reviewedOn<=asOf&&asOf<=e.validUntil;
  if(!valid)return {field,label,state:'invalid'};
  if(field==='shared-location'&&!['distinct','consolidate'].includes(e.value))return {field,label,state:'invalid'};
  if(field==='gbp-eligibility'&&!['eligible','not-eligible'].includes(e.value))return {field,label,state:'invalid'};
  if(field==='gbp-profile'){
   try{const url=new URL(e.value);if(url.protocol!=='https:'||url.username||url.password||!['www.google.com','maps.google.com','maps.app.goo.gl','g.page','share.google'].includes(url.hostname))return {field,label,state:'invalid'};}catch{return {field,label,state:'invalid'};}
  }
  return {field,label,state:'reviewed',value:e.value,sourceRef:e.sourceRef};
 });
}
export function assessPartner(partner:Partner,records:readonly Evidence[],asOf:string){
 return assess(partner.id,undefined,partnerRequirements,records,asOf);
}
export function assessCampus(partner:Partner,campusId:string,records:readonly Evidence[],asOf:string){
 const campus=partner.campuses.find(c=>c.id===campusId);if(!campus)throw Error('Campus not owned by partner');
 const peers=sharedLocations(partner,campus);
 const institutional=assessPartner(partner,records,asOf);
 const local=assess(partner.id,campus.id,peers.length?[...campusRequirements,sharedRequirement]:campusRequirements,records,asOf);
 const maps=assess(partner.id,campus.id,gbpRequirements,records,asOf);
 const websiteEvidenceComplete=[...institutional,...local].every(r=>r.state==='reviewed');
 const distinct=local.find(r=>r.field==='shared-location');
 // Shared address requires consistent independent differentiation for the entire group.
 const groupDistinct=peers.every(p=>{const decision=assess(partner.id,p.id,[sharedRequirement],records,asOf)[0];return decision.state==='reviewed'&&decision.value==='distinct';});
 const organicCandidate=websiteEvidenceComplete&&(!peers.length||(distinct?.value==='distinct'&&groupDistinct));
 const eligibility=maps[0],profile=maps[1];
 const mapsCandidate=organicCandidate&&eligibility.state==='reviewed'&&eligibility.value==='eligible'&&profile.state==='reviewed';
 return {campus,peers,institutional,local,maps,organicCandidate,mapsCandidate,publicationEnabled:false as const};
}
export function institutionReadiness(partner:Partner,records:readonly Evidence[],asOf:string){
 const rows=partner.campuses.map(c=>assessCampus(partner,c.id,records,asOf));
 return {rows,organicCandidates:rows.filter(r=>r.organicCandidate).length,mapsCandidates:rows.filter(r=>r.mapsCandidate).length,publicationEnabled:false as const};
}
