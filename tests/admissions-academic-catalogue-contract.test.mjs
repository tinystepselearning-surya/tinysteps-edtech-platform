import test from 'node:test';
import assert from 'node:assert/strict';
import {validateProgramme,validateCourse,validateProgrammeCourseLink,validateOffering,validateCatalogueSnapshot,classifyAcquisitionInterest} from '../infrastructure/admissions/production/academic-catalogue-contract-candidate.mjs';
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const tenantId=id(1),foreign=id(2);
const programme={programmeId:id(3),name:'JEE Main',description:null,status:'active',catalogueScope:'tenantOwned',ownerTenantId:tenantId};
const course={courseId:id(4),name:'JEE Main Preparation',area:'CompetitiveExam',level:null,description:null,status:'active',catalogueScope:'tenantOwned',ownerTenantId:tenantId};
const link={programmeCourseLinkId:id(5),tenantId,programmeId:programme.programmeId,courseId:course.courseId,status:'active'};
const organisation={organisationId:id(6),tenantId,status:'active'};
const campus={campusId:id(7),organisationId:organisation.organisationId,tenantId,status:'active'};
const offering={deliveryOfferingId:id(8),courseId:course.courseId,deliveryMode:'groupBatch',curriculumVersionId:null,status:'active',deliveryChannel:'online',organisationId:organisation.organisationId,campusId:null,durationMinutes:60,maxStudentsPerSession:30,tenantId};
const snapshot=()=>({tenantId,programmes:[{...programme}],courses:[{...course}],links:[{...link}],offerings:[{...offering}],organisations:[{...organisation}],campuses:[{...campus}]});
const invalid=(f,code)=>assert.throws(f,new RegExp('CATALOGUE_'+code));
test('tenant-owned programme and course candidate contracts preserve exact field shapes',()=>{
 assert.equal(validateProgramme(programme,tenantId),programme);
 assert.equal(validateCourse(course,tenantId),course);
 invalid(()=>validateProgramme({...programme,category:'competitive'},tenantId),'PROGRAMME_FIELDS');
 invalid(()=>validateProgramme({...programme,ownerTenantId:foreign},tenantId),'PROGRAMME_VALUE');
 invalid(()=>validateProgramme({...programme,catalogueScope:'platformShared',ownerTenantId:null},tenantId),'PROGRAMME_VALUE');
 invalid(()=>validateProgramme({...programme,programmeId:'jee-main'},tenantId),'PROGRAMME_VALUE');
 invalid(()=>validateProgramme({...programme,name:'  JEE Main'},tenantId),'PROGRAMME_VALUE');
 invalid(()=>validateCourse({...course,area:'unknown'},tenantId),'COURSE_VALUE');
 invalid(()=>validateCourse({...course,level:0},tenantId),'COURSE_VALUE');
 for(const area of ['Phonics','Grammar','Speaking','Intermediate','CompetitiveExam','STEM'])assert.ok(validateCourse({...course,area},tenantId));
});
test('link validation rejects tenant substitution and unallocated fields',()=>{
 assert.equal(validateProgrammeCourseLink(link,tenantId),link);
 invalid(()=>validateProgrammeCourseLink({...link,tenantId:foreign},tenantId),'LINK_VALUE');
 invalid(()=>validateProgrammeCourseLink({...link,subjectId:id(10)},tenantId),'LINK_FIELDS');
});
test('delivery channel, campus, capacity and duration are independently validated',()=>{
 assert.equal(validateOffering(offering,tenantId),offering);
 assert.ok(validateOffering({...offering,deliveryChannel:'inPerson',campusId:campus.campusId},tenantId));
 assert.ok(validateOffering({...offering,deliveryMode:'oneToOne',maxStudentsPerSession:1},tenantId));
 invalid(()=>validateOffering({...offering,deliveryChannel:'inPerson'},tenantId),'OFFERING_CAMPUS');
 invalid(()=>validateOffering({...offering,campusId:campus.campusId},tenantId),'OFFERING_CAMPUS');
 invalid(()=>validateOffering({...offering,durationMinutes:null},tenantId),'OFFERING_CAPACITY_DURATION');
 invalid(()=>validateOffering({...offering,deliveryMode:'oneToOne'},tenantId),'OFFERING_MODE_CAPACITY');
 invalid(()=>validateOffering({...offering,maxStudentsPerSession:1},tenantId),'OFFERING_MODE_CAPACITY');
 invalid(()=>validateOffering({...offering,curriculumVersionId:id(9)},tenantId),'CURRICULUM_HELD');
});
test('valid snapshot accepts existing same-tenant references',()=>{
 assert.deepEqual(validateCatalogueSnapshot(snapshot()),{programmes:1,courses:1,links:1,offerings:1});
 const s=snapshot();s.offerings[0]={...offering,deliveryChannel:'inPerson',campusId:campus.campusId};
 assert.equal(validateCatalogueSnapshot(s).offerings,1);
});
test('snapshot rejects duplicate identifiers, normalized names and relationship tuples',()=>{
 let s=snapshot();s.programmes.push({...programme});invalid(()=>validateCatalogueSnapshot(s),'DUPLICATE_ID');
 s=snapshot();s.programmes.push({...programme,programmeId:id(9),name:'jee  main'});invalid(()=>validateCatalogueSnapshot(s),'DUPLICATE_NAME_REVIEW');
 s=snapshot();s.links.push({...link,programmeCourseLinkId:id(9)});invalid(()=>validateCatalogueSnapshot(s),'DUPLICATE_LINK');
});
test('snapshot rejects missing, inactive and foreign catalogue references',()=>{
 let s=snapshot();s.links[0].programmeId=id(9);invalid(()=>validateCatalogueSnapshot(s),'LINK_REFERENCE');
 s=snapshot();s.programmes[0].status='retired';invalid(()=>validateCatalogueSnapshot(s),'LINK_INACTIVE_REFERENCE');
 s=snapshot();s.courses[0].ownerTenantId=foreign;invalid(()=>validateCatalogueSnapshot(s),'COURSE_VALUE');
 s=snapshot();s.links=[];invalid(()=>validateCatalogueSnapshot(s),'OFFERING_NO_ACTIVE_PROGRAMME');
 s=snapshot();s.organisations[0].status='paused';invalid(()=>validateCatalogueSnapshot(s),'OFFERING_INACTIVE_REFERENCE');
 s=snapshot();s.organisations.push({...organisation,organisationId:id(9)});s.campuses[0].organisationId=id(9);
 s.offerings[0]={...offering,deliveryChannel:'inPerson',campusId:campus.campusId};invalid(()=>validateCatalogueSnapshot(s),'OFFERING_REFERENCE');
});
test('direct and pending interests remain distinct without fabricated UUIDs',()=>{
 assert.deepEqual(classifyAcquisitionInterest('physical','neet'),{state:'direct',originalKey:'neet',selectedKey:'neet',programmeKey:'neet-ug'});
 const pending=classifyAcquisitionInterest('physical','eapcet');
 assert.deepEqual(pending,{state:'pending',originalKey:'eapcet',selectedKey:null,programmeKey:null,allowed:['tg-eapcet','ap-eapcet']});
 assert.equal(classifyAcquisitionInterest('physical','undecided').allowed.length,8);
 assert.deepEqual(classifyAcquisitionInterest('physical','eapcet','ap-eapcet'),{state:'selection-candidate',originalKey:'eapcet',selectedKey:'ap-eapcet',programmeKey:'ap-eapcet'});
 invalid(()=>classifyAcquisitionInterest('physical','eapcet','neet'),'INVALID_SELECTION');
 invalid(()=>classifyAcquisitionInterest('physical','mpc','mec'),'DIRECT_SELECTION_FORBIDDEN');
 invalid(()=>classifyAcquisitionInterest('online','undecided'),'UNKNOWN_INTEREST');
 invalid(()=>classifyAcquisitionInterest('online','bitsat-preparation'),'UNKNOWN_INTEREST');
 invalid(()=>classifyAcquisitionInterest('physical','__proto__'),'UNKNOWN_INTEREST');
});
