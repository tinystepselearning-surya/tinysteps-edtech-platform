// Pure owner-inventory review. No Firestore SDK, network, credentials or writes.
 // Input is a normalized, owner-supplied evidence projection, not the current live inventory format.
 // Coverage/absence assertions are NOT proof or approval. This module never emits write payloads.
import {readFileSync} from 'node:fs';
import {validateProgramme,validateCourse,validateProgrammeCourseLink} from './academic-catalogue-contract-candidate.mjs';
const spec=JSON.parse(readFileSync(new URL('./academic-catalogue-foundation-v1.proposed.json',import.meta.url),'utf8'));
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(x);
const normal=x=>x.normalize('NFC').trim().toLowerCase().replace(/\s+/gu,' ');
const plain=x=>x!==null&&typeof x==='object'&&Object.getPrototypeOf(x)===Object.prototype;
const need=(ok,code)=>{if(!ok)throw Error('CATALOGUE_REVIEW_'+code);};
const categories={intermediate:'Intermediate',competitive:'CompetitiveExam',foundation:'STEM'};
const families={
 programmes:['programmeId',validateProgramme],
 courses:['courseId',validateCourse],
 programmeCourseLinks:['programmeCourseLinkId',validateProgrammeCourseLink]
};
const result=(state,extra={})=>({state,...extra});
function indexRows(rows,family,tenantId){
 need(Array.isArray(rows),'ROWS');
 const [idField,validate]=families[family],ids=new Set();
 return rows.map(row=>{
  need(plain(row)&&uuid(row.documentId)&&plain(row.record)&&row.documentId===row.record[idField]&&!ids.has(row.documentId),'DOCUMENT_ID');
  validate(row.record,tenantId);ids.add(row.documentId);return row.record;
 });
}
// No sensitive owner identity, raw contact data, tokens or secrets should enter the projection.
export function reviewCatalogueInventory(input){
 const base={mode:'OFFLINE_CATALOGUE_WORKLIST',productionAuthorized:false,deployAuthorized:false,writePayloads:[],inventoryIndependentlyVerified:false,registryAdopted:false};
 need(plain(input),'INPUT');
 need(input.project===spec.target.project&&input.projectNumber===spec.target.projectNumber&&input.database===spec.target.database&&input.region===spec.target.region,'TARGET');
 need(uuid(input.tenantId),'TENANT');
 const t=input.tenantId;
 if(!plain(input.coverage)||!Object.keys(families).every(f=>input.coverage[f]==='complete-all-statuses')){
  return {...base,state:'HOLD_INCOMPLETE_INVENTORY',programmes:[],courses:[],links:[]};
 }
 need(plain(input.records)&&plain(input.programmePointReads),'EVIDENCE');
 const programmes=indexRows(input.records.programmes,'programmes',t);
 const courses=indexRows(input.records.courses,'courses',t);
 const links=indexRows(input.records.programmeCourseLinks,'programmeCourseLinks',t);
 const pIds=new Map(programmes.map(x=>[x.programmeId,x])),cIds=new Map(courses.map(x=>[x.courseId,x]));
 for(const link of links)need(pIds.has(link.programmeId)&&cIds.has(link.courseId),'DANGLING_LINK');
 const pr=[],cr=[],lr=[];
 for(const entry of spec.catalogue){
  const candidateIds=[entry.candidateId,...spec.conditionalReuse.filter(x=>x.reuseKey===entry.key).map(x=>x.alternativeCandidate)];
  const matches=programmes.filter(x=>normal(x.name)===normal(entry.name));
  const evidence=candidateIds.map(id=>({id,state:Object.hasOwn(input.programmePointReads,id)?input.programmePointReads[id]:'unverified'}));
  // Explicit point checks include candidate UUIDs omitted from a tenant-scoped query.
  // Any present-but-not-in-snapshot candidate is an unresolved ownership/collision risk.
  let p;
  if(evidence.some(x=>!['absent','present'].includes(x.state)))p=result('HOLD_POINT_CHECK');
  else if(evidence.some(x=>(x.state==='present')!==pIds.has(x.id)))p=result('HOLD_POINT_INVENTORY_MISMATCH');
  else if(evidence.some(x=>x.state==='present'&&normal(pIds.get(x.id).name)!==normal(entry.name)))p=result('HOLD_ID_COLLISION');
  else if(matches.length>1)p=result('HOLD_AMBIGUOUS_PROGRAMME',{candidateIds:matches.map(x=>x.programmeId).sort()});
  else if(matches.length===1)p=result(matches[0].status==='retired'?'HOLD_RETIRED_PROGRAMME':'REVIEW_EXISTING_PROGRAMME',{existingId:matches[0].programmeId,status:matches[0].status});
  else p=result('REVIEW_NEW_PROGRAMME',{proposedId:entry.candidateId});
  pr.push({key:entry.key,name:entry.name,...p,conditionalReuseReviewRequired:candidateIds.length>1});
  for(const course of entry.courses){
   const cm=courses.filter(x=>normal(x.name)===normal(course.name));
   let c;
   if(cm.length>1)c=result('HOLD_AMBIGUOUS_COURSE',{candidateIds:cm.map(x=>x.courseId).sort()});
   else if(cm.length===1)c=result(cm[0].status==='inactive'?'HOLD_INACTIVE_COURSE':cm[0].area!==categories[entry.category]?'HOLD_COURSE_AREA_MISMATCH':'REVIEW_EXISTING_COURSE',{existingId:cm[0].courseId,status:cm[0].status});
   else c=result('REVIEW_NEW_COURSE_ID_REQUIRED');
   cr.push({programmeKey:entry.key,name:course.name,areaCandidate:categories[entry.category],...c});
   let l;
   if(p.state==='REVIEW_EXISTING_PROGRAMME'&&c.state==='REVIEW_EXISTING_COURSE'){
    const lm=links.filter(x=>x.programmeId===p.existingId&&x.courseId===c.existingId);
    if(lm.length>1)l=result('HOLD_DUPLICATE_LINK');
    else if(lm.length===1)l=result(lm[0].status==='retired'?'HOLD_RETIRED_LINK':'REVIEW_EXISTING_LINK',{existingId:lm[0].programmeCourseLinkId,status:lm[0].status});
    else l=result('REVIEW_NEW_LINK_ID_REQUIRED');
   }else l=result('HOLD_PARENT_RESOLUTION');
   lr.push({programmeKey:entry.key,courseName:course.name,...l});
  }
 }
 const ordered=[...pr,...cr,...lr];
 return {...base,state:'REVIEW_ONLY',tenantId:t,programmes:pr,courses:cr,links:lr,counts:{programmes:pr.length,courses:cr.length,links:lr.length,holds:ordered.filter(x=>x.state.startsWith('HOLD_')).length},remaining:['verify actual owner authority and live inventory coverage','verify partner organisation and academic equivalence','approve registry and stable ID allocations','approve exact write set and transactional preconditions','integrate and independently approve acquisition bindings']};
}
