// Admissions academic catalogue V1 candidate. Pure validation only.
 // No registry adoption, Firebase SDK, credential access, writes, or runtime authority.
 // This tenant-owned slice does not replace existing School OS catalogue validators.
import {readFileSync} from 'node:fs';
const spec=JSON.parse(readFileSync(new URL('./academic-catalogue-foundation-v1.proposed.json',import.meta.url),'utf8'));
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(x);
const fail=code=>{throw new Error('CATALOGUE_'+code);};
const need=(ok,code)=>{if(!ok)fail(code);};
const exact=(x,fields)=>x!==null&&typeof x==='object'&&Object.getPrototypeOf(x)===Object.prototype&&Reflect.ownKeys(x).length===fields.length&&fields.every(k=>{const d=Object.getOwnPropertyDescriptor(x,k);return d?.enumerable&&Object.hasOwn(d,'value');});
const text=(x,max)=>typeof x==='string'&&x.length>0&&x.length<=max&&x===x.trim()&&x===x.normalize('NFC')&&!/[\u0000-\u001f\u007f]/.test(x);
const name=x=>text(x,160);
const description=x=>x===null||text(x,4000);
const integer=x=>Number.isSafeInteger(x)&&x>0;
const has=(values,x)=>values.includes(x);
const scoped=(x,tenantId)=>uuid(tenantId)&&x===tenantId;
const arrays=x=>Array.isArray(x);
const normal=x=>x.normalize('NFC').trim().toLocaleLowerCase('en').replace(/\s+/gu,' ');
// Candidate extension vocabulary, not centrally allocated. Existing area codes preserved.
export const courseAreas=Object.freeze(['Phonics','Grammar','Speaking','Intermediate','CompetitiveExam','STEM']);
export const deliveryModes=Object.freeze(['oneToOne','smallGroup','schoolProgramme','groupBatch']);
export const collectionCandidates=Object.freeze({programme:'programmes',course:'courses',link:'programmeCourseLinks',offering:'deliveryOfferings'});
export function validateProgramme(record,tenantId){
 need(exact(record,spec.models.PRG.fields),'PROGRAMME_FIELDS');
 need(uuid(record.programmeId)&&name(record.name)&&description(record.description)&&has(spec.models.PRG.status,record.status)&&record.catalogueScope==='tenantOwned'&&scoped(record.ownerTenantId,tenantId),'PROGRAMME_VALUE');
 return record;
}
export function validateCourse(record,tenantId){
 need(exact(record,spec.models.CRS.fields),'COURSE_FIELDS');
 need(uuid(record.courseId)&&name(record.name)&&description(record.description)&&has(courseAreas,record.area)&&(record.level===null||integer(record.level))&&has(spec.models.CRS.status,record.status)&&record.catalogueScope==='tenantOwned'&&scoped(record.ownerTenantId,tenantId),'COURSE_VALUE');
 return record;
}
export function validateProgrammeCourseLink(record,tenantId){
 need(exact(record,spec.models.programmeCourseRelationship.fields),'LINK_FIELDS');
 need(uuid(record.programmeCourseLinkId)&&uuid(record.programmeId)&&uuid(record.courseId)&&scoped(record.tenantId,tenantId)&&has(['draft','active','retired'],record.status),'LINK_VALUE');
 return record;
}
export function validateOffering(record,tenantId){
 need(exact(record,spec.models.DLV.fields),'OFFERING_FIELDS');
 need(uuid(record.deliveryOfferingId)&&uuid(record.courseId)&&uuid(record.organisationId)&&scoped(record.tenantId,tenantId)&&has(deliveryModes,record.deliveryMode)&&has(spec.models.DLV.status,record.status)&&has(['online','inPerson','hybrid'],record.deliveryChannel),'OFFERING_VALUE');
 // This slice deliberately has no curriculum allocation. A non-null reference needs a later verified contract.
 need(record.curriculumVersionId===null,'CURRICULUM_HELD');
 need(integer(record.durationMinutes)&&integer(record.maxStudentsPerSession),'OFFERING_CAPACITY_DURATION');
 need(record.deliveryMode==='oneToOne'?record.maxStudentsPerSession===1:record.maxStudentsPerSession>1,'OFFERING_MODE_CAPACITY');
 need(record.deliveryChannel==='online'?record.campusId===null:uuid(record.campusId),'OFFERING_CAMPUS');
 return record;
}
function uniqueIndex(records,idField,validate,tenantId){
 need(arrays(records),'ARRAY');
 const index=new Map();
 for(const record of records){validate(record,tenantId);const id=record[idField];need(!index.has(id),'DUPLICATE_ID');index.set(id,record);}
 return index;
}
function uniqueNames(index){
 const seen=new Set();
 for(const record of index.values()){const key=normal(record.name);need(!seen.has(key),'DUPLICATE_NAME_REVIEW');seen.add(key);}
}
// Inputs are a bounded, preselected tenant snapshot, not proof of actual production completeness.
 // Organisation and campus entries are verified-reference projections, not Firestore write contracts.
export function validateCatalogueSnapshot({tenantId,programmes,courses,links,offerings,organisations,campuses}){
 need(uuid(tenantId)&&arrays(organisations)&&arrays(campuses),'SCOPE');
 const p=uniqueIndex(programmes,'programmeId',validateProgramme,tenantId);
 const c=uniqueIndex(courses,'courseId',validateCourse,tenantId);
 const l=uniqueIndex(links,'programmeCourseLinkId',validateProgrammeCourseLink,tenantId);
 const o=uniqueIndex(offerings,'deliveryOfferingId',validateOffering,tenantId);
 uniqueNames(p);uniqueNames(c);
 const org=uniqueIndex(organisations,'organisationId',(x,t)=>need(exact(x,['organisationId','tenantId','status'])&&uuid(x.organisationId)&&scoped(x.tenantId,t)&&has(['active','paused','archived'],x.status),'ORG_REFERENCE'),tenantId);
 const campus=uniqueIndex(campuses,'campusId',(x,t)=>need(exact(x,['campusId','organisationId','tenantId','status'])&&uuid(x.campusId)&&uuid(x.organisationId)&&scoped(x.tenantId,t)&&has(['active','inactive'],x.status),'CAMPUS_REFERENCE'),tenantId);
 for(const x of campus.values())need(org.has(x.organisationId),'CAMPUS_ORG');
 const tuples=new Set();
 for(const x of l.values()){
  const programme=p.get(x.programmeId),course=c.get(x.courseId);
  need(programme&&course,'LINK_REFERENCE');
  const tuple=JSON.stringify([x.tenantId,x.programmeId,x.courseId]);
  need(!tuples.has(tuple),'DUPLICATE_LINK');tuples.add(tuple);
  if(x.status==='active')need(programme.status==='active'&&course.status==='active','LINK_INACTIVE_REFERENCE');
 }
 for(const x of o.values()){
  const course=c.get(x.courseId),organisation=org.get(x.organisationId),site=x.campusId===null?null:campus.get(x.campusId);
  need(course&&organisation&&(x.campusId===null||site?.organisationId===x.organisationId),'OFFERING_REFERENCE');
  if(x.status==='active'){
   need(course.status==='active'&&organisation.status==='active'&&(site===null||site.status==='active'),'OFFERING_INACTIVE_REFERENCE');
   need([...l.values()].some(y=>y.courseId===x.courseId&&y.status==='active'),'OFFERING_NO_ACTIVE_PROGRAMME');
  }
 }
 return Object.freeze({programmes:p.size,courses:c.size,links:l.size,offerings:o.size});
}
// Pure review classification; does not authenticate, persist, or approve a selection.
 // A caller must independently authorize and atomically audit any actual preference resolution.
export function classifyAcquisitionInterest(channel,originalKey,selectedKey=null){
 need(has(['online','physical'],channel)&&typeof originalKey==='string','INTEREST_CHANNEL');
 const policy=spec.acquisition[channel];
 if(Object.hasOwn(policy.direct,originalKey)){
  need(selectedKey===null,'DIRECT_SELECTION_FORBIDDEN');
  return Object.freeze({state:'direct',originalKey,selectedKey:originalKey,programmeKey:policy.direct[originalKey]});
 }
 need(Object.hasOwn(policy.preferences,originalKey),'UNKNOWN_INTEREST');
 const allowed=policy.preferences[originalKey];
 if(selectedKey===null)return Object.freeze({state:'pending',originalKey,selectedKey:null,programmeKey:null,allowed:Object.freeze([...allowed])});
 need(typeof selectedKey==='string'&&allowed.includes(selectedKey)&&Object.hasOwn(policy.direct,selectedKey),'INVALID_SELECTION');
 return Object.freeze({state:'selection-candidate',originalKey,selectedKey,programmeKey:policy.direct[selectedKey]});
}
