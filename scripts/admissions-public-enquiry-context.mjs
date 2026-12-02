// Public editorial context only. NOT a public API, authorisation grant, verified consent or receipt.
// Both funnels will resolve into the existing Admissions project after separate production approval.
import assert from 'node:assert/strict';
import {coachingHub,coachingRoutes,preparationNeeds} from '../packages/academy/site/online-coaching-routes.mjs';
import {pages,pathways} from './admissions-public-content.mjs';
import {migrateUrl} from './admissions-sri-raama-public-migration.mjs';
export const admissionsProject='tiny-steps-admissions';
export const academyOrigin='https://academy.tinystepslearning.com';
export const admissionsOrigin='https://admissions.tinystepslearning.com';
const onlineMap=Object.freeze({'jee-main':'jee','jee-advanced':'jee','neet-ug':'neet','tg-eapcet':'tg-eapcet'});
const reviewInterests=new Set(['mpc','bipc','jee','neet','tg-eapcet','undecided']);
const offlinePages=new Map(pages.filter(p=>p.partner).map(p=>[migrateUrl(p.path),p]));
const feePath='/sri-raama/fees/';
export function resolvePublicEnquiryContext({origin,path,programme=null,preparationNeed=null}={}){
 assert.ok([academyOrigin,admissionsOrigin].includes(origin),'Unknown public origin');
 assert.match(path,/^\/(?:[a-z0-9-]+\/)*$/,'Canonical landing path required');
 const common={schemaVersion:1,targetProject:admissionsProject,origin,landingPath:path,source:'website',canonicalOrganisationId:null,canonicalProgrammeId:null,canonicalCourseId:null,canonicalCampusId:null,deliveryEnabled:false};
 if(origin===academyOrigin){
  const r=coachingRoutes.find(r=>r.path===path||r.entry===path&&r.id!=='bitsat-preparation');
  assert.ok(path===coachingHub||r,'Unknown Academy enquiry route');
  assert.ok(preparationNeed===null||preparationNeeds.includes(preparationNeed),'Unknown preparation need');
  assert.ok(programme===null||coachingRoutes.some(x=>x.id===programme),'Unknown Academy interest');
  assert.ok(!r||programme===null||programme===r.id,'Programme does not match route');
  const interestKey=r?.id??programme??'undecided';
  assert.ok(interestKey!=='undecided'||preparationNeed===null,'Select programme before guidance preference');
  return Object.freeze({...common,funnel:'online',channel:'online',interestKey,preparationNeed,institutionSourceKey:null,campusSourceKey:null,reviewInterest:onlineMap[interestKey]??(interestKey==='undecided'?'undecided':null)});
 }
 assert.equal(preparationNeed,null,'Online preparation preference not allowed in campus funnel');
 const p=offlinePages.get(path)??(path===feePath?offlinePages.get('/sri-raama/'):null);
 assert.ok(p,'Unknown institutional enquiry route');
 assert.ok(programme===null||pathways.some(x=>x.slug===programme),'Unknown institutional interest');
 assert.ok(!p.programme||programme===null||programme===p.programme.slug,'Programme does not match route');
 const interestKey=p.programme?.slug??programme??'undecided';
 return Object.freeze({...common,funnel:'campus',channel:'physical',interestKey,preparationNeed:null,institutionSourceKey:p.partner.id,campusSourceKey:p.campus?.id??null,reviewInterest:reviewInterests.has(interestKey)?interestKey:null});
}
export function publicEnquiryContextInventory(){
 return Object.freeze([
  resolvePublicEnquiryContext({origin:academyOrigin,path:coachingHub}),
  ...coachingRoutes.map(r=>resolvePublicEnquiryContext({origin:academyOrigin,path:r.path})),
  ...[...new Set(coachingRoutes.filter(r=>r.id!=='bitsat-preparation').map(r=>r.entry))].map(path=>resolvePublicEnquiryContext({origin:academyOrigin,path})),
  ...[...offlinePages.keys(),feePath].map(path=>resolvePublicEnquiryContext({origin:admissionsOrigin,path}))
 ]);
}
