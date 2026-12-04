import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {campusWebProgrammes, programmes} from '../infrastructure/admissions/public-enquiry/functions/contract.mjs';
import {physicalProgrammes} from '../infrastructure/admissions/public-enquiry/functions/crm-physical-source.mjs';
const spec=JSON.parse(readFileSync(new URL('../infrastructure/admissions/production/academic-catalogue-foundation-v1.proposed.json',import.meta.url),'utf8'));
const keys=x=>Object.keys(x);
const sorted=x=>[...x].sort();
const coverage=x=>sorted([...keys(x.direct),...keys(x.preferences)]);
test('confirmed catalogue is review only, with 11 unique programme candidates and 15 courses',()=>{
 assert.equal(spec.productionAuthorized,false);assert.equal(spec.registryAdopted,false);assert.equal(spec.provisioning.mode,'not-executable');
 assert.equal(spec.catalogue.length,11);assert.equal(new Set(spec.catalogue.map(x=>x.key)).size,11);
 assert.equal(new Set(spec.catalogue.map(x=>x.candidateId)).size,11);
 for(const x of spec.catalogue)assert.match(x.candidateId,/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
 const courses=spec.catalogue.flatMap(x=>x.courses);assert.equal(courses.length,15);assert.equal(new Set(courses.map(x=>x.name)).size,15);
 assert.ok(courses.every(x=>x.courseId===null));
 assert.equal(spec.conditionalReuse.length,3);
});
test('acquisition covers actual current online and physical contracts without fabricating programmes',()=>{
 assert.deepEqual(coverage(spec.acquisition.online),sorted(programmes.filter(k=>k!=='bitsat-preparation')));
 assert.deepEqual(coverage(spec.acquisition.physical),sorted(physicalProgrammes));
 assert.ok(campusWebProgrammes.every(k=>coverage(spec.acquisition.physical).includes(k)));
 const catalogue=new Set(spec.catalogue.map(x=>x.key));
 for(const channel of [spec.acquisition.online,spec.acquisition.physical]){
  assert.ok(Object.values(channel.direct).every(k=>catalogue.has(k)));
  for(const [key,targets] of Object.entries(channel.preferences)){
   assert.ok(!Object.hasOwn(channel.direct,key));assert.ok(targets.length>0);assert.ok(targets.every(k=>Object.hasOwn(channel.direct,k)));
  }
 }
 assert.deepEqual(sorted(spec.acquisition.physical.preferences.eapcet),['ap-eapcet','tg-eapcet']);
 assert.equal(spec.acquisition.physical.preferences.undecided.length,8);
 assert.equal(spec.acquisition.campusId,null);
});
test('foundation is dormant and retains the current client access boundary',()=>{
 assert.equal(spec.target.project,'tiny-steps-admissions');assert.equal(spec.target.database,'(default)');
 assert.match(readFileSync(new URL('../infrastructure/admissions/firestore.rules',import.meta.url),'utf8'),/allow read, write: if false;/);
 assert.equal(spec.indexCandidates.status,'query-design-only-not-deployable');assert.equal(spec.indexCandidates.preserveExisting,true);
 assert.equal(spec.models.DLV.records.length,0);assert.equal(spec.models.subjects,'deferred');
});
