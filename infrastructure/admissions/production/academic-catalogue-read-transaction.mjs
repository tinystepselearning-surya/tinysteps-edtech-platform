// Shared server-owned read phase and public read-only rehearsal for the catalogue.
// No deployed endpoint or CLI. This module does not stage any writes.
import {readFileSync} from 'node:fs';
import {withVerifiedOwnerRead,project} from '../owner-portal/functions/owner-session.mjs';
import {catalogueDraftCandidate,rehearseInitialCatalogue} from './academic-catalogue-initial-rehearsal.mjs';
const spec=JSON.parse(readFileSync(new URL('./academic-catalogue-foundation-v1.proposed.json',import.meta.url),'utf8'));
const families=['programmes','courses','programmeCourseLinks','deliveryOfferings'];
const limit=501;
const need=(ok,code)=>{if(!ok)throw Error('CATALOGUE_TRANSACTION_'+code);};
const norm=x=>typeof x==='string'?x.normalize('NFC').trim().toLowerCase().replace(/[^\p{L}\p{N}]/gu,''):'';
const aliases=new Set(['sriraama','srirama','sriraamaeducationalinstitutions','sriramaeducationalinstitutions']);
const partnerId=spec.identity.partner.candidateId;
const companyId=spec.identity.academyOrganisationCandidate;
function rows(snapshot){
 need(snapshot&&Array.isArray(snapshot.docs)&&snapshot.docs.length<limit,'INVENTORY_BOUND');
 return snapshot.docs.map(doc=>({documentId:doc.id,record:doc.data()}));
}
// Full bounded initial inventory, not a query filtered by status or tenant. This
// intentionally fails if unrelated academic records appear; later catalogue
// expansion needs a separate scoped adoption/reuse workflow.
function checkAdapter({db,auth}){
 need(db?.projectId===project&&db?.databaseId==='(default)'&&auth?.app?.options?.projectId===project,'TARGET');
 need(typeof auth.verifyIdToken==='function'&&typeof db.runTransaction==='function','ADAPTER');
}
// Server-owned callback receives verified principal and point-read partner inside
// the SAME transaction. Never expose this function as a browser-facing endpoint.
export async function inspectInitialCatalogueWithinTransaction({db,auth,token,tx},use){
 checkAdapter({db,auth});
 need(typeof tx?.get==='function'&&typeof use==='function','ADAPTER');
 const read=async path=>(await tx.get(db.doc(path))).data()??null;
  return withVerifiedOwnerRead({token,verify:t=>auth.verifyIdToken(t,true),readTransaction:fn=>fn(read)},async principal=>{
   need(principal.organisationId===companyId,'OWNER_ORGANISATION');
   const candidate=catalogueDraftCandidate(principal.tenantId);
   const records=Object.fromEntries(await Promise.all(families.map(async family=>[family,rows(await tx.get(db.collection(family).limit(limit)))])));
   const paths=[...candidate.records.map(x=>x.path),...candidate.alternativePaths];
   const pointReads=Object.fromEntries(await Promise.all(paths.map(async path=>{
    const record=await read(path);
    return [path,record===null?{state:'absent'}:{state:'present',record}];
   })));
   const organisations=rows(await tx.get(db.collection('organisations').limit(limit)));
   const company=organisations.find(x=>x.documentId===companyId);
   need(company?.record?.organisationId===companyId&&company.record.tenantId===principal.tenantId&&company.record.status==='active'&&company.record.type==='company','COMPANY');
   const partnerPoint=await read('organisations/'+partnerId);
   const matches=organisations.filter(x=>x.documentId===partnerId||aliases.has(norm(x.record?.name)));
   let partnerState='REVIEW_CREATE_PARTNER';
   if(matches.length>1)partnerState='HOLD_AMBIGUOUS_PARTNER';
   else if(matches.length===1){
    const x=matches[0],v=x.record;
    partnerState=x.documentId===partnerId&&v?.organisationId===partnerId&&v.tenantId===principal.tenantId&&v.type==='partner'&&v.status==='active'&&norm(v.name)==='sriraama'?'REVIEW_EXISTING_PARTNER':'HOLD_PARTNER_CONFLICT';
   }
   need((partnerPoint===null)===!organisations.some(x=>x.documentId===partnerId),'PARTNER_POINT_MISMATCH');
   if(partnerPoint!==null){
    const row=organisations.find(x=>x.documentId===partnerId);
    need(row&&['organisationId','tenantId','type','status','name'].every(k=>row.record[k]===partnerPoint[k]),'PARTNER_POINT_MISMATCH');
   }
   const bindings=await Promise.all(['online','physical'].map(async channel=>({channel,present:(await read('config/admissions-crm-'+channel+'-acquisition-v1'))!==null})));
   const plan=rehearseInitialCatalogue({...spec.target,tenantId:principal.tenantId,coverage:Object.fromEntries(families.map(f=>[f,'complete-all-statuses'])),records,pointReads});
   // Do not expose raw organisation records, identity fields, tokens or contact data.
   // A successful transaction read does not authorize writes or attest registry/IAM adoption.
   const review={mode:'OWNER_READ_TRANSACTION_REHEARSAL',productionAuthorized:false,registryAdopted:false,deployAuthorized:false,ownerGrantRevision:principal.grantRevision,partner:{state:partnerState,candidateId:partnerId},bindings,plan:{sha256:plan.sha256,counts:plan.counts,proposedDraftCreates:plan.proposedDraftCreates,acquisitionReviewOnly:plan.acquisitionReviewOnly},held:['registry and stable ID contract adoption','partner identity audit and write schema','effective runtime IAM verification','write transaction and audit','CRM binding and activation']};
   return use({review,principal,partnerPoint,read});
  });
}
export async function readInitialCatalogueTransaction({db,auth,token}){
 checkAdapter({db,auth});
 return db.runTransaction(tx=>inspectInitialCatalogueWithinTransaction({db,auth,token,tx},({review})=>review),{readOnly:true});
}
