import test from 'node:test';
import assert from 'node:assert/strict';
import {admissionsProject,academyOrigin,admissionsOrigin,resolvePublicEnquiryContext,publicEnquiryContextInventory} from '../scripts/admissions-public-enquiry-context.mjs';
import {coachingRoutes} from '../packages/academy/site/online-coaching-routes.mjs';
test('central Admissions CRM context preserves source, funnel, exam interest and campus isolation',()=>{
 const all=publicEnquiryContextInventory();
 assert.equal(new Set(all.map(x=>x.origin+x.landingPath)).size,all.length);
 assert.ok(all.every(x=>x.targetProject===admissionsProject&&x.deliveryEnabled===false&&x.canonicalOrganisationId===null&&x.canonicalProgrammeId===null&&x.canonicalCourseId===null&&x.canonicalCampusId===null));
 for(const r of coachingRoutes){
  const x=resolvePublicEnquiryContext({origin:academyOrigin,path:r.path,preparationNeed:'strengthen-topics'});
  assert.equal(x.funnel,'online');assert.equal(x.channel,'online');assert.equal(x.interestKey,r.id);
  assert.equal(x.institutionSourceKey,null);assert.equal(x.campusSourceKey,null);assert.equal(x.preparationNeed,'strengthen-topics');
 }
 const a=resolvePublicEnquiryContext({origin:academyOrigin,path:'/online-coaching/jee-advanced/'});
 assert.equal(a.reviewInterest,'jee');assert.equal(a.interestKey,'jee-advanced');
 const ap=resolvePublicEnquiryContext({origin:academyOrigin,path:'/online-coaching/ap-eapcet/'});
 assert.equal(ap.reviewInterest,null); // Not silently mapped to Telangana.
 const bits=resolvePublicEnquiryContext({origin:academyOrigin,path:'/online-coaching/bitsat-preparation/'});
 assert.equal(bits.reviewInterest,null);
 const e=resolvePublicEnquiryContext({origin:admissionsOrigin,path:'/sri-raama/programmes/eapcet/'});
 assert.equal(e.funnel,'campus');assert.equal(e.channel,'physical');assert.equal(e.interestKey,'tg-eapcet');assert.ok(e.institutionSourceKey);assert.equal(e.campusSourceKey,null);
 const campus=all.find(x=>x.campusSourceKey);
 assert.ok(campus);assert.equal(campus.channel,'physical');assert.ok(campus.institutionSourceKey);
 assert.ok(all.filter(x=>x.channel==='online').every(x=>x.campusSourceKey===null&&x.institutionSourceKey===null));
});
test('reject mismatched and unregistered context without treating it as authority',()=>{
 const a={origin:academyOrigin,path:'/online-coaching/neet-ug/'};
 assert.throws(()=>resolvePublicEnquiryContext({...a,programme:'jee-main'}),/does not match/);
 assert.throws(()=>resolvePublicEnquiryContext({...a,preparationNeed:'annual-course-confirmed'}),/Unknown preparation need/);
 assert.throws(()=>resolvePublicEnquiryContext({origin:'https://example.invalid',path:a.path}),/Unknown public origin/);
 assert.throws(()=>resolvePublicEnquiryContext({...a,path:'/online-coaching/neet-ug/?phone=123'}),/Canonical landing path/);
 assert.throws(()=>resolvePublicEnquiryContext({origin:admissionsOrigin,path:'/surya/'}),/Unknown institutional/);
 assert.throws(()=>resolvePublicEnquiryContext({origin:admissionsOrigin,path:'/sri-raama/programmes/neet/',programme:'jee'}),/does not match/);
 assert.throws(()=>resolvePublicEnquiryContext({origin:admissionsOrigin,path:'/sri-raama/',preparationNeed:'revision-practice'}),/not allowed/);
});
