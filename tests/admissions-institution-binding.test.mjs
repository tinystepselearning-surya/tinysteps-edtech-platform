import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
test('P06A source parity, no canonical allocation or partnership authority',()=>{
 const m=JSON.parse(read('../infrastructure/admissions/production/institution-binding.proposed.json'));
 const c=JSON.parse(read('../docs/architecture/EDX_ADMISSIONS_A05_G1_OS_RECORD_CROSSWALK.json'));
 const catalogue=read('../apps/admissions-review/src/catalogue.ts');
 const draft=JSON.parse('['+catalogue.split('campuses:[')[1].split(']}];')[0]+']');
 assert.equal(m.source.osCommit,c.source.commit);assert.equal(m.status,'review-only');assert.equal(m.productionAuthorized,false);
 assert.equal(m.extensionAllocation,null);assert.equal(m.productionEndpoint,null);
 assert.equal(m.canonicalFamilies.length,4);assert.deepEqual(new Set(m.canonicalFamilies.map(x=>x.code)),new Set(['TEN','ORG','CAM','BPT']));
 for(const x of m.canonicalFamilies){const r=c.records.find(y=>y.code===x.code);assert.equal(x.collectionCandidate,r.storageCandidate.collectionCandidate);assert.deepEqual(x.itemRefs,r.items.map(i=>i.itemId));assert.equal(x.approved,false);}
 assert.equal(draft.length,9);assert.deepEqual(m.campusCandidates,draft.map(x=>({sourceKey:x.id,name:x.name,mode:x.mode,area:x.area,canonicalCampusId:null,verified:false})));
 assert.equal(m.institution.canonicalOrganisationId,null);assert.equal(m.institution.legalIdentityVerified,false);
 assert.equal(m.partnership.providerOrganisationId,null);assert.equal(m.partnership.customerOrganisationId,null);assert.equal(m.partnership.delegationApproved,false);
 assert.deepEqual(m.funnels.map(x=>x.id),['physical','online']);assert.ok(m.funnels.every(x=>x.productionEnabled===false));
});

test('P06B lifecycle review cannot activate institutions or delegate partnership authority',()=>{
 const m=JSON.parse(read('../infrastructure/admissions/production/institution-lifecycle-review.proposed.json'));
 const b=JSON.parse(read('../infrastructure/admissions/production/institution-binding.proposed.json'));
 assert.equal(m.source.osCommit,b.source.osCommit);assert.equal(m.status,'review-only');assert.equal(m.productionAuthorized,false);assert.equal(m.productionEndpoint,null);assert.equal(m.extensionAllocation,null);
 assert.equal(m.authority.staffGrantSufficient,false);assert.equal(m.authority.grantIssuerEnabled,false);assert.equal(new Set([m.authority.onboarding,m.authority.campus,m.authority.partnership]).size,3);
 assert.deepEqual(m.institution.canonicalStates,['paused','archived']);assert.equal(m.institution.activationEnabled,false);assert.equal(m.institution.legalIdentityVerified,false);
 assert.equal(m.campus.canonicalState,'inactive');assert.equal(m.campus.activationEnabled,false);assert.equal(m.campus.nameReservationRetained,true);
 for(const k of ['canonicalWrite','approval','physicalScopeApproved','onlineScopeApproved'])assert.equal(m.partnership[k],false);
});
