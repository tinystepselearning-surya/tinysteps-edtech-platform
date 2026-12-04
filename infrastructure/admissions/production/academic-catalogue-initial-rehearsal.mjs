// Offline initial catalogue rehearsal. No Firebase SDK, network, credentials or writes.
 // Candidate IDs frozen for review, NOT allocated by the central registry or reserved in Firestore.
 // Only academic master records; partner, CRM bindings, audit and activation are separate held contracts.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {validateCatalogueSnapshot} from './academic-catalogue-contract-candidate.mjs';
const spec=JSON.parse(readFileSync(new URL('./academic-catalogue-foundation-v1.proposed.json',import.meta.url),'utf8'));
const ids=Object.freeze({
 'MPC First Year':['1ef0ee4b-d7da-4a05-a94e-7ddc11e6309d','d8b9466f-b612-4270-8889-3b7b09bce594'],
 'MPC Second Year':['544163b2-40c2-4223-ac9b-3e7b5b0ae421','ef1d3d42-1725-448d-9ac8-bc481436b4eb'],
 'BiPC First Year':['6f727d16-8bba-4f20-9728-4a8adcb6a710','dc6a4c7a-5983-411b-a8ae-a6b422dce671'],
 'BiPC Second Year':['32148c82-b8aa-48b8-9187-16c654bb6881','cd982328-392d-4f40-8a52-5023719677f1'],
 'MEC First Year':['5f585e1e-e83c-4a80-a0cb-830866ab95ed','8023ca3b-09f5-4c4c-9d80-5e9fddcb222a'],
 'MEC Second Year':['794d0a0d-b0f9-4b90-a947-e2c34fc89fe0','36d59cd8-cbc8-4da3-a1c4-cecd76224a2d'],
 'CEC First Year':['a83e7955-4e7d-4214-88bb-4fcb7d416d67','338c89b0-9db7-4a26-9037-f323138406c3'],
 'CEC Second Year':['708b77ad-94a0-4a84-a8d3-902ada865631','69d99e03-fb17-4337-bd79-3c4acbffa572'],
 'JEE Main Preparation':['f9c9d0ff-2d93-4696-bcdd-33b9036e730a','5293580c-a62d-4ece-a394-4fb7b2e10f30'],
 'JEE Advanced Preparation':['4c1c7a24-490f-43a9-9896-092f095e2ee3','ef201949-7aaf-48d2-9ec5-59b7bcc63b0f'],
 'JEE Main & Advanced Preparation':['835221e1-fc88-4a9e-8f26-9e2be1743c54','815cb339-76f3-4a6d-b12a-23bbd82749a0'],
 'NEET UG Preparation':['abc30de4-03d8-4032-bea7-58d571630183','cf8f8af0-3a93-4944-af6a-27884d73f11d'],
 'Telangana EAPCET Preparation':['4a98c0f0-3cf2-4899-befc-0037c02e8c32','8eba8d9c-bef6-4a86-afb1-137b72d6e723'],
 'Andhra Pradesh EAPCET Preparation':['a698da47-4b8c-408b-90d2-360c3f2f2a7a','732140f3-f778-4fa8-8ce1-6f163d087952'],
 'STEM Foundations — Grades 6–10':['7f565084-6634-4f02-9173-fdadd5d26fc1','3cd52ae6-64a5-44c0-b14b-6e2a7f267a5f']
});
const areas={intermediate:'Intermediate',competitive:'CompetitiveExam',foundation:'STEM'};
const families=['programmes','courses','programmeCourseLinks','deliveryOfferings'];
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(x);
const plain=x=>x!==null&&typeof x==='object'&&Object.getPrototypeOf(x)===Object.prototype;
const need=(ok,code)=>{if(!ok)throw Error('CATALOGUE_REHEARSAL_'+code);};
const canon=x=>Array.isArray(x)?x.map(canon):plain(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canon(x[k])])):x;
const equal=(a,b)=>JSON.stringify(canon(a))===JSON.stringify(canon(b));
const digest=x=>createHash('sha256').update(JSON.stringify(canon(x))).digest('hex');
export function catalogueDraftCandidate(tenantId){
 need(uuid(tenantId),'TENANT');
 const programmes=[],courses=[],links=[],records=[];
 const push=(collection,idField,record)=>records.push({path:collection+'/'+record[idField],record});
 for(const entry of spec.catalogue){
  const p={programmeId:entry.candidateId,name:entry.name,description:null,status:'draft',catalogueScope:'tenantOwned',ownerTenantId:tenantId};
  programmes.push(p);push('programmes','programmeId',p);
  for(const item of entry.courses){
   need(Object.hasOwn(ids,item.name),'UNALLOCATED_COURSE');
   const [courseId,programmeCourseLinkId]=ids[item.name];
   const c={courseId,name:item.name,area:areas[entry.category],level:null,description:null,status:'draft',catalogueScope:'tenantOwned',ownerTenantId:tenantId};
   const l={programmeCourseLinkId,tenantId,programmeId:p.programmeId,courseId,status:'draft'};
   courses.push(c);links.push(l);push('courses','courseId',c);push('programmeCourseLinks','programmeCourseLinkId',l);
  }
 }
 need(Object.keys(ids).length===15&&programmes.length===11&&courses.length===15&&links.length===15,'COUNTS');
 const alternativePaths=spec.conditionalReuse.map(x=>'programmes/'+x.alternativeCandidate);
 const allIds=[...records.map(x=>x.path),...alternativePaths].map(x=>x.split('/')[1]);
 need(new Set(allIds).size===44&&allIds.every(uuid),'IDS');
 validateCatalogueSnapshot({tenantId,programmes,courses,links,offerings:[],organisations:[],campuses:[]});
 const acquisition=Object.fromEntries(['online','physical'].map(channel=>[channel,{
  direct:Object.fromEntries(Object.entries(spec.acquisition[channel].direct).map(([key,programmeKey])=>[key,spec.catalogue.find(x=>x.key===programmeKey).candidateId])),
  pending:Object.keys(spec.acquisition[channel].preferences)
 }]));
 return {records,alternativePaths,acquisition,sha256:digest({records,alternativePaths,acquisition})};
}
// All 44 point observations and all-status collection observations must come from the same snapshot.
// Supplied evidence is untrusted; this rehearsal never asserts independent live verification.
export function rehearseInitialCatalogue(input){
 need(plain(input)&&Object.keys(spec.target).every(k=>input[k]===spec.target[k]),'TARGET');
 need(uuid(input.tenantId),'TENANT');
 need(plain(input.coverage)&&families.every(k=>input.coverage[k]==='complete-all-statuses'),'COVERAGE');
 need(plain(input.records)&&plain(input.pointReads),'EVIDENCE');
 const candidate=catalogueDraftCandidate(input.tenantId);
 const expected=new Map(candidate.records.map(x=>[x.path,x.record]));
 const observed=new Map();
 for(const family of families){
  need(Array.isArray(input.records[family]),'ROWS');
  for(const row of input.records[family]){
   need(plain(row)&&uuid(row.documentId)&&plain(row.record),'ROW');
   const path=family+'/'+row.documentId;
   need(!observed.has(path),'DUPLICATE_PATH');
   need(expected.has(path)&&equal(row.record,expected.get(path)),'UNEXPECTED_OR_CHANGED_RECORD');
   observed.set(path,row.record);
  }
 }
 for(const path of [...expected.keys(),...candidate.alternativePaths]){
  need(Object.hasOwn(input.pointReads,path),'MISSING_POINT_READ');
  const point=input.pointReads[path];
  if(observed.has(path))need(plain(point)&&point.state==='present'&&equal(point.record,observed.get(path)),'POINT_MISMATCH');
  else need(plain(point)&&point.state==='absent'&&Object.keys(point).length===1,'POINT_COLLISION_OR_UNVERIFIED');
 }
 // No silent partial repair or adoption of arbitrary existing records.
 need(observed.size===0||observed.size===expected.size,'PARTIAL_CATALOGUE');
 const creates=observed.size===0?candidate.records.map(x=>({path:x.path,precondition:'document-must-not-exist',draftRecord:x.record})):[];
 return {mode:'OFFLINE_REHEARSAL_ONLY',productionAuthorized:false,registryAdopted:false,liveEvidenceIndependentlyVerified:false,deployAuthorized:false,sha256:candidate.sha256,counts:{create:creates.length,unchanged:observed.size,delete:0,update:0},proposedDraftCreates:creates,acquisitionReviewOnly:candidate.acquisition,held:['partner organisation storage and identity audit','central registry and UUID allocation adoption','live point checks for 30 newly proposed IDs','same-transaction live inventory and owner authority validation','actual transaction and audit implementation','CRM binding and activation']};
}
