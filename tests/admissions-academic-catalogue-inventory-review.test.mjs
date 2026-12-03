import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {reviewCatalogueInventory} from '../infrastructure/admissions/production/academic-catalogue-inventory-review.mjs';
const spec=JSON.parse(readFileSync(new URL('../infrastructure/admissions/production/academic-catalogue-foundation-v1.proposed.json',import.meta.url),'utf8'));
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const tenantId=id(1);
const points=()=>Object.fromEntries([...spec.catalogue.map(x=>x.candidateId),...spec.conditionalReuse.map(x=>x.alternativeCandidate)].map(x=>[x,'absent']));
const input=()=>({...spec.target,tenantId,coverage:{programmes:'complete-all-statuses',courses:'complete-all-statuses',programmeCourseLinks:'complete-all-statuses'},records:{programmes:[],courses:[],programmeCourseLinks:[]},programmePointReads:points()});
const pr=(programmeId,name,status='active')=>({documentId:programmeId,record:{programmeId,name,description:null,status,catalogueScope:'tenantOwned',ownerTenantId:tenantId}});
const cr=(courseId,name,area='CompetitiveExam',status='active')=>({documentId:courseId,record:{courseId,name,area,level:null,description:null,status,catalogueScope:'tenantOwned',ownerTenantId:tenantId}});
const lk=(programmeCourseLinkId,programmeId,courseId,status='active')=>({documentId:programmeCourseLinkId,record:{programmeCourseLinkId,programmeId,courseId,tenantId,status}});
const get=(r,key)=>r.programmes.find(x=>x.key===key);
test('complete empty projection yields deterministic review only with unallocated course and link IDs',()=>{
 const r=reviewCatalogueInventory(input());
 assert.deepEqual(r,reviewCatalogueInventory(input()));
 assert.equal(r.productionAuthorized,false);assert.equal(r.inventoryIndependentlyVerified,false);assert.deepEqual(r.writePayloads,[]);
 assert.deepEqual(r.counts,{programmes:11,courses:15,links:15,holds:15});
 assert.ok(r.programmes.every(x=>x.state==='REVIEW_NEW_PROGRAMME'));
 assert.ok(r.courses.every(x=>x.state==='REVIEW_NEW_COURSE_ID_REQUIRED'));
 assert.ok(r.links.every(x=>x.state==='HOLD_PARENT_RESOLUTION'));
 assert.equal(get(r,'neet-ug').conditionalReuseReviewRequired,true);
});
test('incomplete inventory holds all planning and wrong target is rejected',()=>{
 const x=input();delete x.coverage.courses;
 const r=reviewCatalogueInventory(x);assert.equal(r.state,'HOLD_INCOMPLETE_INVENTORY');assert.deepEqual(r.programmes,[]);
 assert.throws(()=>reviewCatalogueInventory({...input(),project:'other'}),/CATALOGUE_REVIEW_TARGET/);
});
test('existing records yield review references only, not automatic reuse or write',()=>{
 const x=input(),p=spec.catalogue.find(v=>v.key==='jee-main'),c=id(2),l=id(3);
 x.records.programmes.push(pr(p.candidateId,p.name));x.programmePointReads[p.candidateId]='present';
 x.records.courses.push(cr(c,'JEE Main Preparation'));x.records.programmeCourseLinks.push(lk(l,p.candidateId,c));
 const r=reviewCatalogueInventory(x);
 assert.equal(get(r,'jee-main').existingId,p.candidateId);
 assert.equal(r.courses.find(v=>v.programmeKey==='jee-main').state,'REVIEW_EXISTING_COURSE');
 assert.equal(r.links.find(v=>v.programmeKey==='jee-main').existingId,l);
 assert.deepEqual(r.writePayloads,[]);
});
test('unverified or contradictory point observations fail closed including alternate physical IDs',()=>{
 const x=input(),p=spec.catalogue.find(v=>v.key==='neet-ug'),a=spec.conditionalReuse.find(v=>v.reuseKey==='neet-ug');
 delete x.programmePointReads[a.alternativeCandidate];
 assert.equal(get(reviewCatalogueInventory(x),'neet-ug').state,'HOLD_POINT_CHECK');
 x.programmePointReads[a.alternativeCandidate]='present';
 assert.equal(get(reviewCatalogueInventory(x),'neet-ug').state,'HOLD_POINT_INVENTORY_MISMATCH');
 x.records.programmes.push(pr(a.alternativeCandidate,'Different programme'));
 assert.equal(get(reviewCatalogueInventory(x),'neet-ug').state,'HOLD_ID_COLLISION');
 assert.equal(x.programmePointReads[p.candidateId],'absent');
});
test('ambiguous and retired programme names cannot be silently reused',()=>{
 const x=input();x.records.programmes.push(pr(id(2),'JEE Main','retired'));
 assert.equal(get(reviewCatalogueInventory(x),'jee-main').state,'HOLD_RETIRED_PROGRAMME');
 x.records.programmes.push(pr(id(3),'jee  main'));
 assert.equal(get(reviewCatalogueInventory(x),'jee-main').state,'HOLD_AMBIGUOUS_PROGRAMME');
});
test('document ID, foreign tenant and dangling relationship evidence is rejected',()=>{
 let x=input();x.records.programmes.push({...pr(id(2),'JEE Main'),documentId:id(3)});
 assert.throws(()=>reviewCatalogueInventory(x),/CATALOGUE_REVIEW_DOCUMENT_ID/);
 x=input();const p=pr(id(2),'JEE Main');p.record.ownerTenantId=id(9);x.records.programmes.push(p);
 assert.throws(()=>reviewCatalogueInventory(x),/CATALOGUE_PROGRAMME_VALUE/);
 x=input();x.records.programmeCourseLinks.push(lk(id(4),id(2),id(3)));
 assert.throws(()=>reviewCatalogueInventory(x),/CATALOGUE_REVIEW_DANGLING_LINK/);
});
test('wrong course area and duplicate link tuples are held for review',()=>{
 const x=input(),p=id(2),c=id(3);x.records.programmes.push(pr(p,'JEE Main'));x.records.courses.push(cr(c,'JEE Main Preparation','STEM'));
 assert.equal(reviewCatalogueInventory(x).courses.find(v=>v.programmeKey==='jee-main').state,'HOLD_COURSE_AREA_MISMATCH');
 x.records.courses[0].record.area='CompetitiveExam';x.records.programmeCourseLinks.push(lk(id(4),p,c),lk(id(5),p,c));
 assert.equal(reviewCatalogueInventory(x).links.find(v=>v.programmeKey==='jee-main').state,'HOLD_DUPLICATE_LINK');
});
