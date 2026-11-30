// W07.9C.4 — source-key crosswalk, not a canonical allocator or publication authority.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {pages,pathways,heldLocations,retiredCampusSlugs} from './admissions-public-content.mjs';
const sha=x=>createHash('sha256').update(x).digest('hex');
export function configurationCrosswalk(admin){
 const names=['institution-binding','academic-commercial-binding','academic-planning-review','commercial-configuration-review'];
 const contracts=names.map(name=>{const bytes=readFileSync(resolve(admin,'infrastructure/admissions/production/'+name+'.proposed.json'));const value=JSON.parse(bytes);assert.equal(value.status,'review-only');assert.equal(value.productionAuthorized,false);return {name,digest:sha(bytes),value};});
 const [inst,academic,planning,commercial]=contracts.map(x=>x.value);
 assert.ok(inst.canonicalFamilies.every(x=>x.approved===false)&&academic.canonicalFamilies.every(x=>x.approved===false));
 assert.equal(inst.institution.canonicalOrganisationId,null);assert.equal(inst.institution.legalIdentityVerified,false);
 assert.equal(inst.partnership.delegationApproved,false);assert.equal(inst.partnership.providerOrganisationId,null);assert.equal(inst.partnership.customerOrganisationId,null);
 assert.equal(academic.programmeCourseRelationship.canonicalFieldAllocated,false);assert.equal(academic.extensionAllocation,null);
 assert.equal(planning.intakePolicy.confirmedCapacity,null);assert.equal(planning.intakePolicy.availableSeats,null);assert.equal(planning.intakePolicy.admissionsOpen,false);
 assert.equal(commercial.approvedPrices,false);assert.equal(commercial.monthlyRecurringBilling,false);assert.equal(commercial.physicalBillingBasis,'annual-obligation');assert.equal(commercial.collectionReporting,'monthwise-payment-receipts');
 const partner=pages.find(p=>p.path==='/sri-rama/').partner;assert.equal(partner.id,inst.institution.sourceKey);
 const campuses=pages.filter(p=>p.campus).map(p=>{
  const c=p.campus,match=inst.campusCandidates.filter(x=>x.sourceKey===c.id);assert.equal(match.length,1);const m=match[0];assert.equal(m.canonicalCampusId,null);assert.equal(m.verified,false);assert.equal(m.name,c.name);assert.equal(m.mode,c.mode);assert.equal(m.area,c.area);
  return {sourceKey:c.id,slug:c.slug,canonicalCampusId:null,publicLocationHold:heldLocations.includes(c.slug),identityVerified:false};
 });
 assert.equal(campuses.length,6);assert.equal(inst.campusCandidates.length,9);
 const activeKeys=new Set(campuses.map(c=>c.sourceKey));
 const retainedHistorical=inst.campusCandidates.filter(c=>!activeKeys.has(c.sourceKey));
 assert.deepEqual(retainedHistorical.map(c=>c.sourceKey).sort(),retiredCampusSlugs.map(slug=>'campus-'+slug).sort());
 assert.ok(retainedHistorical.every(c=>c.canonicalCampusId===null&&c.verified===false));
 const programmes=pathways.map(p=>{
  const m=academic.pathways.find(x=>x.sourceKey===p.slug);
  if(m){assert.equal(m.programmeId,null);assert.equal(m.courseId,null);assert.equal(m.availabilityVerified,false);}
  return {sourceKey:p.slug,reviewMapping:m?'SOURCE_KEY_MATCH_ONLY':'UNMAPPED',programmeId:null,courseId:null,availability:'UNKNOWN'};
 });
 assert.deepEqual(programmes.filter(p=>p.reviewMapping==='UNMAPPED').map(p=>p.sourceKey).sort(),['cec','mec']);
 const snapshot={version:1,mode:'EDITORIAL_SOURCE_ONLY',productionAuthorized:false,publicationEnabled:false,sourceContracts:contracts.map(({name,digest})=>({name,digest})),institution:{sourceKey:partner.id,canonicalOrganisationId:null,legalIdentityVerified:false},campuses,programmes,combinations:campuses.flatMap(c=>programmes.map(p=>({campusSourceKey:c.sourceKey,programmeSourceKey:p.sourceKey,offeringId:null,availability:'UNKNOWN',publication:'BLOCKED'}))),fees:{approved:false,amountMinor:null,currency:'INR',physicalBillingBasis:'annual-obligation',collectionReporting:'monthwise-payment-receipts',monthlyRecurringBilling:false},intake:{confirmedCapacity:null,availableSeats:null,admissionsOpen:false},online:{separateOperatingScope:true,canonicalOrganisationId:null,physicalCampusAllowed:false,pricesApproved:false},requiredApprovals:['canonical registry and legal identity','campus and programme mapping','approved academic year and delivery offering','capacity and commercial terms','delegated publication authority and effective dates','explicit production release']};
 assert.equal(snapshot.combinations.length,42);
 return {...snapshot,contentHash:sha(JSON.stringify(snapshot))};
}
// No public consumer or approval grant exists in this phase. Fail closed even
// if a caller supplies "approved" flags. Future publisher needs trusted registry
// and approval records, not a caller-supplied boolean.
export function assertPublicationAuthorized(){throw Error('Publication authority not allocated');}
export async function inspectScope(call,scope,campusAllowed){
 assert.ok(['physical','online'].includes(scope.channel));
 const base={organisationId:scope.organisationId,channel:scope.channel,limit:10,after:null};
 const pages={};
 const get=async(key,op,input,revision)=>{
  const r=await call(op,input);assert.equal(r.productionAuthorized,false);assert.equal(r.grantRevision,revision,'Authority changed during inspection');
  const rows=r.drafts??r.campuses;assert.ok(Array.isArray(rows)&&rows.length<=10);
  pages[key]={rows,truncated:r.nextCursor!==null};
 };
 await get('catalogue','academic-list',base,scope.catalogueRevision);
 if(scope.channel==='physical'&&campusAllowed)await get('campuses','campus-list',{organisationId:scope.organisationId,limit:10,after:null},campusAllowed);
 if(scope.planningRevision!==null)for(const kind of ['year','offering','intake'])await get(kind,'planning-list',{...base,kind},scope.planningRevision);
 if(scope.commercialRevision!==null)for(const kind of ['product','offer'])await get(kind,'commercial-list',{...base,kind},scope.commercialRevision);
 const counts=Object.fromEntries(Object.entries(pages).map(([key,p])=>[key,{returned:p.rows.length,more:p.truncated}]));
 const by=(key,id)=>pages[key]?.rows.find(x=>(x.draftId??x.campusId)===id);
 const issues=[];
 let linked=0;
 // Missing dependencies in a bounded page are unresolved, never proof of an invalid master.
 for(const o of pages.offering?.rows??[]){
  const course=by('catalogue',o.courseDraftId),programme=course&&by('catalogue',course.programmeDraftId),year=by('year',o.yearDraftId);
  const campus=scope.channel==='online'?o.campusId===null:!!by('campuses',o.campusId);
  if(course?.kind==='course'&&programme?.kind==='programme'&&year&&campus)linked++;else issues.push('OFFERING_DEPENDENCY_NOT_VISIBLE');
 }
 for(const i of pages.intake?.rows??[]){assert.equal(i.confirmedCapacity,null);assert.equal(i.availableSeats,null);assert.equal(i.admissionsOpen,false);if(!by('offering',i.offeringDraftId))issues.push('INTAKE_DEPENDENCY_NOT_VISIBLE');}
 for(const p of pages.product?.rows??[]){assert.ok(scope.channel==='physical'?p.productType==='annual-education':['online-long-term','online-crash'].includes(p.productType));if(!by('offering',p.offeringDraftId))issues.push('PRODUCT_DEPENDENCY_NOT_VISIBLE');}
 for(const f of pages.offer?.rows??[]){
  assert.equal(f.approved,false);assert.equal(f.chargeCreated,false);assert.equal(f.currency,'INR');
  assert.equal(f.billingBasis,scope.channel==='physical'?'annual-obligation':'programme-obligation');
  assert.equal(f.grossMinor,f.tuitionMinor+f.accommodationMinor+f.additionalMinor);assert.equal(f.netMinor,f.grossMinor-f.concessionMinor);assert.equal(f.installments.reduce((n,x)=>n+x.amountMinor,0),f.netMinor);
  const product=by('product',f.productDraftId);if(!product||product.offeringDraftId!==f.offeringDraftId||!by('offering',f.offeringDraftId))issues.push('FEE_DEPENDENCY_NOT_VISIBLE');
 }
 return {channel:scope.channel,counts,linkedOfferingsInWindow:linked,unresolvedReferences:issues,canonicalPublicationAuthorized:false,readRequests:Object.keys(pages).length,completeInventory:false,note:'Bounded first-page, non-atomic inspection; counts are returned rows, not totals or approved offerings. No prices or internal IDs exported.'};
}
